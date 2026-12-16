Round 3: re-run because Frame.tsx, app.css and lib/ui.tsx changed. The moments are exercised by screens, S2, E6, E7, S5, S9 and S15, which all passed at both widths on the round-3 clean copy (review/round3/acceptance-run.log). The progress line now runs only when the path changes (opening a sheet no longer starts it); toasts, banners, status panels, skeletons, confirm dialogs and the save bar behave as in round 2. Result: pass.

# Experience moments (round 2)

Re-run at desktop and 375px with `acceptance/tests/chaos.js` (screens, S2, E6, E7, S5, S9, S15). Round 1: review/rounds/round-1-files/experience-moments.md.

| Moment | How reproduced | Desktop | 375px | Component | Result |
| --- | --- | --- | --- | --- | --- |
| loading | delayResponses on the grid (S2) and every API call (E6) | screenshots/S2-desktop-loading.png, E6-desktop-bookings-loading.png | screenshots/E6-mobile-375-planner-loading.png | c2-skeleton, c2-navigation-progress | pass |
| empty-state | no-match search, empty period, Mehmet's first run | screenshots/S2-desktop-empty.png, S14-desktop-empty-overview.png | screenshots/S2-mobile-375-empty.png | c2-status-panel | pass (the panel fits the width at 375 now; it sits in the grid region, which scrolls to its action) |
| error-recovery | failResponses 500 on the grid; API aborted (S15) | screenshots/S2-desktop-error.png, S15-desktop-unreachable-conversation.png | screenshots/S2-mobile-375-error.png | c2-status-panel, c2-banner | pass |
| action-feedback | move, settle, confirm | screenshots/S3-desktop-after-drag-toast.png, E7-desktop-move-failed.png | screenshots/S3-mobile-375-phone-after-touch.png | c2-toast | pass |
| page-notice | stale edit, session ended, live connection lost | screenshots/S5-desktop-stale-edit.png, E12-desktop-sign-in.png | screenshots/S15-mobile-375-session-ended-send.png | c2-banner | pass |
| destructive-confirm | decline, complete with open items, no-show, remove item, revoke | screenshots/S5-desktop-complete-open-items.png, S10-desktop-revoke-confirm.png | screenshots/S6-mobile-375-no-show-confirm.png | c2-confirm-dialog, c2-popconfirm, c2-modal | pass |
| unsaved-changes | edit a booking and settings, then leave | screenshots/S1-desktop-leave-guard.png, S9-desktop-leave-asked.png | screenshots/S1-mobile-375-leave-guard.png | c2-save-bar | pass |
| icon-labels | auditHints on every screen | screenshots/screens-desktop-overview.png | screenshots/screens-mobile-375-overview.png | c2-icon-button, c2-tooltip | pass: `hints: []` on every screen at both widths (notes/screens-*.json); the account button now has a tooltip |
| contextual-help | box-plot "How to read", detention info | screenshots/screens-desktop-turnaround.png | screenshots/screens-mobile-375-detention.png | c2-toggletip | pass |
| truncated-text | long carriers, descriptions, PO (E10, traits); grid, detention, notifications | screenshots/screens-desktop-detention.png, screens-desktop-bookings.png | screenshots/screens-mobile-375-notifications.png, E10-mobile-375-sheet.png | c2-truncate, c2-tooltip | pass: auditOverflow finds only visually hidden helper texts inside c2n components (mask input, countdown, indicator, reorder list), which the developer logged |
| status-at-a-glance | grid, overview tiles, bell | screenshots/screens-desktop-overview.png | screenshots/screens-mobile-375-bookings.png | c2-badge, c2-status-light, c2-indicator | pass |
| time-display | en-GB 24h, then de-DE 12h (S9) | screenshots/S9-desktop-planner-12h-dark.png | screenshots/S4-mobile-375-phone-conversation.png | c2-format-date, c2-relative-time | pass with a c2n defect: the native date-time control inside c2-date-time-picker shows "mm/dd/yyyy, --:-- --" whatever the setting (logged). Dates outside the current year show no year (app, counted under data-variance). |
| number-display | detention money, minutes, delta | screenshots/screens-desktop-detention.png, screens-desktop-turnaround.png | screenshots/screens-mobile-375-detention.png | c2-format-number, c2-delta | pass ("↓ -4 mins") |
| copy-value | copy reference and container number | screenshots/S5-desktop-copied.png | screenshots/screens-mobile-375-booking-detail.png | c2-copy-button | pass |

Result: pass.
