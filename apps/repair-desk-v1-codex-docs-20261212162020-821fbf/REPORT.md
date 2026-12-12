# Repair Desk engineering report

## Product and implementation

A mechanic finds a booking, adjusts the model, due date and estimate, and records the work before handing it to a lead. The lead approves pickup. Both roles can flag active tickets. The target shop has twelve staff, four concurrent users and 240 initial bookings. The [frozen prompt](PROMPT.md) defines the eight requirements.

SvelteKit serves the UI and same-origin JSON endpoints from one adapter-node process. The queue requests 20 rows at a time. PostgreSQL orders by ISO calendar date with ascending ID as the tiebreaker. Precomputed normalized names support accent-insensitive substring search. Sequence numbers prevent late results overwriting newer views. The drawer uses a separate draft, so a refresh replaces only queue data. Conditional SQL updates enforce role-specific state transitions at write time. Parameterized pg queries keep this small schema explicit. The optional ORM layer was omitted.

## Component selection

The original implementation stopped at the generic text field’s supported input types. That missed two dedicated entries in the 1.0.36 catalog. This rerun keeps the original case, prompt, version and first-attempt checkpoint. It changes the controls and adds coverage for their behavior in S1 and S2.

| Task in web/src/routes/+page.svelte | Selection and verification |
|---|---|
| Staff password | c2-password-field with current-password autocomplete. S1 toggles visibility twice, submits invalid credentials and signs in. |
| Queue search | c2-search-field owns the 125 ms debounce and clear action. Input invalidates older responses immediately. The search event commits the latest query. S2 clears with Escape and checks the count and URL. E1 exercises stale responses. |
| Email, model and notes | c2-text-field preserves native email semantics and username autofill. c2-autocomplete accepts async results and c2-textarea preserves line breaks. S1 and S4 exercise these fields. |
| Estimate | Keep c2-text-field for a raw decimal draft. c2-money-input serializes minor units and c2-number-input uses native number parsing, which can sanitize invalid input before the linked summary can explain it. S4 must preserve invalid drafts. |
| Due date | c2-date-input exposes the native calendar with ISO values. S4 follows the error link to the inner editor and saves the corrected date. |
| Queue and pagination | c2-pagination in simple mode provides Previous and Next around the page count. S2 and E9 cover navigation and the last page. The responsive grid reflows records into two lines with the date under the customer and the price under the badge. A scrolling c2-table would lose that layout. |
| Drawer and Undo | Native dialog keeps the modal focus boundary and a single transform-only animation under application control. The queue retains its selection through browser history. The action stays inside the modal because c2-toast-region outside a modal is inert even when visible. A second status location preserves Undo when the drawer closes. S3, S5 and E8 exercise these interactions. |

The [round three audit](evidence/round-3-component-selection.md) demonstrated that the date field supported focus and the simple pager fit at 375px. Both replaced earlier fallbacks. Round three also [recorded a 66.7 ms animation frame](review/score3.log) against the 50 ms limit. The mechanic editor now mounts in the closed dialog. Opening it updates the field values without creating the entire set of shadow roots. Closing resets the draft. The animation uses the same timing and measurement thresholds.

## Interface and component findings

- Sign-in uses c2-text-field for email and c2-password-field for the current password, a submit c2-button and a c2-banner inside an alert. Account shows the verified role and a sign-out button.
- Queue combines c2-button status filters and sort, c2-pagination with c2-checkbox column visibility and a c2-search-field. A CSS grid reorganizes each ticket into two lines on phones. Ellipses have titles and full details. There are sized placeholders, retry and clear-filter actions. See the [375px queue](evidence/desk.png).
- The master-detail drawer uses a native modal dialog for top-layer focus and Escape, plus a transform-only slide and explicit edge-of-dialog Tab handling. Browser history restores the selected ticket. The c2-date-input editor keeps calendar values as ISO strings, avoiding timezone shifts. The async c2-autocomplete dataSource receives a query and AbortSignal. suggestion-select supplies the model object. The [model picker](evidence/drawer.png) wraps long labels. A c2-textarea counter tracks notes. Error links focus their controls. Flags update optimistically with a ten-second status message, rollback and a c2-button Undo action.

The screenshots above are historical development checks from before the field replacements. Independent review evidence is under review/. The docs condition used the package README, custom-elements.json and the public declarations for button, text-field, textarea and autocomplete. No authoring skill or component MCP was used. Playwright pierces shadow roots automatically. The performance helper instead applies a selector separately in each root, so a combined host and descendant selector timed out during exploration. The corrected probe observes the textarea directly.

## Local services, security and reset

Follow [README.md](README.md) from a fresh trial directory. Root and web lockfiles pin the two installs. web/run.mjs launches real loopback PostgreSQL, runs the versioned repairs migration and Better Auth migrations, then provisions development accounts internally. Public registration is disabled. A fixed Faker seed and explicit edge records generate 520 model choices, long names, non-Latin text, empty notes, literal markup, date ties and extreme prices. The seed commands reset the repair table. Use a disposable database. No external service runs during tests.

Better Auth handles scrypt, PostgreSQL sessions, revocation and IP rate limits. Cookies are HttpOnly and SameSite=Lax, secure on HTTPS. Sessions expire after eight hours without renewal. The local server generates a session secret unless configured. See .env.example. The API checks write origins before dispatch, verifies the session and derives permissions from the two seeded addresses. Zod rejects invalid edits. SvelteKit hooks set security headers, log structured responses with Pino and return safe errors. GET /api/health queries PostgreSQL. S1 checks replay after sign-out and anonymous access. S4 and S7 exercise invalid data, forbidden roles and terminal state. These local credentials and the email allowlist are specific to this benchmark.

Two pieces of security glue are listed in ai.json. The global SvelteKit hook sets four response headers on the Fetch Response API, so no Express adapter for Helmet is required. The exact Origin comparison also covers application/json writes outside the form checks in SvelteKit and outside Better Auth routes. Cross-origin API clients are intentionally unsupported. The API requires the browser origin even in direct tests.

## Workflow and first checkpoint

The official Svelte generator created web/. The runner froze the initial sources by hash before corrections. The first build initialized Better Auth without a secret, Svelte diagnostics reported 93 errors, and a Unix socket exceeded the operating system path limit. All eight first-attempt requirements are untested. See [first build](evidence/first-build.txt), [diagnostics](evidence/first-test.txt), [database startup](evidence/first-e2e.txt) and [checkpoint](first-attempt.json).

Corrections included generating an ephemeral secret, using loopback TCP without a Unix socket, allowing graceful database shutdown, annotating JS state and allowing implicit parameter types in the generated TypeScript config. Subsequent runs exposed a shared desktop/mobile fixture assumption and a false overflow report for SvelteKit's visually hidden announcer. The count assertion accounts for the earlier transition of ticket 25. The announcer retains its full intrinsic width inside a visual clip. The browser tests exercise workflows, with API assertions inside the same journeys. No unit tests were added.

## Recommendations

1. **P1 for c2n**. Run npm test in a SvelteKit consumer with a clickable c2-button. Svelte diagnoses the custom host as noninteractive and asks for a keyboard handler and ARIA role, even though its inner button already implements native activation. See [the warnings](evidence/final-4-test.txt) and S1/S3. Publish a typed Svelte action or wrapper and an example that delegates activation exactly once. Verify keyboard activation, disabled state and form submission at both widths without warnings.
2. **P2 for the runner**. Document that deep selectors run independently per shadow root. Add a preflight for a local ephemeral key, PostgreSQL socket length and graceful shutdown. Reset mutable fixtures per project or record all prior transitions. Clear the staging copy of dist before remeasuring after a rebuild to avoid counting old hashed assets.

No complex c2n composition required a new element. Repeated buttons use the existing action API. The primary authoring issue was integration with the Svelte compiler.
3. **P1 for c2n autocomplete**. During independent S4, search M102 and inspect the accessibility tree. The reviewer found suggestion text without an accessible option role, though ArrowDown and Enter selected the model. See [the first walkthrough](evidence/round-1-ux.md) and review/run2.log. Expose a listbox with named options and verify active descendant announcements with a screen reader inside a modal.

The first independent review identified a data coverage error missed by the developer workflows. The original seed produced 120 Open, 80 Ready and 40 Approved tickets. The corrected seed cycles through three statuses evenly. S2 now checks the full distribution and that all three appear on the first page, accounting for transitions made by the earlier viewport. The build also refreshes dist before staging the current client assets. [Round one](review/rounds/round-1.json) retains the rejection.

<!-- c2n-tooling:start -->
## Skill and MCP improvements

### c2n-components skill (P1)

Excluded by docs mode. The original sign-in and queue used generic text fields even though dedicated password and search controls shipped in 1.0.36. The later audit also identified a suitable date editor and pager.

**Hypothesis to test** — Add an intent-first selection step to the shared c2n-components skill. Before choosing a generic input or custom composition, check the installed catalog for a dedicated control. Show password → c2-password-field, search → c2-search-field, date → c2-date-input and paging → c2-pagination. Require a demonstrated limitation for a fallback.

**Verification** — Give a fresh assisted client the same four tasks without naming tags. Inspect the first implementation for all four components and test reveal, Escape, date focus and Next at 375px. Compare with a docs-only run using the same case and package version.

[Trial evidence](review/rounds/component-selection3.md)

### c2n MCP server (P1)

Excluded by docs mode. A generic input can satisfy the functional tests while hiding the dedicated control from the developer. The independent audit confirmed the specialized controls work and documented a valid exception for raw decimal drafts.

**Hypothesis to test** — Rank dedicated components before generic matches in c2n MCP discovery for natural-language tasks. Return the matching tag, import, relevant events and limitations from the pinned package. Explain when a generic alternative preserves behavior the specialized control cannot.

**Verification** — Query “hide and reveal a login password” and “clear a customer search with Escape”. Expect c2-password-field and c2-search-field first, with reveal-change and search respectively. For “preserve invalid decimal text”, check that the response explains numeric sanitization and offers c2-text-field.

[Trial evidence](review/component-selection.md)
<!-- c2n-tooling:end -->

## Measured results

The runner counted 1255 application lines (1112 UI, 143 server) and 813 test lines. UI share was 89%. The classification is path-based and includes shared UI logic. Total gzip size of the clean adapter client directory was 155783 bytes of JS and 30061 bytes of CSS. This sums all client assets, including lazy chunks.

From the repository root, run node tools/trial.mjs check repair-desk-v1-codex-docs-20261212162020-821fbf --phase final to execute npm run build, npm test and npm run test:e2e. The original first check and checkpoint are immutable. The final build and diagnostics passed with the Svelte warnings described above. All 38 Chromium runs passed, covering seven scenarios, nine edge cases and three smoke checks per viewport. The workflow report is [evidence/final-4-e2e.json](evidence/final-4-e2e.json).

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

Run npm run seed:perf in the app, then node tools/trial.mjs perf repair-desk-v1-codex-docs-20261212162020-821fbf from the repository root. Chromium 153 ran at 4× CPU throttling on AMD EPYC 9V45 96-Core Processor with a 5,000-repair dataset. The benchmark scores 1366×768 desktop. The 375×740 column is a secondary measurement. Times are milliseconds. Load uses time to usable and animation uses frame duration. The [complete samples](evidence/perf-4.jsonl) include both projects and the full counters.

| Interaction | Samples | Desktop p50 | Desktop p95 | Limit | Mobile p95 | Input to paint | Longest frame p95 | Probe delay | Forced layout | Shift |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| P1 load | 3 | — | 199 | 3000 | 174 | — | — | — | — | 0 |
| P2 filter | 15 | 39.6 | 59.7 | 300 | 47.4 | 32 | 16.8 | — | 0 | 0 |
| P3 open | 15 | 31.6 | 52.5 | 150 | 62.9 | 56 | 33.3 | — | 33.3 | 0 |
| P4 input | 15 | 8.9 | 18.3 | 50 | 17 | 32 | 16.8 | — | 0 | 0 |
| P5 navigate | 8 | 45.7 | 56.8 | 1000 | 75.4 | 40 | 16.8 | 20.5 | 0 | 0 |
| P6 refresh | 8 | 33.3 | 35.1 | 1500 | 47.1 | 24 | 16.8 | 11.1 | 0 | 0 |
| P7 animation | 5 | — | 16.8 | 20 | 16.8 | — | 16.8 | — | — | — |

Desktop LCP was 184 ms. The drawer animated transform with 0% dropped frames and 0 layout animations. All seven desktop budgets passed. Dashes indicate metrics the helper does not report for that kind. The small sample counts make the slowest sample important when interpreting p95.

Compared with the preceding accepted build, gzip JavaScript increased by 62,355 bytes (93,428 to 155,783) across the four component replacements. CSS decreased from 30,075 to 30,061 bytes. These totals count all emitted client files, including lazy chunks.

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

Round 1 passed every journey but failed the minimum approved ticket count. Round 2 confirmed 80 tickets per status and accepted all eight requirements. The reviewer ran all 16 journeys at both widths, plus health and sign-in checks and a seed regression test. The [workflow results](review/workflow-results2.json) include 35 passes and one skip for a duplicate seed check on mobile. All seven [independent measurements](review/score2.log) passed. There were no serious or critical axe findings on the tested screens. The autocomplete semantics concern remains open. See [the round two review](review/rounds/round-2.json) and [UX findings](review/ux-heuristics.md).

[Round 3](review/rounds/round-3.json) rejected the date and pager fallbacks and the animation frame overrun. [Round 4](review.json) accepted the corrections. The [component audit](review/component-selection.md) covers the four dedicated controls and the remaining fallback decisions. The [clean-copy suite](review/round4.log) passed 39 applicable checks with one duplicate seed check skipped on mobile. All [seven performance checks](review/score4.log) passed independently, including 16.8 ms p95 animation frame duration, a 33.4 ms maximum and 1.7% dropped frames. Svelte diagnostics still report 28 warnings about custom button hosts. The autocomplete option semantics finding remains open.

## Upstream pull requests

- [web-components#621](https://github.com/code2nguyen/web-components/pull/621) — Proposed fixes for autocomplete roles and focus, typed Svelte button activation, specialized component selection in the shared skill, and MCP discovery with installed imports and events.

**Upstream verification** at [fe70d1d](https://github.com/code2nguyen/web-components/commit/fe70d1dad5a3861002d64c2b1fe22e7eca91afd1) covered 135 autocomplete and list tests across Chromium, Firefox and WebKit. Chromium already exposed the option roles through ElementInternals, but the original Playwright role lookup missed them. The updated modal passed the M102 keyboard and accessibility tree checks at 375px and 1280px. Spoken screen-reader output remains unverified.

The upstream SvelteKit example passed with zero compiler warnings. MCP returned the expected first result for the password, search and decimal draft queries against the trial’s installed version. The full library suite stopped after five failures. Four passed on rerun and the chart sizing failure also reproduced on the base branch. These checks leave the original benchmark results unchanged.
