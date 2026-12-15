# Permit routing studio

Municipal building-permit routing: designers draw and publish the routing of each permit type and write its review
handbook; reviewers register paper applications and route them through a queue grouped by step.

- `web/`: vanilla Vite frontend with `@c2n/components` 1.0.36 (Lit for light-DOM screens)
- `api/`: Fastify JSON API, better-auth (email/password, PostgreSQL sessions), node-pg-migrate SQL migrations
- Services run as local processes (no containers): PostgreSQL 16 from `/usr/lib/postgresql/16/bin`, MailDev from npm

## Prerequisites

Node 22, PostgreSQL 16 binaries at `/usr/lib/postgresql/16/bin` (or set `PG_BIN`). When run as root, PostgreSQL is
started as the `postgres` user.

## Setup and run

```sh
npm install
cp .env.example .env      # optional: every variable has a local default
npm run dev               # initialises .data/pg, starts PostgreSQL (54329), MailDev (SMTP 1025, web 1080),
                          # runs migrations, seeds when empty, API on 3001 and Vite on 5173
```

Open http://127.0.0.1:5173. MailDev's inbox and HTTP API: http://127.0.0.1:1080.

| Command | What it does |
| --- | --- |
| `npm run migrate` | Applies the versioned SQL migrations in `api/migrations` |
| `npm run seed` | Idempotent seed: accounts, 620 teams, 350 districts, 40 permit types, 300 applications |
| `npm run seed:reset` | Re-creates the seed records |
| `npm run seed:perf` | 5,000 applications, a 40-step routing and a 3,000-word handbook |
| `npm run build` | Builds the frontend into `web/dist` |
| `npm run serve:e2e` | Builds, reseeds and serves everything at http://127.0.0.1:4173 |
| `npm run test:e2e` | Playwright workflow tests (desktop and 375px) |
| `npm run stop` | Stops PostgreSQL and MailDev |

Reset: `npm run stop && rm -rf .data && npm run dev`.

## Seed accounts (development only)

Password for every account: `Permits!2026` (override with `SEED_PASSWORD`).

- designer: designer@example.test
- reviewer: reviewer@example.test
- reviewer: reviewer2@example.test

Health: `GET /api/health` reports database and email connectivity.
