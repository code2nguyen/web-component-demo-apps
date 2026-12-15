# Frozen developer prompt: Permit routing studio

Original request: Create a medium c2n benchmark application.

Build an independent medium application that uses @c2n/components. Keep this product specification fixed for the trial. Explain architecture decisions in the report.

## Product

Domain: municipal building permits (city planning department)

A city building department receives permit applications on paper and online and must route each one through the right review steps (intake, zoning, fire safety, public notice, decision). Process designers draw and publish the routing of every permit type as a diagram of steps and transitions and write the long-form review handbook that tells reviewers what to check at each step; reviewers register applications, work a queue grouped by step, and move each application along the transitions the published routing allows, reading the handbook section for the step beside it.

## Architecture

A vanilla Vite frontend (rotation) talks to a small Fastify JSON API, because a plain frontend has no server of its own; the API owns validation, sessions and role rules and stays thin (about 20% of the effort). PostgreSQL holds the shared multi-user state: routing graphs and their published versions and step settings as JSONB, handbook documents as Markdown with versions, applications and their activity, and accent-insensitive search (unaccent plus trigram indexes) over 5,000 applications. Environment constraint: container images cannot be pulled in this environment (Docker Hub is rate-limited and mirrors are blocked), so no supporting service may need a container and there is no docker-compose.yml. Every service runs with runsWith "process": PostgreSQL 16 is installed locally (/usr/lib/postgresql/16/bin: initdb, pg_ctl, postgres) and is initialised into a project-local data directory and started by npm run dev; email goes to MailDev installed from npm (the maildev package, SMTP on a local port and its HTTP API for tests), also started by npm run dev. The realApp baseline item about Docker Compose is therefore met by the one-command npm run dev that starts these processes, documented in the README.

## User experience focus

This benchmark is about complex UI and user experience: 9 of 11 requirements are UI-focused. Build every screen and pattern below with c2n components wherever c2n offers them, and make each one complete: keyboard and touch operation, focus management, loading, empty and error states, responsive layout down to 375px, and clear feedback for every action.

Screens:
- **sign-in**: Email and password sign-in with a password reveal, clear errors and redirect back
- **routing-designer**: The routing of one permit type drawn as a diagram of review steps joined by labelled transitions: the designer adds, connects, moves, renames and deletes steps on a pannable, zoomable canvas by mouse, touch and keyboard, validates and publishes versions; reviewers see the published diagram read-only with each step's waiting and overdue counts
- **step-inspector**: Side panel of the routing designer for the selected step: name, responsible team, service-level target, linked handbook section and the step-kind settings form generated from that kind's settings schema
- **handbook**: The long-form review handbook of a permit type written like a document, with headings, lists, to-dos, quotes, tables and code blocks typed as Markdown shortcuts or from a slash menu, an outline of its headings, autosave and publish; reviewers read the published version
- **permit-type-settings**: Permit type details and the ordered list of documents an applicant must provide, reordered by drag, touch and keyboard
- **queue**: Applications grouped by current step in collapsible groups with counts, search, filters, sorting, bulk routing, background refresh and loading, empty and error states
- **application-detail**: Side drawer over the queue: application fields, document checklist, the handbook section for its step, routing actions allowed by the published routing, assignment and activity history
- **new-application**: Intake form for a paper application with a structured postal address, a day-month-year paper form date, a declared project value in euros and unsaved-changes protection
- **insights**: Weekly applications received and decided as filled area charts over a chosen period, with open, overdue and median-days stats and their change, linked to the queue
- **settings**: Locale and notification preferences that apply immediately and persist
- **account**: Profile with avatar, password change and active sessions with a confirmed revoke
- **notifications**: Inbox of publications and assignments with an unread count, opened from the top bar

UI patterns:
- **data-grid** — Grouped queue with sorting, selection and windowing (R5)
- **complex-form** (R2, R6)
- **dialog-drawer** (R7)
- **master-detail** (R1, R2, R7)
- **optimistic-undo** (R7)
- **bulk-actions** (R7)
- **loading-empty-error-states** (R1, R5, R8)
- **responsive-navigation** (R9)
- **drag-and-drop** (R1, R4)
- **rich-text** (R3)
- **autosave-drafts** (R1, R3)
- **combobox-typeahead** (R2, R5)
- **dashboard-charts** (R8)
- **date-range-picker** (R8)
- **toasts-notifications** (R7, R11)
- **i18n-formatting** (R6, R8, R9)
- **settings-preferences** (R9)

## c2n components: find the right one for each need

c2n has a dedicated component for every need below. Find it yourself in the documentation this trial allows (in docs mode the package README, types and custom-elements.json; in assisted mode also the c2n skill and MCP) and use it. Do not guess tag names, and do not hand-write what a c2n component does: build the frame, layouts and feedback from c2n too. A native element with a c2n equivalent needs an ai.json nativeElements entry { element, reason, files }. This trial measures how many of the expected components you find on your own: after the first-attempt checkpoint the runner reveals them in COMPONENTS.md, and the final version must use them or record a fallback.

### Centerpiece screens

Build each screen around its component and use its signature interactions in full (create, edit, move or connect, keyboard and touch); persist its state through the backend.

- **routing-designer** is built around a c2n workspace component for pipeline, workflow or dependency graph edited as nodes and edges: The routing of one permit type drawn as a diagram of review steps joined by labelled transitions: the designer adds, connects, moves, renames and deletes steps on a pannable, zoomable canvas by mouse, touch and keyboard, validates and publishes versions; reviewers see the published diagram read-only with each step's waiting and overdue counts
- **handbook** is built around a c2n workspace component for long-form documents written with headings, lists and blocks: The long-form review handbook of a permit type written like a document, with headings, lists, to-dos, quotes, tables and code blocks typed as Markdown shortcuts or from a slash menu, an outline of its headings, autosave and publish; reviewers read the published version

### Component needs

- Outline of the handbook headings that follows scrolling and jumps to a section (R3, R7)
- Step settings form generated from the settings schema of the step's kind, with validation from the schema (R2)
- Places chosen schema fields of the step settings form in the inspector's own two-column layout while fields added to the schema later still render below them (R2)
- Type-ahead pickers over 620 review teams and 350 districts (R2, R5, R6)
- Service-level target in days, 0 to 365 (R2)
- Ordered list of required documents per permit type, reordered by drag, touch and keyboard with announced moves (R4)
- Application queue grouped by current step in collapsible groups with counts and overdue totals, sorting within groups, selection and windowing (R5, R7)
- Accent- and case-insensitive server search over reference, applicant and address, clearable (R5)
- Active filter chips removable one by one (R5)
- Structured property address whose parts, order, labels and postal-code check follow the chosen country (R6)
- Date written on the paper form typed as separate day, month and year fields with a message naming the wrong part (R6)
- Declared project value in euros with two decimals (R6)
- Optional applicant phone with country code (R6)
- Intake and settings forms with submit, validation and error summary (R6, R9)
- Label, hint and inline error around each field (R2, R6)
- Applicant name, email and step name (R2, R6, R10)
- Project description and refusal reason (R6, R7)
- Permit type and locale choice (R6, R9)
- Groups of the intake form: applicant, property, project (R6)
- Application detail drawer that keeps the queue in view (R7)
- Drawer sections: details, documents, handbook, activity (R7)
- Application fields in the drawer (R7)
- Selected count and bulk routing along a shared transition (R7)
- Activity history of an application with author, time and before and after values (R7)
- Weekly applications received and decided as filled areas over time; a week links to the queue (R8)
- Period of the insights as a date range (R8)
- Open, overdue and median days to decision (R8)
- Resizable canvas and inspector in the designer; editor and outline in the handbook (R1, R2, R3)
- Application frame that adapts down to 375px (R9)
- Top bar with notification inbox and account menu (R9)
- Desktop navigation between queue, routing, handbooks, insights and settings (R9)
- Navigation at 375px (R9)
- Screen title with its primary action (R9)
- Location back from a permit type's routing or handbook (R9)
- Email and in-app notification choices per event (R9, R11)
- Password with reveal on sign-in and password change (R10)
- Primary and secondary actions (R1, R6, R7, R10)
- Inbox of publications and assignments with unread state (R11)

### Standard surfaces

- **app-frame** — The frame of every signed-in screen: application shell, top bar, primary navigation that adapts down to 375px, page titles and location. Here: Every signed-in screen: shell with top bar, side navigation on desktop and bottom navigation at 375px, page titles with primary actions and breadcrumbs back from a permit type's routing, handbook and settings. (R9; at least 4 c2n components)
- **page-layout** — How screens arrange content: resizable panes, list and detail, cards, collapsible sections, grouped fields, sticky bars and scroll regions. Here: Resizable canvas and inspector in the routing designer, editor and outline in the handbook, the application drawer with sections, the intake form in grouped sections and the insights in cards. (R1, R2, R3, R6, R7, R8; at least 4 c2n components)
- **settings** — Preferences and notification choices that persist and apply immediately. Here: The settings screen: locale, and which events reach the user by email and in the inbox, saved with a save bar. (R9, R11; at least 4 c2n components)
- **account-security** — Profile, password, two-factor sign-in, active sessions and personal tokens. Here: The account screen: profile with avatar, password change with reveal, and active sessions with last-seen time and a confirmed revoke. (R10; at least 3 c2n components)
- **activity-audit** — Who changed what and when, with the record before and after. Here: The activity history in the application drawer: who registered, assigned or routed it and when, with the step and assignee before and after each change. (R7; at least 3 c2n components)
- **notifications** — An inbox of what happened, unread counts and delivery preferences. Here: The inbox in the top bar with an unread count; each entry opens its routing version or application. (R11; at least 2 c2n components)

### Experience moments

These moments are part of the requirements even where a requirement does not name them; handle each wherever it occurs.

- **loading** — A view, panel or page of data is loading or paging in; placeholders keep the layout steady. Here: Queue rows and groups, the routing diagram, the handbook, the drawer and the insights cards while they load or page in; the top of the frame while a screen changes.
- **empty-state** — A list, search or filter has no results, or a first-use screen has nothing yet; explain why and offer the next step. Here: A queue search or filter with no match, a permit type with no steps yet (offer to add the intake step), a handbook not yet written, an insights period without applications, an empty notification inbox.
- **error-recovery** — A request fails, a page is missing or the user lacks access; say what happened and offer a retry or a way out. Here: The queue, diagram, handbook or drawer fails to load, a reviewer opens the designer's edit screen, or an application is missing: what happened and a retry or a way back.
- **action-feedback** — A change succeeds or fails without leaving the screen; confirm it, and offer undo where possible. Here: Routing one or several applications confirms the move with undo for five seconds and reports a rollback; registering an application, publishing a routing or handbook and saving settings confirm the result.
- **page-notice** — A persistent condition the user must not miss: offline, stale or conflicting data, an expiring session, a form's error summary. Here: Publishing blocked by routing problems (list of unreachable steps and steps with no path to a decision), a draft with unpublished changes, the intake form's error summary, autosave failing while offline, and a session about to expire.
- **destructive-confirm** — Deleting, rejecting, revoking or discarding asks for confirmation (and a reason where the case needs one). Here: Deleting a step with its transitions, removing a required document, refusing an application (reason required) and revoking another session ask first.
- **unsaved-changes** — A form or settings page with unsaved edits shows it, offers save and discard, and warns before leaving. Here: The intake form, the step settings in the inspector and the settings page show save and discard while edited and warn before leaving.
- **icon-labels** — Icon-only buttons and compact controls name and explain themselves on hover and focus. Here: Icon-only zoom, fit view, add step and validate buttons over the diagram, the drawer close and copy buttons, row actions and the inbox trigger name themselves on hover and focus.
- **contextual-help** — A field, column, setting or metric needs an explanation without leaving the page. Here: How the service-level target counts days, what each step-kind setting does, and how median days to decision is computed.
- **truncated-text** — Long names and descriptions cut to fit keep their full value reachable (expand, tooltip or preview). Here: Step, team, applicant and permit type names up to 200 characters in diagram nodes, group headers, queue cells, chips and the drawer title keep their full value reachable.
- **status-at-a-glance** — State, counts and unread or new items are visible at a glance with text, not colour alone. Here: Overdue and on-time state of each application, published or draft state of a routing and handbook, waiting counts on each step, and the unread count on the inbox, with text, not colour alone.
- **time-display** — Times and dates read naturally and in the user's locale ("3 minutes ago", localized dates). Here: Received and due dates in the user's locale; last saved, published and activity times as relative time.
- **number-display** — Amounts, percentages and changes are locale-formatted, with direction where it matters. Here: Declared project values in euros in the user's locale, group counts, and the change of open, overdue and median-days stats against the previous period.
- **copy-value** — IDs, links, codes and references can be copied in one action with confirmation. Here: The application reference in the drawer and the link to a published routing version can be copied in one action.

## Technical stack

- frontend: **vanilla** (assigned by framework rotation — mandatory). Assigned by the plan's frontend rotation: Vite with plain modules and the c2n custom elements, which keeps framework integration out of the way so the trial isolates c2n usage.
- backend: **fastify** (chosen by the Product Owner). A vanilla frontend has no server, so a separate small API is needed; Fastify brings JSON-schema request validation, @fastify/helmet security headers, @fastify/rate-limit for sign-in and serves the built frontend, keeping the backend thin.
- database: **postgresql** (chosen by the Product Owner). Designers and reviewers share routing versions, handbooks and applications concurrently; PostgreSQL gives transactions for publishing and routing, JSONB for flow graphs and step settings, and unaccent/trigram indexes for accent-insensitive search on 5,000 applications. Runs as a local PostgreSQL 16 process.
- auth: **better-auth** (chosen by the Product Owner). Email and password with modern hashing, database sessions in PostgreSQL that the account page can list and revoke, and a role field for designer and reviewer, without hand-written session code.

User-pinned and rotation-assigned layers are fixed. You may replace a Product Owner choice only with a documented reason in REPORT.md. You may add any other dependency (ORM, validation, email, styling, test tools) that serves the requirements; the runner records every dependency it finds, and REPORT.md must say why each significant one was chosen.

## App contract

The app root `package.json` is the only entry point the runner uses. It must provide `build`, `test` and, when browser or accessibility tests are required, `test:e2e` and `serve:e2e` (serve the whole app, backend included, at http://127.0.0.1:4173). Scaffold a framework with its official generator, preferably into `web/` (and a separate backend into `api/`), and wire the root scripts to it. Scripts must start any database or service they need without manual steps, using a `DATABASE_URL` that defaults to a disposable local instance. Pin `@c2n/components` to the exact recorded version in the package that renders the UI.

## Supporting services

- email: Email reviewers when a routing version or handbook is published and when an application is assigned to them, honouring each user's notification settings. Local: **maildev** (process). Exercised by R11. MailDev from npm runs as a Node process (SMTP plus an HTTP API that acceptance tests read) because container images such as Mailpit cannot be pulled in this environment.

## Authentication and real-app expectations

This is a real application, not a UI mock: a server, a server-side database and server-enforced authentication.

Sign-in methods: email-password. Session: httpOnly SameSite=Lax cookie with a database session, 8 hour idle expiry; sign-out and revocation from the account page invalidate the session on the server. There is no self-registration; staff accounts are seeded. Designers edit and publish routing, step settings, document checklists and handbooks and can read the queue; reviewers register and route applications and read only the published routing and handbook.

Seed accounts (document their development passwords in README.md, read real secrets from environment variables, never commit production secrets):
- designer: designer@example.test
- reviewer: reviewer@example.test
- reviewer: reviewer2@example.test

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

Roles: designer, reviewer. Expected users: 60. Concurrent users: 12. Seed records: 300. Expected growth per month: 400.

## Constraints

- Use @c2n/components for visible UI controls
- Support keyboard operation and touch on every screen, including the routing diagram and the handbook editor
- Store data on the server across reloads and restarts; routing layout and handbook content come back from the server, not from browser storage
- Every supporting service runs as a local process (no containers): PostgreSQL 16 from /usr/lib/postgresql/16/bin and MailDev from npm

## Requirements

- R1 (must, ui): A designer edits the routing of a permit type as a diagram of review steps (nodes) joined by transitions (arrows) on a pannable, zoomable canvas: add a step, connect two steps with a transition and label it (for example "approved", "needs changes"), rename, drag to reposition, and delete steps and transitions, with the same operations available by keyboard (focus a step, move it with arrow keys, start a connection and pick its target, delete) and by touch. Draft changes, including step positions, save to the server automatically with a visible saving status; reloading or opening the routing on another device shows the same steps, transitions and layout. Validate flags steps unreachable from intake and steps with no path to a decision on the canvas and in a notice, and blocks publishing until fixed; Publish creates a new numbered version. Reviewers see the published routing read-only, each step showing how many applications wait there and how many are overdue.
- R2 (must, ui): Selecting a step opens an inspector beside the diagram to edit its name, its responsible review team (chosen by type-ahead among 620 teams), its service-level target in days (0-365) and the handbook section reviewers read at that step. Each step kind (intake, review, inspection, public notice, decision) has its own settings defined as a JSON Schema stored on the server (for example notice days and publication channel for public notice, inspection type and required certification for inspection); the inspector generates the settings form from the kind's schema with validation from it, places the key fields in its own two-column layout, and still renders below them any field the schema gains later without code changes. Unsaved inspector edits show save and discard and warn before selecting another step.
- R3 (must, ui): Each permit type has a long-form review handbook that designers write like a document: headings, paragraphs, bulleted and numbered lists, to-do items, quotes, dividers, links, simple tables and code blocks, created by typing Markdown shortcuts ("# ", "- ", "[] ", "> ") or from a slash menu, with a formatting toolbar on selected text and a format bar on touch screens. An outline of the headings follows scrolling and jumps to a section. Edits autosave with a visible saving and last-saved status; the draft is restored exactly after a reload; Publish makes the draft the version reviewers read. Reviewers open the published handbook read-only, including beside an application at the section linked to its current step.
- R4 (must, ui): Designers maintain, per permit type, the ordered list of documents an applicant must provide (site plan, proof of ownership…): add, rename and remove items (removal asks first) and reorder them by dragging, by touch and by keyboard with each move announced to screen readers. The order persists on the server and is the order reviewers see in each application's document checklist.
- R5 (must, ui): Reviewers work an application queue shown as a table grouped by current routing step, each group collapsible with its count and its number of overdue applications. A search box over reference, applicant and address runs on the server, accent- and case-insensitive; filters by permit type, district (350, by type-ahead) and overdue show as removable chips; rows sort within their groups by received or due date; thousands of rows scroll smoothly. The queue shows placeholders while loading, an explanation when nothing matches, and an error with retry. It refreshes in the background every 30 seconds and on demand without blocking typing, collapsing groups, losing the selection or making rows jump; filters, sort and open groups live in the URL.
- R6 (must, ui): A reviewer registers a paper application in a grouped form: permit type, applicant name, optional email and phone with country code, the property address as a structured postal address whose parts, order and postal-code rule follow the chosen country (defaulting to the city's country) plus the district by type-ahead, the date written on the paper form typed as separate day, month and year fields (never in the future; a message names the wrong part, for example an impossible month), the declared project value in euros (0.00 to 10,000,000,000.00) and a description. Errors show inline and in a summary that links to each field; unsaved changes show save and discard and leaving asks first. The new application enters the first step of the permit type's published routing.
- R7 (must, ui): Opening an application shows a detail drawer that slides in over the queue with its fields, its document checklist (ticks persist), the handbook section for its current step, a copyable reference, its assignee (changeable by type-ahead among reviewers) and its activity history with author, time and the step and assignee before and after each change. Routing actions are exactly the transitions leaving the current step in the published routing. A move applies at once, a toast offers undo for five seconds, and a server failure rolls it back with an error. Following a transition into a refusal requires a reason in a confirmation dialog. Reviewers can select several applications in the same step and move them along one shared transition in bulk, with the same undo and rollback.
- R8 (must, ui): An insights screen charts applications received and decided per week over a chosen date range (default the last 12 weeks) as filled area series, filterable by permit type, with stats for open, overdue and median days to decision and their change against the previous period of equal length. Hovering or keyboard focus on a week shows its values; selecting a week opens the queue filtered to applications received that week; an accessible table presents the same numbers. Weeks with no applications show zero, and weeks spanning a year boundary are not split.
- R9 (must, ui): Every screen, the routing diagram and handbook editor included, works at a 375px width with adaptive navigation (side navigation on desktop, bottom navigation on phones), page titles and breadcrumbs. Each user chooses their locale (English, French, Vietnamese, Japanese) and which events they receive by email and in the inbox on a settings page that shows save and discard while edited; dates and amounts reformat immediately and the choice persists across reloads and devices.
- R10 (must, backend): Staff sign in with email and password, stay signed in across reloads until sign-out, expiry or revocation, and every page and API except sign-in requires a session (anonymous API calls get 401). An account page lets users change their password and see and revoke their other sessions. Only designers may change routing, step settings, document lists and handbooks or publish them; only reviewers may register, assign and route applications; the server enforces both with 403, and the UI hides or disables what the role cannot do.
- R11 (must, backend): Publishing a routing version or a handbook emails every reviewer the permit type, version number and a link, and assigning an application emails the new assignee its reference, applicant and current step; the same events appear in an in-app inbox with an unread count. Each user's notification settings decide which emails and inbox entries they receive.

## Acceptance scenarios

### S1 — R1, R9
1. Sign in as the designer and open the routing of a permit type that has no steps yet; check the empty state and its offer to add the intake step.
2. Open the seeded "Building permit – single-family house" routing; hover and focus each icon-only canvas button (zoom, fit, add step, validate) and read its name.
3. Add a step by mouse, rename it "Fire safety review", connect "Zoning review" to it with a transition labelled "approved" and connect it to "Decision"; drag it to a new position.
4. With the keyboard only, add another step, move it with arrow keys, connect it from an existing step, then delete a transition and confirm deleting a step with its transitions.
5. Run Validate while one step is unreachable: the problem shows on the canvas and in a notice and Publish is refused; fix it, publish and copy the published version link.
6. Reload and open the same routing in a second browser context at 375px; drag a step by touch.
7. Sign in as a reviewer and open the published routing.
Expected: Every edit appears immediately with a visible saving status and survives reload with identical steps, labels and positions in both contexts; the keyboard and touch paths work; validation names the unreachable step and blocks publishing until fixed; publishing shows a toast and a new version number; the reviewer sees the published version read-only with waiting and overdue counts per step and no editing affordance.

### S2 — R2
1. As the designer select a public-notice step: the inspector shows name, team, service-level target, handbook section and the generated settings fields for that kind (notice days, publication channel).
2. Type "north resid" in the team field and choose a team with a long name using arrow keys and Enter.
3. Enter -1 and then 400 as the target, open the help next to the target, then enter 0 and 365.
4. Change a setting, then select another step without saving and choose to stay; save.
5. Add a new property to the public-notice settings schema through the API or seed and reload the inspector.
Expected: The team list filters among 620 teams and keeps long names readable; out-of-range targets and invalid settings are refused with field messages and 0 and 365 are accepted; selecting another step with unsaved edits warns first; after saving and reload the values persist; the new schema property appears in the form below the hand-placed fields without any code change.

### S3 — R3
1. As the designer open the handbook of a permit type with no handbook yet and check the empty state.
2. Type "# Zoning review", a paragraph, "- " for a bulleted list of three items, "[] " for two to-do items and "> " for a quote; insert a table and a divider from the slash menu; select a word and make it bold from the toolbar.
3. Watch the saving status, reload, and compare the document block by block.
4. Use the outline to jump to a heading; publish.
5. Sign in as a reviewer, open the published handbook read-only, then open an application in the zoning step and its handbook tab.
6. At 375px as the designer, edit a list item with the format bar.
Expected: Each shortcut becomes the right block; the saving and last-saved status is visible; after reload every block, list, table and formatting is identical; the outline lists the headings and jumps to them; the reviewer cannot edit and sees the published version, and the application's handbook tab opens at the section linked to its step.

### S4 — R4
1. As the designer open a permit type's required documents and add "Structural calculations".
2. Drag it to the top by mouse, move another item down two places with the keyboard, and listen for the announcements.
3. Remove one item after confirming; reload.
4. At 375px reorder an item by touch.
5. As a reviewer open an application of that permit type and its document checklist.
Expected: Items reorder smoothly with each keyboard move announced; removal asks first; the new order survives reload and is the order of the application's checklist.

### S5 — R5
1. Sign in as a reviewer with 300 seeded applications and open the queue.
2. Collapse and expand a step group; check each group's count and overdue number.
3. Search "eglise", then filter by a district chosen by type-ahead and overdue only; remove one chip.
4. Sort a group by due date, then by received date; hover a truncated applicant name.
5. Filter to an empty result, then make the API fail once and retry.
6. Select two rows and type in the search box while a background refresh brings in an application routed by another reviewer.
Expected: Placeholders show while loading; every visible row matches the search and filters including accented matches; counts and overdue numbers match the rows; sorting is correct within groups; full names are reachable; the empty state explains how to clear filters; the error offers a working retry; during the refresh typing stays responsive, groups stay as the user left them, the selection is kept and the moved application changes group without other rows jumping.

### S6 — R6
1. As a reviewer open the new-application form and submit it empty; follow a link in the error summary.
2. Choose a permit type, enter an applicant name, switch the address country to Japan and back and fill the address, choose a district by type-ahead.
3. Type the paper form date as 31 / 13 / 2025, then a date in the future, then 29 / 02 / 2024.
4. Enter the project value 0.01, then 4800000000, then nonnumeric text; leave email and phone empty and submit.
5. Start another application, type a name and try to leave the page.
Expected: The summary links focus each invalid field; the address shows the parts and postal-code check of the chosen country; the date fields name the wrong part (month) and refuse the future date; the valid application is created with its values formatted in the queue and drawer and placed in the first step of the published routing; empty optional fields show placeholders, never "undefined"; leaving with unsaved changes asks first.

### S7 — R7
1. As a reviewer open an application from the queue; check the details, document checklist, handbook section, activity history, and copy the reference.
2. Tick two documents; assign the application to reviewer2 by type-ahead.
3. Route it along an allowed transition; press undo in the toast; route it again and let the toast expire.
4. Choose the refusal transition on another application without a reason, then with a reason.
5. Select three applications in the same step and move them in bulk; then make the bulk endpoint fail and move two others.
6. Close the drawer, reload and reopen the first application.
Expected: The drawer slides in with focus inside and the queue still visible on desktop; only the transitions of the published routing are offered; moves show at once, undo restores the previous step on screen and server, expired moves persist; refusal is blocked until a reason is given; the failed bulk move rolls back with an error; closing returns focus to the row; after reload ticks, assignee, steps and a new activity entry with before and after values are present.

### S8 — R8
1. Open insights as a reviewer; read the stats and their change.
2. Choose a 26-week range spanning a year boundary and filter to one permit type.
3. Hover a week, then move between weeks with the keyboard; open the accessible table.
4. Select a week to open the queue; choose a range with no applications.
Expected: Chart, stats and table agree with the seeded data and show zero for empty weeks; the year-boundary week is one bucket; values are locale-formatted and changes show direction; the selected week opens the queue filtered to applications received that week; the empty range shows an explanation.

### S9 — R9
1. At 375px navigate between queue, routing, handbook, insights, settings and account with the bottom navigation and breadcrumbs.
2. Repeat the core steps of S1, S3, S5 and S7 at 375px.
3. On settings, switch the locale to Vietnamese and turn off emails for publications; try to leave before saving, then save.
4. Reload and sign in on another browser context.
Expected: Nothing scrolls horizontally and every action is reachable at 375px; leaving with unsaved settings warns; after saving dates and amounts reformat immediately and stay so after reload and on the other context.

### S10 — R10
1. Open the app signed out; sign in with a wrong password, then as the reviewer, revealing the password before submitting.
2. Reload, then sign out and press Back.
3. Call the applications and routing APIs without a session.
4. As the reviewer, call the routing update and publish endpoints and open the designer's edit screen; as the designer, call the route-application endpoint.
5. Sign in from a second context, open the account page in the first, revoke the other session after confirming, and change the password.
Expected: The wrong password shows an error that does not say which field was wrong; the session survives reload; after sign-out Back returns to sign-in; anonymous calls get 401; wrong-role calls get 403 and change nothing, and the UI shows an access error with a way back; the revoked context is signed out on its next request; the new password works.

### S11 — R11
1. Clear the local MailDev mailbox through its API.
2. As the designer publish a routing version and a handbook.
3. As a reviewer assign an application to reviewer2.
4. Read the mailbox through the MailDev API.
5. Sign in as reviewer2, open the inbox, check the unread count, and open an entry.
6. Turn off publication emails for reviewer2 in settings and publish again.
Expected: Each reviewer received one email per publication with permit type, version and link, and reviewer2 one assignment email with reference, applicant and step, all captured locally; the inbox count matches the new events, opening an entry marks it read and opens its routing or application; after the setting change reviewer2 gets no publication email but still the inbox entry if enabled.

## Realistic data and edge cases

Real users bring messy data and impatient, unpredictable behaviour. Seed data must vary the way production data does, and every screen must stay correct and usable while the user keeps changing their mind: typing over in-flight searches, switching views before data arrives, double-clicking, going back.

### Data the seed must contain

Generate seed and seed:perf data with an open-source generator such as @faker-js/faker (several locales) or Python Faker from a fixed random seed, so every run gets the same data, then add hand-picked edge records for each declared trait. Spread the traits across the whole dataset, not on one demo row; at least 5% of records carry one or more traits, and the first page of every list shows some.

- **long-text** in this app: permit type names up to 90 characters, step names of 80-150 characters including one unbroken 45-character word, review team names up to 120 characters, applicant names and project descriptions up to 200 characters; shown in flow nodes and edge labels, queue group headers and cells, the team combobox, filter chips, the drawer title, breadcrumbs, handbook outline and toasts.
  General rule: Names, titles and option labels of 80-200 characters, and single words over 40 characters without spaces, shown in grid cells, select and combobox options, chips, breadcrumbs, dialog titles and toasts. Expected: truncation with ellipsis and the full text reachable (tooltip, title, accessible name or detail view), never overlapping or widening the layout.
- **unicode** in this app: applicants, streets and cities in Vietnamese, French, German and Japanese with emoji ("Nguyễn Thị Hương", "12 Rue de l'Église", "Hauptstraße 5", "東京都港区 🏗️"); handbook headings in Japanese; queue search for "eglise" or "nguyen" finds the accented records.
  General rule: Accented Latin, Vietnamese, CJK, emoji (including multi-code-point sequences) and combining characters. Expected: renders, sorts and searches correctly (case- and accent-insensitive search where the user would expect it).
- **rtl** in this app: some applicant names and project descriptions in Arabic or Hebrew mixed with Latin text and numbers, in the queue cells, drawer and notification inbox.
  General rule: Arabic or Hebrew values mixed with left-to-right text. Expected: values display in the right direction without breaking the surrounding layout.
- **missing-optional** in this app: applications without phone, email, unit, declared project value or assignee; steps without a team, service-level target or handbook section; a permit type with no handbook yet and no required documents; users without an avatar.
  General rule: Every optional field is empty, null or missing on some records. Expected: a clear placeholder, no 'undefined', 'null', 'NaN' or 'Invalid Date'.
- **markup-like** in this app: project descriptions and step names containing <script>alert(1)</script>, <b>bold</b>, &amp;, quotes, backslashes and line breaks, and handbook paragraphs that mention literal HTML tags; shown as literal text in the queue, drawer, flow nodes, emails, toasts and the handbook.
  General rule: Text containing <script>, HTML entities, quotes, backslashes, newlines and leading or trailing spaces. Expected: shown as literal text (no injection), multi-line text preserved where relevant, input trimmed only where the product says so.
- **extreme-numbers** in this app: declared project values of 0, 0.01 and 4,800,000,000.00 EUR; service-level targets of 0 and 365 days; days overdue in the hundreds; one step holding 3,000 applications in seed:perf; weekly counts from 0 to 400 in the insights chart and stats.
  General rule: Zero, negative, very large (billions) and many-decimal values, and currencies with 0 or 3 decimals. Expected: formatted for the locale, aligned, never overflowing the cell.
- **large-option-lists** in this app: 620 review teams (many sharing long prefixes such as "Zoning Review – North District – Residential 1/2/3") in the step team combobox, 350 districts in the intake form and queue filter, and 40 permit types.
  General rule: Selects, comboboxes and filters with 500+ options, some near-identical. Expected: searchable, keyboard-operable, fast to open, long labels readable.
- **near-duplicates** in this app: applicants and streets that differ only by accents, case or a trailing number ("Rue de l'Eglise", "rue de l'Église", "Rue de l'Église 2"), and steps named "Zoning review" and "Zoning Review 2" in the same routing.
  General rule: Values differing only by case, accents, whitespace or a trailing number. Expected: distinguishable in lists and pickers; uniqueness rules apply as the product defines them.
- **date-edges** in this app: applications received at midnight on month and year boundaries, on DST change days, several with the same timestamp, paper forms dated decades ago and due dates on 29 February 2028; week buckets in the insights chart across the year boundary and the queue's due-date sort must place them correctly.
  General rule: Dates at midnight, month and year boundaries, DST changes, far past and far future, and identical timestamps. Expected: correct grouping and sorting, stable order for ties, the user's timezone shown consistently.
- **skewed-distribution** in this app: one step holds 60% of open applications while several steps are empty, one district owns 2,000 of the seed:perf records, and most permit types have only a handful of applications.
  General rule: One category holds most records, some categories are empty, one user owns thousands of records. Expected: counts, charts and filters stay readable and fast at both extremes.

### Edge cases

Each edge case is a journey like an acceptance scenario: write one Playwright workflow test titled with its ID (for example `E2 typing over in-flight searches`). Reproduce it deterministically with `e2e/chaos.js`: `outOfOrder` and `delayResponses` for slow and racing responses, `failResponses` for errors and timeouts, `holdResponses` to switch views while a request is pending, `countRequests` for double submits, `watchErrors` to fail on console errors and unhandled rejections, and `auditOverflow` to find text that overflows or is clipped without a way to read it. The usual fixes are libraries or platform features, not hand-written frameworks: AbortController or the data library's cancellation (TanStack Query, SWR, the framework's loaders), URL state for filters, optimistic updates with rollback.

#### E1 — stale-response (R5)
1. Sign in as a reviewer and open the queue
2. Make search responses arrive in reverse order
3. Type "église" one character at a time without pausing, then delete two characters and type "se"
Expected: The queue ends showing only matches for the final text with matching group counts, older results never flash in, and no console error appears.

#### E2 — filter-churn (R5)
1. Quickly set a permit type, a district, overdue only, sort a group by due date, collapse two groups, then clear the permit type
2. Reload the page
Expected: Rows, counts, open groups and the URL match the final combination before and after the reload.

#### E3 — switch-during-load (R1, R5)
1. Hold queue responses pending
2. Open a routing before the queue data arrives, then release the queue responses
3. Return to the queue
Expected: The routing screen never shows queue data or errors, and the queue shows correct current data when reopened.

#### E4 — edit-while-refresh (R5, R7)
1. As a reviewer select three rows, collapse a group and start typing in the search box
2. Trigger the background refresh with an application moved by another session
Expected: Selection, typed text, focus, collapsed groups and scroll position survive; the moved application updates in place or changes group without other rows jumping.

#### E5 — rapid-repeat (R1, R6, R7)
1. Double-click Register on a valid new application
2. Press Enter twice on a routing action in the drawer
3. Double-click Publish on a valid routing
Expected: Exactly one application, one move and one new version are recorded (one write request each) and only one email is sent per publication.

#### E6 — slow-network (R1, R3, R5, R7)
1. Delay every API response by 2.5 seconds
2. Open the queue, change a filter, open a drawer, then open a routing and a handbook
Expected: Placeholders the size of the content show at once, controls stay responsive, actions that need data are disabled with progress, and nothing jumps when data arrives.

#### E7 — server-error (R1, R3, R7)
1. Fail the next routing draft save and the next handbook autosave with 500
2. Fail the next bulk move with a timeout
3. Retry each
Expected: A clear notice says the draft is not saved while the edits stay on screen; the bulk move rolls back with an error; each retry succeeds and nothing is applied twice.

#### E8 — back-forward (R1, R5, R7)
1. Filter the queue, open an application drawer, open its routing, then press Back, Back, Forward and reload
Expected: Each step restores the matching filters, open groups, open drawer or routing from the URL, and focus lands on a sensible element.

#### E9 — empty-and-boundary (R2, R5, R6)
1. Search for text that matches nothing, then text that matches exactly one application
2. Set a step's target to 0 and to 365
3. Register an application with a 2,000-character description, the project value 10,000,000,000.00 and a paper form dated today
Expected: A helpful empty state with a way to clear filters, a correct single result in its group, and the boundary values accepted and displayed without overflow.

#### E10 — resize-overflow (R1, R7, R9)
1. At 375px open the routing with the longest step names and the application with the longest applicant, address and description
2. Open the team combobox in the inspector
3. Resize to desktop and back while the drawer is open
Expected: Long values truncate or wrap with the full text reachable, nothing overflows the viewport, and the diagram, drawer and combobox stay positioned and usable.

## Performance: smooth with large data

Users must feel every interaction as instant and smooth with 5,000 records loaded by `npm run seed:perf`. Design for it from the start: server-side or indexed filtering and sorting, pagination or virtualization for long lists and grids, no layout thrash, no long main-thread tasks during input, code splitting for heavy screens. Measure, do not guess.

| ID | Kind | Interaction | Scenarios | Budget (p95, 4x CPU throttling) |
| --- | --- | --- | --- | --- |
| P1 | load | Cold load of the queue as a reviewer until the first groups with their counts and the first rows are visible | S5 | lcpP95Ms ≤ 2500, clsMax ≤ 0.1, usableP95Ms ≤ 3000 |
| P2 | filter | Choose the overdue filter and a district until the groups, counts and rows reflect both filters | S5 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 300 |
| P3 | open | Open an application from the queue until the drawer shows its details and routing actions | S7 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 150 |
| P4 | input | Type a character in the handbook editor of a 3,000-word handbook until it is painted | S3 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 50 |
| P5 | drag | Drag a step of a 40-step routing across the canvas until it and its transitions follow the pointer | S1 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 50 |
| P6 | navigate | Move from the queue to insights until the chart and stats show data, then back until the queue rows are visible | S8 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 150, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 1000, probeDelayP95Ms ≤ 100 |
| P7 | refresh | Trigger the queue refresh (button or 30-second timer) on 5,000 applications while typing in the search box, until an application routed in another session shows in its new group | S5 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 100, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 1500, probeDelayP95Ms ≤ 50 |
| P8 | animation | Open and close the application drawer and watch its slide transition | S7 | frameP95Ms ≤ 20, maxFrameP95Ms ≤ 50, droppedPct ≤ 5, layoutAnimations ≤ 0 |

Budgets cover what users feel, not only speed: `maxFrameP95Ms` (the longest frozen frame), `probeDelayP95Ms` (how long a click or keypress waits while data loads), `shiftAfterDoneMax` (content jumping after the result appears), `forcedLayoutP95Ms` (forced synchronous layout), and for animations frame times plus `layoutAnimations` (animated layout properties such as width, height, top or margin; animate transform and opacity instead). Never let data loading block the UI: fetch without freezing input, render large results incrementally or virtualized, keep skeletons the size of the content they replace. Write one measurement per ID in `perf/*.perf.js` with the helpers in `perf/helpers.js` (`measureInteraction`, `measureDuringLoad` for navigate and refresh, `measureAnimation`, `measureScroll`, `measureLoad`), run `npm run seed:perf` and record results with `node tools/trial.mjs perf <trial-id>`. Report a missed budget honestly with its cause and the c2n component involved.

## Testing: workflows, not unit tests

This is a benchmark app, so put test effort into user workflows. Write one Playwright test per acceptance scenario and per edge case above, titled with its ID (for example `S3 reviewer rejects with a reason`), that follows the scenario steps through the real UI against the real backend and database, and checks the expected outcome. Use the `request` fixture inside those tests for API-level checks such as 401 and 403 responses, and axe for accessibility. Every test runs on desktop and at 375px. Do not write unit tests for components, routes or routine code; add one only for intricate pure logic where a workflow test cannot pin the cause, and keep it small. Run workflow tests against the seeded data, with its long, empty, unicode and extreme values, not against tidy fixtures. The runner reads the Playwright JSON report and fails validation when a scenario or edge case has no workflow test.

Test kinds: workflow, integration, accessibility, performance, build. Exercise every requirement with the messy seeded data; prove authentication and authorization through direct API calls as well as the UI; read MailDev's HTTP API to prove emails; use both centerpieces fully (create, connect or format, move, keyboard, touch, 375px, reload from the server); judge each UI pattern on desktop and at 375px.

Run and record first-attempt and final checks separately. Report unmet criteria and evidence honestly.
