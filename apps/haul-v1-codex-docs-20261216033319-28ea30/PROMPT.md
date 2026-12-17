# Frozen developer prompt: Haul • Freight dispatch

Original request: Checkout web component demo app, and run skill benchmark for complex level with sveltkit and postgresql and authentication stack

Build an independent complex application that uses @c2n/components. Keep this product specification fixed for the trial. Explain architecture decisions in the report.

## Product

Domain: Depot logistics

Coordinate overdue freight pickups, shift coverage and shared capacity across a depot.

## Architecture

One server with shared PostgreSQL state and polling keeps ten concurrent operators in sync.

## User experience focus

This benchmark is about complex UI and user experience: 9 of 12 requirements are UI-focused. Build every screen and pattern below with c2n components wherever c2n offers them, and make each one complete: keyboard and touch operation, focus management, loading, empty and error states, responsive layout down to 375px, and clear feedback for every action.

Screens:
- **loads**: Freight register and edit drawer
- **week-planner**: Weekly shift board
- **chat**: Live depot handover
- **spreadsheet**: Capacity calculations
- **insights**: Delay dashboard and exports
- **account**: Preferences and security
- **admin**: Integration settings
- **access**: Sign in and recovery

UI patterns:
- **data-grid** (R2)
- **virtualized-list** (R2)
- **complex-form** (R3)
- **multi-step-wizard** (R3)
- **drag-and-drop** (R5)
- **dialog-drawer** (R3)
- **dashboard-charts** (R8)
- **optimistic-undo** (R4)
- **command-palette** (R1)
- **loading-empty-error-states** (R2)
- **responsive-navigation** (R1)
- **bulk-actions** (R4)
- **real-time-updates** (R6)
- **settings-preferences** (R9)

## c2n components: find the right one for each need

c2n has a dedicated component for every need below. Find it yourself in the documentation this trial allows (in docs mode the package README, types and custom-elements.json; in assisted mode also the c2n skill and MCP) and use it. Do not guess tag names, and do not hand-write what a c2n component does: build the frame, layouts and feedback from c2n too. A native element with a c2n equivalent needs an ai.json nativeElements entry { element, reason, files }. This trial measures how many of the expected components you find on your own: after the first-attempt checkpoint the runner reveals them in COMPONENTS.md, and the final version must use them or record a fallback.

### Centerpiece screens

Build each screen around its component and use its signature interactions in full (create, edit, move or connect, keyboard and touch); persist its state through the backend.

- **week-planner** is built around a c2n workspace component for a week of time blocks: shifts, sessions, bookings: Weekly shift board
- **chat** is built around a c2n workspace component for conversation between people or with an assistant: Live depot handover
- **spreadsheet** is built around a c2n workspace component for cells with formulas, ranges and bulk editing: Capacity calculations

### Component needs

- Signed-in application shell (R1)
- Top bar (R1)
- Current screen heading (R1)
- Collapsible side navigation (R1)
- Keyboard navigation palette (R1)
- Palette key hint (R1)
- Shortcut reference (R1)
- Dismissible first-run tour (R1)
- Freight search with clear (R2)
- State filter (R2)
- Sortable freight grid (R2)
- Windowed load list (R2)
- Reveal clipped consignee (R2)
- Load state (R2)
- Localized record count (R2)
- Pending results placeholders (R2)
- Empty and failed searches with actions (R2)
- Animated detail drawer (R3)
- Edit and review progress (R3)
- Destination typeahead (R3)
- Optional driver note (R3)
- Confirm discarding edits (R3)
- Persistent stale version warning (R3)
- Save revised load (R3)
- Undo flag feedback (R4)
- Checkable dispatch duties (R4)
- Dispatch checklist container (R4)
- Pick active shift day (R5)
- Emoji reactions on latest message (R6)
- Inbox of recent messages (R6)
- Message age (R6)
- Overdue pickups by age bucket (R8)
- Delay quartiles and whiskers (R8)
- Explain delay units (R8)
- Busy export label (R8)
- Export completion meter (R8)
- Expand metric definitions (R8)
- Account preferences form (R9)
- Color theme picker (R9)
- Group profile fields (R9)
- Pending changes save and discard (R9)
- Profile image upload (R9)
- Load audit chronology (R9)
- Structured audit data and export preview (R9)
- Schema-generated depot form (R10)
- Four digit site mask (R10)
- Export metadata pairs (R10)
- Editable JSON preview for metadata validation (R10)
- Concealed demo token (R10)
- Copy token (R10)
- Sample export code (R10)
- Login email (R11)
- Password with visibility toggle (R11)
- Reset code digits (R12)

### Standard surfaces

- **app-frame** — The frame of every signed-in screen: application shell, top bar, primary navigation that adapts down to 375px, page titles and location. Here: Responsive navigation, command palette, onboarding and help. (R1; at least 4 c2n components)
- **page-layout** — How screens arrange content: resizable panes, list and detail, cards, collapsible sections, grouped fields, sticky bars and scroll regions. Here: Two-step load edit in animated drawer with required destination and optional note. Check optimistic version on save. (R3; at least 4 c2n components)
- **settings** — Preferences and notification choices that persist and apply immediately. Here: Account preferences and load edit history. (R9; at least 4 c2n components)
- **account-security** — Profile, password, two-factor sign-in, active sessions and personal tokens. Here: Register viewer accounts, reset password by email code and enforce expiry. (R12; at least 3 c2n components)
- **activity-audit** — Who changed what and when, with the record before and after. Here: Account preferences and load edit history. (R9; at least 3 c2n components)
- **notifications** — An inbox of what happened, unread counts and delivery preferences. Here: Live depot chat and recent message notifications. (R6; at least 2 c2n components)
- **admin-config** — Admins configure the product without code: custom fields and forms defined as a schema, rules, tiers, labels and options. Here: Administrator configures export metadata and previews integration. (R10; at least 3 c2n components)
- **integrations** — Webhooks, API keys and exports for developers: endpoints, secrets, payloads and delivery logs. Here: Administrator configures export metadata and previews integration. (R10; at least 3 c2n components)
- **help** — Help in place: shortcuts, guided tours, hotspots and documentation pages. Here: Responsive navigation, command palette, onboarding and help. (R1; at least 2 c2n components)
- **import-export** — Bringing data in and out: upload, column mapping, validation and progress. Here: Analyze delays and export current overview. (R8; at least 2 c2n components)

### Experience moments

These moments are part of the requirements even where a requirement does not name them; handle each wherever it occurs.

- **loading** — A view, panel or page of data is loading or paging in; placeholders keep the layout steady. Here: Searching
- **empty-state** — A list, search or filter has no results, or a first-use screen has nothing yet; explain why and offer the next step. Here: loads|No
- **error-recovery** — A request fails, a page is missing or the user lacks access; say what happened and offer a retry or a way out. Here: matches|Failed
- **action-feedback** — A change succeeds or fails without leaving the screen; confirm it, and offer undo where possible. Here: search|Bulk
- **destructive-confirm** — Deleting, rejecting, revoking or discarding asks for confirmation (and a reason where the case needs one). Here: undo|Discard
- **icon-labels** — Icon-only buttons and compact controls name and explain themselves on hover and focus. Here: edit|Hover
- **time-display** — Times and dates read naturally and in the user's locale ("3 minutes ago", localized dates). Here: or
- **page-notice** — A persistent condition the user must not miss: offline, stale or conflicting data, an expiring session, a form's error summary. Here: focus
- **unsaved-changes** — A form or settings page with unsaved edits shows it, offers save and discard, and warns before leaving. Here: icon-only
- **contextual-help** — A field, column, setting or metric needs an explanation without leaving the page. Here: palette
- **truncated-text** — Long names and descriptions cut to fit keep their full value reachable (expand, tooltip or preview). Here: trigger|Message
- **status-at-a-glance** — State, counts and unread or new items are visible at a glance with text, not colour alone. Here: age|Version
- **number-display** — Amounts, percentages and changes are locale-formatted, with direction where it matters. Here: conflict|Account
- **copy-value** — IDs, links, codes and references can be copied in one action with confirmation. Here: preferences|Delay
- **long-task** — A save, import, upload, export or bulk action takes more than a moment; show that it runs and how far. Here: units|Long
- **shortcut-hints** — Keyboard shortcuts are shown where they apply and listed in one place. Here: consignee|Load
- **onboarding** — A first-time or new feature is introduced in place and can be dismissed for good. Here: state|Load
- **live-activity** — Changes by other users or background jobs are signalled without reload. Here: totals|Demo

## Technical stack

- frontend: **sveltekit** (pinned by the user — mandatory). Requested layer for local dispatch. Better Auth selected for email and password flows.
- database: **postgresql** (pinned by the user — mandatory). Requested layer for local dispatch. Better Auth selected for email and password flows.
- auth: **better-auth** (pinned by the user — mandatory). Requested layer for local dispatch. Better Auth selected for email and password flows.
- backend: **sveltekit-server** (chosen by the Product Owner). One local origin serves dispatch and session APIs.

User-pinned and rotation-assigned layers are fixed. You may replace a Product Owner choice only with a documented reason in REPORT.md. You may add any other dependency (ORM, validation, email, styling, test tools) that serves the requirements; the runner records every dependency it finds, and REPORT.md must say why each significant one was chosen.

## App contract

The app root `package.json` is the only entry point the runner uses. It must provide `build`, `test` and, when browser or accessibility tests are required, `test:e2e` and `serve:e2e` (serve the whole app, backend included, at http://127.0.0.1:4173). Scaffold a framework with its official generator, preferably into `web/` (and a separate backend into `api/`), and wire the root scripts to it. Scripts must start any database or service they need without manual steps, using a `DATABASE_URL` that defaults to a disposable local instance. Pin `@c2n/components` to the exact recorded version in the package that renders the UI.

## Supporting services

- email: Password reset codes Local: **local-outbox** (in-process). Exercised by R12. Capture locally generated mail in a test mailbox on disk without network dependencies.

## Authentication and real-app expectations

This is a real application, not a UI mock: a server, a server-side database and server-enforced authentication.

Sign-in methods: email-password. Session: HttpOnly cookie with server session expiring after 8 hours, revoked on logout..

Seed accounts (document their development passwords in README.md, read real secrets from environment variables, never commit production secrets):
- viewer: viewer@example.test
- dispatcher: dispatcher@example.test
- admin: admin@example.test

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

Roles: viewer, dispatcher, admin. Expected users: 80. Concurrent users: 10. Seed records: 100000. Expected growth per month: 2500.

## Constraints

- Use @c2n/components throughout, support keyboard and touch at 375px, persist shared data on server.

## Requirements

- R1 (must, ui): Responsive navigation, command palette, onboarding and help.
- R2 (must, ui): Search, filter by state and sort loads by weight server-side with URL history, grid and virtual list mode.
- R3 (must, ui): Two-step load edit in animated drawer with required destination and optional note. Check optimistic version on save.
- R4 (must, ui): Bulk flag loads for inspection with optimistic undo and personal dispatch checklist.
- R5 (must, ui): Plan coverage by creating and moving weekly time blocks.
- R6 (must, ui): Live depot chat and recent message notifications.
- R7 (must, ui): Shared pallet capacity worksheet with formulas.
- R8 (must, ui): Analyze delays and export current overview.
- R9 (must, ui): Account preferences and load edit history.
- R10 (must, backend): Administrator configures export metadata and previews integration.
- R11 (must, backend): Server sign-in and role matrix. Viewer reads operational screens only, dispatcher also writes operations, admin also configures integration. Everyone manages own account.
- R12 (must, backend): Register viewer accounts, reset password by email code and enforce expiry.

## Acceptance scenarios

### S1 — R1
1. Dismiss first-use guide, reload and inspect shortcut help.
2. Use keyboard palette to reach Loads, then phone navigation to Insights. Run axe.
3. Hover or focus palette icon to see its label.
Expected: Dismissal sticks, routes work with visible focus and no serious axe issues.

### S2 — R2
1. Search café, filter open loads and sort by weight.
2. Inspect long names, totals and state, scroll list, clear and search impossible name.
3. Delay and fail search then retry.
Expected: Matching ordered loads, readable full names, stable placeholders, actionable empty and retry views.

### S3 — R3
1. Open load, search destination and clear required choice. Correct, add note and review.
2. Discard via confirmation, reopen and save a new destination. Reload.
Expected: Invalid step blocked, discard preserves original, save persists once.

### S4 — R4
1. Select two loads, flag and undo via feedback, reload.
2. Complete first checklist item and reload.
Expected: Both flags revert, checklist completion persists.

### S5 — R5
1. Select day on date strip. Create a named one-hour shift.
2. Drag to a new slot and adjust via keyboard or touch controls. Reload.
Expected: New title and final day/time persist.

### S6 — R6
1. Post a message by keyboard, observe from second account without reload.
2. React by tap and reload. Inspect recent notification and time.
Expected: Within 10 seconds another session sees the message, reaction persists.

### S7 — R7
1. Paste two adjacent numbers, enter a sum formula.
2. Edit one cell by keyboard or tap and reload.
Expected: Formula and values persist, total recalculates.

### S8 — R8
1. Inspect age buckets and distribution, expand metric help.
2. Export summary JSON and inspect download and busy state.
Expected: Counts reconcile with database and file, export reports progress.

### S9 — R9
1. Change theme and upload small PNG portrait. Save and reload.
2. Inspect last load edit actor, time and structured change.
Expected: Preferences apply, portrait retained and history matches edit.

### S10 — R10
1. Edit schema-driven depot name, masked numeric four-digit site and key/value export labels. Save and reload.
2. Reveal and copy local demo token, inspect JSON and sample code.
Expected: Settings persist and populate preview, token concealed initially and copy confirmed.

### S11 — R11
1. Try protected read anonymously. Fail login then sign in for each role.
2. Check hidden actions and direct writes to operations and config. Sign out and reuse session.
Expected: 401 anonymous or revoked, 403 forbidden, permitted actions succeed.

### S12 — R12
1. Register and request reset, inspect local mailbox.
2. Try wrong then correct code and sign in with new password. Expire session and request protected data.
Expected: Only valid code changes password. Expiry returns 401 and prompts login.

## Realistic data and edge cases

Real users bring messy data and impatient, unpredictable behaviour. Seed data must vary the way production data does, and every screen must stay correct and usable while the user keeps changing their mind: typing over in-flight searches, switching views before data arrives, double-clicking, going back.

### Data the seed must contain

Generate seed and seed:perf data with an open-source generator such as @faker-js/faker (several locales) or Python Faker from a fixed random seed, so every run gets the same data, then add hand-picked edge records for each declared trait. Spread the traits across the whole dataset, not on one demo row; at least 5% of records carry one or more traits, and the first page of every list shows some.

- **long-text** in this app: 160 character consignee names in freight grid.
  General rule: Names, titles and option labels of 80-200 characters, and single words over 40 characters without spaces, shown in grid cells, select and combobox options, chips, breadcrumbs, dialog titles and toasts. Expected: truncation with ellipsis and the full text reachable (tooltip, title, accessible name or detail view), never overlapping or widening the layout.
- **unicode** in this app: café and kanji consignees.
  General rule: Accented Latin, Vietnamese, CJK, emoji (including multi-code-point sequences) and combining characters. Expected: renders, sorts and searches correctly (case- and accent-insensitive search where the user would expect it).
- **rtl** in this app: Arabic consignee.
  General rule: Arabic or Hebrew values mixed with left-to-right text. Expected: values display in the right direction without breaking the surrounding layout.
- **missing-optional** in this app: absent notes in detail.
  General rule: Every optional field is empty, null or missing on some records. Expected: a clear placeholder, no 'undefined', 'null', 'NaN' or 'Invalid Date'.
- **extreme-numbers** in this app: weights 0 to 999999 kg.
  General rule: Zero, negative, very large (billions) and many-decimal values, and currencies with 0 or 3 decimals. Expected: formatted for the locale, aligned, never overflowing the cell.
- **large-option-lists** in this app: 300 destination options in detail.
  General rule: Selects, comboboxes and filters with 500+ options, some near-identical. Expected: searchable, keyboard-operable, fast to open, long labels readable.
- **near-duplicates** in this app: consignee names one digit apart.
  General rule: Values differing only by case, accents, whitespace or a trailing number. Expected: distinguishable in lists and pickers; uniqueness rules apply as the product defines them.
- **many-related** in this app: 500 loads for one destination.
  General rule: Some records have 0 related items and some have 100+ (comments, attachments, tags, history). Expected: lists of related items paginate or virtualize; tag lists wrap or collapse with a count.
- **date-edges** in this app: pickups on leap day and midnight.
  General rule: Dates at midnight, month and year boundaries, DST changes, far past and far future, and identical timestamps. Expected: correct grouping and sorting, stable order for ties, the user's timezone shown consistently.
- **markup-like** in this app: literal HTML in consignee names.
  General rule: Text containing <script>, HTML entities, quotes, backslashes, newlines and leading or trailing spaces. Expected: shown as literal text (no injection), multi-line text preserved where relevant, input trimmed only where the product says so.

### Edge cases

Each edge case is a journey like an acceptance scenario: write one Playwright workflow test titled with its ID (for example `E2 typing over in-flight searches`). Reproduce it deterministically with `e2e/chaos.js`: `outOfOrder` and `delayResponses` for slow and racing responses, `failResponses` for errors and timeouts, `holdResponses` to switch views while a request is pending, `countRequests` for double submits, `watchErrors` to fail on console errors and unhandled rejections, and `auditOverflow` to find text that overflows or is clipped without a way to read it. The usual fixes are libraries or platform features, not hand-written frameworks: AbortController or the data library's cancellation (TanStack Query, SWR, the framework's loaders), URL state for filters, optimistic updates with rollback.

#### E1 — stale-response (R2)
1. Open relevant screen as dispatcher
2. Reverse search responses while typing café
Expected: Latest query wins

#### E2 — filter-churn (R2)
1. Open relevant screen as dispatcher
2. Toggle state quickly
Expected: URL and rows agree

#### E3 — switch-during-load (R2)
1. Open relevant screen as dispatcher
2. Leave pending search for Chat
Expected: No late view replacement

#### E4 — edit-while-refresh (R3)
1. Open relevant screen as dispatcher
2. Edit note during refresh
Expected: Draft remains

#### E5 — rapid-repeat (R3)
1. Open relevant screen as dispatcher
2. Double submit load
Expected: One audit event

#### E6 — slow-network (R2)
1. Open relevant screen as dispatcher
2. Delay grid load
Expected: Stable placeholders

#### E7 — server-error (R3)
1. Open relevant screen as dispatcher
2. Fail load save
Expected: Draft retained for retry

#### E8 — back-forward (R2)
1. Open relevant screen as dispatcher
2. Navigate back then forward across filters
Expected: Rows match URL

#### E9 — empty-and-boundary (R2)
1. Open relevant screen as dispatcher
2. Search nonsense then clear
Expected: Empty state then rows

#### E10 — resize-overflow (R2)
1. Open relevant screen as dispatcher
2. Resize long names to 375px
Expected: No document overflow

#### E11 — concurrent-edit (R3)
1. Open relevant screen as dispatcher
2. Save competing load edits
Expected: Stale write blocked with warning

#### E12 — session-expired (R12)
1. Open relevant screen as dispatcher
2. Expire session before write
Expected: Login required and no write

## Performance: smooth with large data

Users must feel every interaction as instant and smooth with 100,000 records loaded by `npm run seed:perf`. Design for it from the start: server-side or indexed filtering and sorting, pagination or virtualization for long lists and grids, no layout thrash, no long main-thread tasks during input, code splitting for heavy screens. Measure, do not guess.

| ID | Kind | Interaction | Scenarios | Budget (p95, 4x CPU throttling) |
| --- | --- | --- | --- | --- |
| P1 | load | Cold Loads to visible rows | S2 | lcpP95Ms ≤ 2500, clsMax ≤ 0.1, usableP95Ms ≤ 3000 |
| P2 | filter | State choice to matching rows | S2 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 300 |
| P3 | sort | Weight click to ordered rows | S2 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 300 |
| P4 | open | Load click to visible drawer | S3 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 150 |
| P5 | input | Search key to painted character | S2 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 50 |
| P6 | navigate | Loads to visible chat history | S6 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 150, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 1000, probeDelayP95Ms ≤ 100 |
| P7 | refresh | Refresh loads to updated rows while typing | S2 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 100, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 1500, probeDelayP95Ms ≤ 50 |
| P8 | animation | Detail drawer entrance to rest | S3 | frameP95Ms ≤ 20, maxFrameP95Ms ≤ 50, droppedPct ≤ 5, layoutAnimations ≤ 0 |
| P9 | scroll | Continuous scrolling through virtual loads | S2 | frameP95Ms ≤ 20, droppedPct ≤ 5 |
| P10 | bulk | Flag two rows to visible flags | S4 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 300 |
| P11 | input | Note key to painted text | S3 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 50 |
| P12 | open | Palette shortcut to commands | S1 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 150 |

Budgets cover what users feel, not only speed: `maxFrameP95Ms` (the longest frozen frame), `probeDelayP95Ms` (how long a click or keypress waits while data loads), `shiftAfterDoneMax` (content jumping after the result appears), `forcedLayoutP95Ms` (forced synchronous layout), and for animations frame times plus `layoutAnimations` (animated layout properties such as width, height, top or margin; animate transform and opacity instead). Never let data loading block the UI: fetch without freezing input, render large results incrementally or virtualized, keep skeletons the size of the content they replace. Write one measurement per ID in `perf/*.perf.js` with the helpers in `perf/helpers.js` (`measureInteraction`, `measureDuringLoad` for navigate and refresh, `measureAnimation`, `measureScroll`, `measureLoad`), run `npm run seed:perf` and record results with `node tools/trial.mjs perf <trial-id>`. Report a missed budget honestly with its cause and the c2n component involved.

## Testing: workflows, not unit tests

This is a benchmark app, so put test effort into user workflows. Write one Playwright test per acceptance scenario and per edge case above, titled with its ID (for example `S3 reviewer rejects with a reason`), that follows the scenario steps through the real UI against the real backend and database, and checks the expected outcome. Use the `request` fixture inside those tests for API-level checks such as 401 and 403 responses, and axe for accessibility. Every test runs on desktop and at 375px. Do not write unit tests for components, routes or routine code; add one only for intricate pure logic where a workflow test cannot pin the cause, and keep it small. Run workflow tests against the seeded data, with its long, empty, unicode and extreme values, not against tidy fixtures. The runner reads the Playwright JSON report and fails validation when a scenario or edge case has no workflow test.

Test kinds: workflow, integration, accessibility, build, performance. Desktop and phone workflows, axe, API negatives, offline services and production build.

Run and record first-attempt and final checks separately. Report unmet criteria and evidence honestly.
