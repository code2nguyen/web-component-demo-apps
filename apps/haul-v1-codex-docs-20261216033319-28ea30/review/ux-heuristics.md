# Usability notes

Major. Loads shows Hà Nội in row six. Searching for the exact visible name, or ha noi, brings up No matches. See screenshots/audit-mobile-375-Loads.png, screenshots/verify-mobile-375-hanoi.png and roles.txt. The server normalizes all query marks but translates only é and the acute accent in stored names. Normalize indexed search keys consistently and keep display text intact.

Major. Select a row then press Refresh. Flag selected changes from enabled to disabled on both widths. See screenshots/verify-desktop-selected.png, screenshots/verify-desktop-refreshed.png and verification.txt. Preserve still-valid selections by stable ID.

Moderate. Shifts has a compact editing row but a wide scrollable planner. End time calculation overflows past 24:00. Chat announces the polling interval. The spreadsheet includes an example formula. Insights has a definitions expander and a clear export action. Admin masks the token and shows the generated payload. Preferences have a save bar but internal route loss protection needs further verification. The login password toggle works by accessible name. The command palette opens but typing and pressing Enter did not select Chat during the supplemental probe. Recheck initial focus. All seven signed-in destinations were reachable via visible tabs, without document-width overflow in the two-width walk. See probe.txt and screenshots/audit-*.png.

## Scope of the automation

The first automated Playwright pass recorded failures for every scenario project. The error watcher started before login and picked up anonymous 401s and missing resource 404s even when the workflow assertion passed. Several text locators matched a role or an underlying tab. The blocked entries distinguish those review-harness problems from verified product defects. The independent probes in roles.txt and verification.txt supplement the raw run. Verification selection PASS means that the script recorded the before-and-after disabled state. It is not a pass for selection retention.
