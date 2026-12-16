# Engineering report — Bayline, dock appointment booking for a cold-store distribution centre

Trial `dock-booking-v1-claude-docs-20261216043038-00d216`, condition `docs` (no c2n skill, no c2n MCP server), agent
claude, model claude-fable-5-2, @c2n/components 1.0.36. Screens: [SCREENS.md](SCREENS.md). Summary: [SUMMARY.md](SUMMARY.md).

## Product and architecture

Bayline is the booking tool of Waalhaven Cold Store in Rotterdam: twelve dock doors (1 to 4 temperature-controlled),
dock schedulers and gate crew on one side, dispatchers of 640 carrier companies on the other. Carriers request
slots, schedulers confirm them on a door, the gate crew checks trucks in on a phone, both sides talk in one
conversation per booking, and trucks that outstay two free hours raise detention charges.

- Frontend (`web/`): React 19, Vite 8, react-router 8 (data router, one lazy chunk per page), TanStack Query 5,
  @c2n/components 1.0.36 with per-component imports (`web/src/c2.ts`), luxon for site time, lucide-react icons.
- Backend (`api/`): Hono 5 on Node 24 (TypeScript run natively), zod validation, PostgreSQL 17 through `pg` with
  hand-written SQL, node-pg-migrate migrations, better-auth sessions in PostgreSQL, nodemailer to Mailpit, pino logs,
  rate-limiter-flexible on sign-in, server-sent events for live updates from the API process.
- Data: the standard seed holds about 1,500 bookings over six months in every status, 640 carriers, about 8,000
  messages (one conversation with 2,400), checklists, history, charges and notifications; the perf profile holds
  about 6,000 bookings, about 40,000 messages and about 700 charges.

The case asks for a complex UI on a thin real backend. A single API process that also serves the built web app
keeps `npm run dev` and the test server to one command, and the rules that matter (door overlap, cold doors,
company scoping, stale edits, idempotent writes, detention) live in SQL constraints and `api/src/domain.ts`, where
the workflow tests reach them through the UI and through the API.

## User experience

| Screen | Main c2n components | Notes |
| --- | --- | --- |
| Sign-in | c2-form, c2-text-field, c2-password-field, c2-banner | errors in a banner, return to the asked page, 429 text after ten failures |
| Frame | c2-app-shell, c2-header, c2-skip-link, c2-list (navigation), c2-bottom-nav, c2-navigation-progress, c2-indicator, c2-menu, c2-toast-region | side navigation on desktop, rail on tablet, bottom navigation fixed at 375px, role-dependent entries, offline banner |
| Overview | c2-stat, c2-status-light, c2-list, c2-status-panel | twelve door tiles, requests waiting; carriers get their own upcoming bookings and a first-run guide |
| Bookings | c2-table (server paging, sorting, pinned first column), c2-search-field, c2-select, c2-chip-group, c2-chip, c2-sheet (filters on a phone), c2-view-options, c2-pagination | every filter, sort and page is in the URL |
| Booking form | c2-form, c2-fieldset, c2-autocomplete (640 carriers, matched in the browser, server as fallback), c2-radio-group, c2-date-time-picker, c2-duration-input, c2-number-input, c2-unit-input, c2-mask-input, c2-key-value-editor, c2-popconfirm | unsaved-changes guard, error summary, primary action pinned above the bottom navigation on a phone |
| Booking page | c2-page-header, c2-description-list, c2-todo-list, c2-timeline, c2-modal, c2-confirm-dialog, c2-menu | actions follow status and role; stale edits answered with a banner |
| Planner | c2-week-planner, c2-select, c2-date-strip (phone), c2-sheet | one door, 00:00 to 24:00, drag to move with server check and undo |
| Day sheet | c2-date-strip, c2-mask-input, c2-countdown, c2-button | stages Due, In the yard, At a door, Done; late and over-free-time minutes in the danger tone; one-tap stage change with a thumb bar on a phone |
| Messages | c2-master-detail, c2-scroll-area, c2-chat-message-list, c2-chat-message, c2-chat-input | optimistic send with retry, read state, older pages on scroll, live arrivals |
| Detention | c2-table (age columns, summary row, sorted by total), c2-link-button cells, c2-sheet, c2-table with selection, c2-action-bar, c2-banner | settle with undo inside the sheet |
| Turnaround | c2-boxplot-chart (ECharts), c2-distribution-bar, c2-delta, c2-table | chart and table of the same numbers |
| Notifications, Settings, Account | c2-notification-center, c2-save-bar, c2-theme-select, c2-switch, c2-password-field, c2-confirm-dialog | settings apply at once and persist per user; sessions can be revoked |

Keyboard: skip link first, visible focus ring, sheets and dialogs trap and return focus, the planner blocks and
day-sheet rows are reachable and operable from the keyboard (S9, S3 and S6 exercise it). Touch and 375px: every
scenario runs in the `mobile-375` project; no screen scrolls sideways except the aging table and the bookings grid
inside their own scroll containers. Loading uses c2-skeleton in the shape of the content, empty and error states
use c2-status-panel with a way on.

Code split: 70% UI (2,896 lines) and 30% backend (1,265 lines). The UI share is below 80% because the backend carries the scheduling rules, the seed
(about a third of the backend lines) and the email templates.

c2n gaps met in complex UI are listed under "Visual design and screens" and "Proposed c2n improvements".

## Visual design and screens

All screens at both widths: [SCREENS.md](SCREENS.md). The direction in `DESIGN.md` is applied in one file,
`web/src/theme.css`; layout is in `web/src/app.css`.

| Direction | How it is expressed |
| --- | --- |
| Brand, colors | `--c2-theme--color-*` tokens for both schemes: orange primary #C2410C (lighter orange with dark text in the dark scheme), warm graphite neutrals, danger tone only for lateness. The cold cyan accent has no token: `--bay-cold` and `--bay-cold-surface` are app variables used by c2-badge and the door tiles |
| Typography | `--c2-theme--font-family` IBM Plex Sans (bundled with @fontsource), sizes 12 and 14, weights 500 and 600; IBM Plex Mono through a `.mono` class for times, doors, references, plates |
| Density | no density token: about forty per-component variables (control height 32px, table row, list item, card padding) in section 2 of the theme file |
| Shape | `--c2-theme--radius-*` 2px, `--c2-theme--shadow-sm: none`, shadows kept on sheets, dialogs and menus; planner blocks are solid tinted rectangles through `--c2-week-planner__event--*` |
| Voice | all texts are written in the app; server errors name door, time and reference ("Door 4 is taken 14:00–15:30 by BK-104233. Pick another time or door.") |
| Principles | 24-hour site time in mono with the zone named once per screen; one booking line component (`BookingLine` in `web/src/lib/ui.tsx`) for grid, lists, conversation header; lateness in the danger tone at the start of the row; working surfaces full width, forms in a 720px column; phone screens with the primary action at the bottom |

What c2n could not express, and the workaround:

- No density or type-scale token and no button variants: per-component variables and three button classes in the theme file.
- c2-week-planner: a block prints its own time under the title and offers no slot or template, so a title that starts
  with the window shows the time twice on tall blocks. At phone width it shows one day, returns to Monday on every
  resize and has no property for the visible day; `web/src/pages/Planner.tsx` scrolls its internal scroller.
- c2-date-time-picker is a native `datetime-local` field: date order and 12/24-hour clock follow the browser language,
  not the app's setting. The screenshots (an en-US test browser) show "12/17/2026, 07:15 AM"; a Dutch browser shows 24 hours. Not fixable in the app.
- c2-bottom-nav in the footer slot of c2-app-shell scrolled away with the page; the app fixes the shell's footer part.
- c2-action-bar floats over the rows above it; the app reserves room under the table.
- c2-page-header folds actions into its own menu on a phone; the booking page moves its secondary actions into one menu there.
- c2-aging-table: the first bucket is "1–30" (the product says 0–30), no row sorting by total.

Routed screens: `/sign-in`, `/overview`, `/bookings`, `/bookings/new`, `/bookings/:id`, `/bookings/:id/edit`,
`/planner?door=&week=&booking=`, `/day/:date`, `/messages`, `/messages/:bookingId`, `/detention?carrier=&bucket=`,
`/turnaround`, `/notifications`, `/settings`, `/account`; all reached from the navigation, the bell, the account menu
or a booking.

After the first attempt every one of the 36 screenshots was opened and these were changed: charges sheet (amount
column was cut off; wider sheet, and on a phone the reference is whole and the sheet uses the width), bookings grid
(window and carrier columns were clipped), door tiles (status wrapped out of the tile), account (a list of every
session, now the latest five with "show all"), notifications (a 380px column, now the working width), day sheet
(carrier names cut to a word, now two lines), detention on a phone (only names were visible, now a list of totals
first), planner (taller hours, the chosen day on a phone, title padding), booking page and form on a phone (one
"more" menu, primary action at the bottom), bottom navigation (now fixed), toasts on a phone (now at the top, clear
of the actions), bell badge (was cut by the top edge), booking sheet (actions pinned at its bottom). Overlay
screens are captured in the viewport so that the sheet or dialog is whole, long screens in a viewport as tall as
the page.

Design detector: impeccable@4.13.16, source scan of `web/src` and `web/index.html`: 0 findings (`evidence/design-detector-2.json`). The URL scans at 1280x800 and 375x812 could not run (the detector's browser exited with code 1; `evidence/design-detector.json`), so the rendered pages were checked by eye in the 36 screenshots instead.

Product Owner visual-design scores: pending the review.

## Component selection

| Task | Control | Exercised by |
| --- | --- | --- |
| Plan a door's week | c2-week-planner | S3, E7, E11, P4, P6 |
| Browse 1,500 to 6,000 bookings | c2-table with server data, c2-chip-group, c2-view-options, c2-pagination | S2, E1, E2, P1 to P3 |
| Pick one of 640 carriers | c2-autocomplete over a list loaded once | S1, P5 |
| Work the gate on a phone | c2-date-strip, c2-mask-input, c2-countdown | S6, E9, P9 |
| Talk per booking | c2-chat-message-list, c2-chat-input, c2-master-detail | S4, E3, E6, P8, P10 |
| Age and settle charges | c2-table with a summary row (fallback for c2-aging-table, see below), c2-table selection, c2-action-bar | S7, E7, P12 |
| Compare turnaround | c2-boxplot-chart, c2-distribution-bar | S8 |

Fallbacks: c2-aging-table was replaced by c2-table in correction round 1, because it cannot show a 0–30 column or open sorted by total (reproduction in `ai.json.componentFallbacks`). c2-side-nav was not used. c2-app-shell already has a navigation slot with side, rail and over modes, a
toggle and persisted state; c2-side-nav is a second drawer-and-page shell and would nest two drawers. The
navigation is a c2-list of links in the shell's navigation slot (`web/src/Frame.tsx`). The other five components
missed in discovery (c2-chip-group, c2-confirm-dialog as a tag, c2-skip-link, c2-scroll-area, c2-popconfirm) are
used in the final app.

## Libraries and custom code

| Concern | Library | Why |
| --- | --- | --- |
| UI | @c2n/components 1.0.36, react 19, react-router 8, @tanstack/react-query 5 | the benchmark library; data router for blockers and lazy pages; query cache for server state |
| Dates | luxon 3 | site time zone arithmetic on both sides |
| Charts | echarts 6 (peer of c2-boxplot-chart) | required by the chart component |
| HTTP API | hono 5, @hono/node-server, @hono/zod-validator, zod 4 | small, typed, security headers and CSRF middleware included |
| Database | pg 8, node-pg-migrate 9 | plain SQL with an exclusion constraint for door overlap |
| Auth | better-auth 1.7 | email and password, hashed passwords, database sessions, revocation |
| Email | nodemailer 10, Mailpit | SMTP as in production |
| Logs, limits | pino 10, rate-limiter-flexible 11 | structured logs, per-account sign-in limit |
| Seed | @faker-js/faker 10 with a fixed seed | repeatable data, hand-written word lists for the domain |
| Tests | @playwright/test 1.63, @axe-core/playwright | workflow and performance tests |

All are MIT or Apache-2.0 licensed, except nodemailer (MIT-0, the MIT text without the attribution clause) and the two @fontsource packages (the IBM Plex fonts under the SIL Open Font License 1.1, the usual licence for open fonts, which the design direction asks to bundle). Custom code is domain logic and glue: the scheduling rules
(`api/src/domain.ts`), the in-process event stream (`api/src/realtime.ts`, a Set of SSE responses: the case asks
for an in-process stream), the seed, and one React helper `on()` that adds DOM event listeners to c2n elements
because the React types carry no events. The one entry in `customImplementations` is the realtime fan-out: the stream itself is Hono's `streamSSE` helper and the browser's EventSource, and a Node EventEmitter hands events to the open streams; ws, socket.io and better-sse were considered and not needed for one site with about 25 concurrent users.
Hand-written lines: 4,161 app lines (2,896 UI, 1,265 backend) and 2,364 test lines in 46 files.

## Local services and production baseline

| Service | Local | Starts with |
| --- | --- | --- |
| PostgreSQL 17 | Docker Compose, 127.0.0.1:54329 | `npm run services` (part of `npm run dev` and `npm run serve:e2e`) |
| Email | Mailpit in Docker Compose, SMTP 10259, inbox API 18025 | same |
| Realtime | in the API process (SSE at `/api/stream`) | with the API |

Baseline: versioned migrations (`api/migrations/*.sql`, `npm run migrate`); idempotent seed (`npm run seed`,
`npm run reset`); every variable in `.env.example` read by `api/src/env.ts`; `npm run dev` starts services, API and
web; `compose.yaml`; `GET /api/health` reports database and SMTP; pino logs and one error path (`api/src/server.ts`
onError → `ApiError` in `web/src/lib/api.ts` → c2-status-panel or toast); zod validation, hono secure headers,
sign-in limit; README with prerequisites, setup, run, seed, test, reset. Clean checkout: `npm install`,
`cp .env.example .env`, `npm run dev`, as in the README.

## Authentication and security

Email and password through better-auth (scrypt hashes). The session is an httpOnly SameSite=Lax cookie backed by a
PostgreSQL row, 12 hours with sliding renewal, no cookie cache, so sign-out and revocation hold at once; an account
keeps its 20 most recent sessions. State-changing requests pass hono's CSRF origin check. Roles are enforced in
`api/src/routes.ts`: every route loads the session user, scheduler-only routes answer 403 to carriers, carrier
queries are scoped by company in SQL and a foreign booking answers 404. No self-registration; the seed creates the
five named accounts and the other dispatchers. S10 (sign-in, expiry, revoke, limit), S11 (401 and 403 through the
API and the UI) and S15 (session ends while a form is open: the text survives the sign-in) prove it. c2n gap in
auth screens: none; c2-password-field and c2-form were enough.

## Test strategy and evidence

One Playwright test per scenario and per edge case, each in the `desktop` and `mobile-375` projects
(`npm run test:e2e`, one worker), plus `e2e/screens.spec.js` for the screenshots. No unit tests: the rules are
exercised through the API inside the workflow tests.

| Requirement | Scenarios and edge cases | First attempt | Final |
| --- | --- | --- | --- |
| R1 | S1, S13, S14, E5, E9 | fail (S1, S14 failed) | pass |
| R2 | S2, S14, E1, E2, E4, E6, E8, E9 | pass (S14, E4, E6, E8 failed) | pass |
| R3 | S3, S13, E3, E6, E7, E8, E9, E10, E11 | fail (E6, E7, E8 failed) | pass |
| R4 | S4, S13, S14, E3, E4, E6, E7, E10, E12 | fail (S14, E4, E6, E7 failed) | pass |
| R5 | S5, S13, E5, E11 | fail (S5 failed) | pass |
| R6 | S6, S13, E5, E8 | fail (S6, E8 failed) | pass |
| R7 | S7, E7, E9 | fail (S7, E7 failed) | pass |
| R8 | S8, S13, S14 | pass (S14 failed) | pass |
| R9 | S9, S14, S15, E8, E10 | fail (S14, S15, E8 failed) | pass |
| R10 | S10, S15, E12 | fail (S15 failed) | pass |
| R11 | S7, S11, S13, S15, E11 | fail (S7, S15 failed) | pass |
| R12 | S12, S13 | pass | pass |

Every scenario S1 to S15 and edge case E1 to E12 has one test, run in both projects (`e2e/core.spec.js`, `flows.spec.js`, `journey.spec.js`, `edge.spec.js`); the mapping with pass and fail per scenario is in `ai.json` under `checks.first.e2e.scenarios` and `checks.final.e2e.scenarios`.

First attempt: build passed, 83 of 96 tests passed, 3 of 12 requirements (evidence/first-*). Final: build passed, 96 of 96 tests passed, 12 of 12 requirements (`evidence/final-4-build.txt`, `evidence/final-4-e2e.txt`; three earlier final rounds are in `checks.finalHistory`).
What failed first and what was wrong:

- S15 (session ends on save): the unsaved-changes guard blocked the redirect to sign-in; the guard now lets it pass and the form text is restored.
- E8 (Forward restores the sheet): the sheet's close event during the URL change removed the parameter again; close events right after a URL-driven change are ignored.
- S6 (row shifts on refresh): scroll anchoring on the day sheet keeps the read row in place when a live refresh changes the list.
- S7 (charges): the test tried to raise a charge by arriving "now", which the rule correctly does not charge; the seed now has trucks past their free time, and undo and failure are said inside the modal sheet, where a toast could not be reached.
- S1 (carrier picker): `item-key` on c2-autocomplete wrote the key into the input.
- 375px click timeouts: the action bar covered the charge rows, toasts covered the bottom actions, filter chips collapsed into "+N".
- Found after the first attempt by the screenshots and the performance run: the desktop side navigation reloaded the page on every click, the bottom navigation scrolled away with the page, and an account could collect more sessions than the list showed (now the 20 most recent).
- Conversation screen, S9, S12, S14, E1, E7: test isolation (shared people and settings, fixed offsets after the daylight-saving change, chaos routes left on the live stream), fixed in the tests without weakening an expectation.

Accessibility: S9 runs axe on every screen in both projects; findings are in the test output (none serious left).

## A product in use

| Persona | Account | Sees |
| --- | --- | --- |
| Ingrid Vermeulen, dock scheduler | ingrid.vermeulen@waalhaven.test | site overview, requests waiting, planner, detention, every conversation |
| Kwame Mensah, gate crew (scheduler role) | kwame.mensah@waalhaven.test | the day sheet on a phone |
| Zofia Kowalczyk, dispatcher | zofia@kowalczyk-chlodnie.test | a busy carrier: bookings in every status, conversations, charges |
| Luuk de Graaf, dispatcher | luuk@degraaf-koeltransport.test | a mid-size carrier |
| Mehmet Yıldız, dispatcher | mehmet@yildiz-lojistik.test | a newcomer with nothing yet |

The password of the seed accounts is in `.env.example` and the README. The seed uses faker with a fixed seed and
hand-written lists (carrier names in six languages, load descriptions, chat lines, checklist items), is relative
to today, and gives the standard profile about 1,170 past bookings (completed, no-show, cancelled, declined, with a
storm week of no-shows), today's trucks in every gate stage and about 330 future bookings (confirmed and requested).
Lifecycle: S13 walks request → email → confirm → move → gate → complete → charge across Zofia, Ingrid and Kwame, each
hand-over through the inbox, the bell and Mailpit; S14 is Mehmet's first run (empty overview, bookings, messages and
detention, each with a way to the first request); system pages (not found, forbidden, offline, session ended) are
c2-status-panel screens, exercised by S9 and S11.

## Messy data and edge cases

Long legal names (80 to 140 characters), unbroken purchase-order references, names in Polish, Turkish, Vietnamese,
Greek and Chinese, emoji, markup in text, near-duplicate plates, a booking over midnight, a 120-item checklist and
a 2,400-message conversation come from hand-picked seed records (`api/src/seed.ts`, "hand-picked edge records").
Names are cut with c2-truncate plus a tooltip and stay whole in the booking page and sheets; references and plates
are never cut. E12 audits overflow on every screen at both widths.

| Edge case | Reproduced with | Fix in the product |
| --- | --- | --- |
| E1 stale search response | chaos `outOfOrder` | the query key carries the search; late answers are dropped |
| E2 URL state | reload, back, forward | filters, sort, page in the URL |
| E3 double send | double Enter, failing network | client key makes sending idempotent |
| E4 stale edit | two sessions | version check, 409 with the current booking, banner |
| E5 offline | context offline | offline banner, input kept, retry |
| E6 slow network | `delayResponses` | skeletons at once, optimistic message, nothing jumps |
| E7 server error | `failResponses` once | move, send and settle roll back and retry applies once |
| E8 back and forward with overlays | history | sheet state from the URL |
| E9 midnight and daylight saving | seed and dates | site-zone arithmetic with luxon |
| E10 sign-in limit | ten wrong passwords | 429 with the wait |
| E11 concurrent move | two sessions | exclusion constraint, 409 naming the booking |
| E12 long and unicode values | seed | truncation with full text on hover and focus |

c2n components that needed care with messy data: c2-chip-group (collapses to "+N" at 375px unless expanded),
c2-truncate in a narrow grid column (cuts at a word, so "de graaf…"), c2-week-planner blocks (no wrapping control).

## Performance and bundle

> The table in this section is the measurement before the Product Owner review. The measurement after correction round 1 is in the section "Correction round 1".

Dataset: `npm run seed:perf` (through `BAYLINE_PROFILE=perf`): about 6,000 bookings over twelve months, 640 carriers, about 43,000 messages (one conversation with 2,400), about 630 charges, a day sheet of about 120 arrivals and about 70 blocks on door 4 this week. Measured by `node tools/trial.mjs perf` on the source of the last final check: Apple M4 Pro, headless Chromium from Playwright 1.63, CPU throttled 4x, budgets checked on the desktop project (P9 at 375px inside it). Log: `evidence/perf-4.txt`.

10 of 12 interactions meet their budgets.

| ID | Kind | Result | Samples | Measured (desktop, 4x CPU) | 375px | Budget |
| --- | --- | --- | --- | --- | --- | --- |
| P1 | load | pass | 5 | lcpP95Ms 692, clsMax 0.058, usableP95Ms 816 | lcpP95Ms 700 | lcpP95Ms ≤ 2500, clsMax ≤ 0.1, usableP95Ms ≤ 3000 |
| P2 | filter | pass | 15 | completeP95Ms 44.4, inpP95Ms 24, maxFrameP95Ms 16.8, shiftAfterDoneMax 0, forcedLayoutP95Ms 0, droppedPct 0 | completeP95Ms 57.4, maxFrameP95Ms 16.8 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 300 |
| P3 | sort | pass | 15 | completeP95Ms 217.4, inpP95Ms 24, maxFrameP95Ms 66.6, shiftAfterDoneMax 0, forcedLayoutP95Ms 18.5, droppedPct 10 | completeP95Ms 110.1, maxFrameP95Ms 50 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 300 |
| P4 | open | pass | 15 | completeP95Ms 81.9, inpP95Ms 16, maxFrameP95Ms 50.1, shiftAfterDoneMax 0, forcedLayoutP95Ms 39.7, droppedPct 12.5 | completeP95Ms 113.9, maxFrameP95Ms 83.2 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 150 |
| P5 | input | pass | 15 | completeP95Ms 22.1, inpP95Ms 24, maxFrameP95Ms 16.8, shiftAfterDoneMax 0, forcedLayoutP95Ms 0, droppedPct 0 | completeP95Ms 21.8, maxFrameP95Ms 33.4 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 50 |
| P6 | drag | pass | 20 | completeP95Ms 22.6, inpP95Ms 0, maxFrameP95Ms 16.8, shiftAfterDoneMax 0, forcedLayoutP95Ms 0, droppedPct 0 | not measured | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 50 |
| P7 | navigate | pass | 8 | completeP95Ms 70.6, inpP95Ms 32, maxFrameP95Ms 33.4, probeDelayP95Ms 40.4, shiftAfterDoneMax 0, forcedLayoutP95Ms 12.7, droppedPct 0 | completeP95Ms 64.2, probeDelayP95Ms 34.8, maxFrameP95Ms 33.4 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 150, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 1000, probeDelayP95Ms ≤ 100 |
| P8 | refresh | miss | 8 | completeP95Ms 311.3, inpP95Ms 72, maxFrameP95Ms 66.7, probeDelayP95Ms 81, shiftAfterDoneMax 0, forcedLayoutP95Ms 0.6, droppedPct 6.5 | completeP95Ms 259.5, probeDelayP95Ms 92.1, maxFrameP95Ms 83.2 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 100, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 1500, probeDelayP95Ms ≤ 50 |
| P9 | refresh | pass | 8 | completeP95Ms 73.3, inpP95Ms 0, maxFrameP95Ms 50, probeDelayP95Ms 36.2, shiftAfterDoneMax 0, forcedLayoutP95Ms 0, droppedPct 2.6 | completeP95Ms 66.4, probeDelayP95Ms 20.1, maxFrameP95Ms 50 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 100, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 1500, probeDelayP95Ms ≤ 50 |
| P10 | scroll | pass | 644 | frameP95Ms 16.8, droppedPct 4.5 | frameP95Ms 16.8 | frameP95Ms ≤ 20, droppedPct ≤ 5 |
| P11 | animation | miss | 6 | maxFrameP95Ms 116.6, frameP95Ms 16.8, droppedPct 0.6 | frameP95Ms 16.8, maxFrameP95Ms 66.7 | frameP95Ms ≤ 20, maxFrameP95Ms ≤ 50, droppedPct ≤ 5, layoutAnimations ≤ 0 |
| P12 | bulk | pass | 15 | completeP95Ms 42.8, inpP95Ms 56, maxFrameP95Ms 33.2, shiftAfterDoneMax 0.014, forcedLayoutP95Ms 0, droppedPct 0 | not measured | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 300 |

Misses:

- P8 (twenty live messages while typing): the list updates in time, but a keystroke could wait 81 ms at the 95th percentile (budget 50 ms at 4x CPU, about 20 ms unthrottled). Arrivals are already taken in as one batch and the thread is memoized; what remains is c2-chat-message-list laying out the new rows and keeping the scroll position. A list that renders only the rows in view would remove it.
- P11 (sheet transitions): two reasons. The harness looks for running animations with `document.getAnimations()`, and c2-sheet animates its panel (transform and opacity, both composited, 196 ms) inside its shadow root, where that call does not see it, so "no animation" is reported although the panel slides. And the longest frame is 117 ms at 4x CPU on the charges sheet, because the charges table is rendered in the frame in which the sheet starts to open; the planner sheet stays at 33 ms. Not fixed: rendering the table one frame later would have needed another full check and measurement round.

What the measurements changed in the product: the side navigation reloaded the whole page on every click (found by P7, fixed: links are routed in the capture phase); the carrier picker asked the server after a debounce (P5: the 640 names are now loaded once and matched in the browser, 22 ms); live messages are taken in as a batch and typing no longer redraws the thread (P8, P10).

Bundle: gzip 878,787 bytes of JavaScript and 33,555 bytes of CSS over all chunks (`trial.mjs measure`); the entry chunk is 468,069 bytes gzip, because `web/src/c2.ts` registers all 88 c2n elements up front, and the pages and ECharts are separate lazy chunks. @c2n/components 1.0.36. Techniques: server-side search, filter, sort and paging; one lazy chunk per page, ECharts only on
the turnaround page; message pages of 50 loaded on scroll; live updates patch the query cache instead of refetching
lists; scroll anchoring on the day sheet.

## c2n usage and AI experience

88 c2n tags are used (`ai.json.componentsUsed`). Discovery in docs mode was one pass over the 308 tag summaries in
`custom-elements.json` with a small extractor script, then per-component reads of properties, events, slots and
CSS properties: 68 of the 74 expected components were found before the reveal. API mistakes are in
`ai.json.apiMistakes` (c2-autocomplete item-key, chart height variable, sheet size variable, React events and
className, labels not reflected to attributes, page-header overflow, date-strip roles); lookups are in
`ai.json.documentationLookups`. The skill and the MCP server were excluded by the condition.

<!-- c2n-tooling:start -->
## Skill and MCP improvements

### c2n-components skill (high)

Excluded by docs mode. Without the skill, discovery was one pass over 308 tag summaries. It found 68 of 74, but missed group and layout helpers that sit next to a component already chosen: c2-chip-group beside c2-chip and c2-scroll-area beside c2-sticky were never searched for. It also cost API mistakes that a recipe would prevent: item-key on c2-autocomplete writes the key into the input, --c2-sheet--size (not width), --c2-chart--height, React types without events.

**Hypothesis to test** — Hypothesis: a skill section "companions" that lists, for each common component, the helpers meant to be used with it (c2-chip → c2-chip-group, scrolling regions → c2-scroll-area, c2-app-shell → c2-skip-link in its skip-link slot, single destructive button → c2-popconfirm) plus a React recipe for events would remove these misses.

**Verification** — Rerun this case assisted with the skill and compare discovery (expect c2-chip-group and c2-scroll-area found) and the apiMistakes count against this docs trial.

[Trial evidence](first-attempt.json)

### c2n MCP server (medium)

Excluded by docs mode. Not available in docs mode. The lookups that took longest were need-to-component searches ("removable filter tokens", "scroll region", "confirm one destructive button") over raw custom-elements.json, and per-component CSS custom property names.

**Hypothesis to test** — Hypothesis: an MCP search tool that takes a need in words and returns ranked components together with their companion components (returning c2-chip-group with c2-chip, c2-scroll-area for scroll regions), and a tool that lists a component's CSS custom properties by purpose (size, radius, height), would replace the hand-written extractor.

**Verification** — In an assisted run, log each MCP query and check that the six components missed here are returned for the needs as PROMPT.md words them.

[Trial evidence](ai.json)
<!-- c2n-tooling:end -->

## Product Owner review

Independent reviews by the `c2n-product-owner` subagent, blind to the developer's tests. Evidence: `review.json`, `review/` (rounds archived in `review/rounds/`).

| Round | Verdict | Failed criteria |
| --- | --- | --- |
| 1 | rejected | 17: bookings pager stuck on page 1, detention buckets and order, README start command, tooltips and truncation, UX details, planner colour and 375px grid, axe contrast, P2 and P11, health check without timeout |
| 2 | rejected | 3: conversation-row contrast and theme-select label; dates without a year; P2 (370 ms) and P11 (progress bar animating width on sheet open) |
| 3 | rejected | 1: data-variance, cold chip and "No door" clipped in the 375px bookings grid |
| 4 | **accepted** | none; three criteria recorded as `c2n-defect` |

Accepted as c2n defects in round 4, each reproduced by the reviewer against @c2n/components 1.0.36 (`review/round2/c2n-repro/`):

- component-coverage: `c2-aging-table` cannot show a 0–30 first bucket and has no public sort; the app falls back to `c2-table`.
- keyboard: Enter in `c2-text-field` / `c2-password-field` does not submit the form.
- accessibility: `label-content-name-mismatch` inside `c2-select`, `c2-date-strip` and `c2-week-planner`.

Visual design in round 4: no screen below 3 of the rubric; sign-in, overview, bookings, day sheet, booking detail, decline dialog, messages, charges sheet, notifications, settings and account score 4 on every criterion. Design detector: 0 findings.

## Trial outcome: unfinished

The Product Owner accepted round 4, but `trial.mjs validate` refuses to finish the trial: the recorded performance run (`evidence/perf-16.txt`, on the perf profile) misses **P8**, typing while a burst of live messages arrives, with an input-probe delay p95 of 69.8 ms against 50 ms. Every other budget is met. The round-4 review carried the performance check from round 3, where the reviewer's own run measured P8 at 32 ms, so P8 was never recorded as a `c2n-defect` with its budget, which is what would have let it pass. Round 4 was the last review allowed by the three-correction-round cap, and the maintainer chose to stop here and report the trial as unfinished rather than open a further review.

P8 varies widely between identical runs (53–118 ms in developer runs, 32 ms in the reviewer's). The developer's CPU profile of a 20-message burst puts about 290 ms of style and layout inside `c2-chat-message-list` with almost no app script; it is logged in `improvementProposals` for `/c2n-fix` (suggested fix: `content-visibility` on rows or windowing).

**Upstream check (web-components#638, not merged):** the library could not reproduce this cost on v1.0.39. With CDP at 4x CPU, 240 messages plus 20 appends took about 10.6 ms of layout and 1,500 messages about 55 ms, and `content-visibility: auto` measured worse. The P8 miss is therefore not shown to be a c2n defect; the app's live-message handling (batching, refetch per burst) remains the likelier cause. The five visually hidden spans flagged by `auditOverflow` were also not defects: they use the 1px clip pattern, which the benchmark audit should skip.

`evidence/perf-15.txt` is an invalid run made by the coordinator after round 4 without `BAYLINE_PROFILE=perf` (everyday data); it is kept in `metrics.performanceHistory` and explained in `measurementNotes`.

Benchmark issues this trial exposed, fixed in the runner during the trial: the perf helper template missed animations inside shadow roots and counted discrete `display`/`overlay` transitions as layout animations. Still open: `trial.mjs perf` records the case's declared dataset size rather than checking what the app loaded.

## Correction round 1

The Product Owner rejected round 1 (`review.json`). What changed, by finding:

| Finding | Cause | Change |
| --- | --- | --- |
| Bookings grid could not change page (S2, E2, R2) | The pager sat in the footer slot of c2-table. The table drives a pager slotted there from its own rows, so `totalItems` was the 25 rows of the page whatever `total-items` said. No test pressed Next. | The pager sits in a bar below the table. S2 now pages with the pager. Recorded as a c2n finding (high). |
| R7: age columns Current / 1–30, table not sorted by total | c2-aging-table always has a Current column and a first range from 1, and always orders rows by label; neither can be set. | The table is a c2-table: Carrier, 0–30, 31–60, 61–90, Over 90, Total, a Total row, sorted by total (largest first), every header sorts, each amount is a link that opens the charges. c2-aging-table is recorded in `componentFallbacks` with a reproduction. S7 checks the headers and the order. |
| Clean checkout: `npm run dev` failed at migrate | Nothing read `.env`, and the migrate script had no default `DATABASE_URL`. | `api/src/env.ts` loads `.env` when present; migrations run through node-pg-migrate's `runner` (`api/src/migrate.ts`) with the same configuration. Checked from an empty database with and without `.env`. |
| Health check hung with PostgreSQL paused | The database check had no timeout. | Two-second limit: 503 `database: down` after 2.0 s with the container paused. |
| Account menu button without tooltip; name mismatch | Icon-only button with an avatar. | Tooltip added; the name starts with the visible initials. |
| Truncated text without the full value | c2-truncate does not show an ellipsis inside a table cell (the cell does not wrap); c2-notification-center cuts the body to one line. | Carrier cells show an ellipsis and the full name on hover or focus; notification bodies wrap; planner blocks start with the reference. |
| Planner keyboard moves not announced | The planner announces only the week. | A polite live region in the frame says "BK-… moved to …" after every saved move. |
| Colour-scheme control twice | c2-theme-select and a radio group. | One control: c2-theme-select with a line of help. |
| Planner tints near-identical, no cold mark | Three close greys. | Four distinct tints (requested sand, confirmed stone, on site sage, completed paper) in both schemes, with a legend. The word Chilled or Frozen follows the reference in every block. A cyan mark inside a block is not possible: a block takes one colour and a title string (c2n finding). |
| Bookings at 375px was a squeezed desktop table | Ten columns in a phone width. | Two stacked cells per booking: window, day and door; then reference, status, cold mark and carrier. Sort order moved into the Filters sheet. The empty state fits. |
| Copy: "+ -4 mins", "History 1 changes", "(0 days)", repeated worst reference | — | The delta has clear up and down arrows; singular "1 change"; outliers are one sentence per group with hours or days. |
| axe: contrast of the current navigation entry | Primary on primary container was below 4.5:1. | Darker text for the current entry. Door tiles take their name from their text. |
| P2 filter 306 ms and layout shift 0.065 | The chip row appeared with the first filter and pushed the grid down; most of the time was the option list's opening transition. | The chip row is always there from tablet width; option lists open in 80 ms. |
| P8, P11 | See below. | Live messages are drawn six at a time and the lists are refetched once per burst; the charges are drawn after the sheet has slid in. |

Not fixed, and why:

- Enter in the sign-in fields does not submit. c2-text-field and c2-password-field do not submit their form on Enter (reproduction below, high). Not worked around in the app, by the maintainer's rule for c2n defects.
- The date-time field shows the browser's format, not the user's regional setting: c2-date-time-picker wraps a native field (c2n finding from round 0).
- axe `label-content-name-mismatch` inside c2-select, c2-date-strip, c2-week-planner and c2-theme-select (c2n finding).
- P11: in this round the harness could not see c2-sheet's transition (it runs in the shadow root). That was a gap in the benchmark perf template, corrected in round 2, not a c2n defect. Separately, and this part is the app's: three attempts were made on long frames while the detention sheet opens; the charges table now draws after the slide, and frames in the 700 ms measured window are still up to 66.7 ms at 4x CPU.
- P8 on the developer's own spec: a keystroke can wait 98.3 ms at the 95th percentile (budget 50) while twenty messages arrive. A CPU profile of the burst shows almost no app script; the time is style and layout of c2-chat-message-list. The Product Owner's own measurement of P8 passed (32 ms).

Checks after the round: build passed, 96 of 96 tests passed, scenarios failing: none (`evidence/final-11-e2e.txt`). Performance on the same source (`evidence/perf-11.txt`): 10 of 12 budgets met.

| ID | Kind | Result | Measured (desktop, 4x CPU) |
| --- | --- | --- | --- |
| P1 | load | pass | lcpP95Ms 748, clsMax 0.048 |
| P2 | filter | pass | completeP95Ms 45.6, maxFrameP95Ms 16.8, shiftAfterDoneMax 0 |
| P3 | sort | pass | completeP95Ms 119.4, maxFrameP95Ms 50.1, shiftAfterDoneMax 0 |
| P4 | open | pass | completeP95Ms 72.5, maxFrameP95Ms 33.4, shiftAfterDoneMax 0 |
| P5 | input | pass | completeP95Ms 22.3, maxFrameP95Ms 16.8, shiftAfterDoneMax 0 |
| P6 | drag | pass | completeP95Ms 24.2, maxFrameP95Ms 16.8, shiftAfterDoneMax 0 |
| P7 | navigate | pass | completeP95Ms 66, probeDelayP95Ms 31, maxFrameP95Ms 50, shiftAfterDoneMax 0 |
| P8 | refresh | miss | completeP95Ms 251.7, probeDelayP95Ms 98.3, maxFrameP95Ms 50, shiftAfterDoneMax 0.011 |
| P9 | refresh | pass | completeP95Ms 55.7, probeDelayP95Ms 28.7, maxFrameP95Ms 33.3, shiftAfterDoneMax 0 |
| P10 | scroll | pass | frameP95Ms 16.8 |
| P11 | animation | miss | frameP95Ms 66.7, maxFrameP95Ms 66.7 |
| P12 | bulk | pass | completeP95Ms 68.5, maxFrameP95Ms 66.7, shiftAfterDoneMax 0.014 |

### c2n defects found

Each is in `ai.json.improvementProposals` with its reproduction against @c2n/components 1.0.36, expected and actual behaviour and the suggested fix. None was fixed in c2n; where the app does something about it, the last column says what.

| c2n component | Fails | Actual | Expected | Suggested fix | In the app |
| --- | --- | --- | --- | --- | --- |
| c2-table + c2-pagination | R2, S2, E2 (bookings grid cannot change page) | The pager's totalItems property is 25 (the rows the table holds), one page, Next disabled; the attribute still reads 1500. | The pager shows 60 pages and Next is enabled (total-items="1500"). | Drive a slotted pager only when the table itself pages (its own page-size is set), or let a total on the table feed it; document the takeover on c2-pagination. | The pager sits below the table instead of in its footer slot (finished and tested in S2). |
| c2-aging-table (c2-pivot-table) | R7, S7 (age columns 0–30 / 31–60 / 61–90 / over 90, sorted by total) | Columns Current, 1–30, 31–60, 61–90, Over 90; B's 900 is under Current; rows are ordered by label (A, B). buckets only moves upper bounds; sort is private state changed by a header click; the order of data is ignored. | A first column 0–30 holding both amounts, and B (900) listed before A (10), settable through properties. | A sort property ({ column: "total", dir: "desc" }) on c2-pivot-table and c2-aging-table; first-bucket="0" (or include-current="false") on c2-aging-table. | c2-table with four age columns, a total column and a summary row, sorted by total (componentFallbacks; finished and tested in S7). |
| c2-text-field, c2-password-field | Keyboard check: Enter in the sign-in password field does not submit | No submit event, also with c2-password-field and with a native <button type="submit">. | A submit event, as with a native <input> in a form with a submit button. | On Enter in a single-line field call this.internals.form?.requestSubmit() (implicit submission). | Not worked around: the sign-in form needs Tab to the button. |
| c2-sheet (c2-overlay) | P11 (sheet transitions): "no CSS or Web Animations animation was running" | 0: the panel transitions inside the shadow root, where document.getAnimations() does not look. | The running transition is visible to document.getAnimations(), which the performance harness uses. | Animate the host (or expose the running animation), or have the harness walk shadow roots (shadowRoot.getAnimations()). | None possible. The app's own part, drawing the charges after the slide, is done. |
| c2-chat-message-list | P8 on the developer spec (probe delay p95 65–118 ms, budget 50); the Product Owner's own P8 run passed | A CPU profile of the burst shows about 290 ms of browser style and layout and under 60 ms of script (layoutP95 54 ms, styleP95 49 ms per sample): every append lays out the whole list. | Appending a message costs layout for the new rows only. | content-visibility: auto with contain-intrinsic-size on messages, or a windowed list. | Live messages are drawn six at a time and the lists refetched once per burst (app-side cost, finished). The remaining cost is in the component. |
| c2-select, c2-date-strip, c2-week-planner, c2-theme-select | axe label-content-name-mismatch (serious) on every screen that holds one | The name is built separately (date-strip day: long date; select button: the aria-label without the shown value; planner block: "title, weekday time" while the block shows title and time). | Each control's accessible name contains its visible text. | Start each accessible name with the visible text. | None: inside shadow roots. The app's own two cases (account button, door tiles) are fixed. |
| c2-week-planner | visual-design (planner colour: no cyan cold mark; text cut in short blocks); ux (keyboard move not announced) | An event is one colour and a title string; the wrapped title pushes the time out of the block, where it is clipped; only the week title is a live region. | A way to draw a second mark in a block; the time kept visible in a short block; the move announced. | A renderEvent function or an event slot; clamp the title and keep the time; an aria-live message after a keyboard move. | Status tints, legend, reference first in the title and an announcement after a saved move are the app's own part and are done. |
| c2-date-time-picker | ux and visual-design note: the start field shows "12/18/2026, 10:00 AM" under an en-GB 24-hour setting | The native datetime-local field follows the browser language. | Date order and clock follow lang or a locale / hour-cycle property. | locale and hour-cycle properties with the component's own segments, as c2-date-fields has. | None. |
| c2-truncate (in c2-table cells) | data traits: carrier cells clipped without an ellipsis | The text is clipped: the cell's white-space: nowrap is inherited and the line clamp needs wrapping text. | One line ending in an ellipsis. | white-space: normal on the truncate's content. | The app's wrapper sets white-space: normal (one CSS line, tested). |
| c2-notification-center | experience moment truncated-text at 375px | The body is cut to one line with no tooltip or expansion. | The whole body can be read. | Wrap the body or add a body-lines property. | The body wraps through ::part(body) (public part, tested). |
| c2-mask-input, c2-reorder-list, c2-save-bar, c2-indicator, c2-countdown | overflow audit: text-clipped-without-ellipsis on hidden helper texts | The hidden span is narrower than its text. | Visually hidden text does not overflow a box. | Hide with the 1px clip pattern and white-space: nowrap. | None. |

Also fixed, found by the tests when they ran later in the day: a carrier's overview listed confirmed bookings that had ended up to twelve hours ago before the next ones, so a booking confirmed for tonight could fall off the list of eight; it now lists trucks on site and confirmed bookings that have not ended. The everyday seed now always gives Zofia's company two outstanding charges.

Test changes in this round: selectors for the new detention table and the single scheme control; S2 pages with the pager; S7 asserts the four age columns, no Current column and the order by total; the bookings that E5 and S6 create "due now" take the first free ambient door and S13 the first window with a free cold door, because the seed fills doors differently at each hour of the day; E9 and S7 leave Zofia's charges alone; the P12 measurement selects exactly forty charges and restores them afterwards.

## Correction round 2

The Product Owner rejected round 2 on three checks, all journeys passing. What changed:

| Finding | Cause | Change |
| --- | --- | --- |
| Contrast 4.39:1 on the open conversation in the list | The fix for the current navigation entry in round 1 was not applied to the conversation list. | Same darker text for the current row of the conversation list, in both schemes. |
| `label-content-name-mismatch` on /settings | The app put `aria-label="Color scheme"` on c2-theme-select, hiding its own name ("Theme: System"). | The label is removed; the card heading names the group. |
| Dates in another year shown without the year | One day format everywhere. | A day that is not in the current year (site time) shows its year: in the grid, on the booking page and wherever the app formats a day through `fmt.day`, `fmt.dayWindow` or the `DayOf` element. Emails were not changed. The grid's window column is wider for it. |
| P2 filter 369.7 ms | The table received a new `sortModel` array and new comparator functions on every render, so c2-table laid itself out more often than the data changed. The rest of the time is in c2-select and c2-table (logged). | Stable props for the bookings and detention tables. The developer's P2 now measures what the Product Owner measured: open the Door list, pick door 4, until the count line changes. |
| P11: width transition of the progress line while a sheet opens | The app showed c2-navigation-progress for any fetch, including the one a sheet starts. | The progress line runs only when the screen (the path) changes. c2-navigation-progress animating width is logged as a c2n finding. |

`perf/helpers.js` is now the updated benchmark template: it finds animations inside shadow roots. The round-1 entry that said c2-sheet's animation "cannot be detected" was a template gap, not a c2n defect, and is corrected in `ai.json.improvementProposals`.

Checks after the round (run once, on the same source): build passed, 96 of 96 tests passed, scenarios failing: none (`evidence/final-12-e2e.txt`). Performance (`evidence/perf-12.txt`): 9 of 12 budgets met. Design detector: 0 findings on source (`evidence/design-detector-8.json`).

| ID | Kind | Result | Measured (desktop, 4x CPU) | Problems |
| --- | --- | --- | --- | --- |
| P1 | load | pass | lcpP95Ms 660 |  |
| P2 | filter | miss | completeP95Ms 323.2, maxFrameP95Ms 116.6, shiftAfterDoneMax 0 | completeP95Ms 323.2 > 300 |
| P3 | sort | pass | completeP95Ms 125.9, maxFrameP95Ms 50.1, shiftAfterDoneMax 0 |  |
| P4 | open | pass | completeP95Ms 58.5, maxFrameP95Ms 33.4, shiftAfterDoneMax 0 |  |
| P5 | input | pass | completeP95Ms 18.3, maxFrameP95Ms 16.8, shiftAfterDoneMax 0 |  |
| P6 | drag | pass | completeP95Ms 20.9, maxFrameP95Ms 16.8, shiftAfterDoneMax 0 |  |
| P7 | navigate | pass | completeP95Ms 62, probeDelayP95Ms 29.2, maxFrameP95Ms 49.9, shiftAfterDoneMax 0 |  |
| P8 | refresh | miss | completeP95Ms 204.7, probeDelayP95Ms 60.1, maxFrameP95Ms 33.4, shiftAfterDoneMax 0 | probeDelayP95Ms 60.1 > 50 |
| P9 | refresh | pass | completeP95Ms 55, probeDelayP95Ms 9.1, maxFrameP95Ms 16.8, shiftAfterDoneMax 0 |  |
| P10 | scroll | pass | frameP95Ms 16.8 |  |
| P11 | animation | miss | frameP95Ms 16.8, maxFrameP95Ms 50, layoutAnimations 1 | layoutAnimations 1 > 0; animates layout properties: display |
| P12 | bulk | pass | completeP95Ms 64, maxFrameP95Ms 50.1, shiftAfterDoneMax 0.014 |  |

What remains after this round:

- P2: 323 ms at the 95th percentile (median 273 ms, budget 300) on the final run, down from 370 ms; the quick iteration measured 284 ms. About 130 ms is c2-select opening its list and 80 to 110 ms is c2-table laying out the new rows (logged as a c2n finding with the profile); the app's own work is about 50 ms. Not met.
- P11: the harness now sees the sheet's animation, and the frames are within budget (frame p95 16.8 ms, longest 50 ms). The one remaining problem is that `display` is among the animated properties: c2-sheet's discrete transition for the top layer (logged). The app cannot change it.
- P8: unchanged from round 1 (c2-chat-message-list layout cost, logged).
- The c2n defects of round 1 stand: Enter does not submit a form from c2-text-field or c2-password-field, c2-aging-table cannot show 0–30 or sort by total (fallback to c2-table), c2-date-time-picker follows the browser language, label mismatches inside c2-select, c2-date-strip and c2-week-planner.

### c2n findings added or corrected in round 2

| c2n component | Fails | Actual | Expected | Suggested fix | In the app |
| --- | --- | --- | --- | --- | --- |
| c2-sheet (c2-overlay) | P11 (sheet transitions): layoutAnimations 1 > 0, "animates layout properties: display" | The panel also transitions display and overlay (discrete, for the top layer), and the harness counts display as a layout property. The slide itself is transform and opacity. | Only transform and opacity (composited properties) are in the transition list that a performance check sees. | Keep the discrete display/overlay transition on a wrapper the harness can tell apart, or have the harness ignore discrete display and overlay transitions. | None. Correction: in round 1 this entry said the animation could not be detected at all; that was a gap in the benchmark perf template (it did not look inside shadow roots), not a c2n defect. The template is fixed and the sheet's animation is detected. |
| c2-navigation-progress | P11 in round 2 (a width transition ran while the booking sheet opened) | The indicator transitions width, a layout property, on every start. | The indicator grows with a composited property (transform: scaleX). | Animate transform: scaleX with transform-origin at the start edge. | The app no longer starts the progress line when only the query string changes (a sheet, a filter, a page); it runs when the screen changes. |
| c2-select, c2-table | P2 (filter, budget 300 ms at 4x CPU): most of the time is inside the two components | About 130 ms to open the list and one task of 80 to 110 ms for the table update; the app's own React work is about 50 ms. | Opening a short option list and replacing a page of rows each cost well under 50 ms at 4x. | Render the option list without a second layout pass; in c2-table batch the layout reads of updated() behind a ResizeObserver instead of reading on every update. | App side done: the table gets the same sortModel array and comparator function on every render (a new one each render made it lay out twice), the chip row no longer shifts the grid, option lists open in 80 ms. |

### Final run of round 2, after the harness correction

The benchmark's perf template counted the discrete `display` and `overlay` transitions that c2-sheet uses for the top layer as layout animations. That was a false positive of the template, now fixed; c2-sheet has no defect here and its entry is removed from `ai.json.improvementProposals`. No app change was made for this run.

Checks on the final source, run once: build passed, 96 of 96 tests passed (`evidence/final-13-e2e.txt`). Performance (`evidence/perf-13.txt`): 11 of 12 budgets met. This table replaces the one above.

| ID | Kind | Result | Measured (desktop, 4x CPU) | Problems |
| --- | --- | --- | --- | --- |
| P1 | load | pass | lcpP95Ms 652 |  |
| P2 | filter | pass | completeP95Ms 299, maxFrameP95Ms 100 |  |
| P3 | sort | pass | completeP95Ms 124.6, maxFrameP95Ms 50.1 |  |
| P4 | open | pass | completeP95Ms 60.7, maxFrameP95Ms 33.4 |  |
| P5 | input | pass | completeP95Ms 19.5, maxFrameP95Ms 16.8 |  |
| P6 | drag | pass | completeP95Ms 21.5, maxFrameP95Ms 16.8 |  |
| P7 | navigate | pass | completeP95Ms 61.5, probeDelayP95Ms 38, maxFrameP95Ms 50.1 |  |
| P8 | refresh | miss | completeP95Ms 220.8, probeDelayP95Ms 71.2, maxFrameP95Ms 33.4 | probeDelayP95Ms 71.2 > 50 |
| P9 | refresh | pass | completeP95Ms 48.8, probeDelayP95Ms 25.1, maxFrameP95Ms 16.8 |  |
| P10 | scroll | pass | frameP95Ms 16.8 |  |
| P11 | animation | pass | frameP95Ms 16.8, maxFrameP95Ms 33.3, layoutAnimations 0 |  |
| P12 | bulk | pass | completeP95Ms 58.2, maxFrameP95Ms 50 |  |

- P11 passes: frame p95 16.8 ms, longest frame 33.3 ms, no layout animation.
- P2 passes at 299 ms against 300, which is the edge of the budget: the run before measured 323 ms. Where the time goes (c2-select opening, c2-table laying out new rows) is logged as a low-priority c2n finding.
- P8 is the one miss: a keystroke can wait 71 ms at the 95th percentile (budget 50) while twenty messages arrive; the cost is style and layout in c2-chat-message-list (logged in round 1).

## Correction round 3

Round 3 was rejected on one check, data-variance, in the bookings grid at 375px: the cyan Chilled or Frozen chip was clipped at the cell edge after the status, and with the year shown a booking without a door read "Wed, 1 Mar 2028 No do". Cause: the two phone cells held more on one line than 375px has room for, and their lines did not wrap.

Change (only `web/src/pages/Bookings.tsx` and the row height in `web/src/app.css`): a booking on a phone is now three short lines. The first cell holds the window and, under it, the day (with its year when it is not this year). The second holds the reference and status; the carrier; then the door and the cold chip on a line of their own. Rows are 78px (70px compact).

Checked with `auditOverflow` on the grid at 375px for requested frozen, completed chilled, newest, oldest (2024 and 2028 dates), door-less, in-the-yard and compact lists: no finding in any. The screenshots were looked at and `screenshots/bookings-mobile-375.png` was captured again by the final check.

Checks, run once on the final source: build passed, 96 of 96 tests passed (`evidence/final-14-e2e.txt`). Performance (`evidence/perf-14.txt`): 10 of 12 budgets met. Design detector: 0 findings on source.

| ID | Kind | Result | Measured (desktop, 4x CPU) | Problems |
| --- | --- | --- | --- | --- |
| P1 | load | pass | lcpP95Ms 656 |  |
| P2 | filter | pass | completeP95Ms 294.1, maxFrameP95Ms 100 |  |
| P3 | sort | pass | completeP95Ms 154.4, maxFrameP95Ms 50.1 |  |
| P4 | open | pass | completeP95Ms 59.5, maxFrameP95Ms 33.4 |  |
| P5 | input | pass | completeP95Ms 18.9, maxFrameP95Ms 16.8 |  |
| P6 | drag | pass | completeP95Ms 22.1, maxFrameP95Ms 16.8 |  |
| P7 | navigate | pass | completeP95Ms 59.2, probeDelayP95Ms 19.4, maxFrameP95Ms 50 |  |
| P8 | refresh | miss | completeP95Ms 204.3, probeDelayP95Ms 92, maxFrameP95Ms 33.4 | probeDelayP95Ms 92 > 50 |
| P9 | refresh | pass | completeP95Ms 62.2, probeDelayP95Ms 23.4, maxFrameP95Ms 33.3 |  |
| P10 | scroll | pass | frameP95Ms 16.8 |  |
| P11 | animation | miss | frameP95Ms 16.8, maxFrameP95Ms 50.1 | maxFrameP95Ms 50.1 > 50 |
| P12 | bulk | pass | completeP95Ms 59.1, maxFrameP95Ms 50.1 |  |

- P8 misses as before (c2-chat-message-list layout cost, logged).
- P11 misses by 0.1 ms on this run: the longest frame at the 95th percentile is 50.1 ms against 50. Nothing about the sheets changed in this round and the run before measured 33.3 ms, so this is run-to-run variation at the edge of the budget, not a new cause. It is reported as measured.
- P2 passes at 294 ms against 300 and is also at the edge.

## Proposed c2n improvements

In priority order (details and evidence in `ai.json.improvementProposals`):

1. High. c2-autocomplete with `item-key` writes the key into the input. Reproduce: items `{id, name}`, `item-key="id"`, pick an item. Fix: keep the label in the input, report the key in the event. Verify: the input shows the name and the event detail carries the id.
2. High. c2-bottom-nav in c2-app-shell's footer does not stay in view with page scrolling. Reproduce: a page taller than a phone screen. Fix: sticky footer part. Verify: the bar's bottom equals the viewport bottom after scrolling.
3. High. Theme tokens for density and type scale, and button variants. Verify: a compact theme in under ten declarations.
4. Medium. c2-week-planner: visible-day property that survives resizes, structured block content, hide or reorder the time line.
5. Medium. c2-date-time-picker: locale and hour-cycle properties.
6. Medium. c2-action-bar: take up its own height (or offer a mode that does) so that it does not cover the rows above it.
7. Medium. c2-aging-table and c2-pivot-table: a sort property and a first bucket from 0 (the app fell back to c2-table).
10. High (round 1). c2-table takes over a c2-pagination in its footer slot even when the app pages on the server.
11. High (round 1). Text fields do not submit their form on Enter.
12. Medium (round 1). c2-week-planner: event renderer, title clamp, announcement of keyboard moves, accessible name from the visible text.
13. Medium (round 1). label-content-name-mismatch inside c2-select, c2-date-strip, c2-week-planner, c2-theme-select.
14. Low (round 1). c2-truncate in a table cell; c2-notification-center body cut to one line; hidden helper texts reported as clipped.
8. Medium. React types: typed events, reflected label attributes.
9. Low. c2-page-header: adopt items of a slotted c2-menu into its overflow menu; c2-sheet: separate width and height variables.

## Proposed new c2n components

**c2-action-footer** (medium). A bar for the one or two actions of a page, form, sheet or dialog that stays at the bottom edge of its scroll container, above a bottom navigation and the phone safe area, and takes its own height so that it never covers content. The app built it four times by hand: the phone action bar of the day sheet (`web/src/pages/DaySheet.tsx`) and of the booking page (`BookingDetail.tsx`), the save row of the booking form (`BookingForm.tsx`) and the action row of the booking sheet (`Planner.tsx`). Each copy needed its own offset (64px above c2-bottom-nav, the sheet's padding, nothing on desktop), a background and border, and room at the end of the content; two copies were wrong in the first attempt. c2-sticky has no bottom mode that knows about the bottom navigation, c2-save-bar is tied to dirty state and c2-action-bar to a selection, and both float over content. Sketch: properties `placement` (auto, sticky, inline), `align`, `offset` (auto: above c2-bottom-nav and the safe area), `elevated`; event `stuck-change`; slots default, `primary`, `status`; parts `bar`, `primary`, `status`. With long labels the secondary actions wrap above the primary one; at 375px the primary action stretches. Recorded in `ai.json.componentProposals`.

The other repeats found by `trial.mjs patterns` do not warrant a component: the status-panel pages (not found, forbidden, empty) are one c2-status-panel with two links and differ only in text; c2-form-field around c2-select and runs of c2-table-column are the intended composition (`componentProposalsNote`).

## Improvements to the agent workflow

The prompt and the design direction were precise enough to build from without questions. What cost time: the first
attempt was checked after looking at a third of the screenshots, so layout faults (cut columns, a bottom navigation
that scrolled away, an action bar over the rows) were found late; the workflow tests shared five people and their
settings, so parallel projects raced and the suite now runs with one worker; fixed UTC offsets in tests broke after
the daylight-saving change. Next time: open every screenshot before the first check, capture overlays in the
viewport from the start, give each test its own records and dates through the site-time helper, and look up the
companions of each chosen component (group, area, link) before composing by hand. Token counts and elapsed time are
not available to the agent and are left `null`; the session was compacted twice.

## Upstream pull requests

- [web-components#638](https://github.com/code2nguyen/web-components/pull/638) — Proposed fixes: Enter submits from text fields, footer pager total, accessible names in select/date-strip/week-planner, aging-table sort and 0–30, bottom-nav in app-shell footer, autocomplete label, navigation-progress transform, truncate in cells, notification body clamp, week-planner renderEvent; chat-message-list layout cost (P8) not reproduced upstream
