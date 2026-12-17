# Frozen developer prompt: Foil print holds

Original request: Checkout web-components-demo-apps then run benchmark for level medium using sveltekit and postgresql

Build an independent medium application that uses @c2n/components. Keep this product specification fixed for the trial. Explain architecture decisions in the report.

## Product

Domain: Packaging quality control

Print teams need visual evidence and machine traces to release quarantined runs.

## Architecture

A single server and relational store keep decisions and annotations consistent at shop scale.

## User experience focus

This benchmark is about complex UI and user experience: 6 of 8 requirements are UI-focused. Build every screen and pattern below with c2n components wherever c2n offers them, and make each one complete: keyboard and touch operation, focus management, loading, empty and error states, responsive layout down to 375px, and clear feedback for every action.

Screens:
- **login**: Sign in
- **holds**: Inspect runs and create a hold
- **proof**: Mark defects and decide a hold
- **trace**: Investigate machine events and audit changes
- **inbox**: Follow handovers
- **settings**: Adjust chart visibility
- **account**: Verify identity and sign out

UI patterns:
- **data-grid** (R3)
- **complex-form** (R4)
- **dialog-drawer** (R4)
- **optimistic-undo** (R7)
- **loading-empty-error-states** (R3)
- **responsive-navigation** (R8)
- **combobox-typeahead** (R4)
- **toasts-notifications** (R7)
- **dashboard-charts** (R3)

## Screens and navigation

This is a multi-screen product, not one page with tabs. Every screen below has its own URL: it opens directly from that URL after sign-in, survives a reload, works with back and forward, and is reachable from the application navigation (or from the record it belongs to). Overlays open on top of their screen. Give each screen a clear title, its own primary action and a layout suited to its job; do not stack unrelated features on one page.

- **login** at `/login`
- **holds** at `/holds`
- **proof** at `/proof`
- **trace** at `/trace`
- **inbox** at `/inbox`
- **settings** at `/settings`
- **account** at `/account`

## Design direction

A product people would pay for looks designed, not assembled. This case freezes a design direction for this one product. Apply it everywhere through the c2n theme: set the theme tokens (color, typography, radius, spacing, density) once, in one place, and let every c2n component inherit them. Do not restyle components one by one, do not reach into shadow DOM, and do not write a parallel set of hand-made controls to get a look. When a token or part you need does not exist, that is a c2n finding: record it and use the nearest documented option.

### Brand

**Foil** — Quiet and precise like a print registration gauge.

References:
- Linear: Compact issue rows with small status marks.

### Colors

- Primary: #116562
- Neutral: #303643
- Status: Open #956000, Released #18763B, Rejected #BF2633, Archived #445FC1
- Scheme: light
- Usage: Adapt DocuForge https://designmd.ai/chef/docuforge (MIT) white stock on #FAFAFA with amber warning, green success, red failure and blue for historical archives. Teal guides actions.

### Typography

- Interface: Arial, sans-serif
- Scale: 24px bold headings, 15px regular body, 14px medium tabular data

### Density and shape

- Density: compact
- Shape: 6px radius, fine gray rules and elevation only on overlays

### Voice

Direct shop language, e.g. Release batch

### Principles

- Align sheet counts right
- Keep proof marks clear of controls
- Pair every decision color with a verb or state

### Craft rules for every screen

- Hierarchy: one page title, one primary action per view, and secondary actions visibly quieter. A screen where everything has the same weight is unfinished.
- Spacing: one spacing scale, used consistently. Related things sit closer than unrelated things; align edges to the page grid.
- Width: constrain reading text and forms to a comfortable measure; let grids, boards and planners use the full width.
- Typography: at most two typefaces and a small set of sizes and weights. Balance headings (text-wrap: balance) and use tabular numbers for amounts, counts, dates and table columns.
- Color: neutral surfaces carry the layout, but a product is not monochrome. Spend the primary color on the main action, the active navigation item and selection; give every workflow state its own status color from the direction (badges, planner blocks, chart series, tiles), distinct in hue from each other and from the primary, and always with the word; tint surfaces and charts so a full screen reads as designed, not as grey with one red. Text meets WCAG AA contrast on its background in every scheme.
- Real content: the product name and a simple wordmark in the frame, real labels, helpful empty states and seed data that reads like this domain. No lorem ipsum, no "Item 1", no developer wording in the interface.
- States look designed too: loading, empty, error, disabled, hover, focus and selected states follow the same direction as the default state.
- Touch and motion: targets at least 44px on a phone; motion is short, purposeful and respects prefers-reduced-motion.
- Avoid the generic generated look: gradient headings, a card inside a card, an accent stripe down one side of a rounded box, an icon tile above every heading, centered text everywhere, gray text on colored backgrounds.

The runner writes this direction to DESIGN.md. After the final check, run `node tools/trial.mjs design <trial-id>` (add `--url` with the running app to scan rendered pages at desktop and phone widths); it records what a pinned anti-pattern detector finds in `ai.metrics.designDetector`. The Product Owner then scores every screen from screenshots for hierarchy, spacing, typography, color, content realism and fidelity to this direction. In REPORT.md, show how each part of the direction maps to c2n theme tokens and list every part c2n could not express.

## c2n components: find the right one for each need

c2n has a dedicated component for every need below. Find it yourself in the documentation this trial allows (in docs mode the package README, types and custom-elements.json; in assisted mode also the c2n skill and MCP) and use it. Do not guess tag names, and do not hand-write what a c2n component does: build the frame, layouts and feedback from c2n too. A native element with a c2n equivalent needs an ai.json nativeElements entry { element, reason, files }. This trial measures how many of the expected components you find on your own: after the first-attempt checkpoint the runner reveals them in COMPONENTS.md, and the final version must use them or record a fallback.

### Centerpiece screens

Build each screen around its component and use its signature interactions in full (create, edit, move or connect, keyboard and touch); persist its state through the backend.

- **proof** is built around a c2n workspace component for regions marked and labelled on images: Mark defects and decide a hold
- **trace** is built around a c2n workspace component for streams of log lines searched, filtered and followed: Investigate machine events and audit changes

### Component needs

- reveal password (R1)
- sign in (R1)
- holds grid (R3)
- title query (R3)
- plant press branches (R3)
- risk plot (R3)
- pages (R3)
- loading rows (R3)
- retry and empty (R3)
- refresh hint (R3)
- refresh (R3)
- sheet counts (R3)
- expand long titles (R3)
- state (R3)
- new hold (R4)
- batch month (R4)
- press search (R4)
- machine readings (R4)
- title (R4)
- sheets (R4)
- error summary (R4)
- sheet limit help (R4)
- evidence availability (R5)
- hold ID (R5)
- change history (R6)
- change age (R6)
- handovers (R7)
- read feedback and undo (R7)
- frame (R8)
- page title (R8)
- top bar (R8)
- primary routes (R8)
- preference grouping (R8)
- identity panel (R8)
- section rule (R8)
- chart visibility (R8)
- settings submission (R8)
- preference edits (R8)
- discard edits (R8)
- identity (R8)

### Standard surfaces

- **app-frame** — The frame of every signed-in screen: application shell, top bar, primary navigation that adapts down to 375px, page titles and location. Here: All signed-in routes (R8; at least 4 c2n components)
- **page-layout** — How screens arrange content: resizable panes, list and detail, cards, collapsible sections, grouped fields, sticky bars and scroll regions. Here: Hold creation, profile and chart preference (R4, R8; at least 4 c2n components)
- **settings** — Preferences and notification choices that persist and apply immediately. Here: Chart preference (R8; at least 4 c2n components)
- **account-security** — Profile, password, two-factor sign-in, active sessions and personal tokens. Here: Sign in and profile with copyable account ID (R1, R8; at least 3 c2n components)
- **activity-audit** — Who changed what and when, with the record before and after. Here: Trace history (R6; at least 3 c2n components)
- **notifications** — An inbox of what happened, unread counts and delivery preferences. Here: Handover inbox (R7; at least 2 c2n components)

### Experience moments

These moments are part of the requirements even where a requirement does not name them; handle each wherever it occurs.

- **loading** — A view, panel or page of data is loading or paging in; placeholders keep the layout steady. Here: Grid fetch
- **empty-state** — A list, search or filter has no results, or a first-use screen has nothing yet; explain why and offer the next step. Here: No matching holds
- **error-recovery** — A request fails, a page is missing or the user lacks access; say what happened and offer a retry or a way out. Here: Failed grid retry
- **action-feedback** — A change succeeds or fails without leaving the screen; confirm it, and offer undo where possible. Here: Read undo
- **destructive-confirm** — Deleting, rejecting, revoking or discarding asks for confirmation (and a reason where the case needs one). Here: Discard preferences
- **icon-labels** — Icon-only buttons and compact controls name and explain themselves on hover and focus. Here: Refresh icon
- **time-display** — Times and dates read naturally and in the user's locale ("3 minutes ago", localized dates). Here: Trace timestamps
- **page-notice** — A persistent condition the user must not miss: offline, stale or conflicting data, an expiring session, a form's error summary. Here: Invalid hold summary
- **unsaved-changes** — A form or settings page with unsaved edits shows it, offers save and discard, and warns before leaving. Here: Chart edits
- **contextual-help** — A field, column, setting or metric needs an explanation without leaving the page. Here: Sheet limit
- **truncated-text** — Long names and descriptions cut to fit keep their full value reachable (expand, tooltip or preview). Here: Long titles
- **status-at-a-glance** — State, counts and unread or new items are visible at a glance with text, not colour alone. Here: Hold state
- **number-display** — Amounts, percentages and changes are locale-formatted, with direction where it matters. Here: Sheet counts
- **copy-value** — IDs, links, codes and references can be copied in one action with confirmation. Here: Proof reference

## Technical stack

- frontend: **sveltekit** (pinned by the user — mandatory). User requested SvelteKit for the press workspace.
- database: **postgresql** (pinned by the user — mandatory). User requested PostgreSQL for inspection records.
- backend: **sveltekit-server** (chosen by the Product Owner). Colocate shop routes and actions.
- auth: **jose** (chosen by the Product Owner). Sign session identifiers for local password accounts.

User-pinned and rotation-assigned layers are fixed. You may replace a Product Owner choice only with a documented reason in REPORT.md. You may add any other dependency (ORM, validation, email, styling, test tools) that serves the requirements; the runner records every dependency it finds, and REPORT.md must say why each significant one was chosen.

## App contract

The app root `package.json` is the only entry point the runner uses. It must provide `build`, `test` and, when browser or accessibility tests are required, `test:e2e` and `serve:e2e` (serve the whole app, backend included, at http://127.0.0.1:4173). Scaffold a framework with its official generator, preferably into `web/` (and a separate backend into `api/`), and wire the root scripts to it. Scripts must start any database or service they need without manual steps, using a `DATABASE_URL` that defaults to a disposable local instance. Pin `@c2n/components` to the exact recorded version in the package that renders the UI.

## Supporting services

- None beyond the stack layers above.

## Authentication and real-app expectations

This is a real application, not a UI mock: a server, a server-side database and server-enforced authentication.

Sign-in methods: email-password. Session: Signed HTTP-only SameSite cookie with database session expiring after eight hours and revoked at logout.

Seed accounts (document their development passwords in README.md, read real secrets from environment variables, never commit production secrets):
- operator: noor@foil.test
- lead: jo@foil.test
- operator: ana@foil.test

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

Roles: operator, lead. Expected users: 10. Concurrent users: 3. Seed records: 200. Expected growth per month: 65.

## Constraints

- Use @c2n/components for visible UI controls
- Exercise keyboard and touch at desktop and 375px

## Requirements

- R1 (must, backend): Use email and password with reveal, errors and sign out. Return 401 for anonymous protected calls.
- R2 (must, backend): Operators create and annotate only their own Open holds. Only leads see all and decide Open → Released or Rejected. Deny other access with 403 and reject invalid writes.
- R3 (must, ui): Holds grid with server title search, pagination, result count and expandable plant → press filter tree. Refresh in place without losing input. Show loading, empty and retry states. Plot visible holds by sheets vs age with bubble size for defects.
- R4 (must, ui): Animated new hold drawer. Require title (1–160), press by typeahead among 200, batch month, sheets (1–1000000), defects (1–100) and optional machine key/value readings. Retain invalid input.
- R5 (must, ui): Proof workspace on a bundled sample label image per hold. Mark a defect region, edit its label, remove and save annotations. Show a proof and press log document checklist of available evidence. Lead decides here.
- R6 (must, ui): Trace workspace for each hold with searchable, severity-filtered, followable machine logs. Save the preferred severity per user. Include a named timeline of changes.
- R7 (must, ui): Inbox links leads to new holds and owners to decisions. Mark read optimistically with undo and persistence.
- R8 (must, ui): Responsive navigation, account identity and persistent preference to show or hide grid chart. Save or discard edits with confirmation and warn on exit. Provide system pages with recovery.

## Acceptance scenarios

### S1 — R1, R2, R4, R5, R6, R7
1. Noor Park signs in and opens new hold
2. Choose a press and month and submit a unique title with 800 sheets and two defects
3. Draw a region on Proof and label it
4. Edit the label and save then reload
5. Check evidence and copy the ID
6. Jo Wells signs in and follows the inbox link
7. Inspect Trace and release from Proof
8. Noor follows the decision notification
9. Check timeline and search the unique title then attempt to decide
Expected: Edited mark persists, evidence matches, timeline names both people, one Released result and operator cannot decide.

### S2 — R1, R3, R4
1. Sign in as Ana Dias
2. Follow the empty grid action
3. Enter valid details and submit
4. Return to holds
Expected: No inherited records and first hold appears Open.

### S3 — R1, R2, R8
1. Try anonymous protected API then bad password and reveal
2. Sign in as Noor, copy account ID and attempt decision API
3. Try another owner’s hold as Ana
4. Sign out and replay session
Expected: 401, useful login error, correct identity, both forbidden calls 403 and replay 401.

### S4 — R3, R4
1. Focus and hover refresh icon, refresh then search and filter by press
2. Page results, inspect chart and reveal long title
3. Open drawer with keyboard, inspect help, submit empty then correct with machine readings
4. Try invalid counts directly
Expected: Named refresh, matching rows and bubbles, accessible full text, summary before successful save, invalid API writes rejected.

### S5 — R5, R6
1. Create hold, add and remove a test mark then save and reload
2. Open Trace and search a known line
3. Change severity, toggle follow and reload
4. Inspect change times
Expected: Deleted mark stays absent, matching logs filter and follow, severity persists and audit is dated.

### S6 — R7
1. Create a hold then open its lead notification
2. Mark read during delayed response and undo
3. Reload then mark read and reload
Expected: Immediate feedback, unread restored then read persisted.

### S7 — R8
1. Open every route directly and reload, use back and forward
2. Change chart setting, try leaving, cancel then confirm discard
3. Save opposite choice and reload grid
4. Trigger unknown path, denied hold, expired session and unavailable server
Expected: Navigation works by keyboard and touch, only saved preference applies and every system page offers recovery.

## A product in use

A real product is in use: named people with different amounts of work, months of history, records at every stage of the workflow, a newcomer who has nothing yet, and pages for when things go wrong. Build and seed the app so that anyone who signs in sees a product that has been lived in, not a demo that was just generated.

### People

Seed these people as accounts and sign in as them in tests. Their names, not the role names, appear wherever the product shows a person.

- **Noor Park** (operator, noor@foil.test) — Runs daily press inspections on a phone. Workload: heavy. Owns or handles a large share of the records, so lists, totals and history are full.
- **Jo Wells** (lead, jo@foil.test) — Decides holds on desktop across all presses. Workload: typical. Has an ordinary amount of work in several states.
- **Ana Dias** (operator, ana@foil.test) — Starts training with a phone. Workload: new. Signed up and has no records yet: every list is empty and the product must guide the first step.

### Lived-in data

Generate the seed from a fixed seed with Faker or a similar library, but write the domain vocabulary yourself: titles, categories, notes and names must read like this domain, in the wording of the examples below, never Latin filler or "Item 12". Spread timestamps over the whole history with realistic rhythm (working days, busier recent weeks). Keep relations coherent: every record belongs to a seeded person, later states follow earlier ones in the activity history, totals add up. The declared data traits and edge records are mixed into this data, not kept in a separate tidy set.

- History: 3 month(s). Weekday production with most open holds this week. Archived rows are historical and read-only.
- Workflow states of the main record:
  - Open: about 20% of records
  - Released: about 55% of records
  - Rejected: about 10% of records
  - Archived: about 15% of records
- Records read like these, in the wording of the domain:
  - "Amber foil creep on tea sleeve"
  - "Cobalt ink bleed at seam"
  - "Varnish skip on mint wrap"
  - "Pear carton die offset"
  - "Silver seal pinholes"

### Lifecycle

These acceptance scenarios follow one record through the product from creation to its final state, across roles and screens: each hand-over is visible to the next person (a list, a notification or an email with a link that opens the record), the record keeps its history, and the result shows up in totals, dashboards and activity. Test each as one continuous workflow test that signs in as each persona in turn.

- S1: roles operator, lead; screens holds, proof, trace, inbox

### First run

A newcomer signs in to an account with no records. Every screen must be useful when empty: say what belongs here and offer the first action, guide the first record through to success, and then show the populated state without a reload. Scenario S2, as Ana Dias.

### System pages

Design these pages with the same care as the rest, inside the application frame where the user is signed in, each saying what happened and offering a way forward. Reach each one in a workflow test.

- **not-found** — An unknown URL, or a record that does not exist or was deleted, shows a designed not-found page with a way back, and the server answers 404. In this product: Unknown route links to holds
- **forbidden** — A signed-in user who opens the URL of a screen or record their role may not see gets a designed explanation, not a blank page or a broken screen, and the server refuses the data. In this product: Private hold hides details and links home
- **session-expired** — When the session ends while the user works, the next action leads to sign-in with an explanation, and after signing in the user returns to where they were without losing typed input where possible. In this product: Explain timeout and offer sign in
- **server-unavailable** — When the API or database cannot be reached, the screen says so, keeps what is already shown and what the user typed, and recovers with a retry instead of a blank or frozen page. In this product: Press desk offline with retry

## Realistic data and edge cases

Real users bring messy data and impatient, unpredictable behaviour. Seed data must vary the way production data does, and every screen must stay correct and usable while the user keeps changing their mind: typing over in-flight searches, switching views before data arrives, double-clicking, going back.

### Data the seed must contain

Generate seed and seed:perf data with an open-source generator such as @faker-js/faker (several locales) or Python Faker from a fixed random seed, so every run gets the same data, then add hand-picked edge records for each declared trait. Spread the traits across the whole dataset, not on one demo row; at least 5% of records carry one or more traits, and the first page of every list shows some.

- **long-text** in this app: 160 character grid titles.
  General rule: Names, titles and option labels of 80-200 characters, and single words over 40 characters without spaces, shown in grid cells, select and combobox options, chips, breadcrumbs, dialog titles and toasts. Expected: truncation with ellipsis and the full text reachable (tooltip, title, accessible name or detail view), never overlapping or widening the layout.
- **unicode** in this app: Japanese label names in titles.
  General rule: Accented Latin, Vietnamese, CJK, emoji (including multi-code-point sequences) and combining characters. Expected: renders, sorts and searches correctly (case- and accent-insensitive search where the user would expect it).
- **missing-optional** in this app: Absent readings.
  General rule: Every optional field is empty, null or missing on some records. Expected: a clear placeholder, no 'undefined', 'null', 'NaN' or 'Invalid Date'.
- **extreme-numbers** in this app: One and one million sheets.
  General rule: Zero, negative, very large (billions) and many-decimal values, and currencies with 0 or 3 decimals. Expected: formatted for the locale, aligned, never overflowing the cell.
- **large-option-lists** in this app: 200 press choices.
  General rule: Selects, comboboxes and filters with 500+ options, some near-identical. Expected: searchable, keyboard-operable, fast to open, long labels readable.
- **date-edges** in this app: December and January batch months.
  General rule: Dates at midnight, month and year boundaries, DST changes, far past and far future, and identical timestamps. Expected: correct grouping and sorting, stable order for ties, the user's timezone shown consistently.
- **markup-like** in this app: Literal <foil> titles.
  General rule: Text containing <script>, HTML entities, quotes, backslashes, newlines and leading or trailing spaces. Expected: shown as literal text (no injection), multi-line text preserved where relevant, input trimmed only where the product says so.

### Edge cases

Each edge case is a journey like an acceptance scenario: write one Playwright workflow test titled with its ID (for example `E2 typing over in-flight searches`). Reproduce it deterministically with `e2e/chaos.js`: `outOfOrder` and `delayResponses` for slow and racing responses, `failResponses` for errors and timeouts, `holdResponses` to switch views while a request is pending, `countRequests` for double submits, `watchErrors` to fail on console errors and unhandled rejections, and `auditOverflow` to find text that overflows or is clipped without a way to read it. The usual fixes are libraries or platform features, not hand-written frameworks: AbortController or the data library's cancellation (TanStack Query, SWR, the framework's loaders), URL state for filters, optimistic updates with rollback.

#### E1 — stale-response (R3)
1. Sign in and open holds
2. Reverse search replies
3. Type foil then ink
Expected: Only ink results

#### E2 — filter-churn (R3)
1. Sign in and open holds
2. Switch presses quickly
3. Clear filter
Expected: All presses represented

#### E3 — switch-during-load (R3, R8)
1. Sign in and open holds
2. Hold grid response
3. Navigate to account then release
Expected: Account stays visible

#### E4 — edit-while-refresh (R3, R4)
1. Sign in and open holds
2. Start grid refresh
3. Type in new drawer during refresh
Expected: Draft survives

#### E5 — rapid-repeat (R4)
1. Sign in and open holds
2. Fill valid hold
3. Double submit
Expected: One hold

#### E6 — slow-network (R3)
1. Sign in and open holds
2. Delay grid
3. Observe loading then release
Expected: Stable placeholders then rows

#### E7 — server-error (R4)
1. Sign in and open holds
2. Fail create
3. Retry same input
Expected: Draft retained and saved once

#### E8 — back-forward (R3)
1. Sign in and open holds
2. Search and clear
3. Go back then forward
Expected: URL and results agree

#### E9 — empty-and-boundary (R3, R4)
1. Sign in and open holds
2. Search absent term then clear
3. Submit maximum sheets
Expected: Empty guidance and accepted maximum

## Performance: smooth with large data

Users must feel every interaction as instant and smooth with 5,000 records loaded by `npm run seed:perf`. Design for it from the start: server-side or indexed filtering and sorting, pagination or virtualization for long lists and grids, no layout thrash, no long main-thread tasks during input, code splitting for heavy screens. Measure, do not guess.

| ID | Kind | Interaction | Scenarios | Budget (p95, 4x CPU throttling) |
| --- | --- | --- | --- | --- |
| P1 | load | Cold holds to visible rows | S4 | lcpP95Ms ≤ 2500, clsMax ≤ 0.1, usableP95Ms ≤ 3000 |
| P2 | filter | Press selection to matching rows | S4 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 300 |
| P3 | open | New hold to visible drawer | S4 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 150 |
| P4 | input | Title keystroke to visible text | S4 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 50 |
| P5 | navigate | Account to populated holds | S4 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 150, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 1000, probeDelayP95Ms ≤ 100 |
| P6 | refresh | Refresh grid until count updated while typing | S4 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 100, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 1500, probeDelayP95Ms ≤ 50 |
| P7 | animation | New hold drawer opening through settled frame | S4 | frameP95Ms ≤ 20, maxFrameP95Ms ≤ 50, droppedPct ≤ 5, layoutAnimations ≤ 0 |

Budgets cover what users feel, not only speed: `maxFrameP95Ms` (the longest frozen frame), `probeDelayP95Ms` (how long a click or keypress waits while data loads), `shiftAfterDoneMax` (content jumping after the result appears), `forcedLayoutP95Ms` (forced synchronous layout), and for animations frame times plus `layoutAnimations` (animated layout properties such as width, height, top or margin; animate transform and opacity instead). Never let data loading block the UI: fetch without freezing input, render large results incrementally or virtualized, keep skeletons the size of the content they replace. Write one measurement per ID in `perf/*.perf.js` with the helpers in `perf/helpers.js` (`measureInteraction`, `measureDuringLoad` for navigate and refresh, `measureAnimation`, `measureScroll`, `measureLoad`), run `npm run seed:perf` and record results with `node tools/trial.mjs perf <trial-id>`. Report a missed budget honestly with its cause and the c2n component involved.

## Testing: workflows, not unit tests

This is a benchmark app, so put test effort into user workflows. Write one Playwright test per acceptance scenario and per edge case above, titled with its ID (for example `S3 reviewer rejects with a reason`), that follows the scenario steps through the real UI against the real backend and database, and checks the expected outcome. Use the `request` fixture inside those tests for API-level checks such as 401 and 403 responses, and axe for accessibility. Every test runs on desktop and at 375px. Do not write unit tests for components, routes or routine code; add one only for intricate pure logic where a workflow test cannot pin the cause, and keep it small. Run workflow tests against the seeded data, with its long, empty, unicode and extreme values, not against tidy fixtures. The runner reads the Playwright JSON report and fails validation when a scenario or edge case has no workflow test.

Test kinds: workflow, integration, accessibility, performance, build. Exercise each workflow at both widths with API checks and accessibility scans.

Run and record first-attempt and final checks separately. Report unmet criteria and evidence honestly.
