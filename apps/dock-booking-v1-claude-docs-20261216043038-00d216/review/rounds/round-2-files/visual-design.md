# Visual design (round 2)

Rubric: benchmark.config.json `design.rubric`, scores 1–5, pass mark 3. Each screen was scored by looking at its round-2 desktop and 375px screenshots (review/screenshots/screens-desktop-*.png, screens-mobile-375-*.png, plus the scenario screenshots named below) against the frozen direction: Bayline, primary #C2410C, warm neutral #57534E, cyan only for chilled and frozen, IBM Plex Sans with Plex Mono for times, doors and references, compact density, 2px corners, operational voice. Round 1 is in review/rounds/round-1-files/visual-design.md.

H hierarchy, S spacing, T typography, C color, Ct content, F fidelity, R responsive.

| Screen | H | S | T | C | Ct | F | R | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| sign-in | 4 | 4 | 4 | 4 | 4 | 4 | 4 | Unchanged from round 1. |
| overview | 4 | 4 | 4 | 4 | 4 | 4 | 4 | Door tiles with mono doors and times, cyan "cold" and load chips only on cold doors, figures that link. |
| planner | 4 | 3 | 4 | 3 | 3 | 3 | 3 | Four status tints (sand, stone, sage, paper) with a legend; Chilled/Frozen follows the reference in every block. The tints are still soft and there is no cyan in blocks (c2n: one colour per block). Short blocks cut after "BK-… · Frozen…", but the reference is never cut now. At 375 the legend is not shown. |
| booking-sheet | 4 | 4 | 4 | 4 | 4 | 4 | 3 | As round 1. |
| day-sheet | 4 | 4 | 4 | 4 | 4 | 4 | 4 | Big mono windows and doors, "52 min late" / "230 min over free time" in the danger tone, thumb-sized Open actions. |
| bookings | 4 | 4 | 4 | 4 | 3 | 4 | 4 | Desktop: departure-board grid, numbered pager. 375: two stacked cells per booking (window, day, door; reference, status, cold chip, carrier), filters in a sheet, pager "Page 1 of 60" (screens-mobile-375-bookings.png). Content 3: dates outside the current year have no year ("Wed 16 Feb" for 2028, "Mon 16 Dec" for 2024; round2/bookings-oldest-first.png). |
| booking-new / booking-edit | 4 | 4 | 4 | 4 | 4 | 3 | 4 | The requested-start field still shows "mm/dd/yyyy, --:-- --" (native control inside c2-date-time-picker, c2n finding), against the 24-hour principle. |
| booking-detail | 4 | 4 | 4 | 4 | 3 | 4 | 4 | "2 changes" grammar fixed. Same missing year in the title line of far-future bookings (round2/future-booking-detail.png). |
| decline-dialog | 4 | 4 | 4 | 4 | 4 | 4 | 4 | As round 1. |
| messages / conversation | 4 | 4 | 4 | 4 | 4 | 4 | 4 | Quiet chat, mono times, event lines; 375 detail with back link (screens-mobile-375-conversation.png). The current row's orange text on orange tint is slightly under contrast (accessibility). |
| detention | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 0–30 / 31–60 / 61–90 / Over 90 / Total, mono amounts right-aligned, ellipsis on long names, total row. At 375 a per-carrier total list then the age table that scrolls sideways inside its region. |
| charges-sheet | 4 | 4 | 4 | 4 | 4 | 4 | 4 | As round 1. |
| turnaround | 4 | 4 | 4 | 4 | 4 | 4 | 3 | "↓ -4 mins against the 30 days before" reads clearly; outliers beyond the scale are written out under the chart. Outlier circles at 0 min still sit half outside the plot. |
| notifications | 4 | 4 | 4 | 4 | 4 | 4 | 4 | Bodies wrap at 375. |
| settings | 4 | 4 | 4 | 4 | 4 | 4 | 4 | One scheme control now, with a line of help. |
| account | 4 | 4 | 4 | 4 | 4 | 4 | 4 | As round 1. |

Dark scheme: S9 preview and saved state (screenshots/S9-desktop-settings-preview.png, S9-desktop-planner-12h-dark.png) keep the orange primary and readable contrast.

## Scores below 4

- planner, spacing 3 / color 3 / content 3 / fidelity 3 / responsive 3: give status more distinct tints, show the legend at 375, and keep the window time in short blocks (the cold mark needs a c2n change).
- bookings and booking-detail, content 3: show the year when a date is not in the current year.
- booking form, fidelity 3: the native date-time control ignores the 24-hour, en-GB setting (c2n).
- booking-sheet, detention, turnaround, responsive 3: small issues at 375 (sheet over the title, sideways age table, outlier dots at the axis).

No screen scores below 3.

## Design detector

ai.json `metrics.designDetector`: 0 findings (evidence/design-detector-7.json, on the round-2 source; the theme work is in web/src/theme.css tokens, not per-component restyling). Nothing to verify in the running app.

Result: pass.
