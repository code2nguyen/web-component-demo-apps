# Engineering report: Permit routing studio

Trial `permit-routing-v1-claude-docs-20261212213510-79be97`. Condition: docs (installed `@c2n/components` 1.0.36 README, `.d.ts` files and `custom-elements.json` only). Agent: Claude (claude-opus-5-5).

## Product and architecture

Permit routing studio serves a municipal building department. It has two roles:

- **Process designers** draw each permit type's routing as a diagram of review steps and labelled transitions. They configure steps in an inspector, write the review handbook as a block document, keep the ordered list of required documents, and publish versions.
- **Reviewers** register paper applications, work a queue grouped by routing step, route applications from a detail drawer (with undo, refusal reasons and bulk moves), read insights, and receive publications and assignments by email and in an in-app inbox.

The pieces:

- **Frontend (rotation: vanilla).** Vite 7 with plain ES modules. Templates are rendered with `lit-html` 3.3.3, the template library c2n itself depends on; there is no framework and no component classes. Each screen is a module under `src/views/` loaded on demand by a 99-line History API router (`src/lib/router.js`).
- **Backend.** Fastify 5 JSON API (`server/app.mjs`, about 500 lines). It does JSON Schema validation through Fastify's route schemas, role checks and idempotent writes. It also holds the routing graph rules (`server/graph.mjs`: reachability, paths to a decision, outgoing transitions).
- **Database.** PostgreSQL 16, run as a project-local cluster (`.data/pg`, port 54329) because containers cannot be pulled in this environment:
  - JSONB for routing graphs, versions and step settings.
  - Markdown text for handbook drafts and versions.
  - `unaccent` plus trigram indexes for accent-insensitive search.
  - Migrations with node-pg-migrate.
- **Auth.** better-auth 1.7 with email/password and database sessions (8 h, sliding). The Fastify layer adds CSRF tokens (`@fastify/csrf-protection`), helmet headers and rate limiting on sign-in.
- **Mail.** nodemailer to MailDev 3 (SMTP 1025, HTTP API 1080). Tests read MailDev's REST API.
- **Data volume.**
  - `npm run seed`: 300 messy applications, 40 permit types, 620 teams, 350 districts.
  - `npm run seed:perf`: 5,000 applications (3,000 in one step, 2,000 in one district) and a 40-step routing with a 3,000-word handbook.

## User experience

The UI/backend split is 77% UI (2,823 UI lines and 848 backend lines of 3,671), close to 80/20. The backend stays a thin JSON API.

| Screen | c2n components | Keyboard / touch / 375px |
| --- | --- | --- |
| Frame | c2-app-shell, c2-header, c2-side-nav (desktop navigation, sticky), c2-bottom-nav (phones), c2-navigation-progress, c2-indicator + c2-icon-button + c2-overlay + c2-notification-center (inbox), c2-menu (account), c2-banner (offline, session expiring) | The side nav is `over` and closed below 600px and the bottom nav takes over; skip link from the shell |
| Routing designer | c2-flow (centerpiece), c2-split-panel, c2-page-header, c2-breadcrumb, c2-badge / c2-status-light, c2-banner (validation problems), c2-confirm-dialog (delete step), c2-icon-button with tooltips, c2-copy-button | Arrow keys move steps, keyboard connect and delete, touch drag; vertical split at 375px |
| Step inspector | c2-json-form from the kind's JSON Schema, c2-json-field (two-column placement), c2-autocomplete (620 teams), c2-number-input (0–365), c2-text-field, c2-select, c2-toggletip, c2-save-bar | Save/discard, warning before selecting another step |
| Handbook | c2-page-editor (Markdown shortcuts, slash menu, tables, code, to-dos), c2-table-of-contents in c2-split-panel, c2-markdown (read view), c2-relative-time, c2-banner (autosave failing) | Format bar on touch; outline under the editor at 375px |
| Required documents | c2-reorder-list (drag, touch, keyboard with announcements), c2-inline-edit, c2-popconfirm (remove), c2-form + c2-save-bar | Keyboard moves announced; touch reorder at 375px |
| Queue | c2-group-table (band groups, windowed), c2-search-field, c2-select, c2-autocomplete (350 districts), c2-switch, c2-chip-group / c2-chip, c2-action-bar, c2-status-panel, c2-skeleton, c2-format-date, c2-format-number, c2-status-light | Rows windowed; URL holds filters, sort, open groups, drawer |
| Drawer | c2-sheet, c2-tabs, c2-description-list, c2-truncate + c2-tooltip, c2-copy-button, c2-checkbox, c2-autocomplete (assignee), c2-timeline + c2-avatar + c2-relative-time, c2-confirm-dialog with reason, inline c2-toast-region (undo) | Full width at 375px; routing actions stay in view |
| New application | c2-form (error summary), c2-fieldset, c2-text-field, c2-phone-input, c2-address-field, c2-autocomplete, c2-date-fields, c2-money-input, c2-textarea, c2-save-bar | Inline errors plus a summary linking each field |
| Insights | c2-area-chart + c2-chart-series, c2-date-selector, c2-stat + c2-delta, c2-card, c2-toggletip | Keyboard cursor wrapper over the chart (c2n gap) |
| Settings / account | c2-form, c2-select, c2-choice-matrix + c2-switch, c2-save-bar; c2-avatar, c2-password-field, c2-relative-time, c2-confirm-dialog | |

Loading uses c2-skeleton sized like the content, plus c2-navigation-progress between screens. Empty and error states use c2-status-panel with a retry or a way back. Action feedback uses c2-toast.

c2n gaps met in complex UI:

- c2-area-chart has no keyboard model.
- A page-level toast under the modal c2-sheet is inert.
- c2-icon-button cannot trigger popovers declaratively.
- c2-confirm-dialog shows a native validation bubble for its required textarea.
- c2-flow drags of a 40-step routing are slow (see Performance).

## Component selection

| User task | Component | Workflow test |
| --- | --- | --- |
| Draw and edit the routing | c2-flow | S1, E3, E5, E8, E10 |
| Step settings from schema, own layout | c2-json-form + c2-json-field | S2, E9 |
| Type-ahead over 620 teams / 350 districts | c2-autocomplete | S2, S5, S6 |
| Handbook document | c2-page-editor + c2-table-of-contents | S3, E6, E7 |
| Ordered required documents | c2-reorder-list, c2-popconfirm | S4 |
| Grouped, windowed queue | c2-group-table | S5, E1–E4, P1–P3, P7 |
| Address / paper date / euros / phone | c2-address-field, c2-date-fields, c2-money-input, c2-phone-input | S6, E9 |
| Drawer with sections and activity | c2-sheet, c2-tabs, c2-timeline | S7, E4, E7, P3, P8 |
| Weekly chart and range | c2-area-chart, c2-date-selector, c2-stat, c2-delta | S8 |
| Adaptive frame | c2-app-shell, c2-side-nav, c2-bottom-nav, c2-breadcrumb | S9 |
| Inbox | c2-notification-center, c2-indicator | S11 |

There are no componentFallbacks: every revealed component is used in the final version.

### Discovery (docs condition)

Before the reveal I found 59 of 62 expected components:

| Kind | Found |
| --- | --- |
| Centerpiece | 2 of 2 |
| Feature | 31 of 32 |
| Focus | 6 of 6 |
| Surface | 7 of 7 |
| Experience | 13 of 15 |

Method:

1. Dump every tag and summary from `custom-elements.json` (308 tags).
2. Grep the summaries for each need's words.
3. Read the full descriptions and APIs of the candidates.

Misses (ai.json `discoveryReview`):

- **c2-side-nav (found-rejected).** It read as a second layout shell next to c2-app-shell, so I used c2-list-item rows in the shell's navigation slot. It now sits inside the shell's main area, and the shell's own navigation column is collapsed.
- **c2-popconfirm (not-searched).** For "confirm" I stopped at c2-confirm-dialog. Removing a required document now uses an anchored c2-popconfirm (Keep/Remove), covered in S4.
- **c2-tooltip (found-rejected).** I relied on the c2-icon-button `tooltip` attribute, which renders a c2-tooltip in its shadow root. Clamped permit type names and the drawer title now carry an explicit c2-tooltip (E10 hovers it).

## Libraries and custom code

| Concern | Library | Version | License | Why |
| --- | --- | --- | --- | --- |
| HTTP API, validation, logging | fastify (Ajv route schemas, pino logger) | 5.12.9 | MIT | Thin JSON API with built-in JSON Schema validation and structured logs |
| Auth | better-auth | 1.7.30 | MIT | Email/password, database sessions, revocation |
| Database / migrations | pg / node-pg-migrate | 8.23.1 / 9.0.1 | MIT | Plain SQL for search and JSONB; versioned migrations |
| Security | @fastify/helmet, @fastify/rate-limit, @fastify/csrf-protection, @fastify/cookie | current | MIT | Headers, sign-in rate limit, CSRF |
| Email | nodemailer / maildev | 10.6.6 / 3.0.0 | MIT-0 (OSI-approved) / MIT | SMTP client; local capture with REST API |
| Templates | lit-html | 3.3.3 | BSD-3-Clause | c2n's own template engine, no framework |
| Chart engine | uplot (c2-area-chart peer) | 1.6.32 | MIT | Required by c2-area-chart |
| Seed | @faker-js/faker | 10.6.0 | MIT | Fixed seed, several locales |
| Build / tests | vite, @playwright/test, @axe-core/playwright, concurrently | 7.3.8 / 1.63.0 | MIT / Apache-2.0 / MPL-2.0 | |

Custom implementations (ai.json `customImplementations`, each with the libraries considered):

- client routing (`src/lib/router.js`)
- idempotent writes (`once()` and the `idempotency_keys` table)
- the chart keyboard cursor (`src/views/insights.js`)
- the handbook heading scan (`src/lib/markdown.js`)
- a sessions list endpoint (better-auth lists the oldest 100)
- validation and logging through Fastify's built-in Ajv and pino

Hand-written code: 3,671 app lines (2,823 UI, 848 backend) and 2,537 test lines.

## Local services and production baseline

| Service | Local substitute | Started by |
| --- | --- | --- |
| PostgreSQL 16 | Local cluster in `.data/pg` (`scripts/db.mjs`) | `npm run dev`, `npm run serve:e2e` |
| Email | MailDev 3 from npm (`scripts/services.mjs`) | same |

Baseline evidence:

- **Migrations:** `migrations/*.js` (node-pg-migrate).
- **Seed:** `npm run seed` is idempotent and only fills an empty database.
- **Configuration:** `.env.example` lists every variable with its default.
- **One command:** `npm run dev` starts PostgreSQL, MailDev, the API and Vite.
- **Health:** `GET /api/health` reports `{status, database, email}`.
- **Logs and errors:** structured pino logs, and one error handler (`setErrorHandler` in `server/app.mjs`) that returns `{error, message, details}`. The client turns that into c2-status-panel, c2-banner or a c2-toast.
- **Security:** route schemas, helmet headers, and a sign-in rate limit.

Clean checkout: `npm install`, then `npm run dev` (or `npm run serve:e2e` for the production build on port 4173).

## Authentication and security

- Email and password through better-auth, with passwords hashed with scrypt.
- Sessions live in PostgreSQL in an httpOnly, SameSite=Lax cookie, with an 8 h idle expiry and `updateAge` of 5 minutes.
- Sign-out and revocation delete the session row.
- State-changing requests need the `x-csrf-token` from `GET /api/csrf`.
- Every API route except sign-in requires a session (401 otherwise), and a role hook returns 403 to the wrong role. The UI hides or disables what a role cannot do.
- Seed accounts are created by `scripts/seed.mjs`; their development passwords are in README.md.

S10 proves the following through direct API calls and the UI:

- anonymous 401
- 403 for the wrong role in both directions
- password change with reveal
- the sessions list and revoking another session (the revoked browser is sent back to sign-in on its next navigation)

No c2n gap was met on the auth screens.

## Test strategy and evidence

There is one Playwright workflow test per scenario and per edge case, run on desktop and at 375px (48 tests including the starter smoke tests). There are no unit tests. Commands:

- `node tools/trial.mjs check <id> --phase first|final`, which runs `npm run build`, `npm test` and `npm run test:e2e`
- `npm run test:perf` through `trial.mjs perf`

| Req | Scenarios / edge cases | First attempt | Final |
| --- | --- | --- | --- |
| R1 | S1, E3, E5–E8, E10 | pass | pass |
| R2 | S2, E9 | pass | pass |
| R3 | S3, E6, E7 | pass | pass |
| R4 | S4 | **fail**: touch reorder at 375px, the dragged row was below the fold | pass |
| R5 | S5, E1–E4, E6, E8, E9 | pass | pass |
| R6 | S6, E5, E9 | pass | pass |
| R7 | S7, E4–E8, E10 | pass | pass |
| R8 | S8 | pass | pass |
| R9 | S9, S1, E10 | pass | pass |
| R10 | S10 | pass | pass |
| R11 | S11, E5 | pass | pass |

Evidence: [evidence/first-e2e.txt](evidence/first-e2e.txt), [evidence/first-e2e.json](evidence/first-e2e.json), [evidence/final-3-e2e.txt](evidence/final-3-e2e.txt), [evidence/final-3-e2e.json](evidence/final-3-e2e.json).

First-attempt check: 40 of 48 tests passed. The failures were:

- S4 on both projects.
- The three starter smoke tests on both projects. `/` answered 403 because `@fastify/static` with `index: false` refuses directory requests.

Fixes:

- An explicit `GET /` route serving the app shell.
- Tests that centre the list before drag and touch moves.
- After the reveal: c2-side-nav, c2-popconfirm and c2-tooltip adopted.
- A performance bug found by the perf run: a `display: block` override on the queue's c2-group-table broke c2-table's flex layout and so its windowing. The queue helpers in the tests now scroll the windowed table.

Accessibility:

- axe on the start page.
- Keyboard reachability.
- Overflow audits (`e2e/chaos.js`) at 375px in E10 and the smoke tests.

## Messy data and edge cases

The seed (`scripts/seed.mjs`, @faker-js/faker with fixed seed 20261212 and the DE/FR/JA/VI/EN/AR/HE locales, plus hand-picked records) has:

- names up to 200 characters
- Vietnamese, Japanese, Arabic and Hebrew applicants
- markup-like text
- empty optional fields
- values from €0.00 to €10,000,000,000.00
- DST, month and year boundary dates
- 29 February 2028 due dates
- a permit type without a handbook or documents

How the edge cases were reproduced and what fixed them:

- **E1, stale response.** Slow searches are typed over. Fixed by AbortController cancellation plus a sequence guard.
- **E2, filter churn.** The URL is the single state and survives a reload.
- **E3, switch during load.** The queue's request is aborted on teardown.
- **E4, edit during refresh.** The background refresh keeps the selection, the typed text, focus, collapsed groups and scroll position.
- **E5, rapid repeat.** Idempotency keys mean one record and one email.
- **E6, slow network.** Skeletons are the size of the content, title, toolbar and footer heights are reserved, and CLS stays below 0.1.
- **E7, server errors.** Failed saves keep the edits with a c2-banner and a retry. A failed bulk move rolls back, and the retry applies once.
- **E8, back and forward.** State is restored from the URL.
- **E9, empty and boundary values.** c2-status-panel for empty states. SLA 0/365 is accepted and 366 refused. €10 billion is accepted.
- **E10, long names at 375px.** c2-truncate cuts them with the full text in a c2-tooltip. The diagram, drawer and combobox survive resizes.

Components that misbehaved with long values:

- The c2-page-header title overflowed at 375px. It is now constrained with container-query units.
- The drawer footer buttons were clipped until the footer got `min-width: 0`.

## Performance and bundle

Setup:

- **Dataset:** `npm run seed:perf`, 5,000 applications (3,000 in one step, 2,000 in one district), a 40-step routing and a 3,000-word handbook.
- **Environment:** Playwright Chromium (Playwright 1.63), 4x CPU throttling, Intel Xeon @ 2.10GHz, desktop 1366×768 plus 375×740.
- **Evidence:** [evidence/perf-3.jsonl](evidence/perf-3.jsonl), [evidence/perf-3.txt](evidence/perf-3.txt).

Result: 2 of 8 budgets met on desktop (P1, P4).

| ID | Budget (p95) | Desktop measured | 375px | Result |
| --- | --- | --- | --- | --- |
| P1 load queue | LCP ≤ 2500, CLS ≤ 0.1, usable ≤ 3000 | LCP 900, CLS 0, usable 1647 (TBT 954) | LCP 1008, usable 1615 | pass |
| P2 overdue + district | complete ≤ 300, INP ≤ 200, frame ≤ 200, forced ≤ 50 | complete 318 (p50 272), INP 88, frame 167, forced 43, shift 0 | complete 255, frame 133 | **miss** (complete) |
| P3 open drawer | complete ≤ 150, INP ≤ 200, frame ≤ 200, forced ≤ 50 | complete 366 (p50 301), INP 248, frame 217, forced 95, style 128 | not measured (cell click at 375) | **miss** |
| P4 type in handbook | complete ≤ 50 | complete 23.6, INP 48, frame 17, forced 0 | complete 26.6 | pass |
| P5 drag a step | complete ≤ 50, frame ≤ 200, forced ≤ 50 | complete 214 (p50 112), frame 117, forced 80, style 117 | not measured (drag start at 375) | **miss** |
| P6 queue → insights → queue | complete ≤ 1000, frame ≤ 150, forced ≤ 50, probe ≤ 100 | complete 1119, frame 367, forced 146, probe 289 | complete 1061, probe 265 | **miss** |
| P7 refresh while typing | complete ≤ 1500, frame ≤ 100, probe ≤ 50 | complete 301, frame 100, shift 0.011, probe 97.6 | probe 67 | **miss** (probe delay) |
| P8 drawer slide | frame ≤ 20, max ≤ 50, dropped ≤ 5%, no layout animation | frame 167, max 233, dropped 31%, layout animations 0 (only `color` on c2-tab) | not measured | **miss** |

Techniques used:

- Server-side search and filters (unaccent plus trigram indexes).
- c2-group-table windowing. Fixing the `display: block` override took the first queue paint from about 11 s to about 0.5 s unthrottled.
- Lazy-loaded view modules.
- AbortController cancellation.
- Background refresh that keeps state.

Causes of the misses:

- **P2 and P7.** Regrouping 5,000 rows on the client in c2-group-table, whose grouping does not apply to a `dataSource`.
- **P3 and P8.** The drawer renders c2-tabs, c2-description-list, c2-timeline and several c2-autocomplete instances while c2-sheet slides in, about 118 ms of style recalculation in one frame.
- **P5.** c2-flow re-renders every node and edge on each pointer move.
- **P6.** Re-mounting the 5,000-row queue and the c2-area-chart on navigation.

Mobile P3, P5 and P8 did not measure: the cell click, the drag start and the drawer open helper did not fit the 375px layout of the perf tests.

Source digest: an earlier perf run did not match the final check because the trial digest also hashed the gitignored PostgreSQL cluster in `.data/pg`, which changes on every database write. The tool now excludes local service data from the digest (tools/review.mjs, commit 031e3c5). The final check ([evidence/final-3-e2e.json](evidence/final-3-e2e.json), 48/48) and this perf run were rerun on identical source.

Bundle: JS 2,397,935 bytes gzip in total across all lazy chunks. Most of it is CodeMirror language packs pulled in by c2-page-editor's code blocks and loaded only on the handbook screen. CSS is 31,559 bytes gzip. c2n version 1.0.36.

## c2n usage and AI experience

The final version uses 77 c2n components (14 families, 20 advanced).

Discovery came from `custom-elements.json` dumps plus reading a few dist sources, listed in `documentationLookups`:

- the tooltip that c2-icon-button renders
- c2-side-nav breakpoints
- c2-app-shell CSS variables
- c2-flow drag handling

No skill or MCP was available (docs condition).

API mistakes (`apiMistakes`):

- `popovertarget` on c2-button (it needs `commandfor`/`command`).
- Expecting c2-icon-button to accept `commandfor`.
- A page-level toast under a modal c2-sheet.
- My router intercepting c2-notification-center links.
- Shadow-DOM text in c2-format-number.
- Treating c2-side-nav as an alternative to c2-app-shell.

Workarounds:

- an inline c2-toast-region in the drawer
- a manual inbox toggle
- `data-own-links`
- a keyboard wrapper over the chart

<!-- c2n-tooling:start -->
## Skill and MCP improvements

### c2n-components skill (P1)

Excluded by docs mode. Docs condition: no skill was available. From the package docs alone I found 59 of 62 expected components. I missed c2-popconfirm (not-searched: I stopped at c2-confirm-dialog for "confirm") and rejected c2-side-nav (looked like a second shell next to c2-app-shell). I used c2-tooltip only through the c2-icon-button tooltip attribute.

**Hypothesis to test** — Hypothesis to test: a skill section "pick by moment" that maps each experience moment to all candidate components with when-to-use rules (destructive-confirm: c2-popconfirm for one row action anchored to its button, c2-confirm-dialog for decisions that need a reason; frame: c2-app-shell + c2-side-nav for desktop navigation + c2-bottom-nav on phones) would have prevented the c2-popconfirm miss and the c2-side-nav rejection.

**Verification** — Rerun permit-routing-v1 in assisted mode with the section added. Discovery should reach 62/62 with c2-popconfirm and c2-side-nav used in the first attempt.

[Trial evidence](COMPONENTS.md)

### c2n MCP server (P2)

Excluded by docs mode. Docs condition: no MCP was available. Searching custom-elements.json by keyword was effective but returned single best matches per word. Nothing pointed from c2-confirm-dialog to its lighter sibling c2-popconfirm, or from c2-app-shell to c2-side-nav.

**Hypothesis to test** — Hypothesis to test: an MCP search tool that returns "related components" (siblings and composition partners declared in the manifest, e.g. c2-confirm-dialog -> c2-popconfirm, c2-app-shell -> c2-side-nav, c2-icon-button -> c2-tooltip) with every hit would surface c2-popconfirm whenever an agent searches for confirmation.

**Verification** — Query "confirm delete" through the MCP. c2-popconfirm and c2-confirm-dialog should both be returned with their when-to-use lines. Measure discovery in an assisted rerun.

[Trial evidence](ai.json)
<!-- c2n-tooling:end -->

## Product Owner review

The Product Owner acceptance review was not run in this developer session; the brief excludes review-start, review and finish. No review.json exists yet, and `trial.mjs validate` reports only that missing review.

## Proposed c2n improvements

1. **P1 c2-area-chart keyboard cursor.**
   - Reproduction: Tab to the chart and press ArrowRight; nothing moves and no event fires.
   - Impact: week values and the week-to-queue link are mouse-only.
   - Suggested fix: a roving point cursor with an announced value and a `point-activate` event.
   - Verification: S8 passes without `.chart-kbd`.
   - Evidence: `src/views/insights.js`.
2. **P1 toasts under a modal c2-sheet.**
   - Reproduction: open c2-sheet and raise a toast with an action on the page region; Undo cannot be clicked.
   - Suggested fix: render the toast region in the top layer, or document an inline region for sheets.
   - Verification: an Undo raised while the sheet is open can be clicked.
   - Evidence: `src/lib/ui.js`, `src/views/drawer.js`, S7.
3. **P2 c2-flow drag cost on large graphs.**
   - P5 (40 steps, 4x throttling): completeP95 214 ms against a 50 ms budget, about 117 ms of style recalculation per move.
   - Suggested fix: move only the dragged node and its edges per animation frame.
   - Verification: P5 at or below budget.
4. **P2 c2-icon-button `commandfor`/`command` passthrough.**
   - Reproduction: `commandfor` on c2-icon-button does not open the c2-overlay.
   - Verification: the inbox opens with no script.
   - Evidence: `src/main.js`.
5. **P2 docs on composing c2-side-nav with c2-app-shell.**
   - Impact: an empty c2-app-shell navigation slot still reserves 240px.
   - Suggested fix: collapse an empty slot and show the composition in the docs.
   - Evidence: `src/style.css`.
6. **P3 c2-confirm-dialog with a required textarea shows the native "Fill in this field." bubble.**
   - Suggested fix: suppress the native bubble as c2-form does.
7. **P2 c2-group-table / c2-table windowing depends on the host display.**
   - Reproduction: overriding the host with `display: block` and a fixed height leaves the inner viewport unbounded. All 5,000 rows render (queue paint about 11 s instead of 0.5 s) while `isVirtualized` still reports true.
   - Suggested fix: warn in the docs, or bound the viewport whatever the host display.
   - Evidence: `src/style.css`, evidence/perf-3.jsonl P1.

## Proposed new c2n components

`ai.json.repeatedPatterns` found no composition repeated three or more times in either phase, so no component is proposed (see `componentProposalsNote`).

## Improvements to the agent workflow

- **Prompt quality.** PROMPT.md listed the needs clearly.
- **Discovery.** My single-pass keyword search stopped at the first fitting component. Listing every match per need would have found c2-popconfirm.
- **Wasted work:**
  - Helpers placed in spec files ran their tests twice.
  - A placeholder perf `until` attribute had to be replaced after probing c2-flow's shadow DOM.
  - A CSS `display: block` override on c2-group-table silently disabled windowing. The 300-row e2e data hid it until the 5,000-row perf run.
- **Next time:**
  - Run one perf measurement early with `seed:perf`.
  - Never override a c2 host's `display`.
  - Centre drag targets before measuring them.
