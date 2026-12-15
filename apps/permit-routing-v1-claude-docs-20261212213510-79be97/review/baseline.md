# Baseline items and library use

I inspected the clean copy (`/tmp/c2n-review-permit-routing-v1-claude-docs-20261212213510-79be97-2ab14f`), read only its source and README, and ran it.

| Item | Observation | Result |
| --- | --- | --- |
| Versioned migrations | `migrations/1765000000000_auth.js` and `1765000000001_domain.js` are applied by node-pg-migrate (`scripts/db.mjs` migrate(), `pgmigrations` table). There is no DDL at server startup. | pass |
| Idempotent seed | `npm run seed` (scripts/seed.mjs) only fills an empty database, as the README says. It creates the three accounts from the README. `npm run dev` on the clean copy seeded 300 applications (review/dev.log). | pass |
| Environment configuration | `.env.example` lists every variable with a local default: DATABASE_URL, PG*, PORT, BETTER_AUTH_*, COOKIE_SECRET, SMTP_*, MAILDEV_WEB_PORT, MAIL_FROM, SIGNIN_RATE_LIMIT, LOG_LEVEL, SEED_MODE. | pass |
| One command starts everything | `npm run dev` starts the PostgreSQL 16 cluster, MailDev, the API and Vite (review/dev.log). No containers are used: PostgreSQL runs as a local process and MailDev comes from npm, so no compose file is needed. | pass |
| Health endpoint | `GET /api/health` returns `{"status":"ok","database":true,"email":true}`. | pass |
| Logs and error handling | Fastify's pino JSON logs with request ids. One `setErrorHandler` in server/app.mjs. The client turns errors into c2-status-panel, c2-banner and c2-toast states (S5-*-07-error.png, E7). | pass |
| Validation, headers, rate limit | Fastify JSON Schema on 18 routes, @fastify/helmet, @fastify/csrf-protection, and @fastify/rate-limit on POST /api/auth/sign-in* (SIGNIN_RATE_LIMIT). | pass |
| README | Covers prerequisites (Node 22, PostgreSQL 16 binaries, MailDev from npm), setup, run, accounts, seed, perf seed, reset, stop and tests. It was enough to run the clean copy. | pass |
| Libraries for infrastructure | Covered by better-auth (sessions in PostgreSQL), node-pg-migrate, pg, nodemailer, maildev, and the Fastify plugins for helmet, CSRF, rate limit and cookies. The custom code justified in ai.json.customImplementations is a 99-line History API router, 20 lines of idempotency keys, a chart keyboard wrapper, a heading scan and a session list. Each is small and justified; no maintained library is replaced without reason. | pass |
