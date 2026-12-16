# Frozen developer prompt: Dock appointment booking for a cold-store distribution centre

Original request: medium

Build an independent medium application that uses @c2n/components. Keep this product specification fixed for the trial. Explain architecture decisions in the report.

## Product

Domain: warehouse dock scheduling and yard operations

Waalhaven Cold Store in Rotterdam has twelve dock doors working around the clock and several hundred hauliers who want a slot. Today slots are agreed by phone and a shared spreadsheet, so doors are double-booked, frozen loads wait in the yard and the site pays detention for trucks it kept too long. Dock schedulers need one week plan per door that they can rearrange in seconds, carrier dispatchers need to request a slot and talk to the site about one specific booking, and the gate crew needs a phone screen that says who is due, who is waiting and how much free time each truck has left.

## Architecture

A React single-page app (assigned by rotation) for the planner, conversation and gate screens, talking to one small TypeScript API that owns the rules that must not be decided in the browser: no two bookings overlap on a door, temperature-controlled loads only go to doors 1 to 4, carriers see only their own company, and detention is calculated from recorded gate times. PostgreSQL is what a multi-user booking system with overlap rules and accent-insensitive search would run on in production (exclusion constraints, the unaccent extension). Conversation messages and planner changes are pushed to open screens from the API process itself; one site with about 25 concurrent users does not justify a separate message broker. Email goes over SMTP to a local mailbox. The site works in one timezone, Europe/Amsterdam, and every time is stored in UTC and shown in site time.

## User experience focus

This benchmark is about complex UI and user experience: 9 of 12 requirements are UI-focused. Build every screen and pattern below with c2n components wherever c2n offers them, and make each one complete: keyboard and touch operation, focus management, loading, empty and error states, responsive layout down to 375px, and clear feedback for every action.

Screens:
- **sign-in**: Email and password sign-in with clear errors, the product wordmark and a return to the page that was asked for
- **overview**: Home after sign-in. Schedulers see the site right now: trucks due, in the yard, at a door and late, the status of each of the twelve doors, requests waiting for an answer and detention outstanding. Carriers see their own upcoming bookings, requests still waiting and unread conversations
- **planner**: Scheduler workspace: one week of bookings on one door as time blocks that are created, moved and resized directly; the door and the week are in the URL
- **booking-sheet**: Side sheet opened from a planner block with the booking summary, quick actions and a link to the full booking
- **day-sheet**: Gate and dock crew screen for one day, used on a phone: pick the day, see arrivals by stage, check a truck in by its reference and move it through the gate with one tap
- **bookings**: Data grid of all bookings (carriers: their own) with server search, filters, sorting, paging and column choice held in the URL
- **booking-new**: Form to request or create a booking
- **booking-detail**: One booking: facts, status and next actions, load attributes, the dock crew checklist and the history of changes
- **decline-dialog**: Dialog in which a scheduler declines a request and must give the carrier a reason
- **booking-edit**: The booking form filled with an existing booking for changes
- **messages**: List of booking conversations with the last message, time and unread count, newest activity first
- **conversation**: The conversation about one booking between the carrier dispatchers and the dock schedulers, live, with the booking summarized at the top
- **detention**: Outstanding detention charges per carrier by age, with totals; carriers see their own company only
- **charges-sheet**: Side sheet listing the individual charges behind one carrier and age bucket, where a scheduler marks charges settled
- **turnaround**: Scheduler analysis of how long trucks spend on site: the spread of turnaround times per door, carrier or weekday for a period, and punctuality
- **notifications**: Inbox of what happened to the user's bookings, with unread state; each entry opens its booking or conversation
- **settings**: Regional format, clock, color scheme and which emails to receive; applied immediately and kept
- **account**: Profile, password change and active sessions with revoke

UI patterns:
- **complex-form** (R1)
- **combobox-typeahead** (R1, R2)
- **inline-editing** — Load attributes as name and value rows; checklist items edited in place (R1, R5)
- **data-grid** (R2)
- **date-range-picker** (R2, R8)
- **loading-empty-error-states** (R2, R3, R4, R6)
- **calendar-timeline** (R3, R6)
- **drag-and-drop** (R3)
- **optimistic-undo** (R3, R7)
- **dialog-drawer** (R3, R5, R7)
- **master-detail** (R4)
- **real-time-updates** (R4, R6)
- **bulk-actions** (R7)
- **dashboard-charts** (R8)
- **responsive-navigation** (R9)
- **theming-dark-mode** (R9)
- **i18n-formatting** (R7, R9)
- **settings-preferences** (R9, R12)
- **toasts-notifications** (R12, R3)

## Screens and navigation

This is a multi-screen product, not one page with tabs. Every screen below has its own URL: it opens directly from that URL after sign-in, survives a reload, works with back and forward, and is reachable from the application navigation (or from the record it belongs to). Overlays open on top of their screen. Give each screen a clear title, its own primary action and a layout suited to its job; do not stack unrelated features on one page.

- **sign-in** at `/sign-in`
- **overview** at `/overview`
- **planner** at `/planner`
- **day-sheet** at `/day/:date`
- **bookings** at `/bookings`
- **booking-new** at `/bookings/new`
- **booking-detail** at `/bookings/:id`
- **booking-edit** at `/bookings/:id/edit`
- **messages** at `/messages`
- **conversation** at `/messages/:bookingId`
- **detention** at `/detention`
- **turnaround** at `/turnaround`
- **notifications** at `/notifications`
- **settings** at `/settings`
- **account** at `/account`

Overlays:
- **booking-sheet** opens within planner
- **decline-dialog** opens within booking-detail
- **charges-sheet** opens within detention

## Design direction

A product people would pay for looks designed, not assembled. This case freezes a design direction for this one product. Apply it everywhere through the c2n theme: set the theme tokens (color, typography, radius, spacing, density) once, in one place, and let every c2n component inherit them. Do not restyle components one by one, do not reach into shadow DOM, and do not write a parallel set of hand-made controls to get a look. When a token or part you need does not exist, that is a c2n finding: record it and use the nearest documented option.

### Brand

**Bayline** — A control-room tool for a loading dock at three in the morning: blunt, exact about time and doors, readable at arm's length on a gatehouse phone, with nothing decorative.

References:
- Opendock: the week of appointments per dock is the home of the product and gets the whole width; everything else is a way into or out of it
- An airport departure board: one booking per row, time first in fixed-width figures, status as a short word at the same place on every row, lateness the only thing allowed to shout
- Linear: compact lists, quiet chrome, keyboard-first movement and no cards around working surfaces

### Colors

- Primary: #C2410C
- Neutral: #57534E
- Accent: #0E7490
- Scheme: both
- Usage: Warm graphite neutrals: paper-warm off-white surfaces in the light scheme, near-black warm charcoal in the dark scheme that the gatehouse and night shift use. The high-visibility orange primary is spent only on the one main action of a view, the active navigation entry, the selected block or row and the "now" line of the planner and day sheet; in the dark scheme the primary button is a lighter orange with dark text so it keeps AA contrast. The cold cyan accent marks temperature-controlled loads (chilled, frozen) and nothing else, always with the word. Orange is never a status: late and waiting use the danger tone with minutes in words, completed is neutral grey, and every status is a word, not a color alone.

### Typography

- Interface: "IBM Plex Sans", system-ui, -apple-system, "Segoe UI", sans-serif (bundled locally from the @fontsource/ibm-plex-sans package)
- Display: "IBM Plex Mono", ui-monospace, "SF Mono", Menlo, monospace (bundled from @fontsource/ibm-plex-mono); used only for clock times, door numbers, booking references, trailer plates and container numbers, never for prose
- Scale: Page titles 22px semibold, section titles 15px semibold in sentence case, body and table text 14px regular, captions and column headers 12px medium. Clock times and door numbers in the mono face at 14px medium in rows and 20px semibold on the day sheet and door tiles. All figures tabular; amounts, pallets and minutes right-aligned.

### Density and shape

- Density: compact
- Shape: Squared and flat: 2px corners on controls, blocks and tiles, 1px hairline borders to separate regions, no shadows except on sheets, dialogs and menus. Planner blocks are solid tinted rectangles by status with the text inside, no colored stripe on one edge and no gradients.

### Voice

Short, operational and specific, sentence case, no exclamation marks, no apologies. Name the door, the time and the reference, and say what to do next: "Door 4 is taken 14:00–15:30 by BK-104233. Pick another time or door." rather than "Oops, something went wrong."

### Principles

- Time is 24-hour site time in the mono face ("14:05", never "2:05 PM" unless the user chose a 12-hour clock), a window is written "14:00–15:30", and the site timezone is named once on every screen that shows times.
- A booking reads the same everywhere it appears (grid row, planner block, day sheet row, conversation header, notification, email): time window, door, carrier, reference, status, in that order.
- Door numbers, references, plates and container numbers are set in mono capitals, are never cut in the middle, and can be copied where they are shown in full.
- Lateness is the loudest thing on a screen: a truck more than 15 minutes late, or past its free time, shows the minutes in the danger tone at the start of its row; nothing else uses that tone.
- Working surfaces (planner, day sheet, grid, conversation, detention table) use the full width with no card around them; forms and settings are held to a 720px column.
- Phone screens are for the gate: one column, the primary action fixed at the bottom within thumb reach, targets at least 48px, readable in the dark scheme outdoors at night.
- Temperature-controlled loads carry the cyan mark with the word "Chilled" or "Frozen" wherever the booking appears, so a frozen load is never sent to an ambient door by mistake.

### Craft rules for every screen

- Hierarchy: one page title, one primary action per view, and secondary actions visibly quieter. A screen where everything has the same weight is unfinished.
- Spacing: one spacing scale, used consistently. Related things sit closer than unrelated things; align edges to the page grid.
- Width: constrain reading text and forms to a comfortable measure; let grids, boards and planners use the full width.
- Typography: at most two typefaces and a small set of sizes and weights. Balance headings (text-wrap: balance) and use tabular numbers for amounts, counts, dates and table columns.
- Color: neutral surfaces first. Spend the primary color on the main action, the active navigation item and selection; keep status colors for status. Text meets WCAG AA contrast on its background in every scheme.
- Real content: the product name and a simple wordmark in the frame, real labels, helpful empty states and seed data that reads like this domain. No lorem ipsum, no "Item 1", no developer wording in the interface.
- States look designed too: loading, empty, error, disabled, hover, focus and selected states follow the same direction as the default state.
- Touch and motion: targets at least 44px on a phone; motion is short, purposeful and respects prefers-reduced-motion.
- Avoid the generic generated look: gradient headings, a card inside a card, an accent stripe down one side of a rounded box, an icon tile above every heading, centered text everywhere, gray text on colored backgrounds.

The runner writes this direction to DESIGN.md. After the final check, run `node tools/trial.mjs design <trial-id>` (add `--url` with the running app to scan rendered pages at desktop and phone widths); it records what a pinned anti-pattern detector finds in `ai.metrics.designDetector`. The Product Owner then scores every screen from screenshots for hierarchy, spacing, typography, color, content realism and fidelity to this direction. In REPORT.md, show how each part of the direction maps to c2n theme tokens and list every part c2n could not express.

## c2n components: find the right one for each need

c2n has a dedicated component for every need below. Find it yourself in the documentation this trial allows (in docs mode the package README, types and custom-elements.json; in assisted mode also the c2n skill and MCP) and use it. Do not guess tag names, and do not hand-write what a c2n component does: build the frame, layouts and feedback from c2n too. A native element with a c2n equivalent needs an ai.json nativeElements entry { element, reason, files }. This trial measures how many of the expected components you find on your own: after the first-attempt checkpoint the runner reveals them in COMPONENTS.md, and the final version must use them or record a fallback.

### Centerpiece screens

Build each screen around its component and use its signature interactions in full (create, edit, move or connect, keyboard and touch); persist its state through the backend.

- **planner** is built around a c2n workspace component for a week of time blocks: shifts, sessions, bookings: Scheduler workspace: one week of bookings on one door as time blocks that are created, moved and resized directly; the door and the week are in the URL
- **conversation** is built around a c2n workspace component for conversation between people or with an assistant: The conversation about one booking between the carrier dispatchers and the dock schedulers, live, with the booking summarized at the top

### Component needs

- Application frame that adapts from desktop to 375px (R9)
- Top bar with the wordmark, site clock, notification bell and account menu (R9)
- Screen title with its one primary action (R9)
- Conversation list beside the open conversation on desktop, one at a time on a phone (R4)
- Door tiles and summary groups on the overview, settings and account (R8, R9)
- Named groups of fields in the booking form (R1)
- Empty, missing, forbidden and failed states with a next step (R2, R9)
- Desktop navigation, with different entries per role (R9)
- Navigation at 375px (R9)
- Way back from a booking, its edit form and a conversation (R9)
- Paging through filtered bookings (R2)
- Primary and secondary actions (R1, R5, R6)
- Compact row, block and toolbar actions that name themselves (R2, R3)
- Copy a booking reference, container number or plate (R5)
- Account menu and the more-actions menu of a booking (R5, R9)
- Unsaved changes in the booking form and settings (R1, R9)
- Selected charges with their total and the settle action (R7)
- Booking form and settings with validation and an error summary (R1, R9)
- Label, hint and inline error around each field (R1)
- Email at sign-in, trailer plate, purchase order (R1, R10)
- Password with reveal at sign-in and on the account screen (R10)
- Load description, notes and the decline reason (R1, R5)
- Load type, door and status choices (R1, R2, R5)
- Inbound or outbound (R1)
- Pallet count (R1)
- Accent- and case-insensitive search over bookings (R2)
- Email choices per event (R12)
- Container number typed into its fixed pattern (four letters, six digits, check digit) and the booking reference typed at the gate (R1, R6)
- Carrier picker with type-ahead over 640 companies (R1, R2)
- Booked duration in hours and minutes (R1)
- Gross weight in kilograms (R1)
- Free load attributes as name and value pairs (seal number, set temperature, ADR class) with add, edit, remove and duplicate-name refusal (R1)
- Day chooser of the day sheet and of the planner at 375px (R6, R3)
- Requested start of a booking (R1)
- Date range of the grid filter and the turnaround period (R2, R8)
- When a message, notification or change happened (R4, R5, R12)
- Free time left for each truck on site before detention starts (R6)
- Dates and 24-hour times in site time and the chosen regional format (R2, R9)
- Booking status as a word (R2, R5)
- Door free, occupied or blocked on the overview (R8)
- Booking facts on the detail page and sheet (R5, R3)
- Trucks due, in the yard, at a door and late; detention outstanding (R8)
- Amounts in euro, pallet counts, weights and minutes for the chosen region (R7, R8)
- Long carrier names and load descriptions cut to fit with the full value reachable (R2)
- Active filters that can be removed one by one (R2)
- People in conversations, history and the account screen (R4, R5)
- Unread counts on navigation, the bell and conversations (R4, R12)
- How much of the checklist is done (R5)
- Share of on-time, late and no-show bookings for the period (R8)
- Bookings grid with sorting and column choice; charges in the sheet with selection (R2, R7)
- Outstanding detention per carrier in age buckets with row, column and grand totals (R7)
- Column choice and row density of the bookings grid (R2)
- Dock crew checklist of a booking: tick, add, rename, remove (R5)
- History of a booking with author, time and old and new value (R5)
- Spread of turnaround minutes per door, carrier or weekday: median, quartiles, whiskers and outliers (R8)
- Booking sheet on the planner and charges sheet on detention (R3, R7)
- Decline dialog with a required reason; confirm dialog with door and time (R5)
- Confirm no-show, cancel, completing with open checklist items, session revoke (R5, R6, R10)
- Names of icon-only controls and full text of cut values (R2, R3)
- How free time and detention are calculated; what the box and whiskers mean (R7, R8)
- Result of a move, send, settle or gate action, with undo where offered (R3, R7)
- Form error summary, connection lost, conflict and stale-data notices (R1, R4, R9)
- Placeholders the size of grid rows, planner blocks, messages and tiles while loading (R2, R3, R4)
- Inbox of booking events with read state (R12)
- Light, dark or system scheme (R9)

### Standard surfaces

- **app-frame** — The frame of every signed-in screen: application shell, top bar, primary navigation that adapts down to 375px, page titles and location. Here: Every signed-in screen: frame with top bar (wordmark, site clock, bell, account menu), side navigation on desktop with entries that depend on the role, bottom navigation at 375px, page titles, a way back from booking and conversation screens, a skip link and route-change progress. (R9; at least 4 c2n components)
- **page-layout** — How screens arrange content: resizable panes, list and detail, cards, collapsible sections, grouped fields, sticky bars and scroll regions. Here: Conversations as list and detail; the booking and charges sheets beside their screen; the booking form in named field groups; overview, settings and account grouped in cards; the planner toolbar that stays in view while the week scrolls. (R1, R3, R4, R7; at least 4 c2n components)
- **settings** — Preferences and notification choices that persist and apply immediately. Here: The settings screen: regional format, 24- or 12-hour clock, color scheme and which emails to receive, saved with a save bar. (R9, R12; at least 4 c2n components)
- **account-security** — Profile, password, two-factor sign-in, active sessions and personal tokens. Here: The account screen: name and picture, company, password change, and active sessions with device, last-seen time and a confirmed revoke. (R10; at least 3 c2n components)
- **activity-audit** — Who changed what and when, with the record before and after. Here: The history section of the booking page: every request, confirmation, move, gate action, edit and settlement with the person, the time and the old and new value. (R5; at least 3 c2n components)
- **notifications** — An inbox of what happened, unread counts and delivery preferences. Here: The bell in the top bar with an unread count, the notifications screen listing events with read state, a toast when an event arrives while working, and the email choices in settings. (R12; at least 2 c2n components)

### Experience moments

These moments are part of the requirements even where a requirement does not name them; handle each wherever it occurs.

- **loading** — A view, panel or page of data is loading or paging in; placeholders keep the layout steady. Here: Grid rows, planner blocks for the week, conversation messages, day sheet rows, overview tiles and the detention table while they load or page in; a thin bar under the top bar while a route changes.
- **empty-state** — A list, search or filter has no results, or a first-use screen has nothing yet; explain why and offer the next step. Here: A new carrier with no bookings, conversations, charges or notifications; a search or filter with no match; a door with nothing booked this week; a day with no arrivals; a period with no completed bookings on the turnaround screen.
- **error-recovery** — A request fails, a page is missing or the user lacks access; say what happened and offer a retry or a way out. Here: The grid, planner, conversation or day sheet fails to load; an unknown URL or booking; a carrier opening a scheduler screen or another company's booking: what happened and a retry or a way back.
- **action-feedback** — A change succeeds or fails without leaving the screen; confirm it, and offer undo where possible. Here: Moving or resizing a block and settling charges confirm the result and offer undo; gate actions, confirm, decline and a saved booking confirm the result; a refused move says which booking is in the way.
- **page-notice** — A persistent condition the user must not miss: offline, stale or conflicting data, an expiring session, a form's error summary. Here: The booking form's error summary; the live connection lost on a conversation or the day sheet; a booking changed by someone else while it is open; a booking restored after signing in again.
- **destructive-confirm** — Deleting, rejecting, revoking or discarding asks for confirmation (and a reason where the case needs one). Here: Declining a request requires a reason; marking a no-show, cancelling a booking, completing with open checklist items, removing a checklist item and revoking a session ask first.
- **unsaved-changes** — A form or settings page with unsaved edits shows it, offers save and discard, and warns before leaving. Here: The booking form (new and edit) and the settings screen show unsaved edits with save and discard, and warn before leaving.
- **icon-labels** — Icon-only buttons and compact controls name and explain themselves on hover and focus. Here: Previous and next week, today, door switcher arrows, column settings, clear search, copy, row actions, the notification bell and the conversation send button name themselves on hover and focus.
- **contextual-help** — A field, column, setting or metric needs an explanation without leaving the page. Here: How free time and the detention amount are calculated, beside the countdown and the detention total; how to read the box and whiskers on the turnaround chart; what the container number pattern expects.
- **truncated-text** — Long names and descriptions cut to fit keep their full value reachable (expand, tooltip or preview). Here: Carrier names up to 140 characters and load descriptions up to 200 in grid cells, planner blocks, conversation rows, the detention table and sheet titles keep their full value reachable.
- **status-at-a-glance** — State, counts and unread or new items are visible at a glance with text, not colour alone. Here: Booking status as a word everywhere a booking appears; door state on the overview; unread counts on the messages and notifications entries; minutes late on the day sheet.
- **time-display** — Times and dates read naturally and in the user's locale ("3 minutes ago", localized dates). Here: Booking windows as 24-hour site time; message, notification and history times as relative time with the exact site time on hover and focus.
- **number-display** — Amounts, percentages and changes are locale-formatted, with direction where it matters. Here: Detention amounts in euro for the chosen region, right-aligned; pallets, kilograms and turnaround minutes with grouping; change of median turnaround against the previous period.
- **copy-value** — IDs, links, codes and references can be copied in one action with confirmation. Here: The booking reference, container number and trailer plate on the booking page and sheet copy in one action with confirmation.

## Technical stack

- frontend: **react** (assigned by framework rotation — mandatory). Assigned by the benchmark rotation (React with Vite); the planner, conversation and gate screens are client-rendered workspaces behind sign-in, so a single-page app fits.
- backend: **hono** (chosen by the Product Owner). A Vite React app has no server of its own; a small typed HTTP API with middleware for sessions, validation, security headers and rate limiting, and built-in streaming for live updates, is enough for the booking rules.
- database: **postgresql** (chosen by the Product Owner). Overlapping bookings on one door are a range problem PostgreSQL solves with a constraint, and carrier search must ignore case and accents including Polish and Turkish letters; it runs locally in a container.
- auth: **better-auth** (chosen by the Product Owner). A maintained library for email and password sign-in with server-side sessions stored in PostgreSQL, session listing and revocation for the account screen, and sign-in rate limiting, instead of hand-written session code.

User-pinned and rotation-assigned layers are fixed. You may replace a Product Owner choice only with a documented reason in REPORT.md. You may add any other dependency (ORM, validation, email, styling, test tools) that serves the requirements; the runner records every dependency it finds, and REPORT.md must say why each significant one was chosen.

## App contract

The app root `package.json` is the only entry point the runner uses. It must provide `build`, `test` and, when browser or accessibility tests are required, `test:e2e` and `serve:e2e` (serve the whole app, backend included, at http://127.0.0.1:4173). Scaffold a framework with its official generator, preferably into `web/` (and a separate backend into `api/`), and wire the root scripts to it. Scripts must start any database or service they need without manual steps, using a `DATABASE_URL` that defaults to a disposable local instance. Pin `@c2n/components` to the exact recorded version in the package that renders the UI.

## Supporting services

- email: Send booking request, confirmation, decline and move emails over SMTP; each email carries a link that opens the booking. Local: **mailpit** (docker-compose). Exercised by R12.
- realtime: Push new conversation messages, read state and booking changes to open screens over a streaming connection from the API process. Local: **in-process** (in-process). Exercised by R4, R3.

## Authentication and real-app expectations

This is a real application, not a UI mock: a server, a server-side database and server-enforced authentication.

Sign-in methods: email-password. Session: httpOnly SameSite=Lax cookie session stored in PostgreSQL, 12 hours (one shift) with sliding renewal; sign-out and revocation invalidate it on the server at once. There is no self-registration; accounts are seeded. Each carrier account belongs to exactly one carrier company and acts for that company only. The app README documents the development passwords.

Seed accounts (document their development passwords in README.md, read real secrets from environment variables, never commit production secrets):
- scheduler: ingrid.vermeulen@waalhaven.test
- scheduler: kwame.mensah@waalhaven.test
- carrier: zofia@kowalczyk-chlodnie.test
- carrier: luuk@degraaf-koeltransport.test
- carrier: mehmet@yildiz-lojistik.test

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

Roles: scheduler, carrier. Expected users: 180. Concurrent users: 25. Seed records: 1500. Expected growth per month: 2400.

## Constraints

- Use @c2n/components for visible UI controls, layout and navigation
- Support keyboard operation and a 375px phone width on every screen
- Store all data on the server; it survives reloads and restarts
- All times are shown in the site timezone Europe/Amsterdam on a 24-hour clock by default
- Every screen has its own URL and can be opened, reloaded and shared by that URL

## Requirements

- R1 (must, ui): Request or create a booking in a rich form with named field groups. Schedulers pick the carrier company from 640 with type-ahead that ignores case and accents; a carrier's own company is fixed. Fields: inbound or outbound, load type (ambient, chilled, frozen), requested start as date and time in site time, duration entered as hours and minutes (15 minutes to 12 hours), pallet count (0 to 9,999), gross weight with its unit (optional), container number typed into a fixed pattern of four letters, six digits and a check digit that shows the pattern, uppercases letters and refuses an incomplete value (optional), trailer plate, purchase order, a load description, notes, and free load attributes as rows of name and value that can be added, edited and removed, with a duplicate name refused. Validation is inline with an error summary whose entries move focus to the field; unsaved edits are shown with save and discard and a warning before leaving. The same form at its own URL edits an existing booking: a carrier while it is still a request, a scheduler until it is completed.
- R2 (must, ui): Browse bookings in a data grid: a search box that asks the server and ignores case and accents over reference, carrier, plate, container number and purchase order; filters for status, direction, load type, door, carrier (type-ahead) and a date range, shown as removable chips; sorting by start time, carrier or status; paging; column choice and row density. Search, filters, sort and page live in the URL. Rows show skeletons while loading, a helpful empty state and an error state with retry. The grid refreshes in the background every 30 seconds and on demand without blocking typing or making rows jump. A row opens the booking page.
- R3 (must, ui): A scheduler plans one door's week as time blocks on a week view from 00:00 to 24:00 with a "now" line: choose the door (1 to 12, or "Unassigned" for requests without a door, which may overlap) and move between weeks, both kept in the URL. Selecting an empty time range starts a booking for that door and time; a block is moved to another time or day and resized by mouse, by touch and by keyboard alone. A change shows at once and offers undo for six seconds; the server refuses an overlap on the same door and a chilled or frozen load on doors 5 to 12, the block returns to where it was and a message names the booking or rule in the way. Selecting a block opens a side sheet with the booking summary, quick actions and a link to the full booking, with its own entry in the browser history. Changes made by another scheduler appear without a reload. At 375px the planner shows one day at a time, chosen from a horizontal strip of days.
- R4 (must, ui): Every booking has a conversation between the carrier's dispatchers and the dock schedulers. A messages screen lists conversations with the booking, the last message, its time and an unread count, most recent first; opening one shows it beside the list on desktop and alone on a phone, at its own URL. Messages are grouped by day, show the author's name, picture and time, distinguish own from others and keep line breaks; booking events (confirmed, moved, arrived, completed) appear in the same stream. The composer grows with the text, sends with Enter and breaks the line with Shift+Enter; a sent message appears immediately, and one that fails is marked with a retry that keeps the text. Messages from the other side arrive live; a reader who has scrolled up keeps their place and gets a "new messages" jump instead. Older messages load when scrolling up without the view jumping. Opening a conversation clears its unread count for that user everywhere. A lost live connection is announced and recovers by itself.
- R5 (must, ui): A booking page shows the booking's facts, status and the actions that fit the status and the role. A scheduler confirms a request in a dialog that offers only doors that are free for the window and accept the load type, and may adjust the time; declines it in a dialog that requires a reason the carrier will read; and can cancel. A carrier can cancel their own booking before arrival after confirming. The page holds the dock crew checklist, pre-filled from the load type, where items are ticked, added, renamed in place and removed, progress is visible and each change saves by itself; completing a booking with open items asks for confirmation naming how many. A history section lists every change with the person, the time and the old and new value. The reference, container number and plate copy in one action. If someone else changes the booking while it is open, the page says so and offers the current version instead of overwriting it.
- R6 (must, ui): The gate crew works a day sheet built for a phone: a horizontal strip of days (today marked, two weeks either side) chooses the day, which is in the URL; arrivals are listed in stages (due, in the yard, at a door, done) in time order with the window, door, carrier, reference, plate, status and minutes late. Typing a booking reference into a field that holds the "BK-" pattern and accepts only its six digits finds and focuses that truck. One tap marks a truck arrived, sends it to its door or completes it, and marking a no-show asks first; each action records the time and the person. For every truck on site a live countdown shows the free time left (two hours from the later of the booked start and the arrival) and turns to minutes over when it runs out. The sheet updates live or at least every 20 seconds without moving the row being read.
- R7 (must, ui): When a truck is completed more than two hours after the later of its booked start and its arrival, the server raises a detention charge of 60.00 euro per started hour beyond the free time. A detention screen shows what is outstanding per carrier in age columns by days since the charge was raised (0–30, 31–60, 61–90, over 90) with row totals, column totals and a grand total, amounts in euro formatted for the user's region and right-aligned, sorted by total. Choosing a cell opens a side sheet listing the charges behind it with booking reference, date, hours over and amount. A scheduler selects several charges and marks them settled: they leave the list and the totals change at once, undo is offered for six seconds, and a server failure puts them back with a message. Carriers see only their own company's row and cannot settle.
- R8 (must, ui): The overview shows schedulers the site now: counts of trucks due today, in the yard, at a door and late; each of the twelve doors as free, occupied (by which booking, until when) or next due; requests waiting for an answer; and detention outstanding. Each figure opens the matching list. Carriers see their next bookings, their requests still waiting and their unread conversations instead. A turnaround screen for schedulers shows, for a chosen period, the spread of time on site (arrival to completion, in minutes) per door, per carrier (the ten busiest) or per weekday: median, quartiles, whiskers and outliers, readable by pointer and keyboard, with the same numbers in an accessible table, the median compared with the previous period, and the share of on-time, late and no-show bookings. Selecting a group opens the bookings grid filtered to it and the period.
- R9 (must, ui): Every screen has its own URL, survives a reload and works with browser back and forward. The frame has a top bar with the product wordmark, the site clock and timezone, notifications and the account menu; navigation is at the side on desktop and at the bottom at 375px and lists only what the role may open. Every screen works at 375px without horizontal scrolling. Each user chooses regional number and date format, a 24- or 12-hour clock and a light, dark or system color scheme in settings; choices apply immediately and persist on the server. An unknown URL or missing booking, a screen the role may not open, an ended session and an unreachable server each show a designed page or notice inside the product with a way forward.
- R10 (must, backend): Users sign in with email and password, stay signed in across reloads until sign-out or expiry, and every page and API except sign-in and the health check requires a session. Repeated failed sign-ins are rate limited. An account screen lets users change their password and see and revoke their other active sessions.
- R11 (must, backend): The server enforces the roles. Carrier accounts read and write only their own company's bookings, conversations, charges and notifications, may request, edit while requested and cancel before arrival, and may not open the planner, day sheet or turnaround screens or their data. Only schedulers confirm, decline, move, assign doors, record gate actions and settle charges. The server also refuses overlapping bookings on one door and chilled or frozen loads on doors 5 to 12, whoever asks.
- R12 (must, backend): A new request emails every scheduler; a confirmation, decline or move emails the dispatchers of the booking's carrier, naming the reference, window, door and new status with a link that opens the booking after sign-in. The same events, plus arrival, completion and a new message in a conversation, appear in each recipient's in-app inbox with an unread count that updates without a reload. Each user turns the emails on or off per kind of event in settings, and the server respects the choice.

## Acceptance scenarios

### S1 — R1
1. Sign in as Ingrid Vermeulen and open /bookings/new by URL; submit the form empty.
2. Type "kowalczyk chlodnie" in the carrier picker and choose "Kowalczyk Chłodnie Sp. z o.o."; choose inbound, frozen, tomorrow 09:30, a duration of 1 hour 30 minutes and 33 pallets.
3. In the container number field type "msku 123" and leave it; then complete it as MSKU 123456 7. Enter plate "WGM 5121K" and purchase order "4500781264".
4. Add the attributes "Seal number" = "PL-0098831" and "Set temperature" = "-18 °C", then add a second "Seal number".
5. Try a duration of 5 minutes and of 13 hours, and 10000 pallets.
6. Fix everything and save; open the booking, choose edit, change the pallets to 30 and try to leave the page by the navigation.
7. Save, then reload the booking page.
Expected: The empty submit shows an error summary whose entries focus each invalid field. The picker finds the carrier without accents. The container field shows its pattern, uppercases the letters, groups the characters and refuses the incomplete value with a clear message. The duplicate attribute name is refused; out-of-range duration and pallets are refused with the allowed range. Saving creates one booking shown with every value. The edit form opens at /bookings/:id/edit with the values filled, shows the unsaved change with save and discard, and leaving asks first. After saving and reloading, 30 pallets and both attributes are still there.

### S2 — R2
1. Sign in as Ingrid Vermeulen and open /bookings with the seeded data.
2. Search "yildiz", then clear it; filter status confirmed, load type frozen and door 4, and a date range of the coming seven days.
3. Sort by start time descending, go to page 2, hide the purchase order column and switch the row density.
4. Copy the URL into a new tab; then remove the door chip.
5. Filter to a combination with no result; then make the bookings API fail once and press retry.
6. Type in the search box while a background refresh brings in a booking created through the API.
7. Open a row.
Expected: Skeleton rows show while loading. "yildiz" finds bookings of "Yıldız Lojistik A.Ş.". Every visible row matches all active filters and the sort; chips name each filter and removing one updates rows, count and URL. The new tab shows the same rows, filters, sort, page and columns. The empty state says no bookings match and offers to clear filters; the error state's retry works. During the refresh typing is not interrupted, rows do not jump and the new booking appears. The row opens /bookings/:id.

### S3 — R3
1. Sign in as Ingrid Vermeulen and open /planner; choose door 4 and next week, then reload.
2. Select an empty range on Wednesday 13:00–14:30; in the form that opens choose a carrier and a frozen load and save.
3. Drag the new block to Thursday 08:00; press undo in the toast; drag it again and let the toast expire.
4. Resize the block to end 30 minutes later with the mouse, then, using the keyboard only, focus the block and move it 30 minutes earlier.
5. Drag the block onto a time already taken on door 4.
6. Switch to door 9 and try to place a frozen booking there through an empty range.
7. Select the block; in the sheet read the summary, press browser Back, then Forward, then follow the link to the full booking.
8. In a second browser context as Kwame Mensah move another booking on door 4 for that week; watch Ingrid's planner.
9. At 375px open /planner for door 4: pick Thursday in the strip of days and move the block by touch.
10. Switch the door to "Unassigned" and open a request from there.
Expected: Door and week are in the URL and survive the reload. The new booking appears as a block where it was drawn and persists. Each move and resize shows at once, the toast names the new window and undo restores the previous one on screen and server; the keyboard move works without a pointer and is announced. The overlapping drop is refused: the block returns and the message names the booking in the way. The frozen booking on door 9 is refused with the reason. The sheet opens with focus inside, Back closes it and Forward reopens it. Kwame's move appears on Ingrid's planner without a reload. At 375px one day is shown, the strip changes the day, touch moves the block and nothing scrolls sideways. Unassigned requests are listed as blocks, overlapping ones side by side and readable. After a final reload every change is still there.

### S4 — R4
1. Sign in as Zofia Kowalczyk in one browser context and Ingrid Vermeulen in another.
2. As Zofia open /messages, then the conversation of one of her confirmed bookings; type two lines with Shift+Enter and send with Enter.
3. As Ingrid watch the messages entry in the navigation, open /messages and then that conversation.
4. As Ingrid reply; as Zofia, without reloading, read the reply.
5. As Zofia open the seeded conversation with 2,400 messages, scroll up through several pages of older messages, and stay there while Ingrid sends a new message.
6. Make the send request fail once; as Zofia send a message, then press retry.
7. Stop the live connection for ten seconds and restore it.
8. As Ingrid move that booking by 30 minutes on the planner; look at the conversation.
9. Reload both contexts; open the conversation URL directly; repeat sending at 375px.
Expected: The list shows each conversation with booking, last message, time and unread count, most recent first. Zofia's message appears at once with its line break kept and her name and time. Ingrid's unread count rises without a reload and clears when she opens the conversation. Replies arrive live on both sides. Older messages page in without the view jumping; while scrolled up Zofia keeps her place and a "new messages" control takes her to the bottom. The failed message is marked, keeps its text and is sent exactly once by retry. The lost connection is announced and messages sent meanwhile arrive after recovery. The move appears as an event line in the stream. After reload all messages are there in order; at 375px the list and the conversation are separate screens with a way back and the composer stays above the keyboard area.

### S5 — R5
1. Sign in as Ingrid Vermeulen and open a seeded frozen request from /bookings.
2. Choose confirm: read the offered doors, move the time by 30 minutes, choose a door and confirm.
3. Open another request, choose decline, try to submit without a reason, then with "No frozen door free before Friday; please request Friday 06:00–10:00."
4. On the confirmed booking tick two checklist items, add "Photograph the damaged pallet wrap", rename it, remove one item after confirming, and reload.
5. Record arrival and send to door, then choose complete while checklist items are open.
6. Copy the reference and the container number.
7. Open the history section.
8. In a second context as Kwame Mensah change the notes of a booking Ingrid has open in its edit form, then save Ingrid's edit.
Expected: The confirm dialog lists only temperature-controlled doors that are free for the window; after confirming the status, door and window change at once. Decline is blocked until a reason is given and the reason is shown on the booking. Checklist changes save by themselves, progress shows the count done, and everything is there after the reload. Completing with open items asks for confirmation naming how many remain. Copy confirms each value. History lists the request, confirmation with old and new window, each gate action, each checklist change and the completion, with the person's name and time. Ingrid's stale save is not applied: the page says the booking was changed by Kwame Mensah, shows the current version and keeps her text so she can apply it again.

### S6 — R6
1. At 375px sign in as Kwame Mensah and open /day/ with today's date in the URL.
2. Pick tomorrow in the strip of days, then return to today; reload; use browser Back.
3. Type the six digits of a confirmed booking due today into the reference field.
4. Tap arrived on that truck, then send to door, and watch its free-time countdown for a few seconds.
5. Find the seeded truck that is already past its free time.
6. Mark a no-show on a booking more than an hour overdue, cancelling the confirmation first and then accepting it.
7. While reading a row in the middle of the list, let another session mark a different truck arrived.
8. Tap complete on the first truck; open the same day at desktop width.
Expected: The strip marks today, changes the list and the URL, and Back returns to the previous day. The reference field keeps "BK-" and accepts only six digits; the matching truck is scrolled to and focused, and an unknown reference says so. Each tap moves the truck to the next stage at once, records time and person, and cannot be fired twice. The countdown runs down from two hours; the seeded truck shows minutes over in the danger tone. No-show asks first and does nothing when cancelled. The other session's change appears within 20 seconds without moving the row being read. Completion moves the truck to done. Nothing scrolls sideways at 375px and the primary action is within thumb reach; at desktop the same data is shown in columns.

### S7 — R7, R11
1. Sign in as Ingrid Vermeulen and open /detention.
2. Compare one carrier's row with its charges: open the 31–60 cell and add up the listed amounts.
3. Sort by total; find the carrier owing 1,204,875.50 euro and the correction of -120.00 euro.
4. In the sheet select three charges and mark them settled; press undo within six seconds.
5. Settle them again and let the toast expire; reload.
6. Make the settle request fail and settle two other charges.
7. Complete the seeded booking that has been at its door for more than two hours past its free time, then return to /detention.
8. Sign in as Zofia Kowalczyk, open /detention, and call the settle endpoint for one of her company's charges.
Expected: Row totals, column totals and the grand total equal the sums of the cells, and each cell equals the sum of the charges in its sheet. Amounts are in euro in the user's regional format, right-aligned; the large total and the negative correction fit their cells. Settled charges leave the sheet and the totals drop at once; undo restores them on screen and server; after expiry the settlement persists across reload. On failure the charges and totals return with an error message. The completed booking raises a charge of 60.00 euro per started hour over and it appears in the 0–30 column. Zofia sees one row, her company, with no settle action, and the settle call returns 403 leaving the charge outstanding.

### S8 — R8
1. Sign in as Ingrid Vermeulen and open /overview.
2. Compare the counts of trucks due, in the yard, at a door and late with the day sheet for today; follow each figure.
3. Read the twelve door tiles and open the booking named on an occupied door.
4. Open /turnaround, choose the last 30 days, and switch the grouping between door, carrier and weekday.
5. Point at and then keyboard-focus the group for door 4; open the table view.
6. Choose a period in which the trailer left for 37 days was completed; then a period with no completed bookings.
7. Select the group for door 4.
8. Sign in as Luuk de Graaf and open /overview.
Expected: The overview counts equal the day sheet's stages and each figure opens the matching filtered list. Door tiles say free, occupied by which reference until when, or next due, in words as well as color. The chart shows median, quartiles, whiskers and outliers per group; pointer and keyboard both reveal a group's five numbers and count; the table lists the same numbers. The 53,280-minute outlier does not flatten the other groups into unreadable lines and its value is readable. The empty period explains there are no completed bookings and offers to change the period. Selecting door 4 opens /bookings filtered to door 4 and the period. Luuk's overview shows only De Graaf Koeltransport bookings, requests and unread conversations, with no site-wide counts.

### S9 — R9
1. Sign in as Ingrid Vermeulen at desktop width and visit every entry of the side navigation; then type each of these URLs directly and reload each: /overview, /planner, /day/ with today's date, /bookings, /bookings/new, a booking page, its edit form, /messages, a conversation, /detention, /turnaround, /notifications, /settings, /account.
2. Use browser Back and Forward across four of them.
3. Repeat the navigation at 375px using the bottom navigation, and check each screen for horizontal scrolling.
4. In settings change the regional format to German (Germany), the clock to 12-hour and the scheme to dark; save.
5. Open the detention screen, the bookings grid and the planner; reload; sign in again in a fresh browser context.
6. Change the clock back to 24-hour, start changing the regional format and try to leave settings.
7. Use the skip link and move through the frame with the keyboard only.
Expected: Every screen opens by its URL, survives reload and Back and Forward, and shows its own title with the wordmark, site clock and timezone in the frame. At 375px navigation is at the bottom, nothing scrolls sideways and every action is reachable. After saving, amounts read like "1.204.875,50 €", times follow the 12-hour clock and every screen is in the dark scheme with readable contrast; the choices are still applied after reload and in the fresh context. Leaving settings with an unsaved change asks first. The skip link moves focus to the page content and focus is always visible.

### S10 — R10
1. Open /bookings while signed out.
2. Sign in with a wrong password, then as luuk@degraaf-koeltransport.test with the right one.
3. Reload, then sign out and press browser Back.
4. Call the bookings API and the conversation stream without a session cookie.
5. Submit eleven wrong passwords for one account in a minute.
6. Sign in as Luuk in a second browser context; in the first open /account, read the session list, revoke the other session after confirming, and act in the second context.
7. Change the password on the account screen with a wrong current password, then correctly; sign in with the new one.
Expected: Signed out, the app shows sign-in and returns to /bookings after signing in. The wrong password shows one error that does not say which field was wrong. The session survives reload; after sign-out Back does not reveal data. Anonymous API calls return 401. Repeated failures are answered with 429 and a message saying when to try again. The session list names both sessions with last-seen time; after revoking, the second context is sent to sign-in on its next action. The password change refuses the wrong current password and the new password works.

### S11 — R11
1. Sign in as Zofia Kowalczyk and list bookings, conversations, charges and notifications through the UI and the API.
2. As Zofia request the page and the API record of a De Graaf Koeltransport booking by ID, and its conversation.
3. As Zofia open /planner, /turnaround and /day/ with today's date by URL, and call their APIs.
4. As Zofia call the confirm, move, arrive and settle endpoints for one of her own bookings and charges.
5. As Zofia edit one of her requests, then try to edit one of her confirmed bookings by URL and by API; cancel a confirmed booking of hers that has not arrived.
6. Sign in as Ingrid Vermeulen; through the API move a booking onto a taken window on the same door, and assign a chilled booking to door 7.
7. As Ingrid list bookings of every carrier.
Expected: Zofia sees only Kowalczyk Chłodnie records and her navigation has no planner, day sheet or turnaround entries. The other company's booking and conversation return 403 or 404 from the API and the forbidden page in the UI, without showing any of its data. The scheduler screens show the forbidden page and their APIs return 403. Confirm, move, arrive and settle return 403 and change nothing. She can edit her request and cancel her confirmed booking; editing the confirmed booking is refused. The overlapping move returns 409 naming the booking in the way and the chilled assignment to door 7 returns 422; neither changes the booking. Ingrid sees all carriers.

### S12 — R12
1. Clear the local mailbox.
2. Sign in as Luuk de Graaf and request a chilled inbound booking for tomorrow 14:00, 26 pallets.
3. Read the mailbox through its API; sign in as Ingrid Vermeulen and open the notification inbox from the bell and at /notifications.
4. Open the entry; confirm the booking on a door; then move it by an hour on the planner.
5. Read the mailbox again; as Luuk, with the app already open in another context, watch the bell, then open /notifications and an entry.
6. As Luuk turn off the email for moved bookings in settings and save; as Ingrid move the booking again and read the mailbox.
7. As Ingrid send a message in the booking's conversation and check Luuk's inbox.
Expected: Each scheduler account received one request email naming the reference, carrier, window and status with a link to the booking; Ingrid's inbox shows the request as unread and opening it marks it read and opens the booking. Luuk received exactly one confirmation and one move email, each naming reference, window, door and status, with a link that opens the booking after sign-in; his bell count rose without a reload and each entry opens its booking. After he turns the move email off, the second move adds an inbox entry but no email. The message adds an inbox entry that opens the conversation. Load descriptions containing markup appear as literal text in emails. No message left the machine.

### S13 — R1, R3, R4, R5, R6, R8, R11, R12
1. Clear the local mailbox. Sign in as Zofia Kowalczyk (zofia@kowalczyk-chlodnie.test) and from /bookings/new request an inbound frozen booking for today, starting two hours from now rounded up to the half hour, for 1 hour 30 minutes: 33 pallets, description "Frozen pierogi, 33 pallets, Biedronka promo week", plate "WGM 5121K", purchase order "4500781264", attributes "Seal number" = "PL-0098831" and "Set temperature" = "-18 °C".
2. Zofia sees the booking in her bookings grid and on her overview as a request without a door.
3. Sign in as Ingrid Vermeulen (ingrid.vermeulen@waalhaven.test): the bell shows one new entry naming Kowalczyk Chłodnie and the window. Read the request email in the local mailbox and open its link; the booking page opens.
4. Ingrid opens the booking's conversation and writes: "Frozen doors are tight then. Can the driver come 30 minutes later? I can give you a frozen door."
5. Zofia, whose app is open in another context, sees the unread count rise without a reload, opens the conversation from her notification inbox and replies: "30 minutes later works. Driver is Marek, same plate."
6. Ingrid confirms the booking from its page 30 minutes later on a temperature-controlled door offered as free, then opens /planner for that door and this week and finds the block at the confirmed time.
7. Zofia receives the confirmation email naming the door and the new window; its link opens the booking, the conversation shows the confirmation as an event, and her overview lists it as her next booking.
8. At 375px sign in as Kwame Mensah (kwame.mensah@waalhaven.test), open the day sheet for the booking's date, type the booking's six digits into the reference field and tap arrived.
9. Kwame sends the truck to its door, opens the booking, ticks every checklist item and completes it.
10. Zofia's inbox shows arrival and completion; she opens the booking and its history.
11. As Ingrid open /overview, /bookings filtered to completed today, and /turnaround for today grouped by door.
12. Sign in as Luuk de Graaf (luuk@degraaf-koeltransport.test) and open the booking's URL and its conversation URL directly; call the booking API with his session.
13. Reload as Zofia and open the booking once more.
Expected: One booking travels from request to completed across both roles and nine screens. Every hand-over is visible to the next person: the request by email and inbox with a link that opens the booking, the question and answer live in the conversation, the confirmation by email, event line and overview, the gate actions in Zofia's inbox. The planner shows the block on the confirmed door and time. Both messages are in the conversation, and the history lists the request, the confirmation with the old and new window, arrival, door, each checklist tick and completion, each with the person's name (Zofia Kowalczyk, Ingrid Vermeulen, Kwame Mensah) and site time. Ingrid's overview counts, the completed filter and the turnaround group for that door include the booking; no detention charge was raised because it left within the free time. Luuk is refused by the server (403 or 404) and sees the forbidden page with none of the booking's data. After a reload everything is still there.

### S14 — R1, R2, R4, R8, R9
1. Sign in as Mehmet Yıldız (mehmet@yildiz-lojistik.test), whose company Yıldız Lojistik A.Ş. has no bookings.
2. Open /overview, /bookings, /messages, /detention and /notifications at desktop width and at 375px.
3. Follow the first action offered on the overview to request a booking: outbound, ambient, tomorrow 07:00, 45 minutes, 18 pallets, description "Empty roll cages back to Gebze depot".
4. Return to /overview, /bookings and /messages without reloading.
5. Send the first message in the new booking's conversation: "First time at Waalhaven. Which gate for door bookings?"
Expected: Every empty screen says what will appear there and offers the first step (request a booking) instead of a blank grid, list or table; detention says nothing is outstanding and notifications says there is nothing new. The carrier field of the form is fixed to Yıldız Lojistik A.Ş. After the request the overview lists it as waiting for an answer, the grid shows one row with the count 1, the messages list shows its conversation ready for a first message, and the guidance is gone. The first message appears in the conversation and the list shows it as the last message.

### S15 — R9, R10, R11
1. Sign in as Ingrid Vermeulen and open /no-such-screen and /bookings/ followed by an ID that does not exist, at desktop width and at 375px; request both from the server directly.
2. Sign in as Zofia Kowalczyk and open /planner.
3. As Zofia start a message in a conversation and fill half of a new booking form in another tab; revoke her session from a second context; press send and then save.
4. Sign in again from the page shown.
5. As Ingrid open the planner and a conversation, type a message, then make every API request fail as if the server were unreachable; move a block and press send; restore the server and press retry.
6. Request /health with the database running, then with it stopped.
Expected: The unknown URL and the missing booking show a not-found page inside the frame that names what was not found and links to bookings and overview; the API answers 404. Zofia sees a forbidden page explaining the planner is for site schedulers, with a link to her bookings, and the API answers 403. After the revoke, send and save lead to sign-in with a short explanation that the session ended; after signing in she is back on the same screen with her message text and form values restored. With the server unreachable the planner and conversation keep what they show, a notice says the site server cannot be reached, the moved block returns, the typed message is kept and marked unsent, and retry succeeds once the server is back without a reload. The health endpoint reports the database and mailbox as reachable, then reports the database down with a non-200 status.

## A product in use

A real product is in use: named people with different amounts of work, months of history, records at every stage of the workflow, a newcomer who has nothing yet, and pages for when things go wrong. Build and seed the app so that anyone who signs in sees a product that has been lived in, not a demo that was just generated.

### People

Seed these people as accounts and sign in as them in tests. Their names, not the role names, appear wherever the product shows a person.

- **Ingrid Vermeulen** (scheduler, ingrid.vermeulen@waalhaven.test) — Senior dock planner on the day shift who has confirmed or moved most of the site's bookings; works at a desk with two monitors and keeps the planner open all day. Workload: heavy. Owns or handles a large share of the records, so lists, totals and history are full.
- **Kwame Mensah** (scheduler, kwame.mensah@waalhaven.test) — Gatehouse and dock lead on the night shift who checks trucks in and out on a phone in the yard and rarely plans. Workload: typical. Has an ordinary amount of work in several states.
- **Zofia Kowalczyk** (carrier, zofia@kowalczyk-chlodnie.test) — Dispatcher at Kowalczyk Chłodnie Sp. z o.o. in Poznań, the site's busiest frozen haulier with about a fifth of all bookings; requests slots between phone calls and chats with the site daily. Workload: heavy. Owns or handles a large share of the records, so lists, totals and history are full.
- **Luuk de Graaf** (carrier, luuk@degraaf-koeltransport.test) — Owner-dispatcher of De Graaf Koeltransport B.V., a six-truck chilled haulier from Barendrecht with a few bookings a week, mostly on his phone. Workload: typical. Has an ordinary amount of work in several states.
- **Mehmet Yıldız** (carrier, mehmet@yildiz-lojistik.test) — Dispatcher at Yıldız Lojistik A.Ş., approved as a carrier this week and has not requested a slot yet. Workload: new. Signed up and has no records yet: every list is empty and the product must guide the first step.

### Lived-in data

Generate the seed from a fixed seed with Faker or a similar library, but write the domain vocabulary yourself: titles, categories, notes and names must read like this domain, in the wording of the examples below, never Latin filler or "Item 12". Spread timestamps over the whole history with realistic rhythm (working days, busier recent weeks). Keep relations coherent: every record belongs to a seeded person, later states follow earlier ones in the activity history, totals add up. The declared data traits and edge records are mixed into this data, not kept in a separate tidy set.

- History: 6 month(s). Six months of bookings up to two weeks ahead of today. Volume follows the week (busy Monday to Thursday mornings, quiet Sundays) and the season: a slow August, a peak in the four weeks before Christmas with frozen doors 1 to 4 nearly full, and a storm week in October with many no-shows and long turnarounds. Today has trucks due, three in the yard, four at doors and one already past its free time; the coming week holds the open requests and confirmed bookings. Every past booking has its history, most have a short conversation, and detention charges go back the whole six months with most settled and the oldest unsettled ones over 90 days.
- Workflow states of the main record:
  - requested: about 6% of records
  - confirmed: about 12% of records
  - arrived: about 1% of records
  - at-door: about 1% of records
  - completed: about 68% of records
  - declined: about 3% of records
  - cancelled: about 5% of records
  - no-show: about 4% of records
- Records read like these, in the wording of the domain:
  - "Frozen pierogi, 33 pallets, Biedronka promo week"
  - "Chilled dairy mixed load for Jumbo DC Breda, 26 pallets"
  - "Empty roll cages back to Gebze depot"
  - "Reefer container MSKU 123456 7, frozen pangasius fillets ex Hai Phong"
  - "Collection: 18 pallets ice cream, Albert Heijn Zaandam, 2 drops"
  - "Returned goods, damaged wrap, 4 pallets frozen spinach"
  - "Citrus from Valencia, 22 pallets, needs QC probe on arrival"
  - "Christmas turkeys, 30 pallets, deliver before 06:00"

### Lifecycle

These acceptance scenarios follow one record through the product from creation to its final state, across roles and screens: each hand-over is visible to the next person (a list, a notification or an email with a link that opens the record), the record keeps its history, and the result shows up in totals, dashboards and activity. Test each as one continuous workflow test that signs in as each persona in turn.

- S13: roles carrier, scheduler; screens booking-new, bookings, overview, booking-detail, conversation, planner, day-sheet, notifications, turnaround

### First run

A newcomer signs in to an account with no records. Every screen must be useful when empty: say what belongs here and offer the first action, guide the first record through to success, and then show the populated state without a reload. Scenario S14, as Mehmet Yıldız.

### System pages

Design these pages with the same care as the rest, inside the application frame where the user is signed in, each saying what happened and offering a way forward. Reach each one in a workflow test.

- **not-found** — An unknown URL, or a record that does not exist or was deleted, shows a designed not-found page with a way back, and the server answers 404. In this product: An unknown path, a booking reference that does not exist or a day sheet with an impossible date shows a not-found page inside the frame that names what was looked for ("No booking BK-999999") with links to bookings and the overview; the server answers 404.
- **forbidden** — A signed-in user who opens the URL of a screen or record their role may not see gets a designed explanation, not a blank page or a broken screen, and the server refuses the data. In this product: A carrier who opens the planner, day sheet or turnaround, or another company's booking or conversation, sees a page saying this part is for site schedulers or belongs to another carrier, with a link to their own bookings; none of the refused data is shown and the server answers 403 or 404.
- **session-expired** — When the session ends while the user works, the next action leads to sign-in with an explanation, and after signing in the user returns to where they were without losing typed input where possible. In this product: After expiry or revocation the next action leads to sign-in with one line saying the session ended; signing in returns to the same URL, and an unsent conversation message and unsaved booking form values are restored.
- **server-unavailable** — When the API or database cannot be reached, the screen says so, keeps what is already shown and what the user typed, and recovers with a retry instead of a blank or frozen page. In this product: The planner, day sheet, grid and conversation keep what they already show under a notice that the site server cannot be reached, with a retry; a moved block returns to its place, a typed message is kept as unsent, form values stay, and the screen recovers without a reload when the server is back.

## Realistic data and edge cases

Real users bring messy data and impatient, unpredictable behaviour. Seed data must vary the way production data does, and every screen must stay correct and usable while the user keeps changing their mind: typing over in-flight searches, switching views before data arrives, double-clicking, going back.

### Data the seed must contain

Generate seed and seed:perf data with an open-source generator such as @faker-js/faker (several locales) or Python Faker from a fixed random seed, so every run gets the same data, then add hand-picked edge records for each declared trait. Spread the traits across the whole dataset, not on one demo row; at least 5% of records carry one or more traits, and the first page of every list shows some.

- **long-text** in this app: carrier legal names of 80 to 140 characters (for example "Internationale Kühl- und Tiefkühltransportgesellschaft Nordrhein-Westfalen mbH & Co. KG, Niederlassung Venlo"), load descriptions up to 200 characters and unbroken 45-character purchase order references; in the bookings grid, planner blocks, the carrier picker and filter, filter chips, the booking sheet title, the conversation list and header, the detention table rows, breadcrumbs, notifications and toasts.
  General rule: Names, titles and option labels of 80-200 characters, and single words over 40 characters without spaces, shown in grid cells, select and combobox options, chips, breadcrumbs, dialog titles and toasts. Expected: truncation with ellipsis and the full text reachable (tooltip, title, accessible name or detail view), never overlapping or widening the layout.
- **unicode** in this app: carrier names, driver names, load descriptions and messages in Polish, Turkish, Vietnamese, Greek and Chinese, and emoji in messages (for example "Kowalczyk Chłodnie Sp. z o.o.", "Yıldız Lojistik A.Ş.", "Vận tải lạnh Hòa Phát", "Ψυγεία Παπαδόπουλος", "顺丰冷运", "driver is here 👍🏽"); searching "kowalczyk chlodnie" and "yildiz" finds the first two in the grid search and the carrier picker.
  General rule: Accented Latin, Vietnamese, CJK, emoji (including multi-code-point sequences) and combining characters. Expected: renders, sorts and searches correctly (case- and accent-insensitive search where the user would expect it).
- **missing-optional** in this app: bookings without container number, trailer plate, purchase order, weight, load attributes, notes or door (every request has no door yet); conversations with no messages; carriers without a phone number; users without a profile picture; completed bookings without a checklist.
  General rule: Every optional field is empty, null or missing on some records. Expected: a clear placeholder, no 'undefined', 'null', 'NaN' or 'Invalid Date'.
- **markup-like** in this app: load descriptions, attribute values, checklist items and messages containing <script>alert(1)</script>, <b>, &amp;, quotes, backslashes, leading and trailing spaces and line breaks; shown as literal text in the grid, planner blocks, detail page, conversation, notifications, emails and toasts, with line breaks kept in messages and notes.
  General rule: Text containing <script>, HTML entities, quotes, backslashes, newlines and leading or trailing spaces. Expected: shown as literal text (no injection), multi-line text preserved where relevant, input trimmed only where the product says so.
- **extreme-numbers** in this app: pallet counts of 0 (collecting empties) and 9,999; gross weights of 0 kg and 1,250,000.555 kg; turnaround times of 0 minutes and 53,280 minutes (a trailer left for 37 days) in the turnaround chart and its table; detention charges of 60.00, 48,600.00 and a correction of -120.00 euro; one carrier owing row that totals 1,204,875.50 euro in the detention table and overview.
  General rule: Zero, negative, very large (billions) and many-decimal values, and currencies with 0 or 3 decimals. Expected: formatted for the locale, aligned, never overflowing the cell.
- **large-option-lists** in this app: 640 carrier companies, many sharing long prefixes ("De Graaf Koeltransport B.V.", "De Graaf Koel- en Vriestransport B.V."), in the carrier picker of the booking form and the carrier filter of the bookings grid.
  General rule: Selects, comboboxes and filters with 500+ options, some near-identical. Expected: searchable, keyboard-operable, fast to open, long labels readable.
- **date-edges** in this app: bookings that start before and end after midnight, bookings starting at 00:00 on the first day of a month and of the year, bookings inside the repeated hour of the last autumn clock change and across the missing hour of the last spring clock change in Europe/Amsterdam, several bookings with the identical start time on different doors, one booking mistyped 14 months into the future and one two years old; the planner, day sheet, grid sort, turnaround periods and detention age buckets must place and order them correctly, always in site time.
  General rule: Dates at midnight, month and year boundaries, DST changes, far past and far future, and identical timestamps. Expected: correct grouping and sorting, stable order for ties, the user's timezone shown consistently.
- **near-duplicates** in this app: carrier companies differing only by case, accents, spacing or a trailing number ("De Graaf Koeltransport B.V.", "de graaf koeltransport bv", "De Graaf Koeltransport B.V. 2") and trailer plates differing by one space, in the picker, the grid and the detention table.
  General rule: Values differing only by case, accents, whitespace or a trailing number. Expected: distinguishable in lists and pickers; uniqueness rules apply as the product defines them.
- **many-related** in this app: conversations with no messages and one with 2,400; bookings with no load attributes and one with 60; checklists with no items and one with 120; a booking moved 45 times with a history entry for each.
  General rule: Some records have 0 related items and some have 100+ (comments, attachments, tags, history). Expected: lists of related items paginate or virtualize; tag lists wrap or collapse with a count.
- **skewed-distribution** in this app: one carrier holds 22% of all bookings and 300 carriers have none; door 4 is the busiest door and door 12 is nearly empty; one carrier owns most of the outstanding detention.
  General rule: One category holds most records, some categories are empty, one user owns thousands of records. Expected: counts, charts and filters stay readable and fast at both extremes.

### Edge cases

Each edge case is a journey like an acceptance scenario: write one Playwright workflow test titled with its ID (for example `E2 typing over in-flight searches`). Reproduce it deterministically with `e2e/chaos.js`: `outOfOrder` and `delayResponses` for slow and racing responses, `failResponses` for errors and timeouts, `holdResponses` to switch views while a request is pending, `countRequests` for double submits, `watchErrors` to fail on console errors and unhandled rejections, and `auditOverflow` to find text that overflows or is clipped without a way to read it. The usual fixes are libraries or platform features, not hand-written frameworks: AbortController or the data library's cancellation (TanStack Query, SWR, the framework's loaders), URL state for filters, optimistic updates with rollback.

#### E1 — stale-response (R2)
1. Sign in as Ingrid Vermeulen and open /bookings
2. Make search responses arrive in reverse order
3. Type "chłodnie" one character at a time without pausing, delete three characters and type "nia"
Expected: The grid ends showing only matches for the final text, the count matches, older results never flash in, superseded requests are cancelled or ignored, and no console error appears.

#### E2 — filter-churn (R2)
1. In quick succession set status confirmed, load type frozen, door 4, sort by carrier, go to page 3, then remove the door filter and change the date range
2. Reload the page
Expected: Rows, chips, count and URL match the final combination before and after the reload; the page returns to 1 when a filter changes.

#### E3 — switch-during-load (R3, R4)
1. Hold the planner responses for door 4 pending
2. Switch to door 9 before door 4 arrives, then release the held responses
3. Do the same between two conversations on /messages
4. Return to door 4 and to the first conversation
Expected: Door 9 never shows door 4's blocks and a conversation never shows another booking's messages or header; no console error; no request left running; the views returned to are correct.

#### E4 — edit-while-refresh (R4, R2)
1. As Zofia Kowalczyk type a half-finished message in a conversation while scrolled up reading older messages; let three messages arrive live from Ingrid Vermeulen
2. As Ingrid Vermeulen type in the grid search while the background refresh brings in a changed booking
Expected: The draft, the caret, focus and scroll position are kept and the new messages are offered through the "new messages" control; in the grid the typed text and focus are kept and the changed row updates in place without rows jumping.

#### E5 — rapid-repeat (R1, R5, R6)
1. Double-click save on a valid new booking
2. Press Enter twice on confirm in the confirm dialog
3. Double-tap arrived on the day sheet at 375px
Expected: Exactly one booking is created, one confirmation and one arrival are recorded (one write each), one email is sent per event, and each control shows progress and refuses the repeat.

#### E6 — slow-network (R2, R3, R4)
1. Delay every API response by 2.5 seconds
2. Open /bookings and change a filter; open /planner and switch door; open a conversation and send a message; open a block's sheet
Expected: Skeletons the size of rows, blocks and messages show at once, controls stay responsive, the sent message shows immediately as sending, actions that need data are disabled with progress, and nothing jumps when data arrives.

#### E7 — server-error (R3, R4, R7)
1. Fail the next planner move with 500, the next message send with a timeout and the next settle with 500
2. Retry each
Expected: The block returns to its place with a message and a retry; the message is marked unsent with its text kept; the charges return to the list with the totals; each retry succeeds and nothing is applied twice.

#### E8 — back-forward (R2, R3, R6, R9)
1. Filter the grid, open a booking, press Back
2. On the planner choose door 4 and next week, open a block's sheet, press Back, Forward and reload
3. On the day sheet pick three different days, press Back twice and Forward once
Expected: Each step restores the matching filters, page, door, week, open sheet and day from the URL, focus lands on a sensible element, and no step shows a blank or broken screen.

#### E9 — empty-and-boundary (R1, R2, R3, R7)
1. Search for text that matches nothing, then for a reference that matches exactly one booking; go to the last page
2. Save bookings of exactly 15 minutes and exactly 12 hours, with 0 and 9,999 pallets and notes at the maximum length
3. Place a booking that ends exactly when the next one on the door starts, and one that crosses midnight on the last day of the week
4. Open the planner on door 12 in a week with no bookings, and the detention sheet of a cell with exactly one charge; settle it
Expected: A helpful empty state with a way to clear the search; a correct single result and last page; boundary values accepted and displayed without overflow; back-to-back bookings are allowed and the midnight booking shows correctly on both days and in the next week; the empty week invites creating a booking; settling the only charge empties the cell and the sheet explains it.

#### E10 — resize-overflow (R3, R4, R9)
1. At 375px open the conversation and the booking sheet of the booking with the 140-character carrier name, the 200-character description and the 45-character purchase order
2. Open the carrier picker in the booking form and the detention table
3. Resize to desktop and back while the sheet and then the confirm dialog are open
Expected: Long values cut or wrap with the full text reachable, nothing overflows the viewport (the overflow audit finds nothing), and the sheet, dialog and picker stay positioned and usable through the resize.

#### E11 — concurrent-edit (R3, R5, R11)
1. Ingrid Vermeulen and Kwame Mensah open the planner on door 4 for the same week
2. Kwame moves a booking to Thursday 10:00; before her planner updates, Ingrid moves another booking onto Thursday 10:00
3. Both open the same request and confirm it on different doors
Expected: Ingrid's move is refused as a conflict naming the booking Kwame placed, her block returns and the planner shows the current state; the second confirmation is refused with a notice that Kwame Mensah already confirmed it on door N, and nothing is silently overwritten.

#### E12 — session-expired (R4, R10)
1. As Zofia Kowalczyk type a long message in a conversation
2. Revoke her session from another context
3. Press send, then sign in again from the page shown
Expected: Send leads to sign-in with an explanation that the session ended; after signing in she returns to the same conversation with the message text restored and can send it once.

## Performance: smooth with large data

Users must feel every interaction as instant and smooth with 6,000 records loaded by `npm run seed:perf`. Design for it from the start: server-side or indexed filtering and sorting, pagination or virtualization for long lists and grids, no layout thrash, no long main-thread tasks during input, code splitting for heavy screens. Measure, do not guess.

| ID | Kind | Interaction | Scenarios | Budget (p95, 4x CPU throttling) |
| --- | --- | --- | --- | --- |
| P1 | load | Cold load of /bookings as a scheduler until the first page of grid rows and the result count are visible | S2 | lcpP95Ms ≤ 2500, clsMax ≤ 0.1, usableP95Ms ≤ 3000 |
| P2 | filter | Choose status confirmed and door 4 in the bookings grid until rows, chips and count reflect both filters | S2 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 300 |
| P3 | sort | Sort the filtered grid by start time until the rows show in the new order | S2 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 300 |
| P4 | open | Select a block on the planner until the booking sheet shows the booking summary | S3 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 150 |
| P5 | input | Type in the carrier picker of the booking form until matching companies are listed | S1 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 50 |
| P6 | drag | Drag a block on a full planner week (door 4, about 60 blocks) to another day; each pointer move until the block is painted at its new place | S3 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 50 |
| P7 | navigate | Go from /bookings to /planner until the week's blocks are visible, then to /messages until the conversation list is visible | S9 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 150, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 1000, probeDelayP95Ms ≤ 100 |
| P8 | refresh | While typing in the composer of the 2,400-message conversation, twenty messages from the other side arrive live, until the last one is visible or announced by the "new messages" control | S4 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 100, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 1500, probeDelayP95Ms ≤ 50 |
| P9 | refresh | Background refresh of the day sheet with 120 arrivals while scrolling it at 375px, until a truck marked arrived by another session shows in its new stage | S6 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 100, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 1500, probeDelayP95Ms ≤ 50 |
| P10 | scroll | Scroll up through the 2,400-message conversation across at least five pages of older messages | S4 | frameP95Ms ≤ 20, droppedPct ≤ 5 |
| P11 | animation | Open and close the booking sheet on the planner and the charges sheet on detention and watch their slide transitions | S3, S7 | frameP95Ms ≤ 20, maxFrameP95Ms ≤ 50, droppedPct ≤ 5, layoutAnimations ≤ 0 |
| P12 | bulk | Select 40 charges in the charges sheet and mark them settled until they have left the list and the totals have changed | S7 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 300 |

Budgets cover what users feel, not only speed: `maxFrameP95Ms` (the longest frozen frame), `probeDelayP95Ms` (how long a click or keypress waits while data loads), `shiftAfterDoneMax` (content jumping after the result appears), `forcedLayoutP95Ms` (forced synchronous layout), and for animations frame times plus `layoutAnimations` (animated layout properties such as width, height, top or margin; animate transform and opacity instead). Never let data loading block the UI: fetch without freezing input, render large results incrementally or virtualized, keep skeletons the size of the content they replace. Write one measurement per ID in `perf/*.perf.js` with the helpers in `perf/helpers.js` (`measureInteraction`, `measureDuringLoad` for navigate and refresh, `measureAnimation`, `measureScroll`, `measureLoad`), run `npm run seed:perf` and record results with `node tools/trial.mjs perf <trial-id>`. Report a missed budget honestly with its cause and the c2n component involved.

## Testing: workflows, not unit tests

This is a benchmark app, so put test effort into user workflows. Write one Playwright test per acceptance scenario and per edge case above, titled with its ID (for example `S3 reviewer rejects with a reason`), that follows the scenario steps through the real UI against the real backend and database, and checks the expected outcome. Use the `request` fixture inside those tests for API-level checks such as 401 and 403 responses, and axe for accessibility. Every test runs on desktop and at 375px. Do not write unit tests for components, routes or routine code; add one only for intricate pure logic where a workflow test cannot pin the cause, and keep it small. Run workflow tests against the seeded data, with its long, empty, unicode and extreme values, not against tidy fixtures. The runner reads the Playwright JSON report and fails validation when a scenario or edge case has no workflow test.

Test kinds: workflow, integration, accessibility, performance, build. Exercise every requirement with representative, messy and invalid data. Prove authentication and authorization through direct API calls as well as the UI, and the email integration through the local mailbox API. Run conversation and planner scenarios with two browser contexts. Judge every screen and UI pattern on desktop and at 375px, in the light and the dark scheme.

Run and record first-attempt and final checks separately. Report unmet criteria and evidence honestly.
