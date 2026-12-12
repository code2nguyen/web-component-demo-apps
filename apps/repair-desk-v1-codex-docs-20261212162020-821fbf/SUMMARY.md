# Repair Desk — trial summary

- Trial: `repair-desk-v1-codex-docs-20261212162020-821fbf`
- Complexity: medium
- Agent / model: codex / gpt-6
- Condition: docs; c2n 1.0.36
- Product Owner verdict: accepted (independent)
- First-attempt success: 0/8
- Final success (developer tests): 8/8
- Product Owner acceptance (blind tests, round 4): 8/8
- Correction cycles: 6

## Product and scope

Mechanics need to find booked repairs, update estimates and send finished bikes to a lead for pickup clearance from a phone or the shop desk.

## Requirements

| ID | First attempt | Final | PO acceptance | Evidence |
| --- | --- | --- | --- | --- |
| R1 | untested | pass | pass | evidence/final-4-e2e.json — S2, E1, E2, E8, E9 on desktop and mobile-375 |
| R2 | untested | pass | pass | evidence/final-4-e2e.json — S3, E4, E8 on desktop and mobile-375 |
| R3 | untested | pass | pass | evidence/final-4-e2e.json — S4, E4, E5, E7, E9 on desktop and mobile-375 |
| R4 | untested | pass | pass | evidence/final-4-e2e.json — S5, E7 on desktop and mobile-375 |
| R5 | untested | pass | pass | evidence/final-4-e2e.json — S6, E3, E4, E6 on desktop and mobile-375 |
| R6 | untested | pass | pass | evidence/final-4-e2e.json — S1, S3, S7, E3 on desktop and mobile-375 |
| R7 | untested | pass | pass | evidence/final-4-e2e.json — S1 on desktop and mobile-375 |
| R8 | untested | pass | pass | evidence/final-4-e2e.json — S4, S7 on desktop and mobile-375 |

## Performance

- JavaScript bundle, gzip: 155783 bytes
- CSS bundle, gzip: 30061 bytes
- Dataset: 5000 records; 4x CPU throttling on AMD EPYC 9V45 96-Core Processor
- Budgets met: 7/7

| ID | Kind | Result | Measured (p95) | Budget |
| --- | --- | --- | --- | --- |
| P1 | load | pass | lcpP95Ms 184, clsMax 0, tbtP95Ms 0, usableP95Ms 199 | lcpP95Ms ≤ 2500, clsMax ≤ 0.1, usableP95Ms ≤ 3000 |
| P2 | filter | pass | completeP50Ms 39.6, completeP95Ms 59.7, inpP95Ms 32, blockingP95Ms 0, maxFrameP95Ms 16.8, droppedPct 0, shiftAfterDoneMax 0, forcedLayoutP95Ms 0, layoutP95Ms 7.1, styleP95Ms 19.8 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 300 |
| P3 | open | pass | completeP50Ms 31.6, completeP95Ms 52.5, inpP95Ms 56, blockingP95Ms 0, maxFrameP95Ms 33.3, droppedPct 0, shiftAfterDoneMax 0, forcedLayoutP95Ms 33.3, layoutP95Ms 2.3, styleP95Ms 37.6 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 150 |
| P4 | input | pass | completeP50Ms 8.9, completeP95Ms 18.3, inpP95Ms 32, blockingP95Ms 0, maxFrameP95Ms 16.8, droppedPct 0, shiftAfterDoneMax 0, forcedLayoutP95Ms 0, layoutP95Ms 1.8, styleP95Ms 0.7 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 50 |
| P5 | navigate | pass | completeP50Ms 45.7, completeP95Ms 56.8, inpP95Ms 40, blockingP95Ms 0, maxFrameP95Ms 16.8, droppedPct 0, shiftAfterDoneMax 0, forcedLayoutP95Ms 0, layoutP95Ms 6.2, styleP95Ms 11.9, probeDelayP95Ms 20.5, probeDelayMaxMs 28.4 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 150, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 1000, probeDelayP95Ms ≤ 100 |
| P6 | refresh | pass | completeP50Ms 33.3, completeP95Ms 35.1, inpP95Ms 24, blockingP95Ms 0, maxFrameP95Ms 16.8, droppedPct 0, shiftAfterDoneMax 0, forcedLayoutP95Ms 0, layoutP95Ms 2.1, styleP95Ms 3.5, probeDelayP95Ms 11.1, probeDelayMaxMs 16.6 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 100, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 1500, probeDelayP95Ms ≤ 50 |
| P7 | animation | pass | frameP95Ms 16.8, maxFrameP95Ms 16.8, droppedPct 0, layoutAnimations 0, animated transform, layoutsPerFrameP95 0 | frameP95Ms ≤ 20, maxFrameP95Ms ≤ 50, droppedPct ≤ 5, layoutAnimations ≤ 0 |

## c2n recommendations

- **P1:** Expose accessible options for autocomplete suggestions in modal dialogs. (Independent S4 and evidence/round-1-ux.md. Search M102 inside a ticket, inspect the accessibility tree and verify that the highlighted suggestion has an option role.)
- **P1:** Provide an official Svelte button wrapper with typed click and form submission, forwarding the inner button keyboard behavior without duplicate handlers. (Run npm test and inspect evidence/final-test.txt. Svelte treats c2-button as an unlabelled noninteractive host despite its shadow button. Compare S1 and S3 keyboard results.)

## Proposed c2n components

- None. No repeated complex composition warranted a new control. Individual ticket and navigation actions use the same c2-button API and require no extra coordination.

## Skill and MCP improvements

- **c2n-components skill (P1)** — Excluded by docs mode. Add an intent-first selection step to the shared c2n-components skill. Before choosing a generic input or custom composition, check the installed catalog for a dedicated control. Show password → c2-password-field, search → c2-search-field, date → c2-date-input and paging → c2-pagination. Require a demonstrated limitation for a fallback.
- **c2n MCP server (P1)** — Excluded by docs mode. Rank dedicated components before generic matches in c2n MCP discovery for natural-language tasks. Return the matching tag, import, relevant events and limitations from the pinned package. Explain when a generic alternative preserves behavior the specialized control cannot.

## Agent workflow improvements

- Use the starter to check secret initialization, socket length and Playwright graceful shutdown before benchmarking. Isolate mutable fixtures between projects.
- Map tasks to specialized components in the pinned catalog before implementation and verify selection during independent acceptance.

See [REPORT.md](REPORT.md) for reproduction steps, impact and verification methods.
