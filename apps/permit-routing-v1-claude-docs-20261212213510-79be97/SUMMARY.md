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
| R1 | pass | pass | pending | evidence/final-3-e2e.json |
| R2 | pass | pass | pending | evidence/final-3-e2e.json |
| R3 | pass | pass | pending | evidence/final-3-e2e.json |
| R4 | fail | pass | pending | evidence/final-3-e2e.json |
| R5 | pass | pass | pending | evidence/final-3-e2e.json |
| R6 | pass | pass | pending | evidence/final-3-e2e.json |
| R7 | pass | pass | pending | evidence/final-3-e2e.json |
| R8 | pass | pass | pending | evidence/final-3-e2e.json |
| R9 | pass | pass | pending | evidence/final-3-e2e.json |
| R10 | pass | pass | pending | evidence/final-3-e2e.json |
| R11 | pass | pass | pending | evidence/final-3-e2e.json |

## Performance

- JavaScript bundle, gzip: 2397935 bytes
- CSS bundle, gzip: 31559 bytes
- Dataset: 5000 records; 4x CPU throttling on Intel(R) Xeon(R) Processor @ 2.10GHz
- Budgets met: 2/8

| ID | Kind | Result | Measured (p95) | Budget |
| --- | --- | --- | --- | --- |
| P1 | load | pass | lcpP95Ms 900, clsMax 0, tbtP95Ms 954, usableP95Ms 1647 | lcpP95Ms ≤ 2500, clsMax ≤ 0.1, usableP95Ms ≤ 3000 |
| P2 | filter | fail | completeP50Ms 272, completeP95Ms 317.6, inpP95Ms 88, blockingP95Ms 65, maxFrameP95Ms 166.7, droppedPct 30, shiftAfterDoneMax 0, forcedLayoutP95Ms 42.8, layoutP95Ms 26.1, styleP95Ms 24.1 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 300 |
| P3 | open | fail | completeP50Ms 300.8, completeP95Ms 366.1, inpP95Ms 248, blockingP95Ms 178, maxFrameP95Ms 216.7, droppedPct 80, shiftAfterDoneMax 0, forcedLayoutP95Ms 94.9, layoutP95Ms 15.4, styleP95Ms 128 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 150 |
| P4 | input | pass | completeP50Ms 20.1, completeP95Ms 23.6, inpP95Ms 48, blockingP95Ms 0, maxFrameP95Ms 16.8, droppedPct 0, shiftAfterDoneMax 0, forcedLayoutP95Ms 0, layoutP95Ms 2.1, styleP95Ms 16.2 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 50 |
| P5 | drag | fail | completeP50Ms 112.3, completeP95Ms 214.1, inpP95Ms 0, blockingP95Ms 38, maxFrameP95Ms 116.7, droppedPct 50, shiftAfterDoneMax 0, forcedLayoutP95Ms 80, layoutP95Ms 5, styleP95Ms 116.6 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 50 |
| P6 | navigate | fail | completeP50Ms 980, completeP95Ms 1118.8, inpP95Ms 56, blockingP95Ms 396, maxFrameP95Ms 366.7, droppedPct 33.3, shiftAfterDoneMax 0, forcedLayoutP95Ms 145.9, layoutP95Ms 82.5, styleP95Ms 112.1, probeDelayP95Ms 289.1, probeDelayMaxMs 492.6 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 150, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 1000, probeDelayP95Ms ≤ 100 |
| P7 | refresh | fail | completeP50Ms 272.9, completeP95Ms 300.6, inpP95Ms 144, blockingP95Ms 20, maxFrameP95Ms 100, droppedPct 14.3, shiftAfterDoneMax 0.011, forcedLayoutP95Ms 14, layoutP95Ms 22.2, styleP95Ms 55, probeDelayP95Ms 97.6, probeDelayMaxMs 118.7 | inpP95Ms ≤ 200, maxFrameP95Ms ≤ 100, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 1500, probeDelayP95Ms ≤ 50 |
| P8 | animation | fail | frameP95Ms 166.6, maxFrameP95Ms 233.3, droppedPct 31, layoutAnimations 0, paintAnimated color, animated color, layoutsPerFrameP95 0.7 | frameP95Ms ≤ 20, maxFrameP95Ms ≤ 50, droppedPct ≤ 5, layoutAnimations ≤ 0 |

## c2n recommendations

- **P1:** c2-area-chart: add a keyboard cursor over points (arrow keys, Home/End, Enter fires a point-activate event) and announce the focused point. Today it only has pointer hover and a hidden table. (src/views/insights.js (chart-kbd wrapper), e2e/s08-insights.spec.js)
- **P1:** c2-sheet (modal) makes a page-level c2-toast-region inert, so the Undo action of a toast raised from inside the sheet cannot be clicked. Either show toasts in the top layer above the modal, or document the inline toast region pattern for sheets and dialogs. (src/lib/ui.js toastRegion(), src/views/drawer.js (inline c2-toast-region), e2e/s07-drawer.spec.js)
- **P2:** c2-flow: dragging a step of a 40-step routing re-renders every node and edge on each pointer move (about 117 ms of style recalculation per move under 4x throttling, completeP95 214 ms against a 50 ms budget). Move only the dragged node and its edges, batched per animation frame. (evidence/perf-3.jsonl (P5), perf/permit-routing.perf.js)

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
