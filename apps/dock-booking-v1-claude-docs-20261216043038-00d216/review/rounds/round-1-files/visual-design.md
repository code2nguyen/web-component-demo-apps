# Visual design

Rubric: benchmark.config.json `design`. Scores are 1–5 and the pass mark is 3. Each screen was scored from its desktop and 375px screenshots (review/screenshots/screens-desktop-*.png and screens-mobile-375-*.png, plus the scenario screenshots named in the table) against the frozen direction in case.json `design`: Bayline, primary #C2410C, neutral #57534E, cyan accent only for chilled and frozen, IBM Plex Sans with Mono for times, doors and references, compact density, 2px corners, operational voice, and "planner blocks are solid tinted rectangles by status".

Abbreviations: H hierarchy, S spacing, T typography, C color, Ct content, F fidelity, R responsive.

| Screen | H | S | T | C | Ct | F | R | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| sign-in | 4 | 4 | 4 | 4 | 4 | 4 | 4 | Clear and calm. The session-ended banner reads well (E12-desktop-sign-in.png). |
| overview | 4 | 4 | 4 | 4 | 3 | 4 | 4 | Figures, door tiles and requests read like a control room. The carrier overview cuts carrier names to "De…" and repeats the carrier name in a row. |
| planner | 3 | 3 | 3 | **2** | 3 | 3 | 3 | Blocks are tinted by status through three warm greys (theme.css `--bay-block-live` #e3ded6, `--bay-block-site` #cfc8bd, `--bay-block-done` #efede9). They are so close that status cannot be read at a glance, and chilled and frozen blocks have no cyan mark. The direction asks for "solid tinted rectangles by status" and cyan for cold loads. Short blocks clip their window and reference ("… · BK-"), and the direction says references are never cut. The "now" line runs through block text (screens-desktop-planner.png). |
| booking-sheet | 4 | 4 | 4 | 4 | 4 | 4 | 3 | At 375 the sheet drops from the header and covers part of the page title (E10-mobile-375-sheet.png). |
| day-sheet | 4 | 4 | 4 | 4 | 4 | 4 | 4 | Big mono times and doors, a thumb bar at 375, minutes over free time in words. |
| bookings | 4 | 4 | 4 | 4 | 3 | 4 | **2** | Desktop is a good departure-board grid. At 375 it is the desktop table squeezed: carrier cut mid-word, reference and status off-screen to the right, and the empty state clipped (screens-mobile-375-bookings.png, S14-mobile-375-empty-bookings.png). |
| booking-new / booking-edit | 4 | 4 | 4 | 4 | 4 | 3 | 4 | The native date-time control shows "12/18/2026, 10:00 AM", against the 24-hour principle. |
| booking-detail | 4 | 4 | 4 | 4 | 3 | 4 | 4 | Clear; "History 1 changes" grammar. |
| decline-dialog | 4 | 4 | 4 | 4 | 4 | 4 | 4 | Specific copy, required reason (S5-desktop-decline-empty.png). |
| messages / conversation | 4 | 4 | 4 | 4 | 4 | 4 | 4 | Quiet chat, mono times, event lines (S4-mobile-375-phone-conversation.png). |
| detention | 4 | 4 | 4 | 3 | 3 | 3 | 3 | The Over 90 column is red money (danger tone used for age). Buckets are "Current / 1–30" where the case says 0–30. At 375 there is a summary list plus a sideways-scrolling table (E10-mobile-375-detention.png). |
| charges-sheet | 4 | 4 | 4 | 4 | 4 | 4 | 4 | Clear empty "No charges left here" (E9-desktop-only-charge-settled.png). |
| turnaround | 4 | 4 | 4 | 3 | 3 | 4 | 3 | The delta reads "+ -4 mins"; outlier dots at 0 min sit half outside the axis; "440 min (0 days)" (S8-desktop-turnaround-door.png). |
| notifications | 4 | 4 | 4 | 4 | 3 | 4 | 3 | At 375 bodies are cut without the full text. |
| settings | 3 | 4 | 4 | 4 | 3 | 4 | 4 | The scheme control appears twice (theme select and radio group). |
| account | 4 | 4 | 4 | 4 | 4 | 4 | 4 | Session list with Last seen, revoke confirmation. |

Info toasts have a blue progress bar from the default theme, not the palette (E7-desktop-move-failed.png). Dark scheme (S9-desktop-messages-dark.png, S9-desktop-planner-12h-dark.png) keeps contrast and the orange primary.

## Low scores

- planner, color 2: the three status tints are nearly identical greys and cold loads carry no cyan, so status and temperature are not readable at a glance.
- bookings, responsive 2: a squeezed desktop table at 375 with the reference and status off-screen.

## Design detector

ai.json `metrics.designDetector`: impeccable@4.13.16 over web/src and web/index.html, 0 findings (evidence/design-detector-2.json). There are no unexplained detector findings, but the detector does not see the planner tint and the 375 grid layout.

Result: fail. The planner scores 2 on color, and the bookings grid scores 2 on responsive.
