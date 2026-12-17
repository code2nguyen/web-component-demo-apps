# Haul • Freight dispatch — trial summary

- Trial: `haul-v1-codex-docs-20261216033319-28ea30`
- Complexity: complex
- Agent / model: codex / gpt-6
- Condition: docs; c2n 1.0.36
- Product Owner verdict: rejected (independent)
- First-attempt success: 0/12 (12 untested)
- Final success (developer tests): 12/12
- Product Owner acceptance (blind tests, round 2): 12/12
- Correction cycles: 6

## Product and scope

Coordinate overdue freight pickups, shift coverage and shared capacity across a depot.

## Requirements

| ID | First attempt | Final | PO acceptance | Evidence |
| --- | --- | --- | --- | --- |
| R1 | untested | pass | pass | evidence/final-4-e2e.txt — S1 |
| R2 | untested | pass | pass | evidence/final-4-e2e.txt — S2, E1, E2, E3, E6, E8, E9, E10 |
| R3 | untested | pass | pass | evidence/final-4-e2e.txt — S3, E4, E5, E7, E11 |
| R4 | untested | pass | pass | evidence/final-4-e2e.txt — S4 |
| R5 | untested | pass | pass | evidence/final-4-e2e.txt — S5 |
| R6 | untested | pass | pass | evidence/final-4-e2e.txt — S6 |
| R7 | untested | pass | pass | evidence/final-4-e2e.txt — S7 |
| R8 | untested | pass | pass | evidence/final-4-e2e.txt — S8 |
| R9 | untested | pass | pass | evidence/final-4-e2e.txt — S9 |
| R10 | untested | pass | pass | evidence/final-4-e2e.txt — S10 |
| R11 | untested | pass | pass | evidence/final-4-e2e.txt — S11 |
| R12 | untested | pass | pass | evidence/final-4-e2e.txt — S12, E12 |

## Performance

- JavaScript bundle, gzip: 2928932 bytes
- CSS bundle, gzip: 1785 bytes
- Dataset: 100000 records; 4x CPU throttling on AMD EPYC 9V74 80-Core Processor
- Budgets met: 0/12
- [Raw measurements](evidence/perf-2.jsonl)

| ID | Kind | Result | Measurements | Budget |
| --- | --- | --- | --- | --- |
| P1 | load | fail | lcpP95Ms 6100, clsMax 0, tbtP95Ms 4379, usableP95Ms 5992 | lcpP95Ms ≤ 2500, clsMax ≤ 0.1, usableP95Ms ≤ 3000 |
| P2 | filter | fail | completeP50Ms 142.8, completeP95Ms 322.2, inpP95Ms 448, blockingP95Ms 324, maxFrameP95Ms 250, droppedPct 100, shiftAfterDoneMax 0, forcedLayoutP95Ms 65, layoutP95Ms 171.2, styleP95Ms 220.9 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 300 |
| P3 | sort | fail | completeP50Ms 107.3, completeP95Ms 298.3, inpP95Ms 352, blockingP95Ms 271, maxFrameP95Ms 283.4, droppedPct 50, shiftAfterDoneMax 0, forcedLayoutP95Ms 0, layoutP95Ms 235.7, styleP95Ms 120.1 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 300 |
| P4 | open | fail | completeP50Ms 440.1, completeP95Ms 1201.4, inpP95Ms 1352, blockingP95Ms 1186, maxFrameP95Ms 1283.3, droppedPct 100, shiftAfterDoneMax 0, forcedLayoutP95Ms 727.7, layoutP95Ms 148.7, styleP95Ms 660.5 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 150 |
| P5 | input | fail | completeP50Ms 82.3, completeP95Ms 616.2, inpP95Ms 728, blockingP95Ms 522, maxFrameP95Ms 149.9, droppedPct 16.7, shiftAfterDoneMax 0, forcedLayoutP95Ms 44.2, layoutP95Ms 187.5, styleP95Ms 276.5 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 50 |
| P6 | navigate | fail | completeP50Ms 718.6, completeP95Ms 1496.3, inpP95Ms 896, blockingP95Ms 1241, maxFrameP95Ms 866.6, droppedPct 60, shiftAfterDoneMax 0, forcedLayoutP95Ms 205.6, layoutP95Ms 136.7, styleP95Ms 210.6, probeDelayP95Ms 805.9, probeDelayMaxMs 882.8 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 150, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 1000, probeDelayP95Ms ≤ 100 |
| P7 | refresh | fail | completeP50Ms 350.5, completeP95Ms 483.9, inpP95Ms 840, blockingP95Ms 390, maxFrameP95Ms 533.3, droppedPct 50, shiftAfterDoneMax 0, forcedLayoutP95Ms 0, layoutP95Ms 392.2, styleP95Ms 435.2, probeDelayP95Ms 609.8, probeDelayMaxMs 609.8 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 100, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 1500, probeDelayP95Ms ≤ 50 |
| P8 | animation | fail | frameP95Ms 100.1, maxFrameP95Ms 1166.5, droppedPct 13, layoutAnimations 0, animated transform,opacity, layoutsPerFrameP95 0.1 | frameP95Ms ≤ 20, maxFrameP95Ms ≤ 50, droppedPct ≤ 5, layoutAnimations ≤ 0 |
| P9 | scroll | fail | frameP50Ms 66.7, frameP95Ms 166.6, droppedPct 92.6 | frameP95Ms ≤ 20, droppedPct ≤ 5 |
| P10 | bulk | fail | completeP50Ms 211, completeP95Ms 441.2, inpP95Ms 672, blockingP95Ms 545, maxFrameP95Ms 300, droppedPct 100, shiftAfterDoneMax 0, forcedLayoutP95Ms 51.4, layoutP95Ms 121.5, styleP95Ms 208.3 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 300 |
| P11 | input | fail | completeP50Ms 40.9, completeP95Ms 100.1, inpP95Ms 136, blockingP95Ms 18, maxFrameP95Ms 99.9, droppedPct 16.7, shiftAfterDoneMax 0, forcedLayoutP95Ms 0, layoutP95Ms 5.5, styleP95Ms 0.9 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 50 |
| P12 | open | fail | completeP50Ms 192.3, completeP95Ms 236, inpP95Ms 296, blockingP95Ms 214, maxFrameP95Ms 233.3, droppedPct 25, shiftAfterDoneMax 0, forcedLayoutP95Ms 160.4, layoutP95Ms 78.1, styleP95Ms 169.3 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 150 |

## c2n recommendations

- **P1:** Add registering import paths to the element manifest for split exports. Verify shortcut-sheet, image-uploader and aging-table with customElements.get in isolated documents. (web/src/routes/extras.js)

## Proposed c2n components

- None. Repeated groups are pairs of action buttons with unrelated commands. Existing c2-button and c2-button-group cover these cases. No additional combined control is justified.

## Skill and MCP improvements

- **c2n-components skill (P1)** — Excluded by docs mode. Show c2-json-field with a scope inside c2-json-form alongside a code editor for raw JSON. Distinguish schema layout and JSON syntax validation.
- **c2n MCP server (P1)** — Excluded by docs mode. Return the exact registering import for each tag and list related entries separately. Rank c2-todo-list above checkbox groups for checkable dispatch duties.

## Agent workflow improvements

- Inspect every package export declaration header alongside the manifest before choosing an import. Verify registration of each nested entry on a clean page.
- Require paired up and down functions in a Knex migration checklist. Preserve server stdout on failed webServer startup.

See [REPORT.md](REPORT.md) for reproduction steps, impact and verification methods.
