# System pages

Both screen widths reached these states. The recovery probe inspected HTTP responses directly. See updated2.txt and blind2.txt.

|Condition|Trigger and outcome|Desktop|Mobile|
|---|---|---|---|
|Not found|Unknown route and missing request each returned 404 with home and queue actions.|[Route](screenshots/routes-desktop-unknown.png) and [request](screenshots/routes-desktop-missing.png)|[Route](screenshots/routes-mobile-375-unknown.png) and [request](screenshots/routes-mobile-375-missing.png)|
|Forbidden|Iris opened the admin route. HTTP 403, no admin data exposed.|[403](screenshots/audit-desktop-forbidden.png)|[403](screenshots/audit-mobile-375-forbidden.png)|
|Expired session|E12 cleared cookies before submitting. Signing back in restored the typed title.|[Sign in](screenshots/E12-desktop-expired.png)|[Sign in](screenshots/E12-mobile-375-expired.png)|
|Unavailable|Injected 503 on the queue API. Retry returned visible grid cells. A separate failed submission retained the review data.|[Retry](screenshots/audit-desktop-outage.png)|[Retry](screenshots/audit-mobile-375-outage.png)|
