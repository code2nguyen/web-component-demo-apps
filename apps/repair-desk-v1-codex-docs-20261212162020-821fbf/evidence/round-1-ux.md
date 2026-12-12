# Independent walkthrough

- Sign-in. The labelled email and password controls work by keyboard. An accessible alert follows invalid credentials. No major findings.
- Queue. The count, filters, visible dates and numbered triggers remain legible on a phone. Narrow screens place dates and estimates below the row title. Clearing an empty result and retrying an injected 500 restore the list. The background refresh preserves the drawer draft. Long names are shortened in the grid and accessible in detail. No major findings.
- Ticket. Escape restores focus and tabbing remains inside. Negative amounts and missing dates yield a linked summary. Flag and Undo give immediate feedback. An interrupted save can be retried without losing notes. Minor accessibility concern: the model picker responds to ArrowDown and Enter, but its suggestion appears as generic text instead of an option in the browser accessibility tree. See S4 and the long-model screenshot. No serious or critical axe violations on tested screens.
- Account. The queue and account buttons remain in the same position. Staff role and sign-out are straightforward. No major findings.

## Setup and library review

The initial clean seed encountered the developer run on 55473. Retrying after the port was free worked without app changes. See npm_run_seed.log and seed.log. The README documents the single-process restriction. The clean production path was exercised. The dev path shares initialization in web/run.mjs, using Vite in place of the built server. No external supporting services are declared.

web/run.mjs starts embedded-postgres, applies node-pg-migrate and Better Auth migrations, and uses seeded Faker and a transaction to restore records. Configuration matches .env.example. web/src/lib/server/db.mjs uses Better Auth for hashing, sessions, rate limits and Pino for logging. web/src/routes/api/[...path]/+server.js uses Zod and parameterized PostgreSQL statements with status and role checks. web/src/hooks.server.js emits structured request logs and sets response headers. The custom header and Origin checks have specific justifications and library alternatives in ai.json. No unexplained infrastructure replacement found. See stack.log, server.log and health.log.

## Seed coverage

The regular 240 repair seed repeats Open, Ready, Approved, Open, Ready, Open in web/run.mjs. This yields 120 Open, 80 Ready and just 40 Approved. The case requires at least 60 of each. Add a second Approved entry per six, or use a three-way split. The seven declared field traits otherwise matched the walkthrough.
