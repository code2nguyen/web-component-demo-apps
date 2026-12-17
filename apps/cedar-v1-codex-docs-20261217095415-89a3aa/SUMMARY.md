# Cedar tutoring desk — trial summary

- Trial: `cedar-v1-codex-docs-20261217095415-89a3aa`
- Complexity: complex
- Agent / model: codex / gpt-6
- Condition: docs; c2n 1.0.41
- Product Owner verdict: rejected (independent), with 6 criteria failing only on c2n defects (c2-table, c2-scheduler)
- First-attempt success: 1/12 (1 untested)
- Final success (developer tests): 10/12
- Product Owner acceptance (blind tests, round 4): 9/12
- Correction cycles: 5

## Product and scope

Learners need to track tutoring requests while tutors plan room time and share lesson notes.

## Requirements

| ID | First attempt | Final | PO acceptance | Evidence |
| --- | --- | --- | --- | --- |
| R1 | fail | pass | pass | evidence/final-5-e2e.txt — S1 account lifecycle and E12 draft recovered |
| R2 | fail | pass | pass | evidence/final-5-e2e.txt — S1 learner restriction and S4 staff write denial |
| R3 | fail | fail | c2n-defect | evidence/final-5-e2e.txt — S2 keyboard activation of a focused title cell fails |
| R4 | fail | pass | c2n-defect | evidence/final-5-e2e.txt — S2 overview and S3 first run, paired home screenshots |
| R5 | fail | fail | c2n-defect | evidence/final-5-e2e.txt — S2 Enter failed on both profiles, E1–4, E6 and E8 exercised queue state |
| R6 | fail | pass | pass | evidence/final-5-e2e.txt — S3, E5, E7, E9, E12 wizard and recovery |
| R7 | fail | pass | pass | evidence/final-5-e2e.txt — S4 persisted keyboard moves, drag not separately verified |
| R8 | untested | pass | pass | evidence/final-5-e2e.txt — S4 note and E11 conflict warning, manual reload for resolution |
| R9 | fail | pass | pass | evidence/final-5-e2e.txt — S4 persisted booking, room change and 409 overlap, drag unverified |
| R10 | fail | pass | pass | evidence/final-5-e2e.txt — S4 inbox delivery and named history |
| R11 | pass | pass | pass | evidence/final-5-e2e.txt — S5 preferences and goal, tier editing not fully verified |
| R12 | fail | pass | pass | evidence/final-5-e2e.txt — S6 worksheet removal and route restoration |

## Performance

- JavaScript bundle, gzip: 997666 bytes
- CSS bundle, gzip: 29902 bytes
- Dataset: 100000 records; 4x CPU throttling on INTEL(R) XEON(R) PLATINUM 8573C
- Budgets met: 2/12
- [Raw measurements](evidence/perf-5.jsonl)

| ID | Kind | Result | Measurements | Budget |
| --- | --- | --- | --- | --- |
| P1 | load | fail | lcpP95Ms 3700, clsMax 0.004, tbtP95Ms 2081, usableP95Ms 3662 | lcpP95Ms ≤ 2500, clsMax ≤ 0.1, usableP95Ms ≤ 3000 |
| P2 | filter | fail | completeP50Ms 234.3, completeP95Ms 405.4, inpP95Ms 112, blockingP95Ms 131, maxFrameP95Ms 133.3, droppedPct 13.3, shiftAfterDoneMax 0, forcedLayoutP95Ms 74.6, layoutP95Ms 44.4, styleP95Ms 80.5 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 300 |
| P3 | sort | fail | completeP50Ms 243.4, completeP95Ms 366.3, inpP95Ms 48, blockingP95Ms 133, maxFrameP95Ms 216.7, droppedPct 25, shiftAfterDoneMax 0, forcedLayoutP95Ms 54, layoutP95Ms 43.7, styleP95Ms 53.6 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 300 |
| P4 | open | fail | completeP50Ms 178.2, completeP95Ms 205.9, inpP95Ms 256, blockingP95Ms 162, maxFrameP95Ms 199.9, droppedPct 40, shiftAfterDoneMax 0, forcedLayoutP95Ms 117.6, layoutP95Ms 19.8, styleP95Ms 141.4 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 150 |
| P5 | input | fail | completeP50Ms 24.4, completeP95Ms 89.8, inpP95Ms 128, blockingP95Ms 21, maxFrameP95Ms 33.4, droppedPct 0, shiftAfterDoneMax 0, forcedLayoutP95Ms 0, layoutP95Ms 17.7, styleP95Ms 54.3 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 50 |
| P6 | navigate | fail | completeP50Ms 373.5, completeP95Ms 596.1, inpP95Ms 120, blockingP95Ms 220, maxFrameP95Ms 316.6, droppedPct 33.3, shiftAfterDoneMax 0, forcedLayoutP95Ms 50.5, layoutP95Ms 27.1, styleP95Ms 69.3, probeDelayP95Ms 244.7, probeDelayMaxMs 303.9 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 150, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 1000, probeDelayP95Ms ≤ 100 |
| P7 | refresh | fail | completeP50Ms 312.2, completeP95Ms 477, inpP95Ms 176, blockingP95Ms 239, maxFrameP95Ms 333.3, droppedPct 30, shiftAfterDoneMax 0, forcedLayoutP95Ms 64.3, layoutP95Ms 49.7, styleP95Ms 61.9, probeDelayP95Ms 201, probeDelayMaxMs 315.1 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 100, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 1500, probeDelayP95Ms ≤ 50 |
| P8 | animation | fail | frameP95Ms 66.6, maxFrameP95Ms 283.3, droppedPct 13.8, layoutAnimations 0, paintAnimated backgroundColor,borderBottomColor,borderLeftColor,borderRightColor,borderTopColor,visibility, animated backgroundColor,borderBottomColor,borderLeftColor,borderRightColor,borderTopColor,opacity,transform,visibility, layoutsPerFrameP95 0.2 | frameP95Ms ≤ 20, maxFrameP95Ms ≤ 50, droppedPct ≤ 5, layoutAnimations ≤ 0 |
| P9 | scroll | fail | frameP50Ms 33.2, frameP95Ms 50.1, droppedPct 50.8 | frameP95Ms ≤ 20, droppedPct ≤ 5 |
| P10 | bulk | pass | completeP50Ms 54.4, completeP95Ms 141.1, inpP95Ms 168, blockingP95Ms 86, maxFrameP95Ms 150, droppedPct 16.7, shiftAfterDoneMax 0.047, forcedLayoutP95Ms 15.1, layoutP95Ms 11.6, styleP95Ms 36.4 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 300 |
| P11 | input | pass | completeP50Ms 22.2, completeP95Ms 38.1, inpP95Ms 56, blockingP95Ms 0, maxFrameP95Ms 33.4, droppedPct 0, shiftAfterDoneMax 0, forcedLayoutP95Ms 0, layoutP95Ms 14.4, styleP95Ms 4.3 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 50 |
| P12 | open | fail | completeP50Ms 150.2, completeP95Ms 182.9, inpP95Ms 224, blockingP95Ms 134, maxFrameP95Ms 183.4, droppedPct 20, shiftAfterDoneMax 0, forcedLayoutP95Ms 98.6, layoutP95Ms 14.5, styleP95Ms 183.5 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 150 |

## Visual design

- Product Owner visual review: pass
- Detector impeccable@4.13.16 ([raw findings](evidence/design-detector-5.json)):
  - source web/src: 0 finding(s)

## c2n recommendations

- **high:** c2-table row-activate promises Enter. Focus the second gridcell in S2 and press Enter. No drawer or row-activate event followed in Chromium. Add a checkbox-selection keyboard example and a regression test for focused cells. (evidence/first-e2e.txt)
- **medium:** Give c2-duration-input a value unit example contrasting bare entry in minutes with seconds storage. Bind 1800 for a 30 minute session. (web/src/routes/[...path]/+page.svelte)
- **high:** c2-rich-text-editor 1.0.41: render default controls on /notes on desktop and run axe. button[data-format=ordered] fails label-content-name-mismatch. Include the visible words in its accessible name and verify on both viewports. (review/views.jsonl)

## Proposed c2n components

- None. The repeated fields and button groups have different domain validation and actions. Existing form-field and fieldset composition is sufficient.

## Skill and MCP improvements

- **c2n-components skill (high)** — Excluded by docs mode. Include a goal versus actual example with label-field, target-field and bands-field, plus the required series child.
- **c2n MCP server (high)** — Excluded by docs mode. Rank c2-action-bar first for bulk row selection and state the selection source for each match.

## Agent workflow improvements

- Allocate isolated seed identities and room dates per project. S3 mobile initially saw desktop data and S4 hit a room collision.
- Check whether candidate selection components operate on DOM text ranges or record keys before freezing their requirements.

See [REPORT.md](REPORT.md) for reproduction steps, impact and verification methods. See [SCREENS.md](SCREENS.md) for a screenshot of every screen.
