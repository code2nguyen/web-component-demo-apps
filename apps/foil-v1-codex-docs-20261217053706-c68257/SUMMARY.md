# Foil print holds — trial summary

- Trial: `foil-v1-codex-docs-20261217053706-c68257`
- Complexity: medium
- Agent / model: codex / gpt-6
- Condition: docs; c2n 1.0.40
- Status: rejected: Independent round 4 passed all eight requirements but rejected performance. Only initial load met every limit.
- Product Owner verdict: rejected (independent)
- First-attempt success: 4/8
- Final success (developer tests): 8/8
- Product Owner acceptance (blind tests, round 4): 8/8
- Correction cycles: 5

## Product and scope

Print teams need visual evidence and machine traces to release quarantined runs.

## Requirements

| ID | First attempt | Final | PO acceptance | Evidence |
| --- | --- | --- | --- | --- |
| R1 | pass | pass | pass | evidence/final-6-e2e.txt — S1, S3 at both widths |
| R2 | pass | pass | pass | evidence/final-6-e2e.txt — S1, S3, S4 at both widths |
| R3 | fail | pass | pass | evidence/final-6-e2e.txt — S2, S4, E1–E4, E6, E8 at both widths |
| R4 | pass | pass | pass | evidence/final-6-e2e.txt — S1, S2, S4, E4, E5, E7, E9 at both widths |
| R5 | fail | pass | pass | evidence/final-6-e2e.txt — S1, S5 at both widths |
| R6 | pass | pass | pass | evidence/final-6-e2e.txt — S1, S5 at both widths |
| R7 | fail | pass | pass | evidence/final-6-e2e.txt — S1, S6 at both widths |
| R8 | fail | pass | pass | evidence/final-6-e2e.txt — S7 at both widths |

## Performance

- JavaScript bundle, gzip: 679189 bytes
- CSS bundle, gzip: 29824 bytes
- Dataset: 5000 records; 4x CPU throttling on AMD EPYC 9V74 80-Core Processor
- Budgets met: 1/7
- [Raw measurements](evidence/perf-4.jsonl)

| ID | Kind | Result | Measurements | Budget |
| --- | --- | --- | --- | --- |
| P1 | load | pass | lcpP95Ms 980, clsMax 0.001, tbtP95Ms 519, usableP95Ms 953 | lcpP95Ms ≤ 2500, clsMax ≤ 0.1, usableP95Ms ≤ 3000 |
| P2 | filter | fail | completeP50Ms 291.2, completeP95Ms 436.4, inpP95Ms 208, blockingP95Ms 157, maxFrameP95Ms 250, droppedPct 44.4, shiftAfterDoneMax 0, forcedLayoutP95Ms 103, layoutP95Ms 32.7, styleP95Ms 105.3 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 300 |
| P3 | open | fail | completeP50Ms 107.7, completeP95Ms 140.6, inpP95Ms 160, blockingP95Ms 71, maxFrameP95Ms 133.4, droppedPct 16.7, shiftAfterDoneMax 0, forcedLayoutP95Ms 62.9, layoutP95Ms 10.4, styleP95Ms 118.6 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 150 |
| P4 | input | fail | completeP50Ms 33.7, completeP95Ms 56.1, inpP95Ms 72, blockingP95Ms 0, maxFrameP95Ms 33.3, droppedPct 0, shiftAfterDoneMax 0, forcedLayoutP95Ms 0, layoutP95Ms 6.8, styleP95Ms 1.5 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 50 |
| P5 | navigate | fail | completeP50Ms 159.6, completeP95Ms 381.1, inpP95Ms 216, blockingP95Ms 158, maxFrameP95Ms 200, droppedPct 11.1, shiftAfterDoneMax 0, forcedLayoutP95Ms 58.1, layoutP95Ms 27, styleP95Ms 128, probeDelayP95Ms 158, probeDelayMaxMs 328.6 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 150, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 1000, probeDelayP95Ms ≤ 100 |
| P6 | refresh | fail | completeP50Ms 182.5, completeP95Ms 290.7, inpP95Ms 56, blockingP95Ms 127, maxFrameP95Ms 183.3, droppedPct 7.7, shiftAfterDoneMax 0, forcedLayoutP95Ms 0, layoutP95Ms 2.6, styleP95Ms 12.8, probeDelayP95Ms 126.6, probeDelayMaxMs 188.7 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 100, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 1500, probeDelayP95Ms ≤ 50 |
| P7 | animation | fail | frameP95Ms 183.3, maxFrameP95Ms 283.3, droppedPct 7.5, layoutAnimations 0, paintAnimated backgroundColor, animated transform,opacity,backgroundColor, layoutsPerFrameP95 0.1 | frameP95Ms ≤ 20, maxFrameP95Ms ≤ 50, droppedPct ≤ 5, layoutAnimations ≤ 0 |

## Visual design

- Product Owner visual review: pass
- Detector impeccable@4.13.16 ([raw findings](evidence/design-detector-4.json)):
  - source web/src: 0 finding(s)

## c2n recommendations

- **P1:** Constrain c2-document-checklist preferred width to the available inline size. Mount a disabled two-document checklist inside a 300px column. The default width is 640px, pushing controls beyond the column. Default to min(100%, 640px) and wrap long labels. (web/src/style.css)
- **P1:** P3 and P7. Mount a c2-sheet with one c2-text-field and call show() from a c2-button on Chromium at 4× slowdown. The isolated opening costs 64.1 ms p95 forced layout against 50 ms, with 66.6 ms p95 animation frames against 20 ms. Batch focus and geometry reads and trace initial dialog style recalculation before animation. (evidence/sheet/results.jsonl)
- **P2:** Profile committing a filtered press in c2-tree-select above a ten-row c2-table. Even without network, 15 selections in the fixture reached 352 ms p95 input-to-paint versus 200 ms. Check selection and overlay-close style invalidation separately from table updates, retaining the already rendered rows where practical. (evidence/grid/results.jsonl)

## Proposed c2n components

- None. Shared field rows and actions have different validation and submit semantics. The existing fieldset and form components cover their common structure.

## Skill and MCP improvements

- **c2n-components skill (P2)** — Excluded by docs mode. Include a status-cell decision example showing c2-badge with tone and state text versus a live indicator with c2-status-light.
- **c2n MCP server (P2)** — Excluded by docs mode. Rank c2-side-nav for “primary routes at 375px” and return the side-nav-content slot, over mode, and a comparison with navigation-menu mobile-breakpoint.

## Agent workflow improvements

- Inspect command and slot defaults in declarations and render the longest title and evidence checklist in a phone-width column before composing the desktop page.

See [REPORT.md](REPORT.md) for reproduction steps, impact and verification methods. See [SCREENS.md](SCREENS.md) for a screenshot of every screen.
