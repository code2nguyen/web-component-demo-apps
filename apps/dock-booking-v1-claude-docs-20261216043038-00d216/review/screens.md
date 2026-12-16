Round 4: only the 375px bookings grid changed. screens.spec.js re-ran on the round-4 clean copy and passed at desktop and 375px (round4/acceptance-run.log, notes/screens-*.json, screenshots/screens-*.png refreshed): every routed screen opens by URL, reloads, survives back and forward, is reachable from navigation, no horizontal scroll, axe on /bookings clean at both widths. Result: pass.

Round 3: Frame.tsx, app.css, Bookings, Detention and Settings changed, so this audit was re-run, not carried. acceptance/tests/screens.spec.js passed at desktop and 375px on the round-3 clean copy (review/round3/acceptance-run.log, notes/screens-desktop.json, notes/screens-mobile-375.json, new screenshots/screens-*.png): every routed screen opens by URL, reloads, survives back and forward, is reachable from the navigation, and no page scrolls sideways. The narrow side navigation in screenshots/screens-desktop-detention.png is an artefact of the full-page capture; in the viewport the navigation is 192 px wide on /detention as on every screen (review/round3/probe-detention-nav.log, round3/r3-desktop-detention.png). Result: pass.

Round 2: re-run by acceptance/tests/screens.spec.js on the round-2 clean copy (notes/screens-desktop.json, notes/screens-mobile-375.json, new screenshots). Every routed screen opens by URL, reloads and survives back/forward at both widths, with no horizontal page scroll. The charges sheet now opens from an amount link in the detention c2-table. Result: pass.

# Screens

The spec is `acceptance/tests/screens.spec.js` (both projects). Signed in as Ingrid Vermeulen, or Zofia Kowalczyk where a carrier view is meant. For each screen it checks that the URL opens directly, survives a reload, and that back and forward return to it, and that the screen is reachable from the navigation or from its record. It also runs axe, auditHints and auditOverflow. Data: notes/screens-desktop.json, notes/screens-mobile-375.json.

| Screen | URL visited | Desktop | 375px | Direct, reload, back/forward | Reached from |
| --- | --- | --- | --- | --- | --- |
| sign-in | /sign-in | screenshots/screens-desktop-sign-in.png | screenshots/screens-mobile-375-sign-in.png | yes | sign-out, expired session |
| overview | /overview | screenshots/screens-desktop-overview.png | screenshots/screens-mobile-375-overview.png | yes | nav |
| planner | /planner?door=4&week=… | screenshots/screens-desktop-planner.png | screenshots/screens-mobile-375-planner.png | yes | nav |
| booking-sheet (overlay) | /planner?door=4&week=…&booking=1251 | screenshots/S3-desktop-sheet-open.png | screenshots/E10-mobile-375-sheet.png | yes (E8: Back closes, Forward reopens, reload keeps it) | planner block |
| day-sheet | /day/2026-12-16 | screenshots/screens-desktop-day-sheet.png | screenshots/screens-mobile-375-day-sheet.png | yes | nav, overview figures |
| bookings | /bookings | screenshots/screens-desktop-bookings.png | screenshots/screens-mobile-375-bookings.png | yes | nav |
| booking-new | /bookings/new | screenshots/screens-desktop-booking-new.png | screenshots/screens-mobile-375-booking-new.png | yes | New booking action, planner slot |
| booking-detail | /bookings/:id | screenshots/screens-desktop-booking-detail.png | screenshots/screens-mobile-375-booking-detail.png | yes | grid row, sheet link, email link |
| decline-dialog (overlay) | /bookings/:id, More actions > Decline | screenshots/S5-desktop-decline-empty.png | not captured at 375. The same c2-modal at 375 is in screenshots/E10-mobile-375-dialog-back-375.png | opens within the detail screen | detail |
| booking-edit | /bookings/:id/edit | screenshots/screens-desktop-booking-edit.png | screenshots/screens-mobile-375-booking-edit.png | yes | detail Edit |
| messages | /messages | screenshots/screens-desktop-messages.png | screenshots/screens-mobile-375-messages.png | yes | nav |
| conversation | /messages/:id | screenshots/screens-desktop-conversation.png | screenshots/screens-mobile-375-conversation.png | yes | messages list, detail, notification |
| detention | /detention | screenshots/screens-desktop-detention.png | screenshots/screens-mobile-375-detention.png | yes | nav, overview figure |
| charges-sheet (overlay) | /detention?carrier=…&bucket=31-60 | screenshots/S7-desktop-sheet-31-60.png | screenshots/E10-mobile-375-detention.png | yes (URL state) | aging table cell |
| turnaround | /turnaround | screenshots/screens-desktop-turnaround.png | screenshots/screens-mobile-375-turnaround.png | yes | nav |
| notifications | /notifications | screenshots/screens-desktop-notifications.png | screenshots/screens-mobile-375-notifications.png | yes | bell, nav, bottom bar "Inbox" |
| settings | /settings | screenshots/screens-desktop-settings.png | screenshots/screens-mobile-375-settings.png | yes | nav, account menu |
| account | /account | screenshots/screens-desktop-account.png | screenshots/screens-mobile-375-account.png | yes | nav, account menu |

No horizontal scroll at 375px on any screen; the bookings grid scrolls inside its own region.

Result: pass. Every screen has its own URL and survives a reload and back/forward. Accessibility findings from the same spec are recorded under the accessibility check.
