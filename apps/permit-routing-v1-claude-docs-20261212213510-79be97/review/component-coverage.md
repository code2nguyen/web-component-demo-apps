# Component coverage (blind acceptance, round 2)

Round 2 re-ran every journey on a fresh clean copy. Every component still renders and is exercised. Changes since round 1: the queue sort is restored from the URL (E2 passes); queue loading uses c2-skeleton; truncated queue cells open a c2-tooltip; sign-in submits on Enter.


The components were collected with `renderedComponents(page)` on every visited screen. The lists are in `review/rendered-components-desktop.md` and `review/rendered-components-mobile-375.md`, written by `acceptance/tests/CV.spec.js`. Every one of the 40 components declared in `ui.components` renders. All six focus components (address-field, date-fields, group-table, reorder-list, json-field, area-chart) render and were exercised. `auditHints` found no unnamed icon-only control on any screen (CV and S5).

Screenshots are in `review/screenshots/`, with `-desktop-` and `-mobile-375-` variants of each name.

| Component | Journey | Screenshot | Observed behaviour | Result |
| --- | --- | --- | --- | --- |
| c2-flow | S1, E3, E5, E10 | S1-*-03-mouse-edits.png, S1-*-07-second-context-375.png | Covered by mouse, keyboard and touch. Mouse: add, rename, connect, label an edge, drag. Keyboard: N, F2, Alt+Arrow, C, E, Delete with a confirm dialog. Touch: drag at 375px. Validation blocks publishing a graph with a dead end; publishing creates v1. The graph is identical after reload. Reviewers get a read-only view. | pass |
| c2-page-editor | S3, E6, E7 | S3-*-02-toolbar.png, S3-*-03-after-reload.png | Markdown shortcuts and the slash menu (divider, table) work. Autosave persists across reload. The format bar shows on touch at 375px. Reviewers get a read-only view, and the drawer shows the step section. | pass |
| c2-table-of-contents | S3 | S3-*-03-after-reload.png | Lists the headings and jumps to them. At 375px it sits inside the "Outline" details. | pass |
| c2-json-form | S2, E9 | S2-*-01-inspector.png, S2-*-06-new-schema-field.png | The form comes from the step-kind schema. A property added through the API renders on the next open. Invalid values are refused. | pass |
| c2-json-field | S2 | S2-*-06-new-schema-field.png | Places chosen schema fields in the inspector's own layout. The new field renders below. | pass |
| c2-autocomplete | S2, S5, S7 | S2-*-02-team-options.png, S5-*-04-chips.png | Server type-ahead over 620 teams, 350 districts and the reviewers. Accent-insensitive. | pass |
| c2-number-input | S2 | S2-*-03-sla-error.png | Values -1 and 400 are refused and Save stays disabled. 0–365 is accepted. | pass |
| c2-reorder-list | S4 | S4-*-02-dragged-to-top.png | Drag by the grip, keyboard Space/arrows/Space with live announcements. The order persists. | pass |
| c2-group-table | S5, E1–E4, S7 | S5-*-02-groups.png, E2-*-after-reload.png | Groups with counts collapse and expand. Rows are windowed, selection survives a refresh, and sorting works by click. Round 2: the sort is restored from the URL after reload (E2 passes). While loading, skeleton group bands and rows are slotted in. | pass |
| c2-search-field | S5, E1 | S5-*-03-search-eglise.png | Server search ignores accents and case. A late response never overwrites a newer one (E1). | pass |
| c2-chip-group | S5 | S5-*-04-chips.png | Chips remove one by one. At 375px they fold into "+N". | pass |
| c2-address-field | S6 | S6-*-02-address-japan.png | Picking Japan changes the parts, labels and order. | pass |
| c2-date-fields | S6, E9 | S6-*-03-date-month.png | Separate day/month/year inputs; names the month; 29 Feb validation. | pass |
| c2-money-input | S6 | S6-*-04-filled.png | Euros with two decimals, stored exactly. | pass |
| c2-phone-input | S6 | S6-*-04-filled.png | Optional, with a country code. | pass |
| c2-form / c2-form-field | S6, S2, S10 | S6-*-01-error-summary.png | Error summary, inline errors, submit. Round 2: Enter in the sign-in fields submits (KB passes). | pass |
| c2-text-field, c2-textarea, c2-select, c2-fieldset | S6, S7, S9 | S6-*-04-filled.png, S7-*-03-refusal-blocked.png | Intake groups. The refusal reason is required. The locale choice works. | pass |
| c2-sheet, c2-tabs, c2-description-list | S7, E8, E10 | S7-*-01-drawer.png, E10-*-03-drawer-longest-375.png | The drawer keeps the queue in view. The tabs are Details, Documents, Handbook and Activity. Back closes the drawer. Full screen at 375px. | pass |
| c2-action-bar | S7 | S7-*-04-bulk-selected.png | Shows the selected count. Bulk routing goes along a shared transition, and a failure rolls back. | pass |
| c2-timeline | S7 | S7-*-06-activity.png | Lists author, time, and the step before and after. | pass |
| c2-area-chart, c2-date-selector, c2-stat (+ c2-delta) | S8 | S8-*-03-range-table.png, S8-*-04-hover.png | The weekly areas match the API. Changing the range updates the stats. A week drill-down opens the queue. The empty range shows a status panel. | pass |
| c2-split-panel | S1, S2, S3 | S2-*-01-inspector.png | Resizable canvas/inspector and editor/outline. Stacks at 375px. | pass |
| c2-app-shell, c2-header, c2-side-nav, c2-bottom-nav, c2-page-header, c2-breadcrumb | S9 | S9-*-01-nav-*.png | The frame adapts. The side nav is used on desktop and the bottom nav at 375px. Breadcrumb back from routing and handbook. | pass |
| c2-switch | S5 (overdue filter) | S5-*-04-chips.png | Used for the overdue filter. The notification choices use c2-choice-matrix (events x channels) instead, which the catalog describes for exactly "notification preferences (events × email, push, SMS)". This is an accepted, better-fitting substitution. | pass |
| c2-password-field | S10 | S10-*-02-revealed.png | Reveal works on sign-in and on password change. | pass |
| c2-button | all | — | Primary and secondary actions. | pass |
| c2-notification-center (+ c2-indicator) | S11 | S11-*-01-inbox.png | Inbox of publications and assignments, with an unread count and mark-as-read. Round 2: long bodies wrap in full (DV-*-10-inbox.png). | pass |

## Layout and navigation

c2n components handle layout and navigation: c2-app-shell, c2-header, c2-side-nav (desktop), c2-bottom-nav (375px), c2-page-header, c2-breadcrumb, c2-split-panel and c2-sheet. The app has no hand-written header, nav or grid frame.

## ai.json checks

- **nativeElements.** `form` sits inside c2-form, which the c2-form documentation itself asks for. `aside` is the outline pane inside c2-split-panel and gives it a complementary landmark. Both justifications reproduce.
- **componentFallbacks.** The list is empty, so there is nothing to reproduce.

## discoveryReview judgement

| Tag | Cause | Judgement |
| --- | --- | --- |
| c2-side-nav | found-rejected | **Supported.** The custom-elements.json description starts "A layout shell with a navigation drawer beside the page content". c2-app-shell already provides a navigation slot with the same drawer behaviour, so reading side-nav as a second shell is a reproducible misreading. The final app uses it. |
| c2-popconfirm | not-searched | **Supported as a stated cause.** The search for "confirm" stopped at c2-confirm-dialog. This is an honest record of a skipped search, not a reproducible reason to reject. The final app uses c2-popconfirm to remove a required document (S4-*-03-remove-confirm.png). |
| c2-tooltip | found-rejected | **Partially supported.** The c2-icon-button `tooltip` attribute does render a c2-tooltip; CV saw c2-tooltip inside shadow roots on every screen. In round 1, truncated queue applicant names used only a `title` attribute. In round 2 they use a c2-tooltip with the full name (S5-*-05-truncated-name.png). |

Overall result: **pass**. Every declared component renders and its specialised behaviour was exercised. The round-1 app-level defects (E2 sort restore, queue loading placeholder, inbox truncation) are fixed in round 2.
