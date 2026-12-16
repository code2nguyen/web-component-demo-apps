Round 2: the selection still holds. Changes since round 1: c2-pagination now sits in a bar below the table and pages correctly (S2, E2); c2-aging-table is replaced by c2-table, a fallback reproduced against 1.0.36 (round2/c2n-repro/aging.html: no 0–30 bucket, no public sort) and accepted as a c2n defect; the duplicate scheme radio group is gone. library-use: `api/src/env.ts` loads .env with Node's built-in process.loadEnvFile and `api/src/migrate.ts` uses node-pg-migrate's runner, both standard. Result: pass.

# Component selection audit

I checked this against the pinned catalog (@c2n/components 1.0.36, the custom-elements.json in the clean copy) and the app source in `web/src`.

## Selected controls per task

| Task | Control | Suitable | Exercised |
| --- | --- | --- | --- |
| Plan a door week | c2-week-planner | yes | S3, E3, E7, E11 |
| Browse up to 6,000 bookings | c2-table (server rows), c2-search-field, c2-chip-group, c2-view-options, c2-pagination | yes | S2, E1, E2. c2-pagination is wired wrongly (see below). |
| Pick one of 640 carriers | c2-autocomplete | yes | S1, data traits |
| Gate work on a phone | c2-date-strip, c2-mask-input, c2-countdown | yes | S6 |
| Conversation | c2-master-detail, c2-chat-message-list, c2-chat-input | yes | S4, E4 |
| Detention ageing and settling | c2-aging-table, c2-table selection, c2-action-bar, c2-sheet | yes | S7, E9 |
| Turnaround | c2-boxplot-chart, c2-distribution-bar, c2-delta, c2-date-selector | yes | S8 and the date-selector probe |
| Checklist | c2-todo-list (c2-reorder-list inside) | yes | S5, S13 |
| History | c2-timeline | yes | S5 |
| Duration, units, attributes | c2-duration-input, c2-unit-input, c2-key-value-editor | yes | S1 |

## Exceptions

- **c2-side-nav (componentFallbacks).** Reproduced. c2-app-shell provides side, rail and over navigation modes, a toggle and persisted collapse state (S9: the collapse survives a reload). A c2-list in its navigation slot is a sound use, and nesting c2-side-nav would give two drawers. Accepted.
- **Native `form`** (nativeElements). Each one sits inside c2-form. Accepted.
- **Native `a`** (nativeElements). Door tiles, the brand link and inline links in sentences. Accepted. The door tile links carry an aria-label that does not contain their visible text (axe label-content-name-mismatch).
- **Native `ul`** in the form error summary (`BookingForm.tsx:140`) and the charges notes (`Detention.tsx:103`). Not declared in nativeElements, but they are prose lists inside a c2-banner and a sheet. Minor.
- **c2-pagination usage.** The component is right for the job, but the app passes `total-items`, `page-size` and `page` as attributes through React. The rendered pager keeps `totalItems` = 25 and disables Next, so paging only works by typing `page=` into the URL. App-side wiring defect; it may also expose a c2n attribute-reflection gap. Reported.
- **Settings scheme.** Both c2-theme-select and a radio group set the same scheme on the same screen. This is redundant.

## discoveryReview check

| Tag | Declared cause | Verified in source |
| --- | --- | --- |
| c2-side-nav | found-rejected | not rendered; fallback valid |
| c2-chip-group | not-searched | now used (Bookings.tsx) |
| c2-confirm-dialog | found-misused | used declaratively (Account) and through the confirm() helper |
| c2-skip-link | found-rejected | used in the shell's skip-link slot. axe and screens show three "Skip to main content" texts in the DOM (deepText). |
| c2-scroll-area | not-searched | used (Messages list) |
| c2-popconfirm | found-rejected | used |

Result: pass. The selection is suitable and specialised. The pagination wiring defect is counted under R2/S2 and component-coverage.
