# CSE 264 Final Project: Full Stack (Fall 2026)

This repo is the Express + React starter for your final project. The `server/` folder holds an Express API connected to Postgres, and the `client/` folder holds a React app built with Vite. You can use this template, the Next.js template, or start fresh.

**Replace the "Your Project" section below with your own project's README.** The rest of this file is the assignment and setup guide; you can delete it once your README is complete.

---

## Steal Stacks

### Project Overview
- **Team name:** Webb Stack
- **Description and purpose:** Steal Stacks lets Lehigh students use play credits to predict campus crime-log report counts and compare their predictions with settled results.

### Team Members & Roles
| Name | Lehigh email | Role / responsibilities |
| --- | --- | --- |
| Sammy Lehman | sala27@lehigh.edu | Built the React interface for accounts, markets, bets, results, and admin actions. |
| Zachary Treichler | zdt227@lehigh.edu | Designed the database schema and implemented the web scraper |
| Dylan Ronan | dmr327@lehigh.edu | Build the internal API to connect to the DB  |

### Application Features
Explain how your app meets each requirement:
- **User accounts & roles:** Registered users can place bets and view their saved predictions. Admins can also create and settle markets.
- **Database:** We are using a Supabase database. It stores information about user accounts, the available betting markets, and all incidents that have been reported. Included below is the database schema:

![Database scheme for Steal Stacks](schema.png)

- **Interactive UI:** Students can switch tabs, choose Over or Under, and enter a stake. After a bet is saved, the app updates the displayed balance and opens My Bets.
- **New library or framework:** We used the Cheerio library for this project. It's a web scraping library that can extract content by traversing the HTML elements present on a particular web page.
- **Internal REST API:** React calls the Express API to sign users in, load markets and report counts, save bets, and submit admin actions.
- **External REST API (optional):** N/A

### Screenshots
#### Markets



![Markets tab with upcoming prediction markets](client/public/markets.png)

#### My Bets

![My Bets tab showing the signed-in student's predictions](client/public/my%20bets.png)

#### Results

![Results tab showing settled market outcomes](client/public/results.png)

#### Admin

![Admin tab with market creation and settlement controls](client/public/admin.png)


### Installation & Setup

With Node.js installed and Express running, start the frontend from the repository root in a second terminal:

```sh
cd client
npm ci
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`).

The scraper can be run locally using the following commands:
```sh
cd scraper
npm ci
node scrape.js
```

### API Keys & Database Setup
List every environment variable and external configuration needed (names only, never the real values).

The default local frontend setup requires no environment variables.

The web scraper uses the following environment variable names:
```sh
PGHOST=
PGPORT=
PGDATABASE=
PGUSER=
PGPASSWORD=
PGGSL=
```

The backend server the following environment variable names:
```sh
POSTGRES_HOST=
POSTGRES_PORT=
POSTGRES_DBNAME=
POSTGRES_USERNAME=
POSTGRES_PASSWORD=
url=
```

Our database is running on Supabase and requires no setup.

### API Guide
Document each endpoint of your internal API.

| Method | URL | Expects | Returns |
| --- | --- | --- | --- |
| GET | `/up` | nothing | `{ "status": "up" }` |
| POST | `/api/register` | `{ "username", "password" }` | `201` `{ "username", "role", "balance" }` (starts with 100 credits) and logs the user in |

| POST | `/api/login` | `{ "username", "password" }` | `{ "username", "role", "balance" }` and logs the user in |

| POST | `/api/logout` | nothing | `{ "ok": true }` and ends the session |

| GET | `/api/me` | login | `{ "username", "role", "balance" }` |

| GET | `/api/markets` | nothing | Array of markets: `{ "event_id", "incident_type", "betting_line", "period_start", "period_end", "closing_time", "settled_at", "final_count", "result", "over_total", "under_total", "status" }`, ` |

| POST | `/api/bets` | login, `{ "eventId", "betMade": "over" \| "under", "amount" }` (positive whole number) | `201` `{ "bet", "balance" }`|

| GET | `/api/bets` | login | Array of the user's bets with market info: `{ "event_id", "amount", "bet_made", "placed_at", "incident_type", "betting_line", "period_start", "period_end", "result", "status" }`, where `status` is `"pending"`, `"won"` or `"lost"` |

| GET | `/api/incidents/counts` | nothing | Array of `{ "day": "YYYY-MM-DD", "type", "count" }` for the last 30 days |

| POST | `/api/admin/markets` | admin login, `{ "incidentType", "bettingLine", "periodStart", "periodEnd" }` (`bettingLine` must end in .5) | `201` the new market row. Betting closes at `periodStart` |
	
| POST | `/api/admin/markets/:id/settle` | admin login, market period has ended | `{ "eventId", "finalCount", "result", "winnersPaid" }`. Pays winners from the pool in proportion to their stakes |

### AI Use
Which generative AI tools did your team use, and what did you use them for? For the final project, this section replaces the prompt-by-prompt addendum described in the syllabus.

* Sammy - OpenAI Codex to help debug layout and session behavior, add code comments, VSCode Autofill, VSCode Fix
* Zachary - ChatGPT for assistance during debugging.
* Dylan - Claude used to generate test users, incidents and markets to verify correct payouts, and to check for conccurancy/security vulnerabilities.

---

## Assignment

You will work in teams of 3 (one team of 4) to build a fully functional web application that brings together what we've covered this semester and pushes into something new.

### Milestones

Dates for the milestones are posted on CourseSite.

| Milestone | What |
| --- | --- |
| Groups | Team name and members, emailed to the instructor |
| Project Idea | High-level overview of the app: what it does and what data sources it may use |
| Project Document | Name, team roles, how you meet each requirement, user story / use case, technical design (stack + architecture diagram) |
| Project Check-In | In class: show that users can log in and that the app stores and retrieves data through your internal API |
| In-Class Presentation & Demo | 10-minute presentation and live demo during the last week of classes; every member presents |
| Final Submission | Code and README in this repo |
| Technical Presentation | 30-minute code walkthrough during the final exam period; sign up on CourseSite; every member presents |

### Project Requirements
Your web application must include:
* **User Accounts & Roles:** At least two user roles (e.g., user/admin, free/paid). At least one action in the app must be available to only one of the roles.
* **Database:** Store and retrieve data from a database of your choice.
* **Interactive UI:** Forms, real-time updates, animations, or other dynamic elements.
* **New Library or Framework:** At least one library or framework not covered in class. React, Express, Next.js and TypeScript are covered in class, so they don't count. Examples that would count: a charting library (Chart.js, Recharts), real-time updates (Socket.IO), a database library (Prisma).
* **Internal REST API:** An API layer used to store and retrieve data.

Optional: an external REST API (e.g., Reddit, Spotify, OpenWeather). It isn't required for full credit.

### Final Deliverables
1. **Codebase (this GitHub repo):** well-structured, clean code; meaningful commits and use of branches; **no API keys, passwords or other secrets committed**. Keep them in a `.env` file (already listed in `.gitignore`).
2. **README.md:** the "Your Project" section above, fully filled in.
3. **In-Class Presentation & Demo** (10 minutes).
4. **Technical Presentation & Demo** (30 minutes).

### Grading (100 points)
Individual grades may be adjusted based on peer evaluations.

**In-Class Presentation and Demo (33 points)**
| Category | Points | Description |
| --- | --- | --- |
| Project Purpose and Value | 10 | Clear explanation of what the app does, who its users are, and the value it gives them |
| Feature Showcase and Demo | 10 | Engaging walkthrough of key features with a live, working demo |
| Roadmap and Presentation | 10 | Future features or polish mentioned; organized, confident, time-aware delivery |
| Peer Communication | 3 | Communicates effectively to a non-technical audience and answers peer questions |

**Technical Presentation (33 points)**
| Category | Points | Description |
| --- | --- | --- |
| Architecture and Stack Explanation | 10 | Explains system design, technologies used, and reasoning behind choices |
| Key Feature Implementation | 10 | Shows core functionality, logic, routing, data flow, and how challenges were solved |
| Code Quality and Code Organization | 8 | Clean, modular, readable code with consistent naming, plus good Git practice (meaningful commits and branches) |
| Depth of Understanding | 5 | Strong grasp of how the app works; handles technical questions |

**Project Delivery (34 points)**
| Category | Points | Description |
| --- | --- | --- |
| Project Functionality | 15 | Meets all required features and functionality; app runs correctly |
| UI/UX Interactivity | 9 | Responsive, intuitive, and accessible interface with thoughtful interaction design |
| Use of New Tool/Technology | 5 | Successfully integrates one tool/library/framework not taught in class |
| Documentation | 5 | Clear README with setup instructions, tech stack, API guide, and screenshots |

---

## Running the Starter

You need [Node.js](https://nodejs.org/) installed. The server and client are separate apps: run each in its own terminal.

### Server (`server/`)
```bash
cd server
npm install
cp .env.example .env   # then put your database credentials in .env
npm run dev            # runs app.js with nodemon on http://localhost:3000
```
Nodemon restarts the server every time you save a file. Visit http://localhost:3000/up to check it's running.

### Client (`client/`)
```bash
cd client
npm install
cp .env.example .env   # optional: only needed if your API isn't on http://localhost:3000
npm run dev            # runs on http://localhost:5173 (or the URL shown in the console)
```
The starter page calls the server's `/up` endpoint and shows **up** in green when the client and server are talking.

### Database
A Postgres instance may be provided to you. Your username for the database is your 6 character alphanumeric Lehigh ID. Your password is your 6 character alphanumeric Lehigh ID followed by `_lehigh`. Put these in `server/.env`. If you need a database table set up, let your instructor know. You may also use a different database (e.g., Supabase, MongoDB) as long as you document its setup in your README.

`server/db/postgres.js` exports a `query` helper:
```js
import { query } from './db/postgres.js'

app.get('/items', async (req, res) => {
  const result = await query('SELECT * FROM items WHERE owner = $1', [req.query.owner])
  res.json(result.rows)
})
```
Always pass user input as parameters (`$1`, `$2`, ...) rather than building SQL strings yourself.

**Never commit credentials.** Store them only in `.env`, never in `.env.example` or anywhere else Git will push.
