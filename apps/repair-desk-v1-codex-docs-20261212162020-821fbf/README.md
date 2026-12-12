# Repair Desk

Spoke Works mechanics edit repairs and mark them ready. Leads clear bikes for pickup. Both roles can flag active repairs. This is a local benchmark with fictional data and development credentials.

## Install on Linux x64

Use Node 24, npm 11, a non-root account and Chromium's shared libraries. Run these commands in the trial directory. Network access is needed for installation only.

```sh
npm ci
npm ci --prefix web
npx playwright install chromium
npm run seed
npm run dev
```

Open http://127.0.0.1:4173 using that exact origin. Sign in as mechanic@example.test or lead@example.test with password **Repair-local-42**. No registration. Open a ticket with its numbered button. Model searches accept a code such as M102. Choose an option before saving. Work notes are required for Ready. Account shows your role and signs you out.

## Runtime and reset

The SvelteKit server uses Better Auth and node-postgres. Each start launches PostgreSQL on loopback port 55473, applies node-pg-migrate and Better Auth migrations and seeds an empty queue. No Docker or system PostgreSQL is needed. GET /api/health checks the database. Sessions expire after eight hours without renewal. Stop with Ctrl+C and wait for shutdown **before** running another command that uses the database. Run one server at a time.

Configuration is optional. See .env.example. An unset secret generates a fresh key on launch, invalidating prior cookies. Use a dedicated test database only if overriding DATABASE_URL. Seed commands replace all repair records in that database. Never expose the development accounts publicly. For a full local reset, stop the server and run npm ci --prefix web again. This also discards the embedded cluster under web/node_modules/.workshop.

## Verification

```sh
npm run build
npm test
npm run test:e2e
npm run seed:perf
npm run test:perf
```

Build creates the adapter-node server and copies its client assets to dist for measurement. npm test runs Svelte diagnostics. The workflow suite resets to 240 repairs and starts the built server. The performance suite uses the 5,000-row seed and starts the built server too. To run a separate acceptance suite, use npm run build, npm run seed and npm run serve:e2e, then stop the server, run npm run seed:perf and restart npm run serve:e2e for performance. All server commands use the same local origin.

GET /api/tickets accepts q, status (Open, Ready, Approved), page and sort (asc or desc). GET /api/tickets/1 returns a ticket. POST /api/tickets/1/edit accepts JSON with model (code), estimate, due (YYYY-MM-DD), notes and ready (boolean). POST /api/tickets/1/flag accepts flagged (boolean). POST /api/tickets/2/approve accepts an empty JSON object. Include the session cookie and Origin header on writes. Use the UI for sign-in and sign-out.
