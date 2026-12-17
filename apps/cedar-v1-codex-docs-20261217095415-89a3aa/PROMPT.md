# Frozen developer prompt: Cedar tutoring desk

Original request: In web-componet-demo-apps, run benchmark for complex level and sveltkit and postgresql

Build an independent complex application that uses @c2n/components. Keep this product specification fixed for the trial. Explain architecture decisions in the report.

## Product

Domain: Campus tutoring

Learners need to track tutoring requests while tutors plan room time and share lesson notes.

## Architecture

SvelteKit serves interactive workspaces and same-origin endpoints over PostgreSQL for shared records, with local reset mail.

## User experience focus

This benchmark is about complex UI and user experience: 10 of 12 requirements are UI-focused. Build every screen and pattern below with c2n components wherever c2n offers them, and make each one complete: keyboard and touch operation, focus management, loading, empty and error states, responsive layout down to 375px, and clear feedback for every action.

Screens:
- **login**: Sign in, register and recover access
- **home**: See session volumes and completion goal
- **requests**: Search the queue and inspect requests in a drawer
- **new**: Request tutoring in two steps
- **board**: Move recent requests between stages
- **notes**: Write lesson notes for a selected request
- **schedule**: Book and move room sessions
- **activity**: Trace a request history
- **inbox**: Read linked handovers
- **settings**: Set personal preferences and manage account
- **admin**: Configure tutoring targets and inspect local export integration
- **help**: Learn the scoring formula and upload a practice worksheet

UI patterns:
- **data-grid** (R5)
- **virtualized-list** (R5)
- **complex-form** (R6)
- **multi-step-wizard** (R6)
- **drag-and-drop** (R7)
- **dialog-drawer** (R5)
- **dashboard-charts** (R4)
- **optimistic-undo** (R5)
- **command-palette** (R3)
- **loading-empty-error-states** (R5)
- **responsive-navigation** (R3)
- **bulk-actions** (R5)
- **rich-text** (R8)
- **calendar-timeline** (R9)

## Screens and navigation

This is a multi-screen product, not one page with tabs. Every screen below has its own URL: it opens directly from that URL after sign-in, survives a reload, works with back and forward, and is reachable from the application navigation (or from the record it belongs to). Overlays open on top of their screen. Give each screen a clear title, its own primary action and a layout suited to its job; do not stack unrelated features on one page.

- **login** at `/login`
- **home** at `/home`
- **requests** at `/requests`
- **new** at `/new`
- **board** at `/board`
- **notes** at `/notes`
- **schedule** at `/schedule`
- **activity** at `/activity`
- **inbox** at `/inbox`
- **settings** at `/settings`
- **admin** at `/admin`
- **help** at `/help`

## Design direction

A product people would pay for looks designed, not assembled. This case freezes a design direction for this one product. Apply it everywhere through the c2n theme: set the theme tokens (color, typography, radius, spacing, density) once, in one place, and let every c2n component inherit them. Do not restyle components one by one, do not reach into shadow DOM, and do not write a parallel set of hand-made controls to get a look. When a token or part you need does not exist, that is a c2n finding: record it and use the nearest documented option.

### Brand

**Cedar** — Quiet campus study room with a confident editorial rhythm.

References:
- Linear: Compact queue rows and clear keyboard cues.

### Colors

- Primary: #115E59
- Neutral: #334155
- Accent: #A16207
- Status: Requested #B45309, Booked #1D4ED8, Teaching #7E22CE, Complete #15803D
- Scheme: light
- Usage: Adapt Tailwind CSS colors (MIT, https://github.com/tailwindlabs/tailwindcss) since designmd.ai returned proxy 403. Teal actions, slate text on white, tinted stage labels and matching chart bars.

### Typography

- Interface: Arial, Liberation Sans, sans-serif
- Display: Georgia, serif
- Scale: 28px bold serif titles, 16px regular body and 14px tabular queue data.

### Density and shape

- Density: compact
- Shape: 6px corners, thin slate borders and shadows only on overlays.

### Voice

Plain and encouraging. Choose a course to get started.

### Principles

- Pair each stage hue with a label.
- Align counts right in tabular numerals.
- Keep the lesson title above metadata on phones.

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

- **board** is built around a c2n workspace component for work moved through stages by drag and keyboard: Move recent requests between stages
- **notes** is built around a c2n workspace component for formatted text: messages, descriptions, templates: Write lesson notes for a selected request
- **schedule** is built around a c2n workspace component for resources and time slots: rooms, staff, equipment: Book and move room sessions

### Component needs

- Application frame with top bar, adaptive side navigation and page heading (R3)
- Application frame with top bar, adaptive side navigation and page heading (R3)
- Application frame with top bar, adaptive side navigation and page heading (R3)
- Application frame with top bar, adaptive side navigation and page heading (R3)
- Group review fields in a card and separate detail sections in the queue drawer (R5, R6)
- Group review fields in a card and separate detail sections in the queue drawer (R5, R6)
- Group review fields in a card and separate detail sections in the queue drawer (R5, R6)
- Group review fields in a card and separate detail sections in the queue drawer (R5, R6)
- Preference form with live indicator toggle, sort dropdown and sticky save/discard actions (R11)
- Preference form with live indicator toggle, sort dropdown and sticky save/discard actions (R11)
- Preference form with live indicator toggle, sort dropdown and sticky save/discard actions (R11)
- Preference form with live indicator toggle, sort dropdown and sticky save/discard actions (R11)
- Revealable password, initials portrait and discard confirmation (R1, R11)
- Revealable password, initials portrait and discard confirmation (R1, R11)
- Revealable password, initials portrait and discard confirmation (R1, R11)
- Chronological event history with relative timestamps and time spent in each stage (R10)
- Chronological event history with relative timestamps and time spent in each stage (R10)
- Chronological event history with relative timestamps and time spent in each stage (R10)
- Notification center with live unread dot (R10)
- Notification center with live unread dot (R10)
- Schema-generated goal form with schema explorer and editable score tiers (R11)
- Schema-generated goal form with schema explorer and editable score tiers (R11)
- Schema-generated goal form with schema explorer and editable score tiers (R11)
- Expandable sample export payload, masked sample key and one-click copy (R11)
- Expandable sample export payload, masked sample key and one-click copy (R11)
- Expandable sample export payload, masked sample key and one-click copy (R11, R5)
- Keyboard reference and inline keycaps (R12)
- Keyboard reference and inline keycaps (R12, R3)
- Local practice file upload and progress bar (R12)
- Local practice file upload and progress bar (R12)
- Queue load placeholders (R5)
- No matches with reset action (R5)
- Pin confirmation with undo (R5)
- Navigation icon hint on hover or focus (R3)
- Persistent notes conflict warning (R8)
- Explain goal on demand (R4)
- Reveal clipped request title (R5)
- Textual stage pill (R5)
- Localized totals (R4)
- Dismissible hotspot for first request (R4)
- Completion against goal (R4)
- Stage comparison (R4)
- Preferred session time (R6)
- Requested minutes (R6)
- Course suggestions (R6)
- Request wizard progress (R6)
- Lesson title (R6)
- Optional detail (R6)
- Submit request (R6)
- Searchable navigation palette (R3)
- Compact command trigger (R3)
- Virtualized sortable grid (R5)
- Queue pages (R5)
- Clearable title query (R5)
- Pin multiple selected requests (R5)
- Selected worksheet file (R12)
- Typeset completion ratio (R12)
- Source reference for formula (R12)
- Pick the preferred session date (R6)

### Standard surfaces

- **app-frame** — The frame of every signed-in screen: application shell, top bar, primary navigation that adapts down to 375px, page titles and location. Here: Application frame with top bar, adaptive side navigation and page heading (R3; at least 4 c2n components)
- **page-layout** — How screens arrange content: resizable panes, list and detail, cards, collapsible sections, grouped fields, sticky bars and scroll regions. Here: Group review fields in a card and separate detail sections in the queue drawer (R5, R6; at least 4 c2n components)
- **settings** — Preferences and notification choices that persist and apply immediately. Here: Preference form with live indicator toggle, sort dropdown and sticky save/discard actions (R11; at least 4 c2n components)
- **account-security** — Profile, password, two-factor sign-in, active sessions and personal tokens. Here: Revealable password, initials portrait and discard confirmation (R1, R11; at least 3 c2n components)
- **activity-audit** — Who changed what and when, with the record before and after. Here: Chronological event history with relative timestamps and time spent in each stage (R10; at least 3 c2n components)
- **notifications** — An inbox of what happened, unread counts and delivery preferences. Here: Notification center with live unread dot (R10; at least 2 c2n components)
- **admin-config** — Admins configure the product without code: custom fields and forms defined as a schema, rules, tiers, labels and options. Here: Schema-generated goal form with schema explorer and editable score tiers (R11; at least 3 c2n components)
- **integrations** — Webhooks, API keys and exports for developers: endpoints, secrets, payloads and delivery logs. Here: Expandable sample export payload, masked sample key and one-click copy (R11; at least 3 c2n components)
- **help** — Help in place: shortcuts, guided tours, hotspots and documentation pages. Here: Keyboard reference and inline keycaps (R12; at least 2 c2n components)
- **import-export** — Bringing data in and out: upload, column mapping, validation and progress. Here: Local practice file upload and progress bar (R12; at least 2 c2n components)

### Experience moments

These moments are part of the requirements even where a requirement does not name them; handle each wherever it occurs.

- **loading** — A view, panel or page of data is loading or paging in; placeholders keep the layout steady. Here: Queue load placeholders
- **empty-state** — A list, search or filter has no results, or a first-use screen has nothing yet; explain why and offer the next step. Here: No matches with reset action
- **error-recovery** — A request fails, a page is missing or the user lacks access; say what happened and offer a retry or a way out. Here: Queue failure with retry
- **action-feedback** — A change succeeds or fails without leaving the screen; confirm it, and offer undo where possible. Here: Pin confirmation with undo
- **destructive-confirm** — Deleting, rejecting, revoking or discarding asks for confirmation (and a reason where the case needs one). Here: Discard preference edits
- **icon-labels** — Icon-only buttons and compact controls name and explain themselves on hover and focus. Here: Navigation icon hint on hover or focus
- **time-display** — Times and dates read naturally and in the user's locale ("3 minutes ago", localized dates). Here: Elapsed time since event
- **page-notice** — A persistent condition the user must not miss: offline, stale or conflicting data, an expiring session, a form's error summary. Here: Persistent notes conflict warning
- **unsaved-changes** — A form or settings page with unsaved edits shows it, offers save and discard, and warns before leaving. Here: Save or discard preference changes before leaving
- **contextual-help** — A field, column, setting or metric needs an explanation without leaving the page. Here: Explain goal on demand
- **truncated-text** — Long names and descriptions cut to fit keep their full value reachable (expand, tooltip or preview). Here: Reveal clipped request title
- **status-at-a-glance** — State, counts and unread or new items are visible at a glance with text, not colour alone. Here: Textual stage pill
- **number-display** — Amounts, percentages and changes are locale-formatted, with direction where it matters. Here: Localized totals
- **copy-value** — IDs, links, codes and references can be copied in one action with confirmation. Here: Copy request ID
- **long-task** — A save, import, upload, export or bulk action takes more than a moment; show that it runs and how far. Here: Worksheet read progress
- **shortcut-hints** — Keyboard shortcuts are shown where they apply and listed in one place. Here: Command shortcut keycap
- **onboarding** — A first-time or new feature is introduced in place and can be dismissed for good. Here: Dismissible hotspot for first request
- **live-activity** — Changes by other users or background jobs are signalled without reload. Here: Live unread signal

## Technical stack

- frontend: **sveltekit** (pinned by the user — mandatory). Pinned for interactive workspaces.
- database: **postgresql** (pinned by the user — mandatory). Pinned for concurrent scheduling.
- backend: **sveltekit-server** (chosen by the Product Owner). Keep sessions and endpoints together.
- auth: **better-auth** (chosen by the Product Owner). Server sessions and password recovery.

User-pinned and rotation-assigned layers are fixed. You may replace a Product Owner choice only with a documented reason in REPORT.md. You may add any other dependency (ORM, validation, email, styling, test tools) that serves the requirements; the runner records every dependency it finds, and REPORT.md must say why each significant one was chosen.

## App contract

The app root `package.json` is the only entry point the runner uses. It must provide `build`, `test` and, when browser or accessibility tests are required, `test:e2e` and `serve:e2e` (serve the whole app, backend included, at http://127.0.0.1:4173). Scaffold a framework with its official generator, preferably into `web/` (and a separate backend into `api/`), and wire the root scripts to it. Scripts must start any database or service they need without manual steps, using a `DATABASE_URL` that defaults to a disposable local instance. Pin `@c2n/components` to the exact recorded version in the package that renders the UI.

## Supporting services

- email: Password recovery Local: **maildev** (process). Exercised by R1.

## Authentication and real-app expectations

This is a real application, not a UI mock: a server, a server-side database and server-enforced authentication.

Sign-in methods: email-password. Session: HttpOnly SameSite=Lax cookie, server sessions expire after 8 hours and sign out revokes access..

Seed accounts (document their development passwords in README.md, read real secrets from environment variables, never commit production secrets):
- learner: iris@cedar.test
- learner: luca@cedar.test
- tutor: noor@cedar.test
- admin: ana@cedar.test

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

Roles: learner, tutor, admin. Expected users: 800. Concurrent users: 30. Seed records: 5000. Expected growth per month: 450.

## Constraints

- Use @c2n/components for visible UI
- Support keyboard and touch
- Store shared changes on server across restarts

## Requirements

- R1 (must, backend): Email and password session with sign out, registration as learner, reset by single-use local email link and expiry recovery.
- R2 (must, backend): Server matrix: learners create and see only their own requests and notes. Tutor and admin see all and alone can schedule, write notes and change stages. Only admin manages program settings. Everyone controls only personal preferences, inbox and pins. Log changes by name and notify staff on request and learner on completion.
- R3 (must, ui): Accessible adaptive frame, role navigation and searchable command palette via Ctrl+K or button. All routes, including error states, support keyboard and 375px touch.
- R4 (must, ui): Show scoped totals by stage, colored bars and completion percentage against admin target. Guide newcomers to first request.
- R5 (must, ui): Server search by accent-insensitive title, sort by title, page and virtualize the grid. Keep query, order, page and animated detail drawer in URL. Optimistically pin selected rows with undo. Refresh without losing selection.
- R6 (must, ui): Two-step validated request with 1–150 character title, course typeahead, 15–120 minute duration, preferred slot and optional detail. Review before submitting once. Retain input on failure.
- R7 (must, ui): Recent board with request creation link and editable stage by drag, keyboard or touch. Persist moves and allow undo.
- R8 (must, ui): Select a request, create and revise formatted notes with bold and lists via keyboard and touch, saving safely against concurrent edits.
- R9 (must, ui): Room scheduler: create a booking for a request, move by drag and edit time or room by touch and keyboard. Persist changes and reject room overlaps.
- R10 (must, ui): Linked inbox with live unread signal via polling, mark read and open record. Show named audit events and stage durations for a request.
- R11 (must, ui): Save personal live unread indicator preference and default request sort. Show account identity, warn on unsaved changes and confirm discard. Admin updates completion goal and score bands and inspects a sample export with a masked local example key.
- R12 (must, ui): Teach completion scoring with formula, citation and shortcut guide. Preview a local text worksheet upload as an attachment, with progress and removal. No transmission.

## Acceptance scenarios

### S1 — R1, R2
1. Call the protected list anonymously
2. Register a unique learner and sign out
3. Request password reset and read MailDev through its API
4. Follow reset link and change password
5. Retry link and sign in with new password
6. Try admin page and API as learner then sign out and retry list
Expected: Anonymous access returns 401, forbidden 403 with route recovery, reset works only once and sign out invalidates access.

### S2 — R3, R4, R5
1. Open home as Noor and inspect colored totals and target explanation
2. Open commands with Ctrl+K and navigate to requests
3. Search cafe then clear, sort, scroll virtual rows and page
4. Select two, pin, undo and reload
5. Open a long title by keyboard and copy ID, close with Escape
6. Hover and focus icon action then open mobile navigation
7. Refresh under delay and retry a failed load
8. Open unknown URL and missing request URL
Expected: Counts match queue, search finds Café, pins revert, full titles accessible, focus returns. Responsive navigation, hints, placeholders, error recovery and 404 links work.

### S3 — R6, R4, R3
1. Sign in as Luca Marin on a fresh seed or equivalent new learner
2. Check zero home, requests and inbox
3. Dismiss first-use guide and start a request
4. Try blank title then enter title, search course and choose duration and slot and pick a date
5. Review and submit
6. Reload and inspect totals and full request
Expected: Empty states lead to action. Invalid submission blocked. One Requested row, accurate total and dismissed guide persist.

### S4 — R2, R4, R6, R7, R8, R9, R10
1. Iris Chen creates a uniquely titled request through the wizard
2. Noor Ali waits for live unread change and opens inbox
3. Mark read and follow the link to the request
4. In schedule book this request in a free room
5. Drag booking to another free time then edit room by keyboard or touch and reload
6. Try an overlapping session
7. On board drag card to Booked and undo
8. Move to Booked then Teaching by keyboard or touch and reload
9. Create bold notes and revise with a list then reload
10. Move to Complete
11. Iris Chen follows inbox link and checks notes and status
12. Noor Ali checks named history, stage durations and totals
13. Iris Chen attempts staff write via API and checks staff navigation
Expected: All edits persist, collision refused, handovers link correctly, totals and events agree, learner lacks staff controls and receives 403.

### S5 — R3, R11, R4
1. Open settings as Ana Costa, change default sort, attempt navigation and cancel discard then confirm discard
2. Save changed sort and live indicator preference and reload
3. Open admin by URL, inspect schema and edit goal and score tiers
4. Reveal sample key and copy it, inspect structured export
5. Reload home and check goal
Expected: Discard preserves original values, saved preferences apply, bands and target persist and export is legible.

### S6 — R3, R12
1. Use mobile menu to open help
2. Read formula, citation and shortcut guide
3. Load a local text worksheet and inspect progress and attachment then remove
4. Reload and use back and forward across help and settings
Expected: Readable formula, source and keys. File remains local, removal clears preview and routes restore correctly.

## A product in use

A real product is in use: named people with different amounts of work, months of history, records at every stage of the workflow, a newcomer who has nothing yet, and pages for when things go wrong. Build and seed the app so that anyone who signs in sees a product that has been lived in, not a demo that was just generated.

### People

Seed these people as accounts and sign in as them in tests. Their names, not the role names, appear wherever the product shows a person.

- **Iris Chen** (learner, iris@cedar.test) — Uses a phone after algebra class and has six requests. Workload: typical. Has an ordinary amount of work in several states.
- **Luca Marin** (learner, luca@cedar.test) — Starts his first course on a phone. Workload: new. Signed up and has no records yet: every list is empty and the product must guide the first step.
- **Noor Ali** (tutor, noor@cedar.test) — Handles the whole campus queue from her laptop. Workload: heavy. Owns or handles a large share of the records, so lists, totals and history are full.
- **Ana Costa** (admin, ana@cedar.test) — Runs the program and manages settings on a desktop. Workload: typical. Has an ordinary amount of work in several states.

### Lived-in data

Generate the seed from a fixed seed with Faker or a similar library, but write the domain vocabulary yourself: titles, categories, notes and names must read like this domain, in the wording of the examples below, never Latin filler or "Item 12". Spread timestamps over the whole history with realistic rhythm (working days, busier recent weeks). Keep relations coherent: every record belongs to a seeded person, later states follow earlier ones in the activity history, totals add up. The declared data traits and edge records are mixed into this data, not kept in a separate tidy set.

- History: 12 month(s). Exam season peaks, quiet summer and recent open work. Spread records across campus learners, with named changes and coherent stage histories.
- Workflow states of the main record:
  - Requested: about 10% of records
  - Booked: about 8% of records
  - Teaching: about 2% of records
  - Complete: about 80% of records
- Records read like these, in the wording of the domain:
  - "Factoring cubic equations before finals"
  - "Café survey confidence intervals"
  - "Balancing redox reactions in acid"
  - "Finding limits from a graph"
  - "Proof by induction for sums"

### Lifecycle

These acceptance scenarios follow one record through the product from creation to its final state, across roles and screens: each hand-over is visible to the next person (a list, a notification or an email with a link that opens the record), the record keeps its history, and the result shows up in totals, dashboards and activity. Test each as one continuous workflow test that signs in as each persona in turn.

- S4: roles learner, tutor; screens new, inbox, schedule, board, notes, activity

### First run

A newcomer signs in to an account with no records. Every screen must be useful when empty: say what belongs here and offer the first action, guide the first record through to success, and then show the populated state without a reload. Scenario S3, as Luca Marin.

### System pages

Design these pages with the same care as the rest, inside the application frame where the user is signed in, each saying what happened and offering a way forward. Reach each one in a workflow test.

- **not-found** — An unknown URL, or a record that does not exist or was deleted, shows a designed not-found page with a way back, and the server answers 404. In this product: Unknown route or missing request gives framed 404 and queue link.
- **forbidden** — A signed-in user who opens the URL of a screen or record their role may not see gets a designed explanation, not a blank page or a broken screen, and the server refuses the data. In this product: Restricted page gives framed 403 with home action.
- **session-expired** — When the session ends while the user works, the next action leads to sign-in with an explanation, and after signing in the user returns to where they were without losing typed input where possible. In this product: Explain expiry, sign in again and recover request draft.
- **server-unavailable** — When the API or database cannot be reached, the screen says so, keeps what is already shown and what the user typed, and recovers with a retry instead of a blank or frozen page. In this product: Failed queue load shows unavailable status and retry in frame.

## Realistic data and edge cases

Real users bring messy data and impatient, unpredictable behaviour. Seed data must vary the way production data does, and every screen must stay correct and usable while the user keeps changing their mind: typing over in-flight searches, switching views before data arrives, double-clicking, going back.

### Data the seed must contain

Generate seed and seed:perf data with an open-source generator such as @faker-js/faker (several locales) or Python Faker from a fixed random seed, so every run gets the same data, then add hand-picked edge records for each declared trait. Spread the traits across the whole dataset, not on one demo row; at least 5% of records carry one or more traits, and the first page of every list shows some.

- **long-text** in this app: 150 character titles with unbroken words in queue and drawer.
  General rule: Names, titles and option labels of 80-200 characters, and single words over 40 characters without spaces, shown in grid cells, select and combobox options, chips, breadcrumbs, dialog titles and toasts. Expected: truncation with ellipsis and the full text reachable (tooltip, title, accessible name or detail view), never overlapping or widening the layout.
- **unicode** in this app: Café and Japanese in titles, searchable without accents.
  General rule: Accented Latin, Vietnamese, CJK, emoji (including multi-code-point sequences) and combining characters. Expected: renders, sorts and searches correctly (case- and accent-insensitive search where the user would expect it).
- **rtl** in this app: Arabic mixed with Latin in queue titles.
  General rule: Arabic or Hebrew values mixed with left-to-right text. Expected: values display in the right direction without breaking the surrounding layout.
- **missing-optional** in this app: Blank details in drawer.
  General rule: Every optional field is empty, null or missing on some records. Expected: a clear placeholder, no 'undefined', 'null', 'NaN' or 'Invalid Date'.
- **extreme-numbers** in this app: 15 and 120 minute session lengths in details.
  General rule: Zero, negative, very large (billions) and many-decimal values, and currencies with 0 or 3 decimals. Expected: formatted for the locale, aligned, never overflowing the cell.
- **large-option-lists** in this app: 300 courses in request suggestions.
  General rule: Selects, comboboxes and filters with 500+ options, some near-identical. Expected: searchable, keyboard-operable, fast to open, long labels readable.
- **near-duplicates** in this app: Café and Cafe titles in queue.
  General rule: Values differing only by case, accents, whitespace or a trailing number. Expected: distinguishable in lists and pickers; uniqueness rules apply as the product defines them.
- **many-related** in this app: Many sessions per course visible in requests.
  General rule: Some records have 0 related items and some have 100+ (comments, attachments, tags, history). Expected: lists of related items paginate or virtualize; tag lists wrap or collapse with a count.
- **date-edges** in this app: Activity events around UTC month boundaries.
  General rule: Dates at midnight, month and year boundaries, DST changes, far past and far future, and identical timestamps. Expected: correct grouping and sorting, stable order for ties, the user's timezone shown consistently.
- **markup-like** in this app: Literal <em> and quotes in titles and details.
  General rule: Text containing <script>, HTML entities, quotes, backslashes, newlines and leading or trailing spaces. Expected: shown as literal text (no injection), multi-line text preserved where relevant, input trimmed only where the product says so.
- **skewed-distribution** in this app: Algebra dominates course totals in requests.
  General rule: One category holds most records, some categories are empty, one user owns thousands of records. Expected: counts, charts and filters stay readable and fast at both extremes.

### Edge cases

Each edge case is a journey like an acceptance scenario: write one Playwright workflow test titled with its ID (for example `E2 typing over in-flight searches`). Reproduce it deterministically with `e2e/chaos.js`: `outOfOrder` and `delayResponses` for slow and racing responses, `failResponses` for errors and timeouts, `holdResponses` to switch views while a request is pending, `countRequests` for double submits, `watchErrors` to fail on console errors and unhandled rejections, and `auditOverflow` to find text that overflows or is clipped without a way to read it. The usual fixes are libraries or platform features, not hand-written frameworks: AbortController or the data library's cancellation (TanStack Query, SWR, the framework's loaders), URL state for filters, optimistic updates with rollback.

#### E1 — stale-response (R5)
1. Sign in and open requests to search cafe
2. Type continuously in a search or filter while earlier requests are still in flight, with responses arriving out of order.
Expected: only the latest query's results show, the count matches, no flicker of older results, earlier requests cancelled or ignored.

#### E2 — filter-churn (R5)
1. Sign in and open requests
2. Change several filters, sort and page in quick succession.
Expected: results, counts, URL state and selection stay consistent with the final combination.

#### E3 — switch-during-load (R5)
1. Sign in and open requests then home
2. Switch view, tab or route before the current view's data has arrived, then switch back.
Expected: no stale data shown in the new view, no console errors, no duplicate requests left running, the view you return to is correct.

#### E4 — edit-while-refresh (R5)
1. Sign in and open requests with selection
2. A background refresh or live update arrives while the user is typing, has rows selected or has a dialog open.
Expected: no lost input, selection, scroll position or focus.

#### E5 — rapid-repeat (R6)
1. Sign in and open new request review
2. Double-click or repeatedly press Enter on submit, save, delete and approve.
Expected: exactly one write; the control shows progress and prevents repeats.

#### E6 — slow-network (R5)
1. Sign in and open requests
2. Responses take 2-3 seconds.
Expected: immediate feedback, skeletons the size of the content, actions disabled or queued, no layout jump when data arrives.

#### E7 — server-error (R6)
1. Sign in and open new request review
2. A request fails with 500 or times out, then succeeds on retry.
Expected: a clear error near the affected area, a retry, user input preserved, nothing left half-applied.

#### E8 — back-forward (R5)
1. Sign in and open filtered requests and a detail drawer
2. Use browser back and forward and reload across views and dialogs.
Expected: view, filters, sort, page and open record restored from the URL; no broken state.

#### E9 — empty-and-boundary (R6)
1. Sign in and open new request with a 150-character title and 15 minutes then search requests
2. Zero results, exactly one result, the last page, maximum-length input and the minimum valid value.
Expected: a helpful empty state and correct boundary behaviour.

#### E10 — resize-overflow (R5)
1. Sign in and open a long request drawer
2. Long content at 375px, rotating or resizing the window while a dialog, drawer or menu is open.
Expected: layout adapts, nothing overflows the viewport, open overlays stay positioned and usable.

#### E11 — concurrent-edit (R8)
1. Sign in and open the same lesson notes in two sessions
2. Two sessions edit or approve the same record.
Expected: the second save is detected as a conflict and the user can review and resolve it; nothing is silently overwritten.

#### E12 — session-expired (R6)
1. Sign in and open new request
2. The session expires or is revoked while the user is mid-form.
Expected: the next action asks to sign in again and the user's input is preserved or restorable.

## Performance: smooth with large data

Users must feel every interaction as instant and smooth with 100,000 records loaded by `npm run seed:perf`. Design for it from the start: server-side or indexed filtering and sorting, pagination or virtualization for long lists and grids, no layout thrash, no long main-thread tasks during input, code splitting for heavy screens. Measure, do not guess.

| ID | Kind | Interaction | Scenarios | Budget (p95, 4x CPU throttling) |
| --- | --- | --- | --- | --- |
| P1 | load | Open requests until visible rows are usable | S2 | lcpP95Ms ≤ 2500, clsMax ≤ 0.1, usableP95Ms ≤ 3000 |
| P2 | filter | Search cafe until matching rows appear | S2 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 300 |
| P3 | sort | Change title order until first visible titles reorder | S2 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 300 |
| P4 | open | Open selected row until drawer title appears | S2 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 150 |
| P5 | input | Type a query character until shown in search | S2 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 50 |
| P6 | navigate | Go from queue to home until totals render | S2 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 150, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 1000, probeDelayP95Ms ≤ 100 |
| P7 | refresh | Advance queue page until next rows render | S2 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 100, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 1500, probeDelayP95Ms ≤ 50 |
| P8 | animation | Animate request drawer into view | S2 | frameP95Ms ≤ 20, maxFrameP95Ms ≤ 50, droppedPct ≤ 5, layoutAnimations ≤ 0 |
| P9 | scroll | Scroll through virtualized queue rows | S2 | frameP95Ms ≤ 20, droppedPct ≤ 5 |
| P10 | bulk | Pin two selected rows until both show pins | S2 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 300 |
| P11 | input | Type title character until visible on new request | S3 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 50 |
| P12 | open | Open command palette until commands appear | S2 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 150 |

Budgets cover what users feel, not only speed: `maxFrameP95Ms` (the longest frozen frame), `probeDelayP95Ms` (how long a click or keypress waits while data loads), `shiftAfterDoneMax` (content jumping after the result appears), `forcedLayoutP95Ms` (forced synchronous layout), and for animations frame times plus `layoutAnimations` (animated layout properties such as width, height, top or margin; animate transform and opacity instead). Never let data loading block the UI: fetch without freezing input, render large results incrementally or virtualized, keep skeletons the size of the content they replace. Write one measurement per ID in `perf/*.perf.js` with the helpers in `perf/helpers.js` (`measureInteraction`, `measureDuringLoad` for navigate and refresh, `measureAnimation`, `measureScroll`, `measureLoad`), run `npm run seed:perf` and record results with `node tools/trial.mjs perf <trial-id>`. Report a missed budget honestly with its cause and the c2n component involved.

## Testing: workflows, not unit tests

This is a benchmark app, so put test effort into user workflows. Write one Playwright test per acceptance scenario and per edge case above, titled with its ID (for example `S3 reviewer rejects with a reason`), that follows the scenario steps through the real UI against the real backend and database, and checks the expected outcome. Use the `request` fixture inside those tests for API-level checks such as 401 and 403 responses, and axe for accessibility. Every test runs on desktop and at 375px. Do not write unit tests for components, routes or routine code; add one only for intricate pure logic where a workflow test cannot pin the cause, and keep it small. Run workflow tests against the seeded data, with its long, empty, unicode and extreme values, not against tidy fixtures. The runner reads the Playwright JSON report and fails validation when a scenario or edge case has no workflow test.

Test kinds: workflow, integration, accessibility, build, performance. Check keyboard and touch, axe, API permissions, persistence and local reset mail.

Run and record first-attempt and final checks separately. Report unmet criteria and evidence honestly.
