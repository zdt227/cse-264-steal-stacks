import pg from 'pg'
const { Pool } = pg

// Make sure everything is in EST 
export const TIMEZONE = 'America/New_York'
process.env.TZ = TIMEZONE

// A pool (instead of a single client) lets routes grab their own connection
// with pool.connect(), which is needed for transactions like settling a market where we don't want people to make bets while markets close
export const pool = new Pool({
  host: process.env.POSTGRES_HOST,
  port: Number(process.env.POSTGRES_PORT),
  database: process.env.POSTGRES_DBNAME,
  user: process.env.POSTGRES_USERNAME,
  password: process.env.POSTGRES_PASSWORD,
  options: `-c TimeZone=${TIMEZONE}`,
  ssl: {
    rejectUnauthorized: false
  }
})

pool.query('SELECT 1')
  .then(() => console.log('Connected to Postgres'))
  .catch(err => console.error('Could not connect to Postgres. Check your .env settings.', err.message))

export const query = async (text, values) => {
    try{
        const now = new Date()
        console.log("query to be executed:", text)
        const res = await pool.query(text, values)
        const now2 = new Date()
        console.log(`it took ${now2-now}ms to run`)
        return res
    } catch (err) {
        console.error("Problem executing query")
        console.error(err)
        throw err
    }
}

/* 
HOW TO USE
    query(qs).then(data) => {res.json(data.rows)}
*/
