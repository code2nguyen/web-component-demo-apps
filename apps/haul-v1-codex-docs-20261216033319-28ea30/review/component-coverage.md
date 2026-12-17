# Coverage

See probe.txt for the two-width screen walk and renders.jsonl for shadow-root checks. Captures link to the nearest screen. A render alone is not a behavior pass. No component fallback was declared. For discovery decisions see component-selection.md.

|Control|Journey|Evidence|Observation|
|---|---|---|---|
|c2-app-shell|S1|[capture](screenshots/audit-mobile-375-Loads.png)|Signed-in application shell. Rendered, workflow pass.|
|c2-header|S1|[capture](screenshots/audit-mobile-375-Loads.png)|Top bar. Rendered, workflow pass.|
|c2-page-header|S1|[capture](screenshots/audit-mobile-375-Loads.png)|Current screen heading. Rendered, workflow pass.|
|c2-side-nav|S1|[capture](screenshots/audit-mobile-375-Loads.png)|Collapsible side navigation. Rendered, workflow pass.|
|c2-command|S1|[capture](screenshots/verify-mobile-375-commands.png)|Keyboard navigation palette. Rendered, workflow pass.|
|c2-kbd|S1|[capture](screenshots/audit-mobile-375-Loads.png)|Palette key hint. Rendered, workflow pass.|
|c2-shortcut-sheet|S1|[capture](screenshots/audit-mobile-375-Loads.png)|Shortcut reference. Rendered, workflow pass.|
|c2-tour|S1|[capture](screenshots/audit-mobile-375-Loads.png)|Dismissible first-run tour. Rendered, workflow pass.|
|c2-search-field|S2|[capture](screenshots/verify-mobile-375-hanoi.png)|Freight search with clear. Rendered, workflow pass.|
|c2-select|S2|[capture](screenshots/S2-mobile-375-sorted.png)|State filter. Rendered, workflow pass.|
|c2-table|S2|[capture](screenshots/verify-mobile-375-refreshed.png)|Sortable freight grid. Rendered, workflow pass.|
|c2-virtual-list|S2|[capture](screenshots/S2-mobile-375-list.png)|Windowed load list. Rendered, workflow pass.|
|c2-truncate|S2|[capture](screenshots/verify-mobile-375-draft.png)|Reveal clipped consignee. Rendered, workflow pass.|
|c2-badge|S2|[capture](screenshots/verify-mobile-375-selected.png)|Load state. Rendered, workflow pass.|
|c2-format-number|S2|[capture](screenshots/S2-mobile-375-sorted.png)|Localized record count. Rendered, workflow pass.|
|c2-skeleton|S2|[capture](screenshots/E6-mobile-375-pending.png)|Pending results placeholders. Rendered, workflow pass.|
|c2-status-panel|S2|[capture](screenshots/S2-mobile-375-empty.png)|Empty and failed searches with actions. Rendered, workflow pass.|
|c2-sheet|S3|[capture](screenshots/verify-mobile-375-draft.png)|Animated detail drawer. Rendered, workflow pass.|
|c2-steps|S3|[capture](screenshots/verify-mobile-375-draft.png)|Edit and review progress. Rendered, workflow pass.|
|c2-autocomplete|S3|[capture](screenshots/verify-mobile-375-draft.png)|Destination typeahead. Rendered, workflow pass.|
|c2-textarea|S3|[capture](screenshots/verify-mobile-375-draft.png)|Optional driver note. Rendered, workflow pass.|
|c2-confirm-dialog|S3|[capture](screenshots/S3-mobile-375-confirm.png)|Confirm discarding edits. Rendered, workflow pass.|
|c2-banner|S3|[capture](screenshots/E7-mobile-375-error.png)|Persistent stale version warning. Rendered, workflow pass.|
|c2-button|S3|[capture](screenshots/verify-mobile-375-draft.png)|Save revised load. Rendered, workflow pass.|
|c2-toast|S4|[capture](screenshots/S4-mobile-375-flagged.png)|Undo flag feedback. Rendered, workflow pass.|
|c2-todo-list|S4|[capture](screenshots/S4-mobile-375-end.png)|Checkable dispatch duties. Rendered, workflow pass.|
|c2-card|S4|[capture](screenshots/S4-mobile-375-end.png)|Dispatch checklist container. Rendered, workflow pass.|
|c2-date-strip|S5|[capture](screenshots/S5-mobile-375-end.png)|Pick active shift day. Rendered, workflow pass.|
|c2-week-planner|S5|[capture](screenshots/S5-mobile-375-end.png)|Drag shifts between weekday slots. Rendered, workflow pass.|
|c2-chat-message-list|S6|[capture](screenshots/S6-mobile-375-end.png)|Handover message history. Rendered, workflow pass.|
|c2-chat-input|S6|[capture](screenshots/S6-mobile-375-end.png)|Message composer. Rendered, workflow pass.|
|c2-reaction-bar|S6|[capture](screenshots/S6-mobile-375-end.png)|Emoji reactions on latest message. Rendered, workflow pass.|
|c2-notification-center|S6|[capture](screenshots/S6-mobile-375-end.png)|Inbox of recent messages. Rendered, workflow pass.|
|c2-relative-time|S6|[capture](screenshots/S6-mobile-375-end.png)|Message age. Rendered, workflow pass.|
|c2-spreadsheet|S7|[capture](screenshots/S7-mobile-375-end.png)|Editable cell ranges and calculated totals. Rendered, workflow pass.|
|c2-aging-table|S8|[capture](screenshots/S8-mobile-375-end.png)|Overdue pickups by age bucket. Rendered, workflow pass.|
|c2-boxplot-chart|S8|[capture](screenshots/S8-mobile-375-end.png)|Delay quartiles and whiskers. Rendered, workflow pass.|
|c2-toggletip|S8|[capture](screenshots/S8-mobile-375-end.png)|Explain delay units. Rendered, workflow pass.|
|c2-working-indicator|S8|[capture](screenshots/S8-mobile-375-end.png)|Busy export label. Rendered, workflow pass.|
|c2-progress|S8|[capture](screenshots/S8-mobile-375-end.png)|Export completion meter. Rendered, workflow pass.|
|c2-details|S8|[capture](screenshots/S8-mobile-375-end.png)|Expand metric definitions. Rendered, workflow pass.|
|c2-form|S9|[capture](screenshots/S9-mobile-375-end.png)|Account preferences form. Rendered, workflow pass.|
|c2-theme-select|S9|[capture](screenshots/S9-mobile-375-end.png)|Color theme picker. Rendered, workflow pass.|
|c2-fieldset|S9|[capture](screenshots/S9-mobile-375-end.png)|Group profile fields. Rendered, workflow pass.|
|c2-save-bar|S9|[capture](screenshots/S9-mobile-375-dirty.png)|Pending changes save and discard. Rendered, workflow pass.|
|c2-image-uploader|S9|[capture](screenshots/S9-mobile-375-end.png)|Profile image upload. Rendered, workflow pass.|
|c2-timeline|S9|[capture](screenshots/S9-mobile-375-end.png)|Load audit chronology. Rendered, workflow pass.|
|c2-json-viewer|S9|[capture](screenshots/verify-mobile-375-integration.png)|Structured audit data and export preview. Rendered, workflow pass.|
|c2-json-form|S10|[capture](screenshots/S10-mobile-375-end.png)|Schema-generated depot form. Rendered, workflow pass.|
|c2-mask-input|S10|[capture](screenshots/S10-mobile-375-end.png)|Four digit site mask. Rendered, workflow pass.|
|c2-key-value-editor|S10|[capture](screenshots/S10-mobile-375-end.png)|Export metadata pairs. Rendered, workflow pass.|
|c2-json-field|S10|[capture](screenshots/S10-mobile-375-end.png)|Editable JSON preview for metadata validation. Rendered, workflow pass.|
|c2-secret-field|S10|[capture](screenshots/audit-mobile-375-Admin.png)|Concealed demo token. Rendered, workflow pass.|
|c2-copy-button|S10|[capture](screenshots/audit-mobile-375-Admin.png)|Copy token. Rendered, workflow pass.|
|c2-code-viewer|S10|[capture](screenshots/S10-mobile-375-end.png)|Sample export code. Rendered, workflow pass.|
|c2-text-field|S11|[capture](screenshots/S12-mobile-375-otp.png)|Login email. Rendered, workflow pass.|
|c2-password-field|S11|[capture](screenshots/S12-mobile-375-otp.png)|Password with visibility toggle. Rendered, workflow pass.|
|c2-otp-input|S12|[capture](screenshots/S12-mobile-375-otp.png)|Reset code digits. Rendered, workflow pass.|
