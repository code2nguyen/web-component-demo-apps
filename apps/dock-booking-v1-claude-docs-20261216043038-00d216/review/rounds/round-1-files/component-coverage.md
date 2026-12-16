# Component coverage

Each component that case `ui.components` declares, with the journey that exercised it, a screenshot and what happened. All paths are under `review/`. Source audit: `web/src` of the clean copy, 82 distinct c2n tags.

| Component | Journey | Screenshot | Observed behaviour |
| --- | --- | --- | --- |
| c2-app-shell | every spec, S9 | screenshots/S9-desktop-desktop-1280.png, S9-desktop-tablet-1024.png | Header-first frame. Side navigation at 1280 and 1024, bottom bar at 375. Collapse state survives a reload. |
| c2-header | every spec | screenshots/screens-desktop-overview.png | Site clock, bell with count, account menu. The account icon button has no tooltip (auditHints). |
| c2-page-header | S5, screens | screenshots/S5-desktop-confirmed.png | Title, status badges and actions. Actions fold into a More menu at 375. |
| c2-master-detail | S4 | screenshots/S4-mobile-375-phone-conversation.png | List and detail side by side on desktop. At 375 the detail opens alone with an "All conversations" back link. |
| c2-card | S5, S14 | screenshots/S5-desktop-checklist-after-reload.png | Groups the checklist and the settings sections. |
| c2-fieldset | S1 | screenshots/S1-desktop-empty-submit-summary.png | Groups the form sections. |
| c2-status-panel | S2, S8, S14 | screenshots/S2-desktop-empty.png, S8-desktop-empty-period.png, S14-mobile-375-empty-overview.png | Empty and error states with actions. At 375 the empty panel inside the grid is clipped (S14-mobile-375-empty-bookings.png). |
| c2-side-nav | not rendered | screenshots/S9-desktop-desktop-1280.png | Declared fallback. A c2-list in the c2-app-shell navigation slot is used instead. Reproduced: the shell has side, rail and over modes and persists collapse state, so the fallback holds. |
| c2-bottom-nav | S9, S6 | screenshots/S9-desktop-phone-375.png | Five entries at 375. Messages and Inbox show counts. |
| c2-breadcrumb | S5 | screenshots/S5-desktop-confirmed.png | "Bookings > BK-…" on the detail page. |
| c2-pagination | S2, E2 | screenshots/S2-desktop-pagination-stuck-on-page-1.png | FAIL. Only page 1 shows and Next is disabled even though the footer says "page 1 of 60". The `totalItems` property stays 25 while the `total-items` attribute is 1500, so you can only page by editing the URL. |
| c2-button | all | many | Works. Double-click on Save and double Enter on Confirm write once (E5). |
| c2-icon-button | screens, S2 | screenshots/screens-desktop-bookings.png | Refresh and column icons have tooltips. The account menu icon button has none. |
| c2-copy-button | S5 | screenshots/S5-desktop-copied.png | Reference and container number reach the clipboard exactly. |
| c2-menu | S5, S10 | screenshots/S5-desktop-remove-item-confirm.png | More actions on detail and the account menu. |
| c2-save-bar | S1, S9 | screenshots/S9-desktop-settings-preview.png | Appears on an edit. Leaving asks "Leave without saving?". |
| c2-action-bar | S7 | screenshots/S7-desktop-three-selected.png | Count and "Mark settled" for the selected charges. |
| c2-form, c2-form-field | S1 | screenshots/S1-desktop-empty-submit-summary.png | Error summary with links that focus each field, and inline errors. |
| c2-text-field, c2-password-field | S10, S1 | screenshots/S10-*.png | Sign-in, plate and PO. Password reveal works. |
| c2-textarea | S5 | screenshots/S5-desktop-decline-empty.png | Decline reason with a counter and a required error. |
| c2-select | S1, S2, S5 | screenshots/S5-desktop-confirm-dialog.png | Load type, filters, and the free-door list, which updates when the start changes. |
| c2-radio-group | S1, S9 | screenshots/S9-desktop-settings-preview.png | Direction, clock and scheme. |
| c2-number-input | S1 | screenshots/S1-desktop-out-of-range.png | Pallets 0–9,999 with a range message. |
| c2-search-field | S2, E1 | screenshots/E1-desktop-final.png | Debounced server search. Out-of-order responses never win (E1). |
| c2-switch | S12 | screenshots/S12-*.png | Per-email preferences, honoured by the mailer. |
| c2-mask-input | S1, S6 | screenshots/S1-desktop-container-incomplete.png, S6-mobile-375-found-by-reference.png | Uppercases, refuses incomplete values. On the day sheet, typing "abc794158" gives BK-794158. |
| c2-autocomplete | S1, data traits | screenshots/S1-desktop-carrier-typeahead.png, traits-desktop-near-duplicates-picker.png | Finds names without typing the accents. Near-duplicates show with their city. |
| c2-duration-input | S1 | screenshots/S1-desktop-out-of-range.png | "1h 30m" gives 90 minutes; 5m and 13h are refused. |
| c2-unit-input | S1 | screenshots/S1-*.png | Gross weight in kg. |
| c2-key-value-editor | S1, S13 | screenshots/S1-desktop-duplicate-attribute.png | Add, edit, remove; duplicate name refused. |
| c2-date-strip | S6, E8, S3 mobile | screenshots/S6-mobile-375-today.png | Day in the URL, today marked, back and forward restore the day. |
| c2-date-time-picker | S1, S5 | screenshots/S5-desktop-confirm-dialog.png | Works, but the native control renders "12/18/2026, 10:00 AM" (US) for an en-GB, 24-hour user. |
| c2-date-selector | probe | screenshots/probe-turnaround-custom-period.png | Choosing 2 to 15 Nov puts from and to in the URL (notes/probe-date-selector-density.json). |
| c2-relative-time | S4, S5 | screenshots/S4-desktop-zofia-list.png | "3 min ago" in lists and history. |
| c2-countdown | S6 | screenshots/S6-mobile-375-at-door-countdown.png | Live seconds countdown of free time at the door. |
| c2-format-date | S5, S9 | screenshots/S9-desktop-planner-12h-dark.png | Follows locale and clock settings. |
| c2-badge, c2-status-light, c2-indicator | S8, S9 | screenshots/screens-desktop-overview.png | Status badges, door state lights, bell indicator. |
| c2-description-list | S5 | screenshots/S5-desktop-confirmed.png | Booking facts. |
| c2-stat | S8 | screenshots/screens-desktop-overview.png | Overview figures that link to the matching lists. |
| c2-format-number | S7, S8 | screenshots/S7-desktop-table.png | Money and minutes. Shows "-€60.00" with a hyphen, not a typographic minus. |
| c2-truncate | S8, E10 | screenshots/screens-desktop-overview.png | Long carrier names cut with the full text reachable. |
| c2-chip-group | S2, E2 | screenshots/S2-desktop-filters-chips.png | Removable filter chips. Removing Door 4 resets the page (E2). |
| c2-avatar | S4 | screenshots/S4-mobile-375-phone-conversation.png | Initials. |
| c2-progress | S5 | screenshots/S5-desktop-checklist-after-reload.png | "2 of 6 done". |
| c2-distribution-bar | S8 | screenshots/S8-desktop-turnaround-door.png | Punctuality on time, late and no-show. |
| c2-table | S2, S7 | screenshots/S2-desktop-filters-chips.png | Server data, sort, column chooser, row selection in the charges sheet. |
| c2-aging-table | S7 | screenshots/S7-desktop-table.png | Totals add up. Buckets are labelled Current / 1–30 where the case says 0–30. |
| c2-view-options | probe | screenshots/probe-bookings-view-options.png | Density goes from 37 px to 29 px rows, is kept in the URL and survives a reload. |
| c2-week-planner | S3, E3, E7, E11 | screenshots/S3-*.png | Drag, resize, keyboard move, touch drag, undo, conflict refusal. |
| c2-todo-list | S5, S13 | screenshots/S5-desktop-checklist-after-reload.png | Tick, add, rename, remove with confirm; persisted. |
| c2-timeline | S5 | screenshots/S5-desktop-checklist-after-reload.png | History with old to new values. The header says "1 changes". |
| c2-boxplot-chart | S8 | screenshots/S8-desktop-turnaround-door.png | Per door, carrier and weekday. Selecting a group filters bookings. Outliers at 0 min are drawn half outside the axis. |
| c2-chat-message-list, c2-chat-input | S4, E4 | screenshots/S4-desktop-scrolled-up-new-message.png | 2,400 messages paged, place kept, "new messages" jump, failed and retry. |
| c2-sheet | S3, S7, E10 | screenshots/E10-mobile-375-sheet.png | Booking sheet and charges sheet. Survives a resize. |
| c2-modal | S5, E10 | screenshots/S5-desktop-confirm-dialog.png | Confirm and decline dialogs. Stays positioned through a 375 to 1280 to 375 resize. |
| c2-confirm-dialog | S5, S6 | screenshots/S5-desktop-complete-open-items.png, S6-mobile-375-no-show-confirm.png | Complete with open items, no-show, remove item. |
| c2-tooltip, c2-toggletip | screens, S8 | screenshots/S8-desktop-turnaround-door.png | Box-plot help toggletip. Tooltips on icon buttons except the account menu. |
| c2-toast | S3, E7, E11 | screenshots/E7-desktop-move-failed.png | Via c2-toast-region. Move feedback with Undo and Try again. Info toasts have a blue progress bar that is not in the palette. |
| c2-banner | S15, S5 | screenshots/S5-desktop-stale-edit.png | Stale edit, server unreachable, session ended. |
| c2-skeleton | E6 | screenshots/E6-desktop-bookings-loading.png | Row and block skeletons on slow responses. |
| c2-notification-center | S12, S13 | screenshots/S12-desktop-ingrid-inbox.png | Inbox with live count. Opening an entry marks it read. |
| c2-theme-select | S9 | screenshots/S9-desktop-settings-preview.png | Rendered next to a radio group that sets the same scheme, so the control is duplicated. |

Result: fail. All declared components render and are exercised, but c2-pagination does not page.
