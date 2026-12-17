# experience moments

| Moment | Location | Evidence |
|---|---|---|
| loading | Grid fetch | [desktop](screenshots/E6-desktop-loading.png) [mobile-375](screenshots/E6-mobile-375-loading.png) |
| empty-state | No matching holds | [desktop](screenshots/E9-desktop-empty.png) [mobile-375](screenshots/E9-mobile-375-empty.png) |
| error-recovery | Failed grid retry | [desktop](screenshots/system-desktop-unavailable.png) [mobile-375](screenshots/system-mobile-375-unavailable.png) |
| action-feedback | Read undo | [desktop](screenshots/S6-desktop-undo.png) [mobile-375](screenshots/S6-mobile-375-undo.png) |
| destructive-confirm | Discard preferences | [desktop](screenshots/screens-desktop-discard.png) [mobile-375](screenshots/screens-mobile-375-discard.png) |
| icon-labels | Refresh icon | [desktop](screenshots/S4-desktop-hint.png) [mobile-375](screenshots/S4-mobile-375-hint.png) |
| time-display | Trace timestamps | [desktop](screenshots/screens-desktop-trace.png) [mobile-375](screenshots/screens-mobile-375-trace.png) |
| page-notice | Invalid hold summary | [desktop](screenshots/S4-desktop-invalid.png) [mobile-375](screenshots/S4-mobile-375-invalid.png) |
| unsaved-changes | Chart edits | [desktop](screenshots/S7-desktop-edits.png) [mobile-375](screenshots/S7-mobile-375-edits.png) |
| contextual-help | Sheet limit | [desktop](screenshots/S4-desktop-help.png) [mobile-375](screenshots/S4-mobile-375-help.png) |
| truncated-text | Long titles | [desktop](screenshots/screens-desktop-holds.png) [mobile-375](screenshots/screens-mobile-375-holds.png) |
| status-at-a-glance | Hold state | [desktop](screenshots/screens-desktop-holds.png) [mobile-375](screenshots/screens-mobile-375-holds.png) |
| number-display | Sheet counts | [desktop](screenshots/screens-desktop-holds.png) [mobile-375](screenshots/screens-mobile-375-holds.png) |
| copy-value | Proof reference | [desktop](screenshots/screens-desktop-account.png) [mobile-375](screenshots/screens-mobile-375-account.png) |

Hover and focus checks ran with each audit screenshot. The desktop pointer reached the always-visible account copy control in the added search journey. S1 and S3 exercised keyboard copy.

Round 3 delays the refresh cue by 120 ms when rows already exist. E6 still surfaced the cue at both widths on a held response. The form opened from the keyboard with its title field on S4. The overlay retained input on the failed request in E7.

Round 4 reran S4 and E6 to review the icon hint and delayed loading cue. Both widths showed the same named action and loading signal. See the latest [desktop](screenshots/S4-desktop-hint.png) and [mobile](screenshots/S4-mobile-375-hint.png) captures.
