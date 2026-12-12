# Folio · Exhibition planner — trial summary

- Trial: `folio-v1-codex-docs-20261212195644-017ef2`
- Complexity: complex
- Agent / model: codex / gpt-6
- Condition: docs; c2n 1.0.36
- Product Owner verdict: accepted (independent)
- First-attempt success: 0/13 (13 untested)
- Final success (developer tests): 13/13
- Product Owner acceptance (blind tests, round 2): 13/13
- Correction cycles: 7

## Product and scope

Museum teams need to find objects across a large multilingual collection, assemble a room sequence and approve exhibitions together.

## Requirements

| ID | First attempt | Final | PO acceptance | Evidence |
| --- | --- | --- | --- | --- |
| R1 | untested | pass | pass | evidence/final-6-e2e.txt — S1 |
| R2 | untested | pass | pass | evidence/final-6-e2e.txt — S2 |
| R3 | untested | pass | pass | evidence/final-6-e2e.txt — S3 |
| R4 | untested | pass | pass | evidence/final-6-e2e.txt — S4, E1, E2, E9 |
| R5 | untested | pass | pass | evidence/final-6-e2e.txt — S5, E8, E10 |
| R6 | untested | pass | pass | evidence/final-6-e2e.txt — S6, E5, E7, E12 |
| R7 | untested | pass | pass | evidence/final-6-e2e.txt — S7 |
| R8 | untested | pass | pass | evidence/final-6-e2e.txt — S8 |
| R9 | untested | pass | pass | evidence/final-6-e2e.txt — S9, E3 |
| R10 | untested | pass | pass | evidence/final-6-e2e.txt — S10 |
| R11 | untested | pass | pass | evidence/final-6-e2e.txt — S11, E6 |
| R12 | untested | pass | pass | evidence/final-6-e2e.txt — S12, E4, E11 |
| R13 | untested | pass | pass | evidence/final-6-e2e.txt — S13 |

## Performance

- JavaScript bundle, gzip: 160198 bytes
- CSS bundle, gzip: 2843 bytes
- Dataset: 100000 records; 4x CPU throttling on AMD EPYC 9V45 96-Core Processor
- Budgets met: 12/12
- [Raw measurements](evidence/perf-6.jsonl)

| ID | Kind | Result | Measurements | Budget |
| --- | --- | --- | --- | --- |
| P1 | load | pass | lcpP95Ms 320, clsMax 0.028, tbtP95Ms 46, usableP95Ms 342 | lcpP95Ms ≤ 2500, clsMax ≤ 0.1, usableP95Ms ≤ 3000 |
| P2 | filter | pass | completeP50Ms 77.1, completeP95Ms 95.2, inpP95Ms 64, blockingP95Ms 0, maxFrameP95Ms 50.1, droppedPct 11.1, shiftAfterDoneMax 0, forcedLayoutP95Ms 0, layoutP95Ms 8.2, styleP95Ms 26.6 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 300 |
| P3 | sort | pass | completeP50Ms 107.1, completeP95Ms 156.9, inpP95Ms 80, blockingP95Ms 11, maxFrameP95Ms 66.7, droppedPct 20, shiftAfterDoneMax 0, forcedLayoutP95Ms 0, layoutP95Ms 15.4, styleP95Ms 39.5 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 300 |
| P4 | open | pass | completeP50Ms 34.3, completeP95Ms 44, inpP95Ms 56, blockingP95Ms 0, maxFrameP95Ms 33.4, droppedPct 0, shiftAfterDoneMax 0, forcedLayoutP95Ms 0, layoutP95Ms 4.8, styleP95Ms 34.1 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 150 |
| P5 | input | pass | completeP50Ms 7.6, completeP95Ms 17.3, inpP95Ms 16, blockingP95Ms 0, maxFrameP95Ms 16.8, droppedPct 0, shiftAfterDoneMax 0, forcedLayoutP95Ms 0, layoutP95Ms 1.7, styleP95Ms 0.7 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 50 |
| P6 | navigate | pass | completeP50Ms 26.8, completeP95Ms 45.2, inpP95Ms 56, blockingP95Ms 0, maxFrameP95Ms 33.4, droppedPct 0, shiftAfterDoneMax 0, forcedLayoutP95Ms 5.1, layoutP95Ms 4.6, styleP95Ms 23.3, probeDelayP95Ms 63.7, probeDelayMaxMs 63.7 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 150, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 1000, probeDelayP95Ms ≤ 100 |
| P7 | refresh | pass | completeP50Ms 32.4, completeP95Ms 34.8, inpP95Ms 16, blockingP95Ms 0, maxFrameP95Ms 33.3, droppedPct 0, shiftAfterDoneMax 0, forcedLayoutP95Ms 0, layoutP95Ms 2.7, styleP95Ms 2.2, probeDelayP95Ms 11, probeDelayMaxMs 18.8 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 100, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 1500, probeDelayP95Ms ≤ 50 |
| P8 | animation | pass | frameP95Ms 16.8, maxFrameP95Ms 33.4, droppedPct 1.7, layoutAnimations 0, animated transform,opacity, layoutsPerFrameP95 0.1 | frameP95Ms ≤ 20, maxFrameP95Ms ≤ 50, droppedPct ≤ 5, layoutAnimations ≤ 0 |
| P9 | scroll | pass | frameP50Ms 16.7, frameP95Ms 16.7, droppedPct 0 | frameP95Ms ≤ 20, droppedPct ≤ 5 |
| P10 | bulk | pass | completeP50Ms 23.8, completeP95Ms 31.3, inpP95Ms 40, blockingP95Ms 0, maxFrameP95Ms 33.3, droppedPct 0, shiftAfterDoneMax 0.027, forcedLayoutP95Ms 0, layoutP95Ms 11.1, styleP95Ms 39.6 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 300 |
| P11 | open | pass | completeP50Ms 31.3, completeP95Ms 39.6, inpP95Ms 48, blockingP95Ms 0, maxFrameP95Ms 33.2, droppedPct 0, shiftAfterDoneMax 0, forcedLayoutP95Ms 0, layoutP95Ms 3.7, styleP95Ms 26.6 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 150 |
| P12 | input | pass | completeP50Ms 11.6, completeP95Ms 18.2, inpP95Ms 32, blockingP95Ms 0, maxFrameP95Ms 16.8, droppedPct 0, shiftAfterDoneMax 0, forcedLayoutP95Ms 0, layoutP95Ms 1.9, styleP95Ms 2.9 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 50 |

## c2n recommendations

- **high:** Document dynamic c2-select trigger naming and test visible labels against accessible names in both empty and selected states. (evidence/lender-audit.json)

## Proposed c2n components

- None. Two-button wrappers in the header, wizard and provenance pager implement different focus and state transitions. Only flex layout repeats.

## Skill and MCP improvements

- **c2n-components skill (high)** — Excluded by docs mode. Add a Svelte Playwright recipe using the native button role and accessible name inside the host. Include a task-first lookup for pagination and Undo before implementing button groups.
- **c2n MCP server (medium)** — Excluded by docs mode. For a searchable lender picker query, rank c2-select and return its cancelable search-change detail and accessible trigger naming example together. Include c2-pagination for a last-page jump and c2-toast with its action slot for undoable changes.

## Agent workflow improvements

- Run the accessible sign-in selector against a single workflow first. Start a fresh adapter server after every build to prevent stale asset references.

See [REPORT.md](REPORT.md) for reproduction steps, impact and verification methods.
