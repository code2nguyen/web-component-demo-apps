Round 3: re-run because Frame.tsx changed. S15, S11 and E12 passed at desktop and 375px on the round-3 clean copy (review/round3/acceptance-run.log, screenshots/S15-*.png, S11-*.png). Result: pass.

# System pages (round 2)

Re-run by S15, S11, E12 at desktop and 375px on the round-2 clean copy.

| Page | How it was triggered | Desktop | 375px | Server status | Behaviour |
| --- | --- | --- | --- | --- | --- |
| not-found | /no-such-page; /bookings/999999 | screenshots/S15-desktop-not-found-url.png, S15-desktop-not-found-booking.png | screenshots/S15-mobile-375-not-found-url.png, S15-mobile-375-not-found-booking.png | 404 | Inside the frame, names what was looked for, links onward. pass |
| forbidden | Zofia opens /planner and another company's booking | screenshots/S11-desktop-forbidden-planner.png, S15-desktop-forbidden-planner.png | screenshots/S11-mobile-375-forbidden-planner.png | 403 | Explains whose part it is, links to her bookings, shows no refused data. pass |
| session-expired | Session revoked from another context, then send / save (S15, E12) | screenshots/S15-desktop-session-ended-send.png, E12-desktop-sign-in.png | screenshots/S15-mobile-375-session-ended-send.png | 401 | "Your session ended", back to the same URL with draft and form values, sent once. pass |
| server-unavailable | API requests aborted during a conversation; retry after recovery (S15) | screenshots/S15-desktop-unreachable-conversation.png | screenshots/S15-mobile-375-unreachable-conversation.png | n/a | Banner, message kept as Not sent, Retry sends once. pass |
| database down (health) | `docker pause` on PostgreSQL, GET /health | round2/health-db-paused.txt | n/a | 503 in 2.0 s, `database: down` | Fixed since round 1 (it hung). |

Result: pass.
