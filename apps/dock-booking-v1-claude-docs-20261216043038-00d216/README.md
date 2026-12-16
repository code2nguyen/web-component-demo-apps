# Bayline: dock appointment booking for Waalhaven Cold Store

Trial: `dock-booking-v1-claude-docs-20261216043038-00d216`

Carriers request loading and unloading slots, site schedulers confirm them on one of twelve doors, the gate crew moves
trucks through arrival, door and completion, and both sides talk in one conversation per booking.

## What is in here

| Part | Where | Stack |
| --- | --- | --- |
| Web app | `web/` | React 19, Vite, React Router (data router, lazy routes), TanStack Query, `@c2n/components` |
| API | `api/` | Hono on Node 24 (TypeScript run natively), zod validation, better-auth sessions, pino logs |
| Database | `compose.yaml`, `api/migrations/` | PostgreSQL 17, SQL migrations with node-pg-migrate |
| Mail | `compose.yaml` | Mailpit as the local mailbox, nodemailer as the client |
| Tests | `e2e/`, `perf/` | Playwright workflow tests, one per scenario (S1 to S15) and edge case (E1 to E12) |

The API process also serves the built web app, so one port serves everything. Live updates (messages, notifications,
planner and day sheet changes) go over one server-sent-event stream, `/api/stream`.

The design direction is applied in one file, `web/src/theme.css`: section 1 sets the c2n theme tokens (light and dark),
section 2 lists what the tokens could not express. `web/src/app.css` holds page layout only.

## Prerequisites

- Node 24 (`export PATH=$HOME/.nvm/versions/node/v24.24.0/bin:$PATH`)
- Docker with Compose

If `docker compose up` hangs while pulling images, the Docker credential helper is waiting for a desktop prompt. Pull
the two images once with an empty Docker config and start again:

```bash
mkdir -p /tmp/dockercfg && echo '{}' > /tmp/dockercfg/config.json
DOCKER_CONFIG=/tmp/dockercfg docker pull postgres:17-alpine
DOCKER_CONFIG=/tmp/dockercfg docker pull axllent/mailpit:latest
```

## Set up and run

```bash
npm install          # installs the root, api/ and web/ packages
cp .env.example .env # optional: the API, the migrations and the seed read .env; without it every value has the same local default
npm run dev          # starts PostgreSQL and Mailpit, migrates, seeds, runs the API (4173) and Vite (5173)
```

Open http://localhost:5173 while developing. To run the built app the way the tests do:

```bash
npm run build
npm run serve:e2e    # services up, migrate, seed afresh, API and built web app on http://127.0.0.1:4173
```

| Service | Address |
| --- | --- |
| App and API | http://127.0.0.1:4173 |
| Mailbox (Mailpit) | http://127.0.0.1:18025 |
| PostgreSQL | 127.0.0.1:54329, database, user and password `bayline` |
| SMTP | 127.0.0.1:10259 |
| Health | http://127.0.0.1:4173/health (503 when the database is down) |

## Accounts

Every seeded account uses the development password in `.env.example` (`SEED_PASSWORD`).

| Person | Email | Role |
| --- | --- | --- |
| Ingrid Vermeulen | ingrid.vermeulen@waalhaven.test | Site scheduler, busy inbox |
| Kwame Mensah | kwame.mensah@waalhaven.test | Site scheduler at the gate |
| Zofia Kowalczyk | zofia@kowalczyk-chlodnie.test | Dispatcher, Kowalczyk Chłodnie Sp. z o.o. (most bookings) |
| Luuk de Graaf | luuk@degraaf-koeltransport.test | Dispatcher, De Graaf Koeltransport B.V. |
| Mehmet Yıldız | mehmet@yildiz-lojistik.test | Dispatcher, Yıldız Lojistik A.Ş. (no records yet) |

## Data

```bash
npm run migrate      # apply migrations
npm run seed         # add the seed to an empty database
npm run reset        # drop the data and seed afresh
npm run seed:perf    # the larger profile for the performance interactions
```

The seed is relative to today: about 1,500 bookings over six months in every status, 640 carriers, conversations with
about 8,000 messages (one with 2,400), checklists, history, detention charges and notifications.

## Rules the server enforces

- Carriers see and change only their own company's bookings, conversations and charges (403 otherwise).
- Planner, day sheet, turnaround, confirm, decline, move, gate actions and settling are for schedulers.
- Chilled and frozen loads go to doors 1 to 4 only (422).
- Two live bookings cannot overlap on a door: a PostgreSQL exclusion constraint, reported as 409 naming the booking.
- Edits carry the version they were based on; a stale save is refused with 409 and the current booking.
- Creating a booking and sending a message are idempotent on a client key.
- Detention: two hours free from the later of booked start and arrival, then 60.00 euro per started hour.
- Sign-in: ten failed attempts per account in a minute, then 429.
- An account keeps its 20 most recent sessions; a 21st sign-in signs the oldest device out.

## Tests

```bash
npm run build
npm run test:e2e     # starts everything through serve:e2e, reseeds, runs desktop and 375px projects
BAYLINE_PROFILE=perf npm run test:perf    # performance interactions P1 to P12 on the large profile
```

`test:e2e` runs with one worker (about 12 minutes) because the scenarios share the five seeded people and their
settings. With `BAYLINE_PROFILE=perf` the server that the tests start seeds the large profile (6,000 bookings, a
day sheet of about 120 arrivals, about 60 blocks on door 4 this week) instead of the standard one; stop a running
server first, because a running server is reused as it is.

`e2e/screens.spec.js` captures every screen at desktop and 375px into `screenshots/`. Tests create their own bookings
in far-future weeks; S14 (the newcomer) is only empty once per seed, which the
start of `test:e2e` restores.

## Stop

```bash
npm run stop         # stops and removes the containers and their data
```
