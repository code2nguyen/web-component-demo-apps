# Folio · Exhibition planner

This is a local benchmark. Use Linux x86-64, a non-root account, Node 24, npm, bash, curl, tar and xz. Run every command here, in the trial directory. Free ports 3000, 4173, 55439, 3417, 8126 and 11256 first.

## Setup

```sh
npm ci
npm ci --prefix web
bash install.sh
export C2N_CHROMIUM_PATH=/usr/bin/chromium
npm run seed
npm run dev
```

If Chromium is absent, unset C2N_CHROMIUM_PATH and use `npx playwright install chromium` during setup. After installation everything runs locally. The installer fetches PostgREST 13.0.7 and Mailpit 1.27.8 from their release archives. Embedded PostgreSQL comes from npm.

Open http://127.0.0.1:3000 and check /api/health. Sign in with **FolioDemo!42** and viewer@example.test, curator@example.test or director@example.test. These development accounts are local fixtures only. A director can invite viewers under Team. Open http://127.0.0.1:8126 to follow the 30-minute password link. Resetting a password revokes previous sessions.

Try searching for cafe or F-000001, then open an accession. Lender search includes all 600 IDs and shows up to 30 matches. Curators select objects via checkboxes and choose a draft room. Tide starts with four objects. Panorama contains 500. Use Ctrl+K or Cmd+K for commands. Notes refresh every ten seconds. An outdated draft must be reconciled before saving.

## Verification

Stop dev with Ctrl+C before testing. Only one server can use the local database and service ports at a time.

```sh
npm run build
npm test
npm run test:e2e
npm run seed:perf
npm run test:perf
```

The build produces the adapter-node server in web/build and copies its client into dist for measurement. The test scripts start the built server on http://127.0.0.1:4173 and use a separate test cluster, reset the scenario fixtures and run both desktop and 375px projects. To inspect that server manually use `npm run serve:e2e`. API routes are in web/src/routes/api/[action]. Authentication uses POST /api/login with email and password as JSON. GET /api/me, /api/objects, /api/object?id=1, /api/shows and /api/show?id=UUID need the session cookie. Write routes use the action names in the server handler and require JSON and the current version for existing shows. PostgREST listens privately at 127.0.0.1:3417 with no anonymous role.

## Configuration and reset

See .env.example. An optional DATABASE_URL must identify an empty, disposable local PostgreSQL database with permission to create roles and schemas. Tests always use the managed cluster. Seeds are idempotent and preserve edits. The default local clusters, authentication keys and binaries are disposable under node_modules/.folio. Reinstalling root dependencies with npm ci clears them. To start over, stop all services, move node_modules/.folio to a private backup, run bash install.sh and run npm run seed. Do not expose this benchmark or use real personal data.
