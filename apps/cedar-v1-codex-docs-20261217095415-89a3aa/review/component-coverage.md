# Component audit

All names refer to the pinned 1.0.41 release. Evidence combines the route sweep, the additional feedback captures and the journeys in round-4.md. See component-selection.md for the two justified substitutions.

|Control|Task and applicable requirements|Observation|
|---|---|---|
|c2-app-shell|Application frame with top bar, adaptive side navigation and page heading (R3)|[View](screenshots/routes-mobile-375-board.png) — Observed in workflow|
|c2-header|Application frame with top bar, adaptive side navigation and page heading (R3)|[View](screenshots/routes-mobile-375-board.png) — Observed in workflow|
|c2-side-nav|Application frame with top bar, adaptive side navigation and page heading (R3)|Verified fallback|
|c2-page-header|Application frame with top bar, adaptive side navigation and page heading (R3)|[View](screenshots/routes-mobile-375-board.png) — Observed in workflow|
|c2-card|Group review fields in a card and separate detail sections in the queue drawer (R5, R6)|[View](screenshots/S4-desktop-review.png) — Observed in workflow|
|c2-fieldset|Group review fields in a card and separate detail sections in the queue drawer (R5, R6)|[View](screenshots/routes-mobile-375-new.png) — Observed in workflow|
|c2-sheet|Group review fields in a card and separate detail sections in the queue drawer (R5, R6)|[View](screenshots/feedback-mobile-375-drawer.png) — Observed in workflow|
|c2-separator|Group review fields in a card and separate detail sections in the queue drawer (R5, R6)|[View](screenshots/routes-mobile-375-board.png) — Observed in workflow|
|c2-form|Preference form with live indicator toggle, sort dropdown and sticky save/discard actions (R11)|[View](screenshots/routes-mobile-375-settings.png) — Observed in workflow|
|c2-switch|Preference form with live indicator toggle, sort dropdown and sticky save/discard actions (R11)|[View](screenshots/routes-mobile-375-settings.png) — Observed in workflow|
|c2-select|Preference form with live indicator toggle, sort dropdown and sticky save/discard actions (R11)|[View](screenshots/routes-mobile-375-settings.png) — Observed in workflow|
|c2-save-bar|Preference form with live indicator toggle, sort dropdown and sticky save/discard actions (R11)|[View](screenshots/routes-mobile-375-settings.png) — Observed in workflow|
|c2-password-field|Revealable password, initials portrait and discard confirmation (R1, R11)|[View](screenshots/routes-mobile-375-login.png) — Observed in workflow|
|c2-avatar|Revealable password, initials portrait and discard confirmation (R1, R11)|[View](screenshots/routes-mobile-375-board.png) — Observed in workflow|
|c2-confirm-dialog|Revealable password, initials portrait and discard confirmation (R1, R11)|[View](screenshots/routes-mobile-375-board.png) — Observed in workflow|
|c2-timeline|Chronological event history with relative timestamps and time spent in each stage (R10)|[View](screenshots/routes-mobile-375-activity.png) — Observed in workflow|
|c2-relative-time|Chronological event history with relative timestamps and time spent in each stage (R10)|[View](screenshots/routes-mobile-375-activity.png) — Observed in workflow|
|c2-state-timeline|Chronological event history with relative timestamps and time spent in each stage (R10)|[View](screenshots/routes-mobile-375-activity.png) — Observed in workflow|
|c2-notification-center|Notification center with live unread dot (R10)|[View](screenshots/routes-mobile-375-inbox.png) — Observed in workflow|
|c2-indicator|Notification center with live unread dot (R10)|[View](screenshots/routes-mobile-375-board.png) — Observed in workflow|
|c2-json-form|Schema-generated goal form with schema explorer and editable score tiers (R11)|[View](screenshots/routes-mobile-375-admin.png) — Observed in workflow|
|c2-schema-tree|Schema-generated goal form with schema explorer and editable score tiers (R11)|[View](screenshots/routes-mobile-375-admin.png) — Observed in workflow|
|c2-tier-editor|Schema-generated goal form with schema explorer and editable score tiers (R11)|[View](screenshots/routes-mobile-375-admin.png) — Observed in workflow|
|c2-json-viewer|Expandable sample export payload, masked sample key and one-click copy (R11)|[View](screenshots/routes-mobile-375-admin.png) — Observed in workflow|
|c2-secret-field|Expandable sample export payload, masked sample key and one-click copy (R11)|[View](screenshots/routes-mobile-375-admin.png) — Observed in workflow|
|c2-copy-button|Expandable sample export payload, masked sample key and one-click copy (R11, R5)|[View](screenshots/routes-mobile-375-admin.png) — Observed in workflow|
|c2-shortcut-sheet|Keyboard reference and inline keycaps (R12)|[View](screenshots/routes-mobile-375-help.png) — Observed in workflow|
|c2-kbd|Keyboard reference and inline keycaps (R12, R3)|[View](screenshots/routes-mobile-375-help.png) — Observed in workflow|
|c2-upload|Local practice file upload and progress bar (R12)|[View](screenshots/routes-mobile-375-help.png) — Works with internal label finding|
|c2-progress|Local practice file upload and progress bar (R12)|[View](screenshots/feedback-mobile-375-upload.png) — Observed in workflow|
|c2-skeleton|Queue load placeholders (R5)|[View](screenshots/feedback-mobile-375-loading.png) — Observed in workflow|
|c2-status-panel|No matches with reset action (R5)|[View](screenshots/routes-mobile-375-missing.png) — Observed in workflow|
|c2-toast|Pin confirmation with undo (R5)|[View](screenshots/feedback-mobile-375-pin.png) — Observed in workflow|
|c2-tooltip|Navigation icon hint on hover or focus (R3)|[View](screenshots/routes-mobile-375-board.png) — Observed in workflow|
|c2-banner|Persistent notes conflict warning (R8)|[View](screenshots/feedback-mobile-375-failed.png) — Observed in workflow|
|c2-toggletip|Explain goal on demand (R4)|[View](screenshots/routes-mobile-375-home.png) — Observed in workflow|
|c2-truncate|Reveal clipped request title (R5)|[View](screenshots/routes-mobile-375-schedule.png) — Observed in workflow|
|c2-badge|Textual stage pill (R5)|[View](screenshots/routes-mobile-375-inbox.png) — Observed in workflow|
|c2-format-number|Localized totals (R4)|[View](screenshots/routes-mobile-375-home.png) — Observed in workflow|
|c2-beacon|Dismissible hotspot for first request (R4)|[View](screenshots/feedback-desktop-open-tip.png) — Opened and dismissed, reload preserved dismissal|
|c2-kanban|Stage board with movable cards (R7)|[View](screenshots/routes-mobile-375-board.png) — Observed in workflow|
|c2-rich-text-editor|Formatted lesson notes (R8)|[View](screenshots/routes-mobile-375-notes.png) — Works with internal label finding|
|c2-scheduler|Room and time planner (R9)|[View](screenshots/routes-mobile-375-schedule.png) — Works with internal label finding|
|c2-bullet-chart|Completion against goal (R4)|[View](screenshots/routes-mobile-375-home.png) — Observed in workflow|
|c2-bar-chart|Stage comparison (R4)|[View](screenshots/routes-mobile-375-home.png) — Observed in workflow|
|c2-time-slot-picker|Preferred session time (R6)|[View](screenshots/routes-mobile-375-new.png) — Observed in workflow|
|c2-duration-input|Requested minutes (R6)|[View](screenshots/routes-mobile-375-new.png) — Observed in workflow|
|c2-autocomplete|Course suggestions (R6)|[View](screenshots/routes-mobile-375-new.png) — Observed in workflow|
|c2-steps|Request wizard progress (R6)|[View](screenshots/routes-mobile-375-new.png) — Observed in workflow|
|c2-text-field|Lesson title (R6)|[View](screenshots/routes-mobile-375-help.png) — Observed in workflow|
|c2-textarea|Optional detail (R6)|[View](screenshots/routes-mobile-375-new.png) — Observed in workflow|
|c2-button|Submit request (R6)|[View](screenshots/routes-mobile-375-board.png) — Observed in workflow|
|c2-command|Searchable navigation palette (R3)|[View](screenshots/feedback-mobile-375-palette.png) — Observed in workflow|
|c2-icon-button|Compact command trigger (R3)|[View](screenshots/routes-mobile-375-board.png) — Observed in workflow|
|c2-table|Virtualized sortable grid (R5)|[View](screenshots/routes-mobile-375-requests.png) — Pointer works, Enter defect|
|c2-pagination|Queue pages (R5)|[View](screenshots/routes-mobile-375-requests.png) — Observed in workflow|
|c2-search-field|Clearable title query (R5)|[View](screenshots/routes-mobile-375-requests.png) — Observed in workflow|
|c2-selection-toolbar|Pin multiple selected requests (R5)|Verified fallback|
|c2-attachment|Selected worksheet file (R12)|[View](screenshots/feedback-mobile-375-upload.png) — Observed in workflow|
|c2-math|Typeset completion ratio (R12)|[View](screenshots/routes-mobile-375-help.png) — Observed in workflow|
|c2-citation|Source reference for formula (R12)|[View](screenshots/routes-mobile-375-help.png) — Observed in workflow|
|c2-date-input|Pick the preferred session date (R6)|[View](screenshots/routes-mobile-375-schedule.png) — Observed in workflow|
