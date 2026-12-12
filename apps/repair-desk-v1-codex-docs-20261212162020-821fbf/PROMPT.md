# Frozen developer prompt: Repair Desk

Original request: In web component demo app repos, develop branch, start a medium benchmark with sveltkit, authentication postgres

Build an independent medium application that uses @c2n/components. Keep this product specification fixed for the trial. Explain architecture decisions in the report.

## Product

Domain: Bicycle workshop

Mechanics need to find booked repairs, update estimates and send finished bikes to a lead for pickup clearance from a phone or the shop desk.

## Architecture

One SvelteKit app shares PostgreSQL across repair records and authenticated staff sessions. Bookings arrive as seeded records. The workshop needs no third-party integrations.

## User experience focus

This benchmark is about complex UI and user experience: 6 of 8 requirements are UI-focused. Build every screen and pattern below with c2n components wherever c2n offers them, and make each one complete: keyboard and touch operation, focus management, loading, empty and error states, responsive layout down to 375px, and clear feedback for every action.

Screens:
- **sign-in**: Authenticate staff
- **queue**: Find repairs and monitor progress
- **ticket**: Review, edit or approve in a drawer
- **account**: Verify role and sign out

UI patterns:
- **data-grid** (R1)
- **complex-form** (R3)
- **dialog-drawer** (R2)
- **optimistic-undo** (R4)
- **loading-empty-error-states** (R5)
- **responsive-navigation** (R6)
- **combobox-typeahead** (R3)
- **master-detail** (R2)
- **toasts-notifications** (R4)

## Technical stack

- frontend: **sveltekit** (pinned by the user — mandatory). Requested framework for responsive views.
- database: **postgresql** (pinned by the user — mandatory). Requested shared persistent store.
- backend: **sveltekit-server** (chosen by the Product Owner). Same-origin routes can enforce shop roles and validate tickets.
- auth: **better-auth** (chosen by the Product Owner). Provides password hashing and revocable database sessions for staff.

User-pinned and rotation-assigned layers are fixed. You may replace a Product Owner choice only with a documented reason in REPORT.md. You may add any other dependency (ORM, validation, email, styling, test tools) that serves the requirements; the runner records every dependency it finds, and REPORT.md must say why each significant one was chosen.

## App contract

The app root `package.json` is the only entry point the runner uses. It must provide `build`, `test` and, when browser or accessibility tests are required, `test:e2e` and `serve:e2e` (serve the whole app, backend included, at http://127.0.0.1:4173). Scaffold a framework with its official generator, preferably into `web/` (and a separate backend into `api/`), and wire the root scripts to it. Scripts must start any database or service they need without manual steps, using a `DATABASE_URL` that defaults to a disposable local instance. Pin `@c2n/components` to the exact recorded version in the package that renders the UI.

## Supporting services

- None beyond the stack layers above.

## Authentication and real-app expectations

This is a real application, not a UI mock: a server, a server-side database and server-enforced authentication.

Sign-in methods: email-password. Session: PostgreSQL session with HttpOnly SameSite=Lax cookie, expires after eight hours without renewal, revoked on sign-out.. Seeded staff only, no registration.

Seed accounts (document their development passwords in README.md, read real secrets from environment variables, never commit production secrets):
- mechanic: mechanic@example.test
- lead: lead@example.test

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

Roles: mechanic, lead. Expected users: 12. Concurrent users: 4. Seed records: 240. Expected growth per month: 160.

## Constraints

- Use @c2n/components for visible controls. Test keyboard and touch at desktop and 375px.

## Requirements

- R1 (must, ui): Show ticket ID, customer, status, due date and USD estimate with an estimate column toggle, selected row indicator and 20-row pages. Server search by exact ID or customer substring ignoring case and accents. Combine status filter with due sorting in either direction, breaking ties by ascending ID. Keep count and URL in sync.
- R2 (must, ui): Open the selected repair in an animated modal drawer showing full fields including bike and notes. Keep selection in URL, contain keyboard focus, close with Escape and restore focus and list context.
- R3 (must, ui): Mechanics edit open tickets via an async keyboard-searchable model picker, due date, USD estimate (0 to 9999999.99, at most two decimals), optional notes up to 500 characters and a ready toggle requiring nonblank notes when checked. Link summary errors to invalid fields, retain drafts on failure and prevent duplicate saves.
- R4 (must, ui): Both roles can flag active tickets for attention immediately. Announce the change in a nonblocking toast with Undo available for ten seconds. Persist flags, roll back failures and announce errors.
- R5 (must, ui): Show sized loading placeholders, empty results with clear filters and recoverable errors on data views. Refresh the queue in the background on demand without replacing unsaved edits, scroll, selection or focus.
- R6 (must, ui): Provide keyboard and touch navigation between queue and account showing role and sign-out. Adapt to 375px without horizontal page scroll. Show approval only for leads on ready tickets and show approved repairs as read-only.
- R7 (must, backend): Authenticate seeded staff, reject bad credentials with an accessible error and return 401 for anonymous ticket API access including after sign-out.
- R8 (must, backend): Server permits only mechanics to edit open tickets or mark them ready, only leads to approve ready tickets and both roles to flag open or ready tickets. Reject wrong roles with 403, invalid fields or transitions with 4xx. Persist successful updates and prevent changes after approval.

## Acceptance scenarios

### S1 — R6, R7
1. Probe tickets anonymously and try an incorrect password.
2. Sign in as mechanic and open Account by keyboard.
3. Navigate to Queue from Account before returning to Account to sign out.
4. Replay the previous session against the ticket API.
Expected: Both probes return 401. Wrong password announces an error. Account shows mechanic and sign-out returns to login.

### S2 — R1
1. As mechanic search cafe velo and inspect matches.
2. Clear search, filter Open, sort due in both directions and go to page two.
3. Hide and restore estimate.
Expected: Café Vélo appears. Open count matches the seed, dates sort with stable ID ties, page two shows the next 20 and estimate visibility follows the toggle.

### S3 — R2, R6
1. As lead select a long-name repair by keyboard.
2. Read full detail and tab through the drawer, then press Escape.
3. Run axe on queue and drawer at both widths.
Expected: Drawer animates, displays full content and traps focus. Focus returns to the selected trigger. No serious or critical violations or page overflow.

### S4 — R3, R8
1. As mechanic edit an open ticket. Try a negative estimate and clear date. Follow summary links and submit a negative estimate directly to the API.
2. Search and select a model by keyboard, set a valid date, enter 43.20 and save. Reload.
3. Check ready with blank notes, then enter Brake test passed and save again.
Expected: Invalid fields receive focus via links and API rejects invalid data. Saved values survive reload. Only the completed note permits Ready.

### S5 — R4
1. As mechanic flag an unflagged open repair.
2. Use Undo in the announced toast and reload.
3. Flag again and reload without undo.
Expected: Immediate badge disappears after Undo and remains absent after reload. Second flag persists.

### S6 — R5
1. As lead force the queue to fail loading and retry successfully.
2. Search for a nonexistent name, clear filters and refresh.
Expected: Error offers retry, empty state offers clear filters and refresh restores the original count.

### S7 — R6, R8
1. As mechanic open a seeded ready repair and call approval directly.
2. As lead attempt a direct edit of an open repair and approval of an open repair.
3. Approve the ready repair via UI, reload and attempt a flag via API.
Expected: Mechanic sees no approve and gets 403. Lead edit gets 403 and premature approval fails with 4xx. Approved status persists, editing is unavailable and flagging fails with 4xx.

## Realistic data and edge cases

Real users bring messy data and impatient, unpredictable behaviour. Seed data must vary the way production data does, and every screen must stay correct and usable while the user keeps changing their mind: typing over in-flight searches, switching views before data arrives, double-clicking, going back.

### Data the seed must contain

Generate seed and seed:perf data with an open-source generator such as @faker-js/faker (several locales) or Python Faker from a fixed random seed, so every run gets the same data, then add hand-picked edge records for each declared trait. Spread the traits across the whole dataset, not on one demo row; at least 5% of records carry one or more traits, and the first page of every list shows some.

- **long-text** in this app: Queue and detail customer names up to 120 characters including an unbroken 60-character word. Provide full values in detail..
  General rule: Names, titles and option labels of 80-200 characters, and single words over 40 characters without spaces, shown in grid cells, select and combobox options, chips, breadcrumbs, dialog titles and toasts. Expected: truncation with ellipsis and the full text reachable (tooltip, title, accessible name or detail view), never overlapping or widening the layout.
- **unicode** in this app: Queue and detail names include Café Vélo, Nguyễn, 東京 and emoji. Searching cafe velo finds Café Vélo..
  General rule: Accented Latin, Vietnamese, CJK, emoji (including multi-code-point sequences) and combining characters. Expected: renders, sorts and searches correctly (case- and accent-insensitive search where the user would expect it).
- **missing-optional** in this app: Absent work notes in detail show a placeholder in read mode and an empty editor..
  General rule: Every optional field is empty, null or missing on some records. Expected: a clear placeholder, no 'undefined', 'null', 'NaN' or 'Invalid Date'.
- **markup-like** in this app: Detail work notes include literal <script>alert(1)</script>, quotes and line breaks. Render safely as text..
  General rule: Text containing <script>, HTML entities, quotes, backslashes, newlines and leading or trailing spaces. Expected: shown as literal text (no injection), multi-line text preserved where relevant, input trimmed only where the product says so.
- **extreme-numbers** in this app: Queue and form estimates include $0.00 and $9,999,999.99..
  General rule: Zero, negative, very large (billions) and many-decimal values, and currencies with 0 or 3 decimals. Expected: formatted for the locale, aligned, never overflowing the cell.
- **large-option-lists** in this app: Editor offers 520 bike models with distinct codes including similar and long labels..
  General rule: Selects, comboboxes and filters with 500+ options, some near-identical. Expected: searchable, keyboard-operable, fast to open, long labels readable.
- **date-edges** in this app: Queue and detail due dates include leap day and tied year-end dates. Preserve calendar dates across time zones..
  General rule: Dates at midnight, month and year boundaries, DST changes, far past and far future, and identical timestamps. Expected: correct grouping and sorting, stable order for ties, the user's timezone shown consistently.

### Edge cases

Each edge case is a journey like an acceptance scenario: write one Playwright workflow test titled with its ID (for example `E2 typing over in-flight searches`). Reproduce it deterministically with `e2e/chaos.js`: `outOfOrder` and `delayResponses` for slow and racing responses, `failResponses` for errors and timeouts, `holdResponses` to switch views while a request is pending, `countRequests` for double submits, `watchErrors` to fail on console errors and unhandled rejections, and `auditOverflow` to find text that overflows or is clipped without a way to read it. The usual fixes are libraries or platform features, not hand-written frameworks: AbortController or the data library's cancellation (TanStack Query, SWR, the framework's loaders), URL state for filters, optimistic updates with rollback.

#### E1 — stale-response (R1)
1. As mechanic delay the first customer search.
2. Search cafe then immediately search 東京 and release the first response.
Expected: Only the final matches and count remain, without stale flashes.

#### E2 — filter-churn (R1)
1. As lead switch Open to Ready quickly.
2. Reverse due sort and advance one page.
Expected: URL, count and rows agree on Ready page two in descending order.

#### E3 — switch-during-load (R5, R6)
1. As mechanic hold a filtered queue request.
2. Open Account, release and return to Queue.
Expected: Account stays visible until return and the queue loads correctly without console errors.

#### E4 — edit-while-refresh (R2, R3, R5)
1. As mechanic trigger a delayed queue refresh.
2. Open an open repair, type notes and release refresh.
Expected: Draft, focus, selection and list scroll survive.

#### E5 — rapid-repeat (R3)
1. As mechanic change an open estimate.
2. Delay writes and activate Save twice quickly.
Expected: One write occurs and Save shows progress until completion.

#### E6 — slow-network (R5)
1. As lead delay initial queue data by three seconds.
2. Observe loading and completion.
Expected: Stable sized placeholders yield to rows without a layout jump.

#### E7 — server-error (R3, R4)
1. As mechanic fail a flag request once with 500.
2. Fail a note save once and retry.
Expected: Flag rolls back with feedback and draft survives until retry persists it.

#### E8 — back-forward (R1, R2)
1. As lead filter Ready, go to page two and open a repair.
2. Use Back then Forward and reload.
Expected: Back restores the filtered page and Forward and reload restore that repair.

#### E9 — empty-and-boundary (R1, R3)
1. As mechanic search a nonexistent ID then an exact open ID.
2. Save 500 characters of notes and a zero estimate, reload then visit the final unfiltered page.
Expected: Zero then one match, both boundary values persist and Next is unavailable at the end.

## Performance: smooth with large data

Users must feel every interaction as instant and smooth with 5,000 records loaded by `npm run seed:perf`. Design for it from the start: server-side or indexed filtering and sorting, pagination or virtualization for long lists and grids, no layout thrash, no long main-thread tasks during input, code splitting for heavy screens. Measure, do not guess.

| ID | Kind | Interaction | Scenarios | Budget (p95, 4x CPU throttling) |
| --- | --- | --- | --- | --- |
| P1 | load | Cold authenticated queue load until page one and count appear | S2 | lcpP95Ms ≤ 2500, clsMax ≤ 0.1, usableP95Ms ≤ 3000 |
| P2 | filter | Select Open until matching rows and count render | S2 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 300 |
| P3 | open | Select an open repair until drawer fields are usable | S3 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 150 |
| P4 | input | Type in notes until the character appears | S4 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 50 |
| P5 | navigate | From Account activate Queue until rows appear | S1 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 150, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 1000, probeDelayP95Ms ≤ 100 |
| P6 | refresh | Activate queue refresh until updated count and rows settle | S6 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 100, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 1500, probeDelayP95Ms ≤ 50 |
| P7 | animation | Measure the drawer opening from first motion to rest | S3 | frameP95Ms ≤ 20, maxFrameP95Ms ≤ 50, droppedPct ≤ 5, layoutAnimations ≤ 0 |

Budgets cover what users feel, not only speed: `maxFrameP95Ms` (the longest frozen frame), `probeDelayP95Ms` (how long a click or keypress waits while data loads), `shiftAfterDoneMax` (content jumping after the result appears), `forcedLayoutP95Ms` (forced synchronous layout), and for animations frame times plus `layoutAnimations` (animated layout properties such as width, height, top or margin; animate transform and opacity instead). Never let data loading block the UI: fetch without freezing input, render large results incrementally or virtualized, keep skeletons the size of the content they replace. Write one measurement per ID in `perf/*.perf.js` with the helpers in `perf/helpers.js` (`measureInteraction`, `measureDuringLoad` for navigate and refresh, `measureAnimation`, `measureScroll`, `measureLoad`), run `npm run seed:perf` and record results with `node tools/trial.mjs perf <trial-id>`. Report a missed budget honestly with its cause and the c2n component involved.

## Testing: workflows, not unit tests

This is a benchmark app, so put test effort into user workflows. Write one Playwright test per acceptance scenario and per edge case above, titled with its ID (for example `S3 reviewer rejects with a reason`), that follows the scenario steps through the real UI against the real backend and database, and checks the expected outcome. Use the `request` fixture inside those tests for API-level checks such as 401 and 403 responses, and axe for accessibility. Every test runs on desktop and at 375px. Do not write unit tests for components, routes or routine code; add one only for intricate pure logic where a workflow test cannot pin the cause, and keep it small. Run workflow tests against the seeded data, with its long, empty, unicode and extreme values, not against tidy fixtures. The runner reads the Playwright JSON report and fails validation when a scenario or edge case has no workflow test.

Test kinds: workflow, integration, accessibility, performance, build. Run each Playwright journey on desktop and at 375px. Include direct protected API probes, keyboard checks and axe. Measure in Chromium at 4x CPU throttling against the frozen budgets.

Run and record first-attempt and final checks separately. Report unmet criteria and evidence honestly.
