# system pages

| Trigger | Observed | Evidence |
|---|---|---|
| /unknown | 404 and All holds | [desktop](screenshots/system-desktop-unknown.png) [mobile-375](screenshots/system-mobile-375-unknown.png) |
| /proof?id=999999 | 404 detail API and retry | [desktop](screenshots/system-desktop-proof.png) [mobile-375](screenshots/system-mobile-375-proof.png) |
| Ana opens proof 1 | 403 detail API with recovery | [desktop](screenshots/system-desktop-denied.png) [mobile-375](screenshots/system-mobile-375-denied.png) |
| Clear cookies before account | 401 and sign-in message | [desktop](screenshots/system-desktop-expired.png) [mobile-375](screenshots/system-mobile-375-expired.png) |
| Force 503 on refresh | Retry above existing rows | [desktop](screenshots/system-desktop-unavailable.png) [mobile-375](screenshots/system-mobile-375-unavailable.png) |
