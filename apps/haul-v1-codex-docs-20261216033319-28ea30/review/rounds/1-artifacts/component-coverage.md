# Coverage

See probe.txt for the two-width screen walk and renders.jsonl for shadow-root checks. A render alone is not a behavior pass. No component fallback was declared. For discovery decisions see component-selection.md.

|Control|Journey|Evidence|Observation|
|---|---|---|---|
|c2-app-shell|S1|[capture](screenshots/audit-mobile-375-Loads.png)|Rendered, full behavior unverified|
|c2-header|S1|[capture](screenshots/audit-mobile-375-Loads.png)|Rendered, full behavior unverified|
|c2-page-header|S1|[capture](screenshots/audit-mobile-375-Loads.png)|Rendered, full behavior unverified|
|c2-side-nav|S1|[capture](screenshots/audit-mobile-375-Loads.png)|Rendered, full behavior unverified|
|c2-command|S1|[capture](screenshots/verify-mobile-375-commands.png)|Rendered, full behavior unverified|
|c2-kbd|S1|[capture](screenshots/audit-mobile-375-Loads.png)|Rendered, full behavior unverified|
|c2-shortcut-sheet|S1|[capture](screenshots/audit-mobile-375-Loads.png)|Rendered, full behavior unverified|
|c2-tour|S1|[capture](screenshots/audit-mobile-375-Loads.png)|Rendered, full behavior unverified|
|c2-search-field|S2|[capture](screenshots/S2-desktop-sorted.png)|Clear works, exact Vietnamese search fails on server|
|c2-select|S2|[capture](screenshots/S2-desktop-sorted.png)|Rendered, full behavior unverified|
|c2-table|S2|[capture](screenshots/S2-desktop-sorted.png)|Selection lost on refresh|
|c2-virtual-list|S2|[capture](screenshots/S2-desktop-sorted.png)|Rendered, full behavior unverified|
|c2-truncate|S2|[capture](screenshots/S2-desktop-sorted.png)|Rendered, full behavior unverified|
|c2-badge|S2|[capture](screenshots/S2-desktop-sorted.png)|Fail, displays role rather than load state|
|c2-format-number|S2|[capture](screenshots/S2-desktop-sorted.png)|Pass, displayed 100,000|
|c2-skeleton|S2|[capture](screenshots/E6-mobile-375-pending.png)|Rendered, full behavior unverified|
|c2-status-panel|S2|[capture](screenshots/verify-mobile-375-hanoi.png)|Rendered, full behavior unverified|
|c2-sheet|S3|[capture](screenshots/verify-mobile-375-draft.png)|Rendered, full behavior unverified|
|c2-steps|S3|[capture](screenshots/verify-mobile-375-draft.png)|Rendered, full behavior unverified|
|c2-autocomplete|S3|[capture](screenshots/verify-mobile-375-draft.png)|Rendered, full behavior unverified|
|c2-textarea|S3|[capture](screenshots/verify-mobile-375-draft.png)|Rendered, full behavior unverified|
|c2-confirm-dialog|S3|[capture](screenshots/S3-desktop-end.png)|Rendered, full behavior unverified|
|c2-banner|S3|[capture](screenshots/E7-mobile-375-end.png)|Rendered, full behavior unverified|
|c2-button|S3|[capture](screenshots/verify-mobile-375-draft.png)|Rendered, full behavior unverified|
|c2-toast|S4|[capture](screenshots/S4-desktop-end.png)|Rendered, full behavior unverified|
|c2-todo-list|S4|[capture](screenshots/S4-desktop-end.png)|Rendered, full behavior unverified|
|c2-card|S4|[capture](screenshots/S4-desktop-end.png)|Rendered, full behavior unverified|
|c2-date-strip|S5|[capture](screenshots/S5-desktop-end.png)|Rendered, full behavior unverified|
|c2-week-planner|S5|[capture](screenshots/S5-desktop-end.png)|Created and moved shift, 10:30 confirmed on desktop in expiry.txt|
|c2-chat-message-list|S6|[capture](screenshots/S6-mobile-375-end.png)|Rendered, full behavior unverified|
|c2-chat-input|S6|[capture](screenshots/S6-mobile-375-end.png)|Rendered, full behavior unverified|
|c2-reaction-bar|S6|[capture](screenshots/S6-mobile-375-end.png)|Rendered, full behavior unverified|
|c2-notification-center|S6|[capture](screenshots/S6-mobile-375-end.png)|Rendered, full behavior unverified|
|c2-relative-time|S6|[capture](screenshots/S6-mobile-375-end.png)|Rendered, full behavior unverified|
|c2-spreadsheet|S7|[capture](screenshots/S7-desktop-end.png)|Cell writes observed, pasted range unconfirmed|
|c2-aging-table|S8|[capture](screenshots/S8-mobile-375-end.png)|Rendered, full behavior unverified|
|c2-boxplot-chart|S8|[capture](screenshots/S8-mobile-375-end.png)|Rendered, full behavior unverified|
|c2-toggletip|S8|[capture](screenshots/S8-mobile-375-end.png)|Rendered, full behavior unverified|
|c2-working-indicator|S8|[capture](screenshots/S8-mobile-375-end.png)|Rendered, full behavior unverified|
|c2-progress|S8|[capture](screenshots/S8-mobile-375-end.png)|Rendered, full behavior unverified|
|c2-details|S8|[capture](screenshots/S8-mobile-375-end.png)|Rendered, full behavior unverified|
|c2-form|S9|[capture](screenshots/audit-mobile-375-Account.png)|Rendered, full behavior unverified|
|c2-theme-select|S9|[capture](screenshots/audit-mobile-375-Account.png)|Rendered, full behavior unverified|
|c2-fieldset|S9|[capture](screenshots/audit-mobile-375-Account.png)|Rendered, full behavior unverified|
|c2-save-bar|S9|[capture](screenshots/audit-mobile-375-Account.png)|Rendered, full behavior unverified|
|c2-image-uploader|S9|[capture](screenshots/audit-mobile-375-Account.png)|Rendered, full behavior unverified|
|c2-timeline|S9|[capture](screenshots/audit-mobile-375-Account.png)|Rendered, full behavior unverified|
|c2-json-viewer|S9|[capture](screenshots/audit-mobile-375-Account.png)|Fail, integration preview uses code only|
|c2-json-form|S10|[capture](screenshots/audit-mobile-375-Admin.png)|Rendered, full behavior unverified|
|c2-mask-input|S10|[capture](screenshots/audit-mobile-375-Admin.png)|Rendered, full behavior unverified|
|c2-key-value-editor|S10|[capture](screenshots/audit-mobile-375-Admin.png)|Rendered, full behavior unverified|
|c2-json-field|S10|[capture](screenshots/audit-mobile-375-Admin.png)|Rendered, full behavior unverified|
|c2-secret-field|S10|[capture](screenshots/audit-mobile-375-Admin.png)|Rendered, full behavior unverified|
|c2-copy-button|S10|[capture](screenshots/audit-mobile-375-Admin.png)|Rendered, full behavior unverified|
|c2-code-viewer|S10|[capture](screenshots/audit-mobile-375-Admin.png)|Rendered, full behavior unverified|
|c2-text-field|S11 · E12|[capture](screenshots/E12-desktop-end.png)|Rendered, full behavior unverified|
|c2-password-field|S11 · E12|[capture](screenshots/E12-desktop-end.png)|Pass, reveal and hide preserved login|
|c2-otp-input|S12|[capture](screenshots/S12-desktop-end.png)|Reset code entry did not complete in browser automation|
