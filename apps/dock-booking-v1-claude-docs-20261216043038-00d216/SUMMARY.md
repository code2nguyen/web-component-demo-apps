# Dock appointment booking for a cold-store distribution centre — trial summary

- Trial: `dock-booking-v1-claude-docs-20261216043038-00d216`
- Complexity: medium
- Agent / model: claude / claude-fable-5-2
- Condition: docs; c2n 1.0.36
- Status: unfinished: Product Owner accepted round 4; trial.mjs validate blocks completion because the recorded perf run misses P8 (69.8 ms > 50, c2-chat-message-list). Stopped by the maintainer after the last allowed round; see REPORT.md "Trial outcome: unfinished".
- Product Owner verdict: accepted (independent), with 3 criteria failing only on c2n defects (c2-aging-table, c2-text-field, c2-select)
- First-attempt success: 3/12
- Final success (developer tests): 12/12
- Product Owner acceptance (blind tests, round 4): 12/12
- Correction cycles: 3

## Product and scope

Waalhaven Cold Store in Rotterdam has twelve dock doors working around the clock and several hundred hauliers who want a slot. Today slots are agreed by phone and a shared spreadsheet, so doors are double-booked, frozen loads wait in the yard and the site pays detention for trucks it kept too long. Dock schedulers need one week plan per door that they can rearrange in seconds, carrier dispatchers need to request a slot and talk to the site about one specific booking, and the gate crew needs a phone screen that says who is due, who is waiting and how much free time each truck has left.

## Requirements

| ID | First attempt | Final | PO acceptance | Evidence |
| --- | --- | --- | --- | --- |
| R1 | fail | pass | pass | S1, S13, S14, E5, E9 pass in the desktop and mobile-375 projects (10 tests). evidence/final-14-e2e.txt |
| R2 | pass | pass | pass | S2, S14, E1, E2, E4, E6, E8, E9 pass in the desktop and mobile-375 projects (16 tests). evidence/final-14-e2e.txt |
| R3 | fail | pass | pass | S3, S13, E3, E6, E7, E8, E9, E10, E11 pass in the desktop and mobile-375 projects (18 tests). evidence/final-14-e2e.txt |
| R4 | fail | pass | pass | S4, S13, S14, E3, E4, E6, E7, E10, E12 pass in the desktop and mobile-375 projects (18 tests). evidence/final-14-e2e.txt |
| R5 | fail | pass | pass | S5, S13, E5, E11 pass in the desktop and mobile-375 projects (8 tests). evidence/final-14-e2e.txt |
| R6 | fail | pass | pass | S6, S13, E5, E8 pass in the desktop and mobile-375 projects (8 tests). evidence/final-14-e2e.txt |
| R7 | fail | pass | pass | S7, E7, E9 pass in the desktop and mobile-375 projects (6 tests). evidence/final-14-e2e.txt |
| R8 | pass | pass | pass | S8, S13, S14 pass in the desktop and mobile-375 projects (6 tests). evidence/final-14-e2e.txt |
| R9 | fail | pass | pass | S9, S14, S15, E8, E10 pass in the desktop and mobile-375 projects (10 tests). evidence/final-14-e2e.txt |
| R10 | fail | pass | pass | S10, S15, E12 pass in the desktop and mobile-375 projects (6 tests). evidence/final-14-e2e.txt |
| R11 | fail | pass | pass | S7, S11, S13, S15, E11 pass in the desktop and mobile-375 projects (10 tests). evidence/final-14-e2e.txt |
| R12 | pass | pass | pass | S12, S13 pass in the desktop and mobile-375 projects (4 tests). evidence/final-14-e2e.txt |

## Performance

- JavaScript bundle, gzip: 878956 bytes
- CSS bundle, gzip: 33566 bytes
- Dataset: 6000 records; 4x CPU throttling on Apple M4 Pro
- Budgets met: 11/12
- [Raw measurements](evidence/perf-16.jsonl)

| ID | Kind | Result | Measurements | Budget |
| --- | --- | --- | --- | --- |
| P1 | load | pass | lcpP95Ms 668, clsMax 0.048, tbtP95Ms 234, usableP95Ms 815 | lcpP95Ms ≤ 2500, clsMax ≤ 0.1, usableP95Ms ≤ 3000 |
| P2 | filter | pass | completeP50Ms 268.8, completeP95Ms 291.3, inpP95Ms 48, blockingP95Ms 33, maxFrameP95Ms 100, droppedPct 5.6, shiftAfterDoneMax 0, forcedLayoutP95Ms 12.6, layoutP95Ms 11.1, styleP95Ms 17.9 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 300 |
| P3 | sort | pass | completeP50Ms 105.6, completeP95Ms 121.6, inpP95Ms 24, blockingP95Ms 0, maxFrameP95Ms 33.4, droppedPct 10, shiftAfterDoneMax 0, forcedLayoutP95Ms 14.1, layoutP95Ms 11.2, styleP95Ms 8.7 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 300 |
| P4 | open | pass | completeP50Ms 53.2, completeP95Ms 69.4, inpP95Ms 24, blockingP95Ms 0, maxFrameP95Ms 33.4, droppedPct 0, shiftAfterDoneMax 0, forcedLayoutP95Ms 31.9, layoutP95Ms 1.8, styleP95Ms 32.7 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 150 |
| P5 | input | pass | completeP50Ms 16.4, completeP95Ms 18.8, inpP95Ms 24, blockingP95Ms 0, maxFrameP95Ms 16.8, droppedPct 0, shiftAfterDoneMax 0, forcedLayoutP95Ms 0, layoutP95Ms 3.5, styleP95Ms 4.5 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 50 |
| P6 | drag | pass | completeP50Ms 19.2, completeP95Ms 20.8, inpP95Ms 0, blockingP95Ms 0, maxFrameP95Ms 16.8, droppedPct 0, shiftAfterDoneMax 0, forcedLayoutP95Ms 0, layoutP95Ms 0.9, styleP95Ms 1.9 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 50 |
| P7 | navigate | pass | completeP50Ms 16.1, completeP95Ms 58.3, inpP95Ms 32, blockingP95Ms 0, maxFrameP95Ms 50.1, droppedPct 11.1, shiftAfterDoneMax 0, forcedLayoutP95Ms 0, layoutP95Ms 16, styleP95Ms 31.9, probeDelayP95Ms 26.7, probeDelayMaxMs 26.7 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 150, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 1000, probeDelayP95Ms ≤ 100 |
| P8 | refresh | fail | completeP50Ms 168.3, completeP95Ms 202.8, inpP95Ms 48, blockingP95Ms 0, maxFrameP95Ms 33.4, droppedPct 0.8, shiftAfterDoneMax 0, forcedLayoutP95Ms 0, layoutP95Ms 39.8, styleP95Ms 24.5, probeDelayP95Ms 69.8, probeDelayMaxMs 76.3 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 100, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 1500, probeDelayP95Ms ≤ 50 |
| P9 | refresh | pass | completeP50Ms 43.4, completeP95Ms 55.5, inpP95Ms 0, blockingP95Ms 0, maxFrameP95Ms 16.8, droppedPct 0, shiftAfterDoneMax 0, forcedLayoutP95Ms 0, layoutP95Ms 8.9, styleP95Ms 2.9, probeDelayP95Ms 23.4, probeDelayMaxMs 29.5 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 100, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 1500, probeDelayP95Ms ≤ 50 |
| P10 | scroll | pass | frameP50Ms 16.7, frameP95Ms 16.8, droppedPct 4.5 | frameP95Ms ≤ 20, droppedPct ≤ 5 |
| P11 | animation | pass | frameP95Ms 16.8, maxFrameP95Ms 33.4, droppedPct 0.8, layoutAnimations 0, paintAnimated color,display,overlay, animated color,transform,opacity,display,overlay, layoutsPerFrameP95 0.1 | frameP95Ms ≤ 20, maxFrameP95Ms ≤ 50, droppedPct ≤ 5, layoutAnimations ≤ 0 |
| P12 | bulk | pass | completeP50Ms 53.3, completeP95Ms 62.3, inpP95Ms 80, blockingP95Ms 4, maxFrameP95Ms 50, droppedPct 14.3, shiftAfterDoneMax 0.014, forcedLayoutP95Ms 10.7, layoutP95Ms 7.5, styleP95Ms 14.8 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 300 |

## Visual design

- Product Owner visual review: pass
- Detector impeccable@4.13.16 ([raw findings](evidence/design-detector-10.json)):
  - source web/src web/index.html: 0 finding(s)

## c2n recommendations

- **high:** c2-table + c2-pagination: The pager's totalItems property is 25 (the rows the table holds), one page, Next disabled; the attribute still reads 1500. Expected: The pager shows 60 pages and Next is enabled (total-items="1500"). Suggested fix: Drive a slotted pager only when the table itself pages (its own page-size is set), or let a total on the table feed it; document the takeover on c2-pagination. (review.json scenarios S2, E2; web/src/pages/Bookings.tsx)
- **medium:** c2-aging-table (c2-pivot-table): Columns Current, 1–30, 31–60, 61–90, Over 90; B's 900 is under Current; rows are ordered by label (A, B). buckets only moves upper bounds; sort is private state changed by a header click; the order of data is ignored. Expected: A first column 0–30 holding both amounts, and B (900) listed before A (10), settable through properties. Suggested fix: A sort property ({ column: "total", dir: "desc" }) on c2-pivot-table and c2-aging-table; first-bucket="0" (or include-current="false") on c2-aging-table. (review.json requirement R7; web/src/pages/Detention.tsx)
- **high:** c2-text-field, c2-password-field: No submit event, also with c2-password-field and with a native <button type="submit">. Expected: A submit event, as with a native <input> in a form with a submit button. Suggested fix: On Enter in a single-line field call this.internals.form?.requestSubmit() (implicit submission). (review/screenshots/keyboard-desktop-enter-in-password-did-not-submit.png; web/src/pages/SignIn.tsx)

## Proposed c2n components

- **c2-action-footer** (medium): A bar for the one or two actions of a page, form, sheet or dialog that stays at the bottom edge of its scroll container, above a bottom navigation and the phone safe area, and takes its own height so that it never covers content. Replaces div with position: sticky and a hand-tuned bottom offset, c2-button; repeated 4 times (web/src/pages/DaySheet.tsx, web/src/pages/BookingDetail.tsx, web/src/pages/BookingForm.tsx, web/src/pages/Planner.tsx).

## Skill and MCP improvements

- **c2n-components skill (high)** — Excluded by docs mode. Hypothesis: a skill section "companions" that lists, for each common component, the helpers meant to be used with it (c2-chip → c2-chip-group, scrolling regions → c2-scroll-area, c2-app-shell → c2-skip-link in its skip-link slot, single destructive button → c2-popconfirm) plus a React recipe for events would remove these misses.
- **c2n MCP server (medium)** — Excluded by docs mode. Hypothesis: an MCP search tool that takes a need in words and returns ranked components together with their companion components (returning c2-chip-group with c2-chip, c2-scroll-area for scroll regions), and a tool that lists a component's CSS custom properties by purpose (size, radius, height), would replace the hand-written extractor.

## Agent workflow improvements

- Open every screenshot before the first-attempt check, not a sample: the cut-off amount column in the charges sheet was only seen afterwards.
- Check test fixtures against the business rule before writing the test: the S7 test first tried to raise charges by arriving "now", which the free-time rule correctly does not charge.
- After choosing a component, search the catalogue for its companions (group, item, area, link) before composing by hand; two of six discovery misses were companions of components already in use.

See [REPORT.md](REPORT.md) for reproduction steps, impact and verification methods. See [SCREENS.md](SCREENS.md) for a screenshot of every screen.
