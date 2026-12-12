# Repair Desk engineering report

## Product and implementation

A mechanic finds a booking, adjusts the model, due date and estimate, and records the work before handing it to a lead. The lead approves pickup. Both roles can flag active tickets. The target shop has twelve staff, four concurrent users and 240 initial bookings. The [frozen prompt](PROMPT.md) defines the eight requirements.

SvelteKit serves the UI and same-origin JSON endpoints from one adapter-node process. The queue requests 20 rows at a time. PostgreSQL orders by ISO calendar date with ascending ID as the tiebreaker. Precomputed normalized names support accent-insensitive substring search. Sequence numbers prevent late results overwriting newer views. The drawer uses a separate draft, so a refresh replaces only queue data. Conditional SQL updates enforce role-specific state transitions at write time. Parameterized pg queries keep this small schema explicit. The optional ORM layer was omitted.

## Interface and component findings

- Sign-in uses c2-text-field with email and password types, a submit c2-button and a c2-banner inside an alert. Account shows the verified role and a sign-out button.
- Queue combines c2-button status filters, sort and pagination with c2-checkbox column visibility and a c2-text-field search. A CSS grid reorganizes each ticket into two lines on phones. Ellipses have titles and full details. There are sized placeholders, retry and clear-filter actions. See the [375px queue](evidence/desk.png).
- The master-detail drawer uses a native modal dialog for top-layer focus and Escape, plus a transform-only slide and explicit edge-of-dialog Tab handling. Browser history restores the selected ticket. A native date input keeps calendar values as ISO strings, avoiding timezone shifts. The async c2-autocomplete dataSource receives a query and AbortSignal. suggestion-select supplies the model object. The [model picker](evidence/drawer.png) wraps long labels. A c2-textarea counter tracks notes. Error links focus their controls. Flags update optimistically with a ten-second status message, rollback and a c2-button Undo action.

The screenshots above are development checks. Independent review evidence is under review/. The docs condition used the package README, custom-elements.json and the public declarations for button, text-field, textarea and autocomplete. No authoring skill or component MCP was used. The declared input types on c2-text-field omit date. A native date field was the simplest way to retain browser calendar validation. Playwright pierces shadow roots automatically. The performance helper instead applies a selector separately in each root, so a combined host and descendant selector timed out during exploration. The corrected probe observes the textarea directly.

## Local services, security and reset

Follow [README.md](README.md) from a fresh trial directory. Root and web lockfiles pin the two installs. web/run.mjs launches real loopback PostgreSQL, runs the versioned repairs migration and Better Auth migrations, then provisions development accounts internally. Public registration is disabled. A fixed Faker seed and explicit edge records generate 520 model choices, long names, non-Latin text, empty notes, literal markup, date ties and extreme prices. The seed commands reset the repair table. Use a disposable database. No external service runs during tests.

Better Auth handles scrypt, PostgreSQL sessions, revocation and IP rate limits. Cookies are HttpOnly and SameSite=Lax, secure on HTTPS. Sessions expire after eight hours without renewal. The local server generates a session secret unless configured. See .env.example. The API checks write origins before dispatch, verifies the session and derives permissions from the two seeded addresses. Zod rejects invalid edits. SvelteKit hooks set security headers, log structured responses with Pino and return safe errors. GET /api/health queries PostgreSQL. S1 checks replay after sign-out and anonymous access. S4 and S7 exercise invalid data, forbidden roles and terminal state. These local credentials and the email allowlist are specific to this benchmark.

Two pieces of security glue are listed in ai.json. The global SvelteKit hook sets four response headers on the Fetch Response API, so no Express adapter for Helmet is required. The exact Origin comparison also covers application/json writes outside the form checks in SvelteKit and outside Better Auth routes. Cross-origin API clients are intentionally unsupported. The API requires the browser origin even in direct tests.

## Workflow and first checkpoint

The official Svelte generator created web/. The runner froze the initial sources by hash before corrections. The first build initialized Better Auth without a secret, Svelte diagnostics reported 93 errors, and a Unix socket exceeded the operating system path limit. All eight first-attempt requirements are untested. See [first build](evidence/first-build.txt), [diagnostics](evidence/first-test.txt), [database startup](evidence/first-e2e.txt) and [checkpoint](first-attempt.json).

Corrections included generating an ephemeral secret, using loopback TCP without a Unix socket, allowing graceful database shutdown, annotating JS state and allowing implicit parameter types in the generated TypeScript config. Subsequent runs exposed a shared desktop/mobile fixture assumption and a false overflow report for SvelteKit's visually hidden announcer. The count assertion accounts for the earlier transition of ticket 25. The announcer retains its full intrinsic width inside a visual clip. The browser tests exercise workflows, with API assertions inside the same journeys. No unit tests were added.

## Recommendations

1. **P1 for c2n**. Run npm test in a SvelteKit consumer with a clickable c2-button. Svelte diagnoses the custom host as noninteractive and asks for a keyboard handler and ARIA role, even though its inner button already implements native activation. See [the warnings](evidence/final-test.txt) and S1/S3. Publish a typed Svelte action or wrapper and an example that delegates activation exactly once. Verify keyboard activation, disabled state and form submission at both widths without warnings.
2. **P2 for the runner**. Document that deep selectors run independently per shadow root. Add a preflight for a local ephemeral key, PostgreSQL socket length and graceful shutdown. Reset mutable fixtures per project or record all prior transitions. Clear the staging copy of dist before remeasuring after a rebuild to avoid counting old hashed assets.

No complex c2n composition required a new element. Repeated buttons use the existing action API. The primary authoring issue was integration with the Svelte compiler.
3. **P1 for c2n autocomplete**. During independent S4, search M102 and inspect the accessibility tree. The reviewer found suggestion text without an accessible option role, though ArrowDown and Enter selected the model. See [the first walkthrough](evidence/round-1-ux.md) and review/run2.log. Expose a listbox with named options and verify active descendant announcements with a screen reader inside a modal.

The first independent review identified a data coverage error missed by the developer workflows. The original seed produced 120 Open, 80 Ready and 40 Approved tickets. The corrected seed cycles through three statuses evenly. S2 now checks the full distribution and that all three appear on the first page, accounting for transitions made by the earlier viewport. The build also refreshes dist before staging the current client assets. [Round one](review/rounds/round-1.json) retains the rejection.

## Measured results

The runner counted 1241 application lines (1098 UI, 143 server) and 804 test lines. UI share was 88%. The classification is path-based and includes shared UI logic. Total gzip size of the clean adapter client directory was 93428 bytes of JS and 30075 bytes of CSS. This sums all client assets, including lazy chunks.

From the repository root, run node tools/trial.mjs check repair-desk-v1-codex-docs-20261212162020-821fbf --phase final to execute npm run build, npm test and npm run test:e2e. The original first check and checkpoint are immutable. The final build and diagnostics passed with the Svelte warnings described above. All 38 Chromium runs passed, covering seven scenarios, nine edge cases and three smoke checks per viewport. The workflow report is [evidence/final-2-e2e.json](evidence/final-2-e2e.json).

| Requirement | First | Final | Workflows at both widths |
|---|---|---|---|
| R1 | untested | pass | S2, E1, E2, E8, E9 |
| R2 | untested | pass | S3, E4, E8 |
| R3 | untested | pass | S4, E4, E5, E7, E9 |
| R4 | untested | pass | S5, E7 |
| R5 | untested | pass | S6, E3, E4, E6 |
| R6 | untested | pass | S1, S3, S7, E3 |
| R7 | untested | pass | S1 |
| R8 | untested | pass | S4, S7 |

Run npm run seed:perf in the app, then node tools/trial.mjs perf repair-desk-v1-codex-docs-20261212162020-821fbf from the repository root. Chromium 153 ran at 4× CPU throttling on AMD EPYC 9V45 96-Core Processor with a 5,000-repair dataset. The benchmark scores 1366×768 desktop. The 375×740 column is a secondary measurement. Times are milliseconds. Load uses time to usable and animation uses frame duration. The [complete samples](evidence/perf-2.jsonl) include both projects and the full counters.

| Interaction | Samples | Desktop p50 | Desktop p95 | Limit | Mobile p95 | Input to paint | Longest frame p95 | Probe delay | Forced layout | Shift |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| P1 load | 3 | — | 222 | 3000 | 165 | — | — | — | — | 0 |
| P2 filter | 15 | 40.1 | 45.3 | 300 | 54.1 | 32 | 16.8 | — | 0 | 0 |
| P3 open | 15 | 42.3 | 52.1 | 150 | 46.7 | 64 | 33.4 | — | 25.3 | 0 |
| P4 input | 15 | 6.3 | 38.2 | 50 | 14.8 | 48 | 33.3 | — | 0 | 0 |
| P5 navigate | 8 | 53.9 | 63.3 | 1000 | 56.8 | 32 | 16.8 | 24.8 | 0 | 0 |
| P6 refresh | 8 | 32.9 | 36.4 | 1500 | 34 | 16 | 16.8 | 14.4 | 0 | 0 |
| P7 animation | 5 | — | 16.8 | 20 | 16.8 | — | 33.3 | — | — | — |

Desktop LCP was 216 ms. The drawer animated transform with 0% dropped frames and 0 layout animations. All seven desktop budgets passed. Dashes indicate metrics the helper does not report for that kind. The small sample counts make the slowest sample important when interpreting p95.

## Dependencies

| Package | Installed | License | Purpose |
|---|---|---|---|
| @sveltejs/kit | 3.5.2 | MIT | Same-origin routing and SSR framework |
| svelte | 5.60.2 | MIT | Reactive views |
| @sveltejs/adapter-node | 6.0.7 | MIT | Production HTTP server |
| @c2n/components | 1.0.36 | MIT | Web component controls and theme |
| better-auth | 1.7.30 | MIT | Credentials, database sessions and throttling |
| pg | 8.23.1 | MIT | Parameterized PostgreSQL queries |
| node-pg-migrate | 9.0.1 | MIT | Versioned schema changes |
| embedded-postgres | 19.0.0-beta.20 | MIT | Local PostgreSQL process |
| pino | 10.4.0 | MIT | JSON logs |
| zod | 4.6.7 | MIT | Server-side schema validation |
| @faker-js/faker | 10.6.0 | MIT | Reproducible customer names |
| @playwright/test | 1.63.0 | Apache-2.0 | Browser journeys and CPU throttling |
| @axe-core/playwright | 4.14.1 | MPL-2.0 | Automated accessibility checks |

## Independent review

Round 1 passed every journey but failed the minimum approved ticket count. Round 2 confirmed 80 tickets per status and accepted all eight requirements. The reviewer ran all 16 journeys at both widths, plus health and sign-in checks and a seed regression test. The [workflow results](review/workflow-results2.json) include 35 passes and one skip for a duplicate seed check on mobile. All seven [independent measurements](review/score2.log) passed. There were no serious or critical axe findings on the tested screens. The autocomplete semantics concern remains open. See [the recorded review](review.json) and [UX findings](review/ux-heuristics.md).
