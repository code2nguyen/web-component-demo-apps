# Permit routing studio

Trial: `permit-routing-v1-claude-docs-20261212213510-79be97`

A municipal building department's studio: process designers draw the routing of each permit type
(steps, transitions, review teams, service-level targets) on a diagram, write the reviewers' handbook in
a block editor and keep the list of required documents; reviewers register paper applications, work a
queue grouped by routing step, route applications from a detail drawer, and read weekly insights.
Publications and assignments reach reviewers by email (captured locally by MailDev) and in an in-app inbox.

The UI is built with [c2n](node_modules/@c2n/components/README.md) web components (`@c2n/components`),
rendered with lit-html templates from plain modules; no framework.

## Prerequisites

- Node.js 22 and npm
- PostgreSQL 16 binaries (default `/usr/lib/postgresql/16/bin`, override with `PGBIN`). No server needs to be
  running: the scripts create and start a private cluster in `.data/pg` on port 54329. When run as root, the
  PostgreSQL binaries run as the `postgres` user.
- MailDev comes from npm (`maildev` dependency); nothing to install.
- Playwright's Chromium for the tests.

No containers are used.

## Setup and run

```bash
npm install
cp .env.example .env        # optional: every variable has the same local default
npm run dev
```

`npm run dev` starts everything:

| Service | Address |
| --- | --- |
| App (Vite dev server, proxies `/api`) | http://127.0.0.1:5173 |
| API (Fastify, restarted on change) | http://127.0.0.1:4173 |
| PostgreSQL 16 (local cluster in `.data/pg`) | 127.0.0.1:54329, database `permits` |
| MailDev web UI and REST API | http://127.0.0.1:1080 (API under `/api/email`) |
| MailDev SMTP | 127.0.0.1:1025 |

It creates the database on first use, runs the migrations (`migrations/`, node-pg-migrate) and seeds
the data (idempotent: the seed only fills an empty database).

To serve the production build instead (what the tests use): `npm run serve:e2e` (http://127.0.0.1:4173).
It resets the database to the seed first; `SEED_MODE=keep` keeps the data, `SEED_MODE=perf` adds the
performance dataset.

## Accounts

| Role | Email | Password |
| --- | --- | --- |
| Process designer | designer@example.test | Designer!2026 |
| Reviewer | reviewer@example.test | Reviewer!2026 |
| Reviewer (Vietnamese name, used for assignments) | reviewer2@example.test | Reviewer2!2026 |

There is no self-registration. Sessions are stored in PostgreSQL (better-auth, 8-hour lifetime, sliding),
passwords are hashed with scrypt, sign-in attempts are rate limited per IP, and state-changing requests
need the CSRF token from `GET /api/csrf` (sent as `x-csrf-token`). Designers edit routings, handbooks and
documents; reviewers register, assign and route applications. The server enforces both (401 anonymous,
403 wrong role).

## Data

- `npm run seed` – 40 permit types (one without handbook and documents), published routings, 620 review
  teams, 350 districts, about 300 applications with long, unicode, right-to-left, markup-like, empty and
  extreme values, date edges (month/year boundaries, DST days, 29 February 2028 due dates), inbox entries.
  Generated with @faker-js/faker (fixed seed, several locales) plus hand-picked edge records.
- `npm run seed:perf` – tops the applications up to 5,000 (3,000 in one step, 2,000 in one district) and
  adds a 40-step routing with a 3,000-word handbook.
- `npm run db:reset` – drops and recreates the database (then `npm run seed`).
- `npm run db:stop` – stops the local PostgreSQL cluster.

## Tests

```bash
npm run test:e2e     # Playwright workflow tests S1–S11 and edge cases E1–E10, desktop and 375px
npm run seed:perf && npm run test:perf   # performance budgets P1–P8 (4x CPU throttling)
```

The workflow tests start `serve:e2e` (or reuse a server already on port 4173), run against the real API,
database and MailDev, with one worker because they share the seeded database. Email assertions read
MailDev's REST API (`GET /api/email`, `DELETE /api/email/all`).

## Layout

- `server/` – Fastify API (`app.mjs`), better-auth setup, PostgreSQL pool, routing graph rules, mail.
- `migrations/` – versioned schema.
- `scripts/` – database, services (MailDev), dev and e2e servers, seed.
- `src/` – the client: `main.js` (app shell, router, inbox), `views/` (one module per screen, loaded on
  demand), `lib/` (API client with CSRF, cancellation and idempotency keys, router with URL state and
  unsaved-changes guards, i18n, feedback helpers).
- `e2e/` – workflow tests; `perf/` – performance measurements.
