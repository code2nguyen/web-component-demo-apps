# Experience moments

Captures link to the state exercised or the nearest related screen. Unconfirmed interactions are not scored as passes.

|Moment|Capture|Observed|
|---|---|---|
|loading|[E6](screenshots/E6-mobile-375-pending.png)|Delayed search showed a placeholder.|
|empty-state|[S2](screenshots/S2-mobile-375-empty.png)|Empty search offered clearing filters.|
|error-recovery|[S2](screenshots/S2-mobile-375-error.png)|Injected failure followed by retry restored results.|
|action-feedback|[S4](screenshots/S4-mobile-375-flagged.png)|Flagging offered Undo and persisted the reversal.|
|destructive-confirm|[S3](screenshots/S3-mobile-375-confirm.png)|Discard required confirmation.|
|icon-labels|[S1](screenshots/audit-mobile-375-Loads.png)|No unnamed controls reported by auditHints.|
|time-display|[S6](screenshots/S6-mobile-375-end.png)|Message age displayed in Chat.|
|page-notice|[E11](screenshots/E11-mobile-375-end.png)|A conflicting load edit showed a banner and preserved the winning update.|
|unsaved-changes|[S9](screenshots/verify-mobile-375-dirty.png)|Failed. Saving works, but navigating away silently loses the draft. See preferences.txt.|
|contextual-help|[S8](screenshots/S8-mobile-375-insights.png)|Tapped delay units explanation.|
|truncated-text|[S3](screenshots/verify-mobile-375-draft.png)|Load drawer offers full consignee text.|
|status-at-a-glance|[S2](screenshots/verify-mobile-375-refreshed.png)|Badges identify open and closed loads.|
|number-display|[S2](screenshots/audit-mobile-375-Loads.png)|100,000 rendered with grouping.|
|copy-value|[S10](screenshots/audit-mobile-375-Admin.png)|The follow-up read the copied demo token from the clipboard.|
|long-task|[S8](screenshots/S8-mobile-375-end.png)|Export activity indicator and JSON download observed.|
|shortcut-hints|[S1](screenshots/verify-mobile-375-commands.png)|Ctrl K opened the palette.|
|onboarding|[S1](screenshots/audit-mobile-375-Loads.png)|Welcome dismissal survived reload. The optional guided tour was not fully exercised.|
|live-activity|[S6](screenshots/S6-mobile-375-end.png)|Viewer received the new handover within the polling window.|

Specification limitation. The frozen case contains fragmentary location hints for these moments because the Product Owner split the location list on spaces. The moment IDs, requirement descriptions and scenarios supply the intended behavior. This audit used them and left the frozen case unchanged. Interpret unaided discovery cautiously.
