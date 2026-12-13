# Permit routing studio — trial summary

- Trial: `permit-routing-v1-claude-docs-20261212213510-79be97`
- Complexity: medium
- Agent / model: claude / claude-opus-5-5
- Condition: docs; c2n 1.0.36
- Product Owner verdict: pending (self-review)
- First-attempt success: 10/11
- Final success (developer tests): 11/11
- Product Owner acceptance (blind tests, round —): 0/11
- Correction cycles: 0

## Product and scope

A city building department receives permit applications on paper and online and must route each one through the right review steps (intake, zoning, fire safety, public notice, decision). Process designers draw and publish the routing of every permit type as a diagram of steps and transitions and write the long-form review handbook that tells reviewers what to check at each step; reviewers register applications, work a queue grouped by step, and move each application along the transitions the published routing allows, reading the handbook section for the step beside it.

## Requirements

| ID | First attempt | Final | PO acceptance | Evidence |
| --- | --- | --- | --- | --- |
| R1 | pass | pass | pending | evidence/final-e2e.json |
| R2 | pass | pass | pending | evidence/final-e2e.json |
| R3 | pass | pass | pending | evidence/final-e2e.json |
| R4 | fail | pass | pending | evidence/final-e2e.json |
| R5 | pass | pass | pending | evidence/final-e2e.json |
| R6 | pass | pass | pending | evidence/final-e2e.json |
| R7 | pass | pass | pending | evidence/final-e2e.json |
| R8 | pass | pass | pending | evidence/final-e2e.json |
| R9 | pass | pass | pending | evidence/final-e2e.json |
| R10 | pass | pass | pending | evidence/final-e2e.json |
| R11 | pass | pass | pending | evidence/final-e2e.json |

## Performance

- JavaScript bundle, gzip: 2397935 bytes
- CSS bundle, gzip: 31559 bytes
- Dataset: 5000 records; 4x CPU throttling on Intel(R) Xeon(R) Processor @ 2.10GHz
- Budgets met: 2/8

| ID | Kind | Result | Measured (p95) | Budget |
| --- | --- | --- | --- | --- |
| P1 | load | pass | lcpP95Ms 904, clsMax 0, tbtP95Ms 905, usableP95Ms 1550 | lcpP95Ms ≤ 2500, clsMax ≤ 0.1, usableP95Ms ≤ 3000 |
| P2 | filter | fail | completeP50Ms 289.2, completeP95Ms 335.5, inpP95Ms 88, blockingP95Ms 74, maxFrameP95Ms 183.3, droppedPct 14.3, shiftAfterDoneMax 0, forcedLayoutP95Ms 42, layoutP95Ms 27.3, styleP95Ms 23 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 300 |
| P3 | open | fail | completeP50Ms 303.3, completeP95Ms 326.6, inpP95Ms 224, blockingP95Ms 125, maxFrameP95Ms 200, droppedPct 100, shiftAfterDoneMax 0, forcedLayoutP95Ms 91.4, layoutP95Ms 16.8, styleP95Ms 117.9 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 150 |
| P4 | input | pass | completeP50Ms 19.8, completeP95Ms 28.5, inpP95Ms 32, blockingP95Ms 0, maxFrameP95Ms 33.3, droppedPct 0, shiftAfterDoneMax 0, forcedLayoutP95Ms 0, layoutP95Ms 2.3, styleP95Ms 18 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 50 |
| P5 | drag | fail | completeP50Ms 104.8, completeP95Ms 194.2, inpP95Ms 0, blockingP95Ms 42, maxFrameP95Ms 116.6, droppedPct 50, shiftAfterDoneMax 0, forcedLayoutP95Ms 37.6, layoutP95Ms 4.6, styleP95Ms 102.1 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 50 |
| P6 | navigate | fail | completeP50Ms 1114.2, completeP95Ms 1283.9, inpP95Ms 72, blockingP95Ms 476, maxFrameP95Ms 416.6, droppedPct 30.4, shiftAfterDoneMax 0, forcedLayoutP95Ms 163.7, layoutP95Ms 107.8, styleP95Ms 118.8, probeDelayP95Ms 268.3, probeDelayMaxMs 421.6 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 150, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 1000, probeDelayP95Ms ≤ 100 |
| P7 | refresh | fail | completeP50Ms 215.6, completeP95Ms 321.3, inpP95Ms 120, blockingP95Ms 20, maxFrameP95Ms 83.4, droppedPct 21.4, shiftAfterDoneMax 0.011, forcedLayoutP95Ms 12.6, layoutP95Ms 23.9, styleP95Ms 57.5, probeDelayP95Ms 113.1, probeDelayMaxMs 117.3 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 100, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 1500, probeDelayP95Ms ≤ 50 |
| P8 | animation | fail | frameP95Ms 283.4, maxFrameP95Ms 283.4, droppedPct 25, layoutAnimations 0, paintAnimated color, animated color, layoutsPerFrameP95 1.3 | frameP95Ms ≤ 20, maxFrameP95Ms ≤ 50, droppedPct ≤ 5, layoutAnimations ≤ 0 |

## c2n recommendations

- **P1:** c2-area-chart: add a keyboard cursor over points (arrow keys, Home/End, Enter fires a point-activate event) and announce the focused point. Today it only has pointer hover and a hidden table. (src/views/insights.js (chart-kbd wrapper), e2e/s08-insights.spec.js)
- **P1:** c2-sheet (modal) makes a page-level c2-toast-region inert, so the Undo action of a toast raised from inside the sheet cannot be clicked. Either show toasts in the top layer above the modal, or document the inline toast region pattern for sheets and dialogs. (src/lib/ui.js toastRegion(), src/views/drawer.js (inline c2-toast-region), e2e/s07-drawer.spec.js)
- **P2:** c2-flow: dragging a step of a 40-step routing re-renders every node and edge on each pointer move (about 102 ms of style recalculation per move under 4x throttling, completeP95 194 ms against a 50 ms budget). Move only the dragged node and its edges, batched per animation frame. (evidence/perf-2.jsonl (P5), perf/permit-routing.perf.js)

## Proposed c2n components

- None. repeatedPatterns found no c2n composition repeated in three or more places (candidates: [] in first and final phases). The repeated idea (page header + breadcrumb + status badge on routing, handbook and settings) differs per screen enough that c2-page-header already covers it.

## Skill and MCP improvements

- **c2n-components skill (P1)** — Excluded by docs mode. Hypothesis to test: a skill section "pick by moment" that maps each experience moment to all candidate components with when-to-use rules (destructive-confirm: c2-popconfirm for one row action anchored to its button, c2-confirm-dialog for decisions that need a reason; frame: c2-app-shell + c2-side-nav for desktop navigation + c2-bottom-nav on phones) would have prevented the c2-popconfirm miss and the c2-side-nav rejection.
- **c2n MCP server (P2)** — Excluded by docs mode. Hypothesis to test: an MCP search tool that returns "related components" (siblings and composition partners declared in the manifest, e.g. c2-confirm-dialog -> c2-popconfirm, c2-app-shell -> c2-side-nav, c2-icon-button -> c2-tooltip) with every hit would surface c2-popconfirm whenever an agent searches for confirmation.

## Agent workflow improvements

- Before writing markup for a need, search custom-elements.json summaries for every word of the need and list all matches (for "confirm" that would have surfaced c2-popconfirm next to c2-confirm-dialog), then pick, instead of stopping at the first fit.
- When two components look like alternatives (c2-app-shell navigation vs c2-side-nav), read both sources and try composing them before rejecting one.
- Keep e2e helpers out of spec files from the start (importing a spec registers its tests twice); create helper modules on day one.

See [REPORT.md](REPORT.md) for reproduction steps, impact and verification methods.
