# Seedbank engineering report

## Product and architecture

One volunteer manages packet stock at one garden kiosk. Vite bundles JavaScript, c2n web components and Lucide icons. The inventory starts with 48 varieties and grows by about four per month. Pure stock rules validate each change before the browser writes the new array to localStorage. A filtered list drives both rows and totals. A native modal contains c2n controls. This scale permits recalculating the complete view without a server or database. Concurrent writers, shared devices and remote recovery are outside the case.

## Verification

Run the [README commands](README.md) inside this directory. The trial runner executed `npm run build` and `npm test --if-present` for each phase. Both [first](evidence/first-build.txt) and [final](evidence/final-build.txt) builds succeeded. Node 24 rejected an extensionless unit test import in the [first test](evidence/first-test.txt). Running `node browser.js` separately on the unchanged bundle produced the [first browser evidence](evidence/first-browser.txt) before checkpointing. The [final suite](evidence/final-test.txt) passed after one correction cycle.

| Requirement | First | Final | Chromium evidence |
|---|---|---|---|
| R1 | Pass | Pass | S1 checks 48 distinct varieties, categories and stock bands |
| R2 | Pass | Pass | S3 combines mixed-case search and two filters, clears empty state |
| R3 | Pass | Pass | S2 rejects invalid names and quantities, registers trimmed Herbs entry |
| R4 | Pass | Pass | S4 rejects invalid movements and crosses both stock boundaries |
| R5 | Pass | Pass | S1, S3 and S4 compare all three totals after filtering and edits |
| R6 | Fail | Pass | S5 reloads one Herbs entry with three packets after withdrawal |

Desktop scenarios used 1280×720. The 375×812 keyboard journey checks focus outlines and page width at tab stops, including dialog controls. This is targeted accessibility coverage. Screen readers and other browser engines remain untested.

## Production performance

[Raw samples](evidence/performance.txt) come from `npm run measure` on local Vite preview, Chromium 156.0.8078.79 headless, Linux AMD EPYC 9V74 with five virtual CPUs. Each of 25 fresh browser contexts loaded 48 rows. Navigation start through two animation frames after load yielded 216.5 ms p95 against 2,000 ms. Dispatching a synthetic tomato search through two frames with three matching rows yielded 33.5 ms p95 against 200 ms. Each p95 is the 24th sorted observation. These are local render estimates and exclude physical input latency. The trial measure command summed gzipped production assets at 41,277 JS bytes and 30,836 CSS bytes.

## Library experience and recommendation

Codex GPT-6 used docs mode with @c2n/components 1.0.36. The package README explained per-component registration and theme imports. The package custom-elements.json manifest resolved an initial search for c2-input to c2-text-field with value, input and prefix-icon. It also exposed the c2-button button part and the c2-select string array value with c2-list-item children. The app supplies stock validation, filtered totals and row rendering. No missing control prevented delivery. The c2n authoring skill and MCP were excluded. Token counts and exact model revision are unavailable. The runner records wall timestamps without an active-work duration.

**P2 • Document keyboard selection with a preselected option.** In the first browser script, focus the category selector with Vegetables selected, press Enter, ArrowDown and Enter, then save. S5 observed Vegetables where the test expected Herbs. The first run alone cannot distinguish opening timing from highlight behavior. The final script waits for open and presses Home before ArrowDown and Enter. Document the initial highlight and add this keyboard journey to the component examples. Verify that focus and selected value agree after reopening and choosing Herbs. The benchmark alone did not establish the cause.

**Upstream follow-up.** [web-components PR #620](https://github.com/code2nguyen/web-components/pull/620) reproduced a timing bug in `c2-select`. An arrow key pressed after the popover opened but before the browser delivered the `toggle` event could reach the trigger and leave the original option selected. The proposed fix handles that key as navigation. Regression tests cover both arrow directions, skipping disabled options, and keeping focus and the tab stop together. The benchmark results above remain for version 1.0.36 with the test workaround.

## Workflow

The frozen journeys identified exact state transitions and made the incorrect category observable. Future runs should use explicit Node ESM extensions, run browser and unit checks independently so both produce logs on failure, and anchor keyboard tests to a known option. The correction also removed an extra reload before the mobile search and fixed singular variety labeling.

## Product Owner review

The independent Product Owner accepted R1–R6 after reviewing the frozen case, implementation, unit checks, S1–S5, production build and 25 performance samples. S5 confirmed keyboard operation, visible focus, page width and persistence. No open rejection remains.
