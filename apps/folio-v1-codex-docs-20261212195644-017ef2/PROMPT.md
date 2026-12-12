# Frozen developer prompt: Folio · Exhibition planner

Original request: Checkout web-components-demo-app repos then start skill benchmark for complex level for sveltkit, postgrest and have authentication

Build an independent complex application that uses @c2n/components. Keep this product specification fixed for the trial. Explain architecture decisions in the report.

## Product

Domain: Museum collections

Museum teams need to find objects across a large multilingual collection, assemble a room sequence and approve exhibitions together.

## Architecture

SvelteKit authenticates each request and enforces roles before calling a private local PostgREST instance for all collection and show reads and writes. PostgreSQL transactions protect concurrent edits. Better Auth stores sessions in a separate schema outside PostgREST. Mailpit captures account mail locally.

## User experience focus

This benchmark is about complex UI and user experience: 10 of 13 requirements are UI-focused. Build every screen and pattern below with c2n components wherever c2n offers them, and make each one complete: keyboard and touch operation, focus management, loading, empty and error states, responsive layout down to 375px, and clear feedback for every action.

Screens:
- **account**: Sign in, accept invites and reset passwords
- **catalog**: Find and select objects
- **detail**: Inspect full metadata and provenance
- **studio**: Create and arrange draft shows
- **review**: Review pending exhibitions
- **overview**: Compare collection and show counts

UI patterns:
- **data-grid** (R4)
- **combobox-typeahead** (R4)
- **dialog-drawer** (R5)
- **master-detail** (R5)
- **multi-step-wizard** (R6)
- **complex-form** (R6)
- **bulk-actions** (R7)
- **optimistic-undo** (R7)
- **toasts-notifications** (R7)
- **drag-and-drop** (R8)
- **virtualized-list** (R8)
- **dashboard-charts** (R9)
- **command-palette** (R10)
- **keyboard-shortcuts** (R10)
- **loading-empty-error-states** (R11)
- **responsive-navigation** (R11)
- **real-time-updates** (R12)
- **inline-editing** (R13)

## Technical stack

- frontend: **sveltekit** (pinned by the user — mandatory). Requested framework for the interactive catalog.
- database: **postgresql** (pinned by the user — mandatory). Requested transactional store for objects and versioned exhibitions.
- api: **postgrest** (pinned by the user — mandatory). Requested local REST interface to PostgreSQL domain tables.
- backend: **sveltekit-server** (chosen by the Product Owner). Same-origin routes enforce permissions and keep PostgREST credentials server-side.
- auth: **better-auth** (chosen by the Product Owner). Server-side sessions and password reset with a PostgreSQL adapter.

User-pinned and rotation-assigned layers are fixed. You may replace a Product Owner choice only with a documented reason in REPORT.md. You may add any other dependency (ORM, validation, email, styling, test tools) that serves the requirements; the runner records every dependency it finds, and REPORT.md must say why each significant one was chosen.

## App contract

The app root `package.json` is the only entry point the runner uses. It must provide `build`, `test` and, when browser or accessibility tests are required, `test:e2e` and `serve:e2e` (serve the whole app, backend included, at http://127.0.0.1:4173). Scaffold a framework with its official generator, preferably into `web/` (and a separate backend into `api/`), and wire the root scripts to it. Scripts must start any database or service they need without manual steps, using a `DATABASE_URL` that defaults to a disposable local instance. Pin `@c2n/components` to the exact recorded version in the package that renders the UI.

## Supporting services

- email: Invitation and password reset messages Local: **mailpit** (process). Exercised by R3.

## Authentication and real-app expectations

This is a real application, not a UI mock: a server, a server-side database and server-enforced authentication.

Sign-in methods: email-password. Session: HTTP-only SameSite=Lax cookie, database sessions expire after eight hours and are revoked on logout or password reset..

Seed accounts (document their development passwords in README.md, read real secrets from environment variables, never commit production secrets):
- viewer: viewer@example.test
- curator: curator@example.test
- director: director@example.test

- Hash passwords with a current algorithm (argon2id, scrypt or bcrypt) and protect session cookies (httpOnly, SameSite, Secure outside localhost) and state-changing requests against CSRF.
- Enforce authentication and every role rule on the server; hiding a control in the UI is not enough.
- Integration tests must call the API directly and prove that an anonymous request is refused (401 or redirect to sign-in) and that a signed-in user without the role is refused (403).
- Browser tests sign in through the real sign-in UI built with c2n components.
- Validate input on the server as well as the client, and show loading, empty and error states.

## Full stack, run locally

Build a real application: complex UI on a thin but real backend. The only limit: the whole app, its services and its tests run on one machine without internet services after dependencies and images are installed.

Spend about 80% of the effort on a complex, polished UI and user experience and about 20% on the backend. Keep the backend thin: framework server routes or a small API, an ORM, an auth library and the libraries in the policy below; add no server feature the requirements do not need.

Every app includes this production baseline:
- Database schema created and changed through versioned migrations, not ad-hoc DDL at startup
- A seed script (npm run seed) that creates the case's seed accounts and records idempotently
- Configuration from environment variables, with every variable and its local default in .env.example
- One command (npm run dev) starts every service and the app; docker-compose.yml (or compose.yaml) for containerized services
- A health endpoint reporting database and service connectivity
- Structured server logs and one error-handling path that turns server errors into user-facing c2n error states
- Server-side input validation, security headers and rate limiting on sign-in
- README.md with prerequisites, setup, run, seed, test and reset instructions
- Common infrastructure (validation, migrations, logging, rate limiting, security headers, CSRF and every service client) uses maintained open-source libraries or framework features; any hand-written replacement is justified in ai.json.customImplementations

## Use open-source libraries

Prefer maintained open-source libraries over hand-written infrastructure. Write custom code only for domain logic, glue between libraries, and c2n gaps; justify any other custom implementation in ai.json.customImplementations with the libraries considered.

- Use c2n components for UI. When c2n lacks something, record the gap, then prefer an open-source library that works with web components over writing your own.
- Choose maintained libraries with an OSI-approved license, recent releases and wide use; check the package before adding it.
- For every custom implementation of common infrastructure, add `{ concern, reason, files, librariesConsidered }` to ai.json.customImplementations. `trial.mjs validate` fails when a required concern has neither a library, a framework feature nor such an entry.

## Users and scale

Roles: viewer, curator, director. Expected users: 60. Concurrent users: 12. Seed records: 100000. Expected growth per month: 350.

## Constraints

- Use @c2n/components for visible UI controls
- Exercise all actions with keyboard and touch at desktop and 375px. Use local services only.

## Requirements

- R1 (must, backend): Require server authentication for every collection route and restore the requested URL after login.
- R2 (must, backend): Apply the role matrix in the UI and server. Restrict PostgREST to authorized server traffic.
- R3 (must, backend): Directors invite viewers. Provide expiring single-use invitation and reset links, with session revocation.
- R4 (must, ui): Provide a paged object grid with accent-insensitive search, lender filtering, stable value sort, count and URL state.
- R5 (must, ui): Open a linked object drawer with full titles, currency and paged provenance.
- R6 (must, ui): Curators create drafts by entering title, dates and notes, choosing rooms, then reviewing. Require a 1–100 character trimmed title, end after start and at least one room.
- R7 (must, ui): Add selected objects to a draft room in bulk with immediate feedback and ten-second undo. Each object appears once per show.
- R8 (must, ui): Arrange an exhibition in a virtualized room list with drag and explicit move buttons.
- R9 (must, ui): Show draft, submitted and approved counts with accessible labels and drilldown.
- R10 (must, ui): Offer role-aware commands and accession lookup from every private screen.
- R11 (must, ui): Keep navigation and retries usable at 375px with stable loading placeholders, empty result guidance and visible focus.
- R12 (must, ui): Refresh active drafts every ten seconds and flag version conflicts without discarding local notes.
- R13 (must, ui): Edit draft labels inline and submit only nonempty shows. Directors can return submissions with a required reason.

## Acceptance scenarios

### S1 — R1
1. Visit a private object anonymously and request its API.
2. Try a wrong password, toggle password visibility, then sign in as viewer.
3. Log out and replay the old session.
Expected: Anonymous and revoked sessions receive 401. Invalid login shows a clear error. Valid login restores the object and logout clears private content.

### S2 — R2
1. Try draft creation as viewer and approval as curator through UI and API.
2. Request objects directly from PostgREST anonymously.
3. Approve a submission as director and reload.
Expected: Forbidden controls are absent and application writes return 403. No anonymous domain rows are accessible. Approval persists and locks the show.

### S3 — R3
1. Invite a new viewer as director and inspect Mailpit API.
2. Accept the link, set a password, sign in, request a reset and follow the second email.
3. Reuse each link and retry the old session, then sign in with the new password.
Expected: Both emails arrive. Replays fail, the old session receives 401 and the new password restores viewer access only.

### S4 — R4
1. As curator search cafe and inspect both Café records.
2. Pick a lender by ID via keyboard, sort by value, reload and clear search.
Expected: Matching rows and count reflect all filters, ties sort by accession, reload restores state and clearing keeps lender and order.

### S5 — R5
1. Open a long Arabic title with no maker from the grid.
2. Read its full title, page through events and close with Escape.
Expected: Text direction is correct, missing maker uses a dash, UTC events stay ordered, and focus returns to the row.

### S6 — R6
1. Enter reverse dates and a blank title then follow error links.
2. Correct the fields, choose two rooms, review, go back and change notes.
3. Finish and reload.
Expected: Invalid steps stay open with focused errors. Prior input survives navigation and one draft appears with the revised notes.

### S7 — R7
1. Select three unassigned objects and add to Tide, Gallery A.
2. Undo and reload.
3. Repeat the addition twice.
Expected: Count immediately rises from four to seven. Undo restores four after reload. Repeating leaves seven unique entries.

### S8 — R8
1. As curator drag the last object in Tide to first.
2. Move it down with the keyboard and reload.
3. Scroll through a 500-object seeded draft.
Expected: Order persists with the moved item second. All 500 objects are reachable with fewer than 100 mounted rows.

### S9 — R9
1. Read the overview as viewer.
2. Activate Submitted via keyboard and return with Back.
Expected: The filtered show list matches the chart count and Back restores the overview.

### S10 — R10
1. As viewer open the palette with Ctrl+K, search Create and dismiss.
2. Reopen from touch navigation and choose F-000001.
Expected: No create command appears, dismissal restores focus and the selected object opens.

### S11 — R11
1. Use phone navigation to open the catalog under delay.
2. Search for a nonexistent title, clear filters and fail the next page request.
3. Retry and audit with axe.
Expected: Skeletons reserve space. Empty results offer clear filters. Retry restores rows without horizontal page scroll or serious or critical axe violations.

### S12 — R12
1. Open Tide in two curator sessions and type notes in one.
2. Save different notes in the other, wait for refresh and try saving the first.
3. Compare versions and explicitly accept the server copy.
Expected: Within 15 seconds an update indicator appears. Unsaved text remains available, stale writes fail with 409 and accepting remote notes resolves the conflict.

### S13 — R13
1. As curator edit a label and submit Tide.
2. As director try returning with no reason, then enter Lighting review and return.
3. Reopen as curator.
Expected: Label persists, submitted shows are read-only, empty reasons fail and the returned draft is editable with its reason visible.

## Realistic data and edge cases

Real users bring messy data and impatient, unpredictable behaviour. Seed data must vary the way production data does, and every screen must stay correct and usable while the user keeps changing their mind: typing over in-flight searches, switching views before data arrives, double-clicking, going back.

### Data the seed must contain

Generate seed and seed:perf data with an open-source generator such as @faker-js/faker (several locales) or Python Faker from a fixed random seed, so every run gets the same data, then add hand-picked edge records for each declared trait. Spread the traits across the whole dataset, not on one demo row; at least 5% of records carry one or more traits, and the first page of every list shows some.

- **long-text** in this app: 180-character titles and unbroken 60-letter identifiers in grid and drawer.
  General rule: Names, titles and option labels of 80-200 characters, and single words over 40 characters without spaces, shown in grid cells, select and combobox options, chips, breadcrumbs, dialog titles and toasts. Expected: truncation with ellipsis and the full text reachable (tooltip, title, accessible name or detail view), never overlapping or widening the layout.
- **unicode** in this app: Vietnamese, accented French, CJK, emoji and combining marks in title search.
  General rule: Accented Latin, Vietnamese, CJK, emoji (including multi-code-point sequences) and combining characters. Expected: renders, sorts and searches correctly (case- and accent-insensitive search where the user would expect it).
- **rtl** in this app: Arabic and Hebrew titles alongside accession numbers in grid.
  General rule: Arabic or Hebrew values mixed with left-to-right text. Expected: values display in the right direction without breaking the surrounding layout.
- **missing-optional** in this app: Null makers and dates on object details.
  General rule: Every optional field is empty, null or missing on some records. Expected: a clear placeholder, no 'undefined', 'null', 'NaN' or 'Invalid Date'.
- **markup-like** in this app: USD insurance values from zero to billions in grid and summary.
  General rule: Text containing <script>, HTML entities, quotes, backslashes, newlines and leading or trailing spaces. Expected: shown as literal text (no injection), multi-line text preserved where relevant, input trimmed only where the product says so.
- **extreme-numbers** in this app: 600 lenders in catalog filter.
  General rule: Zero, negative, very large (billions) and many-decimal values, and currencies with 0 or 3 decimals. Expected: formatted for the locale, aligned, never overflowing the cell.
- **large-option-lists** in this app: Lender names differing by spacing or accent alongside distinct IDs in picker.
  General rule: Selects, comboboxes and filters with 500+ options, some near-identical. Expected: searchable, keyboard-operable, fast to open, long labels readable.
- **near-duplicates** in this app: Zero to 150 provenance events in object drawer.
  General rule: Values differing only by case, accents, whitespace or a trailing number. Expected: distinguishable in lists and pickers; uniqueness rules apply as the product defines them.
- **many-related** in this app: Event dates around DST and midnight in UTC history.
  General rule: Some records have 0 related items and some have 100+ (comments, attachments, tags, history). Expected: lists of related items paginate or virtualize; tag lists wrap or collapse with a count.
- **date-edges** in this app: Literal HTML, entities and quotes in object titles and multiline notes.
  General rule: Dates at midnight, month and year boundaries, DST changes, far past and far future, and identical timestamps. Expected: correct grouping and sorting, stable order for ties, the user's timezone shown consistently.

### Edge cases

Each edge case is a journey like an acceptance scenario: write one Playwright workflow test titled with its ID (for example `E2 typing over in-flight searches`). Reproduce it deterministically with `e2e/chaos.js`: `outOfOrder` and `delayResponses` for slow and racing responses, `failResponses` for errors and timeouts, `holdResponses` to switch views while a request is pending, `countRequests` for double submits, `watchErrors` to fail on console errors and unhandled rejections, and `auditOverflow` to find text that overflows or is clipped without a way to read it. The usual fixes are libraries or platform features, not hand-written frameworks: AbortController or the data library's cancellation (TanStack Query, SWR, the framework's loaders), URL state for filters, optimistic updates with rollback.

#### E1 — stale-response (R4)
1. Sign in as curator.
2. Delay cafe results.
3. Type cafe then cafe bleu and release in reverse.
Expected: only the latest query's results show, the count matches, no flicker of older results, earlier requests cancelled or ignored.

#### E2 — filter-churn (R4)
1. Sign in as curator.
2. Change lender and sort rapidly.
3. Page then clear lender.
Expected: results, counts, URL state and selection stay consistent with the final combination.

#### E3 — switch-during-load (R9)
1. Sign in as curator.
2. Hold catalog response.
3. Visit overview then return and release.
Expected: no stale data shown in the new view, no console errors, no duplicate requests left running, the view you return to is correct.

#### E4 — edit-while-refresh (R12)
1. Sign in as curator.
2. Edit Tide notes.
3. Trigger a refresh from another session.
Expected: no lost input, selection, scroll position or focus.

#### E5 — rapid-repeat (R6)
1. Sign in as curator.
2. Complete the show wizard.
3. Double-click Finish and press Enter.
Expected: exactly one write; the control shows progress and prevents repeats.

#### E6 — slow-network (R11)
1. Sign in as curator.
2. Delay grid by three seconds.
3. Open catalog and move focus.
Expected: immediate feedback, skeletons the size of the content, actions disabled or queued, no layout jump when data arrives.

#### E7 — server-error (R6)
1. Sign in as curator.
2. Fail Finish once with 500.
3. Retry the same draft.
Expected: a clear error near the affected area, a retry, user input preserved, nothing left half-applied.

#### E8 — back-forward (R5)
1. Sign in as curator.
2. Filter and sort the catalog and open an object.
3. Go back, forward and reload.
Expected: view, filters, sort, page and open record restored from the URL; no broken state.

#### E9 — empty-and-boundary (R4)
1. Sign in as curator.
2. Search for nonsense.
3. Search F-000001 then clear and visit last page.
Expected: a helpful empty state and correct boundary behaviour.

#### E10 — resize-overflow (R5)
1. Sign in as curator.
2. Open a long title drawer.
3. Resize to 375px then rotate.
Expected: layout adapts, nothing overflows the viewport, open overlays stay positioned and usable.

#### E11 — concurrent-edit (R12)
1. Sign in as curator.
2. Edit Tide from two sessions.
3. Save different notes simultaneously.
Expected: the second save is detected as a conflict and the user can review and resolve it; nothing is silently overwritten.

#### E12 — session-expired (R6)
1. Sign in as curator.
2. Fill a new show title.
3. Revoke session, finish and authenticate again.
Expected: the next action asks to sign in again and the user's input is preserved or restorable.

## Performance: smooth with large data

Users must feel every interaction as instant and smooth with 100,000 records loaded by `npm run seed:perf`. Design for it from the start: server-side or indexed filtering and sorting, pagination or virtualization for long lists and grids, no layout thrash, no long main-thread tasks during input, code splitting for heavy screens. Measure, do not guess.

| ID | Kind | Interaction | Scenarios | Budget (p95, 4x CPU throttling) |
| --- | --- | --- | --- | --- |
| P1 | load | Cold catalog visit until first rows and count appear | S4 | lcpP95Ms ≤ 2500, clsMax ≤ 0.1, usableP95Ms ≤ 3000 |
| P2 | filter | Search cafe until matching rows and count appear | S4 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 300 |
| P3 | sort | Select value descending until highest values show first | S4 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 300 |
| P4 | open | Activate row until drawer title appears | S5 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 150 |
| P5 | input | Type a title character until painted | S6 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 50 |
| P6 | navigate | Activate Submitted until filtered list renders | S9 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 150, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 1000, probeDelayP95Ms ≤ 100 |
| P7 | refresh | Poll Tide until changed notes appear in a clean editor | S12 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 100, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 1500, probeDelayP95Ms ≤ 50 |
| P8 | animation | Measure drawer slide from activation to settled position | S5 | frameP95Ms ≤ 20, maxFrameP95Ms ≤ 50, droppedPct ≤ 5, layoutAnimations ≤ 0 |
| P9 | scroll | Scroll 500-object room for three seconds until release | S8 | frameP95Ms ≤ 20, droppedPct ≤ 5 |
| P10 | bulk | Add three objects until updated count paints | S7 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 300 |
| P11 | open | Press Ctrl+K until command input receives focus | S10 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 150 |
| P12 | input | Type an accession digit until painted | S10 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 50 |

Budgets cover what users feel, not only speed: `maxFrameP95Ms` (the longest frozen frame), `probeDelayP95Ms` (how long a click or keypress waits while data loads), `shiftAfterDoneMax` (content jumping after the result appears), `forcedLayoutP95Ms` (forced synchronous layout), and for animations frame times plus `layoutAnimations` (animated layout properties such as width, height, top or margin; animate transform and opacity instead). Never let data loading block the UI: fetch without freezing input, render large results incrementally or virtualized, keep skeletons the size of the content they replace. Write one measurement per ID in `perf/*.perf.js` with the helpers in `perf/helpers.js` (`measureInteraction`, `measureDuringLoad` for navigate and refresh, `measureAnimation`, `measureScroll`, `measureLoad`), run `npm run seed:perf` and record results with `node tools/trial.mjs perf <trial-id>`. Report a missed budget honestly with its cause and the c2n component involved.

## Testing: workflows, not unit tests

This is a benchmark app, so put test effort into user workflows. Write one Playwright test per acceptance scenario and per edge case above, titled with its ID (for example `S3 reviewer rejects with a reason`), that follows the scenario steps through the real UI against the real backend and database, and checks the expected outcome. Use the `request` fixture inside those tests for API-level checks such as 401 and 403 responses, and axe for accessibility. Every test runs on desktop and at 375px. Do not write unit tests for components, routes or routine code; add one only for intricate pure logic where a workflow test cannot pin the cause, and keep it small. Run workflow tests against the seeded data, with its long, empty, unicode and extreme values, not against tidy fixtures. The runner reads the Playwright JSON report and fails validation when a scenario or edge case has no workflow test.

Test kinds: workflow, integration, accessibility, build, performance. Run independent Playwright journeys using real services at desktop and 375px, check direct API permissions, axe, production build and all default p95 budgets at 4x CPU slowdown.

Run and record first-attempt and final checks separately. Report unmet criteria and evidence honestly.
