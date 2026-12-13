import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import session from 'express-session';
import { pool, query } from './db/postgres.js';

const app = express();
// In development Vite proxies /api, so the browser sees one origin and CORS isn't involved
// If the client is served from a different origin, set CLIENT_URL so its cookies are allowed
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));

app.use(express.json());

// Login sessions: the server stores who is logged in and the browser only holds a
// signed cookie with the session id, so users can't pretend to be someone else
// Sessions live in memory, so everyone is logged out when the server restarts

if (!process.env.SESSION_SECRET) console.warn('SESSION_SECRET is not set in .env; using an insecure default');
app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-only-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', maxAge: 7 * 24 * 60 * 60 * 1000 },
}));

// Helpers

// Saves the user in the session, regenerate() gives them a fresh session id on login
function startSession(req, username) {
  // Promise for async
  return new Promise((resolve, reject) => {
    // Create new session on login
    req.session.regenerate((err) => {
      if (err) return reject(err);
      // Store session to username
      req.session.username = username;
      // Store the session
      req.session.save((err2) => (err2 ? reject(err2) : resolve()));
    });
  });
}

// Looks up the logged in user from their session so routes know who is asking and what role they have
// Read from the database each time so role and balance are current
async function requireUser(req, res, next) {
  // Extract Username
  const username = req.session.username;
  // Not logged in
  if (!username) return res.status(401).json({ error: 'Please log in' });
  // Get userame, role and balance from DB
  const { rows } = await query('SELECT username, role, balance FROM users WHERE username = $1', [username]);
  // Error getting DB 
  if (rows.length === 0) return res.status(404).json({ error: 'User Not Found' });
  // Get username, and call the function passed through
  req.user = rows[0];
  next();
}

// Check admin permissions and call next
function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admins Only' });
  next();
}

// ---------- Accounts ----------

// POST /api/register { username, password }
app.post('/api/register', async (req, res) => {
  // Set username and password parameters 
  const { username, password } = req.body;
  // Check that they were set
  if (!username || !password) return res.status(400).json({ error: 'Username and Password are Required' });
  // Check if username exists
  const existing = await query('SELECT 1 FROM users WHERE username = $1', [username]);
  // If so send erro
  if (existing.rows.length > 0) return res.status(400).json({ error: 'Username Already Taken' });
  // Hash the password
  const hash = await bcrypt.hash(password, 10);
  //Send to DB
  const { rows } = await query(
    `INSERT INTO users (username, password, balance, role)
     VALUES ($1, $2, 100, 'user')
     RETURNING username, role, balance`,
    [username, hash]
  );
  // Start a new user session
  await startSession(req, username);
  //Sucess
  res.status(201).json(rows[0]);
});

// POST /api/login { username, password }
app.post('/api/login', async (req, res) => {
  // Get username and password
  const { username, password } = req.body;
  // Get rows
  const { rows } = await query('SELECT * FROM users WHERE username = $1', [username]);
  // Extract user data
  const user = rows[0];
  // Check passwords
  if (!user || !(await bcrypt.compare(password ?? '', user.password))) {
    // Error on password fail
    return res.status(401).json({ error: 'Wrong Username or Password' });
  }
  // Start new session
  await startSession(req, user.username);
  // Return user data
  res.json({ username: user.username, role: user.role, balance: user.balance });
});

// POST /api/logout
app.post('/api/logout', (req, res, next) => {
  // Destroy the session
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie('connect.sid');
    res.json({ ok: true });
  });
});

// GET /api/me 
app.get('/api/me', requireUser, async (req, res) => {
  // Return the user's info by using requireUser 
  res.json(req.user);
});

// ---------- Markets ----------

// GET /api/markets 
app.get('/api/markets', async (req, res) => {
  // Gets all markets with different cases, settled, open, and closed,
  // plus how many credits are on each side so the frontend can show live odds.
  const { rows } = await query(
    `SELECT e.*,
       coalesce(t.over_total, 0)::int AS over_total,
       coalesce(t.under_total, 0)::int AS under_total,
       CASE WHEN e.settled_at IS NOT NULL THEN 'settled'
            WHEN e.closing_time > now() THEN 'open'
            ELSE 'closed' END AS status
     FROM betting_events e
     LEFT JOIN (
       SELECT event_id,
              sum(amount) FILTER (WHERE bet_made = 'over') AS over_total,
              sum(amount) FILTER (WHERE bet_made = 'under') AS under_total
       FROM bets
       GROUP BY event_id
     ) t ON t.event_id = e.event_id
     ORDER BY e.period_start DESC`
  );
  res.json(rows);
});

// ---------- Bets ----------

// POST /api/bets  { eventId, betMade: "over" | "under", amount }
app.post('/api/bets', requireUser, async (req, res) => {
  // Get params
  const { eventId, betMade, amount } = req.body;
  // Check valid
  if (betMade !== 'over' && betMade !== 'under') return res.status(400).json({ error: 'Pick over or under' });
  if (!Number.isInteger(amount) || amount <= 0) return res.status(400).json({ error: 'Amount must be a positive whole number' });
  // Get the market and make sure its valid
  const market = await query(
    `SELECT * FROM betting_events WHERE event_id = $1 AND closing_time > now() AND settled_at IS NULL`,
    [eventId]
  );
  if (market.rows.length === 0) return res.status(400).json({ error: 'This Market is Not Open For Betting' });
  // Only take credits if the user has enough
  const paid = await query(
    'UPDATE users SET balance = balance - $1 WHERE username = $2 AND balance >= $1 RETURNING balance',
    [amount, req.user.username]
  );
  if (paid.rows.length === 0) return res.status(400).json({ error: 'Not Enough Credits' });

  // Place bet in database
  const { rows } = await query(
    `INSERT INTO bets (username, event_id, amount, bet_made, placed_at)
     VALUES ($1, $2, $3, $4, now()) RETURNING *`,
    [req.user.username, eventId, amount, betMade]
  );
  res.status(201).json({ bet: rows[0], balance: paid.rows[0].balance });
});

// GET /api/bets
app.get('/api/bets', requireUser, async (req, res) => {
  // Select all bets placed by user
  const { rows } = await query(
    `SELECT b.*, e.incident_type, e.betting_line, e.period_start, e.period_end, e.result,
       CASE WHEN e.result IS NULL THEN 'pending' WHEN e.result = b.bet_made THEN 'won' ELSE 'lost' END AS status
     FROM bets b JOIN betting_events e ON e.event_id = b.event_id
     WHERE b.username = $1
     ORDER BY b.placed_at DESC`,
    [req.user.username]
  );
  res.json(rows);
});

// ---------- Incidents (for the chart) ----------

// GET /api/incidents/counts
app.get('/api/incidents/counts', async (req, res) => {
  // Count incidents by type, per day 
  const { rows } = await query(
    `SELECT to_char(reported_on, 'YYYY-MM-DD') AS day, type, count(*)::int AS count
     FROM incidents
     WHERE reported_on >= now() - interval '30 days'
     GROUP BY 1, 2
     ORDER BY 1, 2`
  );
  res.json(rows);
});

// ---------- Admin only ----------

// POST /api/admin/markets
// { incidentType, bettingLine, periodStart, periodEnd } 
// Betting closes when the period starts
app.post('/api/admin/markets', requireUser, requireAdmin, async (req, res) => {
  // Create new market
  // Get params
  const { incidentType, bettingLine, periodStart, periodEnd } = req.body;
  if (!incidentType || !periodStart || !periodEnd) return res.status(400).json({ error: 'Missing Fields' });
  // Betting line must be 0.5 to prevent ties
  if (Number(bettingLine) % 1 !== 0.5) return res.status(400).json({ error: 'Betting Line Must End in .5' });
  // Insert
  const { rows } = await query(
    `INSERT INTO betting_events (incident_type, betting_line, period_start, period_end, closing_time)
     VALUES ($1, $2, $3, $4, $3) RETURNING *`,
    [incidentType, bettingLine, periodStart, periodEnd]
  );
  // Return good
  res.status(201).json(rows[0]);
});

// POST /api/admin/markets/:id/settle
// Counts the market's incident type within its period and records over/under
app.post('/api/admin/markets/:id/settle', requireUser, requireAdmin, async (req, res) => {
  // Get params
  const id = req.params.id;
  // Create seperate connection
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // Marks the market settled first, make sure its not already settled to avoid double payout
    const market = await client.query(
      `UPDATE betting_events SET settled_at = now()
       WHERE event_id = $1 AND settled_at IS NULL AND period_end <= now()
       RETURNING *`,
      [id]
    );
    if (market.rows.length === 0) {
      // Rollback if already settled
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Market Not Found, Already Settled, or the Weekend is Not Over Yet' });
    }

    // Postgres returns count(*) and numeric columns as strings, so convert before comparing
    // Count incidents of this market's type that happened inside its period
    const m = market.rows[0];
    const countRes = await client.query(
      `SELECT count(*) AS n FROM incidents
       WHERE type = $1 AND time >= $2 AND time < $3`,
      [m.incident_type, m.period_start, m.period_end]
    );
    const finalCount = Number(countRes.rows[0].n);
    const result = finalCount > Number(market.rows[0].betting_line) ? 'over' : 'under';

    await client.query('UPDATE betting_events SET final_count = $2, result = $3 WHERE event_id = $1', [id, finalCount, result]);

    // Parimutuel payout: winners split the whole pool in proportion to their stake
    // so the less popular side pays better. If nobody picked the winning side
    // everyone gets their stake back instead of the credits disappearing
    // This runs in the same transaction as setting settled_at, so a market can only pay out once

    const payouts = await client.query(
      `-- Add up pool, total wagers on the market
       -- Add up total wagers on the winning side
       WITH pool AS (
         SELECT sum(amount) AS total,
                sum(amount) FILTER (WHERE bet_made = $2) AS winning_total
         FROM bets WHERE event_id = $1
       ),
       -- CROSS JOIN to attach users who bet to the total and winning total to calculate their winnings
       -- GROUP BY username combines a user's bets if they placed more than one
       w AS (
         SELECT b.username,
                CASE WHEN pool.winning_total > 0
                     -- Normal case: this user's winning stake times total / winning_total  
                     THEN floor(coalesce(sum(b.amount) FILTER (WHERE b.bet_made = $2), 0)::numeric
                                * pool.total / pool.winning_total)
                     -- Nobody bet on the winning side: refund everyone everything they bet, If no one bet on the loosing side the winners all get their money back from the normal computation
                     ELSE sum(b.amount) END AS winnings
         FROM bets b CROSS JOIN pool
         WHERE b.event_id = $1
         GROUP BY b.username, pool.total, pool.winning_total
       )
       -- Add each user's winnings to their balance, users with 0 are skipped
       UPDATE users u
       SET balance = u.balance + w.winnings
       FROM w
       WHERE u.username = w.username AND w.winnings > 0
       RETURNING u.username, w.winnings`,
      [id, result]
    );

    await client.query('COMMIT');
    res.json({ eventId: Number(id), finalCount, result, winnersPaid: payouts.rowCount });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});

// ---------- Start ----------

// Any unexpected error (like a database problem) ends up here
// Express 5 forwards errors thrown in async routes here automatically
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`API running on http://localhost:${port}`));
