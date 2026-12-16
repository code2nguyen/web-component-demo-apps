# Visual design (round 4)

Round 4: only web/src/pages/Bookings.tsx and web/src/app.css changed, both limited to the 375px bookings grid (row height 54 to 78 px, Window column 156 to 128 px, door and cold-load chip moved to a third line of the Booking cell). The bookings row was re-scored from round-4 screenshots (screenshots/screens-*-bookings.png, screenshots/grid-clip-mobile-375-*.png, screenshots/traits-mobile-375-long-grid.png); every other row is unchanged from round 3. Desktop bookings is identical to round 3.

## Round 3 text follows, with the bookings row updated

Rubric: benchmark.config.json `design.rubric`, scores 1–5, pass mark 3. Re-scored because web/src/Frame.tsx and web/src/app.css changed (they affect every screen), from the round-3 screenshots (review/screenshots/screens-desktop-*.png, screens-mobile-375-*.png, review/round3/r3-*.png), compared with the frozen direction: Bayline, primary #C2410C, warm neutral #57534E, cyan only for chilled and frozen, IBM Plex Sans with Plex Mono for times, doors and references, compact density, 2px corners, operational voice. Round 2 is in review/rounds/round-2-files/visual-design.md.

H hierarchy, S spacing, T typography, C color, Ct content, F fidelity, R responsive.

| Screen | H | S | T | C | Ct | F | R | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| sign-in | 4 | 4 | 4 | 4 | 4 | 4 | 4 | Unchanged. |
| overview | 4 | 4 | 4 | 4 | 4 | 4 | 4 | Unchanged. |
| planner | 4 | 3 | 4 | 3 | 3 | 3 | 3 | As round 2 (soft tints, no cyan in blocks: c2n; short blocks cut after the reference). |
| booking-sheet | 4 | 4 | 4 | 4 | 4 | 4 | 3 | As round 2. |
| day-sheet | 4 | 4 | 4 | 4 | 4 | 4 | 4 | Unchanged. |
| bookings | 4 | 4 | 4 | 4 | 4 | 4 | 4 | Round 4: at 375 every booking reads in three lines (reference + status, carrier with ellipsis, door + cyan cold chip); "Frozen"/"Chilled" and "No door" are whole on requested, completed, far-future and door-less rows (grid-clip-mobile-375-*.png, notes/grid-clip-mobile-375.json: 0 cut cells). Minor: the taller rows leave only 2 to 3 rows visible in the grid region at 375x740 when filter chips are expanded; it scrolls inside its region. Desktop unchanged, years shown. |
| booking-new / booking-edit | 4 | 4 | 4 | 4 | 4 | 3 | 4 | Native date-time format inside c2-date-time-picker (c2n), as round 2. |
| booking-detail | 4 | 4 | 4 | 4 | 4 | 4 | 4 | Dates outside this year carry the year in the title line and history. |
| decline-dialog | 4 | 4 | 4 | 4 | 4 | 4 | 4 | Unchanged. |
| messages / conversation | 4 | 4 | 4 | 4 | 4 | 4 | 4 | Current row now darker orange on the tint in light and dark (round3/r3-conversation-light.png, r3-conversation-dark.png); axe color-contrast clean. |
| detention | 4 | 4 | 4 | 4 | 4 | 4 | 3 | As round 2. The narrow navigation in screens-desktop-detention.png is a full-page-capture artefact (viewport: 192 px, round3/r3-desktop-detention.png). |
| charges-sheet | 4 | 4 | 4 | 4 | 4 | 4 | 4 | Unchanged. |
| turnaround | 4 | 4 | 4 | 4 | 4 | 4 | 3 | As round 2. |
| notifications | 4 | 4 | 4 | 4 | 4 | 4 | 4 | Unchanged. |
| settings | 4 | 4 | 4 | 4 | 4 | 4 | 4 | The scheme card heading names the control; the control shows its own "System" value. |
| account | 4 | 4 | 4 | 4 | 4 | 4 | 4 | Unchanged. |

## Scores below 4

- planner, spacing 3 / color 3 / content 3 / fidelity 3 / responsive 3: more distinct status tints, legend at 375, keep the time in short blocks (cold mark needs a c2n change).
- booking form, fidelity 3: native date-time control ignores the 24-hour, en-GB setting (c2n).
- booking-sheet, detention, turnaround, responsive 3: small issues at 375 as in round 2.

No screen scores below 3.

## Design detector

ai.json `metrics.designDetector`: 0 findings (evidence/design-detector-9.json, impeccable 4.13.16, on the round-3 source). Nothing to verify in the running app.

Result: pass (round 4: carried scores for unchanged screens, bookings re-scored 4 on every criterion; no new design-detector finding to check).
