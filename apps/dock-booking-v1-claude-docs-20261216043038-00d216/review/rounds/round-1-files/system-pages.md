# System pages

| Page | How it was triggered | Desktop | 375px | Server status | Behaviour |
| --- | --- | --- | --- | --- | --- |
| not-found | /no-such-page; /bookings/999999 | screenshots/S15-desktop-not-found-url.png, S15-desktop-not-found-booking.png | screenshots/S15-mobile-375-not-found-url.png, S15-mobile-375-not-found-booking.png | 404 | Shown inside the frame, names what was looked for, links to bookings and the overview. pass |
| forbidden | Zofia opens /planner, /day, /turnaround and another company's booking and conversation | screenshots/S11-desktop-forbidden-planner.png, S11-desktop-other-company-booking.png, S15-desktop-forbidden-planner.png | screenshots/S11-mobile-375-forbidden-planner.png, S15-mobile-375-forbidden-planner.png | 403 | Explains whose part it is, links to her own bookings, shows none of the refused data. pass |
| session-expired | Session revoked from another context, then send a message or save a form (S15, E12) | screenshots/S15-desktop-session-ended-send.png, E12-desktop-sign-in.png, S15-desktop-after-sign-in-message.png | screenshots/S15-mobile-375-session-ended-send.png, S15-mobile-375-after-sign-in-form.png | 401 | "Your session ended" on sign-in; returns to the same URL; message draft and form values (plate, PO) restored; message sent once. pass |
| server-unavailable | Requests to the API aborted (route abort) while the conversation is open; retry after recovery (S15) | screenshots/S15-desktop-unreachable-conversation.png | screenshots/S15-mobile-375-unreachable-conversation.png | n/a | Banner "site server cannot be reached", message kept as Not sent, Retry sends once, recovers without a reload. pass |
| database down (health) | `docker pause bayline-dock-booking-postgres-1`, then GET /api/health | health-db-down.txt | n/a | no answer within 20 s | /api/health hangs instead of reporting the database as down. Baseline defect. |

Result: pass for the four declared system pages. The health-endpoint finding is recorded under the baseline item "A health endpoint reporting database and service connectivity".
