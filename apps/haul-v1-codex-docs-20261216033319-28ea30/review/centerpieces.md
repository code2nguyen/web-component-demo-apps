# Workspace checks

**Weekly shifts.** S5 ran on desktop and a 375px touch-capable project. The typed 23:30 start was disallowed. A valid 08:00 shift was created, dragged, selected, edited to 13:30 using the time control and saved with Enter. Both persisted as one-hour shifts ending at 14:30. See expiry.txt and screenshots/S5-mobile-375-end.png.

**Capacity.** S7 pasted a horizontal pair, entered =A1+B1 and edited A1. Returning to the sheet after reload yielded 7 from 4 and 3. See expiry.txt and screenshots/S7-mobile-375-end.png.

**Chat.** S6 used two sessions and waited for the viewer to receive each posted message without reload. The first run opened the quick reaction group and clicked its container. The follow-up selected the individual thumbs-up button and checked server state before returning to Chat. See targeted-results.json, expiry-retry.txt and screenshots/S6-mobile-375-end.png.

These are real workspace controls backed by PostgreSQL. At 375px the runner emulates a touch-capable device. Drag operations used Playwright pointer events. This leaves real finger gesture behavior less certain than keyboard and pointer behavior.
