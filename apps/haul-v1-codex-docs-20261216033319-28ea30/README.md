# Haul • local depot dispatch

Use Linux x64 as a non-root user, Node 24, npm 11 and Chromium. Run from this directory. The web install downloads the matching PostgreSQL 17 binaries and runs their symlink setup. Keep 4173 and 55439 free. No Docker or external email account is needed.

```sh
npm ci
npm ci --prefix web
npm run dev
```

Open http://127.0.0.1:4173 and wait for the local build and seed to finish. Stop with Ctrl+C. For an existing build run `npm run serve:e2e`. Check /api/health. Use `npm run seed` with the app stopped for an idempotent seed or `npm run seed:perf` for the same 100,000 rows. To reset, stop the app and move web/.data to a backup outside this checkout before starting again. When DATABASE_URL is exported, use a dedicated local PostgreSQL database and reset that database separately. See .env.example for optional environment variables. Leave DATABASE_URL unset for automatic cluster startup.

| Account | Local password | Access |
| --- | --- | --- |
| viewer@example.test | Depot-local-123! | Read operations and manage personal preferences |
| dispatcher@example.test | Depot-local-123! | Also edit loads, coverage, handover and capacity |
| admin@example.test | Depot-local-123! | Also manage integrations |

Register creates a viewer. Request code writes the six-digit password reset code to the text field of the latest line of web/.data/mail.jsonl. This mailbox is for local development only. Sessions expire after eight hours. Use Ctrl+K for dispatch navigation. Click a consignee or press Enter on the grid to open a route. Choose a destination from Depot 1 through Depot 300.

## Checks

```sh
export C2N_CHROMIUM_PATH=/usr/bin/chromium
npm run build
npm test
npm run test:e2e
npm run seed:perf
npm run test:perf
```

If no browser is installed use `npx playwright install chromium` instead of exporting the path. Playwright starts the app automatically. Tests modify local records. Run one suite at a time. The root npm test checks framework synchronization. All behavioral assertions are in Playwright.

## Local API

GET /api/me, /api/loads?q=&state=open&sort=asc, /api/history, /api/shifts, /api/chat, /api/sheet, /api/insights, /api/account and /api/config use the signed-in cookie. For POST use JSON with Origin http://127.0.0.1:4173. POST /api/edit takes id, version, destination and note. POST /api/flag takes ids and flagged. Config takes depot, site and labels. Better Auth uses /api/auth/sign-in/email, /api/auth/sign-out and /api/auth/email-otp. The local database stores the Better Auth session table with expiresAt. Use web/node_modules/pg for a local database client.
