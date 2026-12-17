# Foil print holds

The medium docs trial pairs SvelteKit 3 with PostgreSQL 17 in Docker Compose. The app runs on loopback. A disposable cluster uses port 55472. The press log and bundled label simulate local equipment. No integration leaves the machine.

## Implementation and evidence

SvelteKit resolves each named path and URL filters, and serves JSON under /api. Knex runs migrations and transactionally locks decisions. pg connects to PostgreSQL. bcryptjs checks password hashes and jose signs revocable eight-hour session IDs. SvelteKit hooks set headers. The API accepts JSON, checks origin on browser writes and uses rate-limiter-flexible, Zod and Pino for sign-in limits, validation and structured errors. Faker supplies repeatable variation in a domain-specific seed. Lit renders grid cells. ECharts powers the bubble chart.

The first check recorded 29/40 browser checks passing. See evidence/first-e2e.txt, first-attempt.json and COMPONENTS.md. The docs-only review used the package README, custom-elements.json and public declarations. I initially selected a status light, a searchable tree selector and a horizontal menu. The reveal added badge labels and a branch tree in the side drawer. The horizontal menu does not collapse automatically without a breakpoint. I also initially assumed the shell supported a hidden desktop mode. The declaration specifies over, rail or side.

Run commands are in README.md. Playwright exercises all seven scenarios, nine edge cases and four smoke checks per width. The accessibility check excludes SvelteKit's intentionally hidden live announcer from visual clipping detection. Tests use actual UI sign-in and direct API assertions. Svelte's static accessibility warnings for custom button tags and labels do not inspect their inner controls. Browser role locators and axe provide runtime evidence. Some checks are narrower than the scenarios. For example, the automated lifecycle uses the keyboard-accessible box action for region creation. Independent review checks the product separately.

## Design

The registration mark, dark teal primary, charcoal ink, pale paper, 6px corners, compact 48px grid and status tones follow DESIGN.md. Root theme variables set color, type size and radius. Arial and tabular digits inherit from the page where the components allow it. Component width and clamp properties are centralized in web/src/style.css. The graph uses a single series. The mobile grid scrolls horizontally. See SCREENS.md for the two viewports. The source detector cannot assess shadow layout, touch targets or contrast in every rendered state.

## c2n defects found

P1 recommendation for c2-document-checklist sizing. Render two uploaded requirements in a 300px grid track. The default 640px preferred width exceeds the track. Use a responsive preferred width capped at the available inline size and wrap long document names. The app sets the documented width token to 100%. The disabled checklist also presents inactive upload controls for evidence that is already available. A read-only presentation would separate evidence inspection from upload.

## Workflow

Inspect responsive defaults before selecting navigation and test the longest proof title at phone width. Use role locators scoped to the right grid, since the bubble chart exposes a second table. For the performance harness, use a rendered-range signal for the grid and the visible custom element host for the title field. A compound selector through a shadow boundary cannot match with querySelectorAll. Vite preview uses its CLI option for transient processes because terminated test servers can leave zombie PID locks. Strict port selection remains enabled.

## Recorded measurements

evidence/final-6-e2e.txt records both browser projects. The final implementation uses 48 catalog components across 14 families. Impeccable reported 0 source findings. Gzipped client assets total 679189 bytes of JS and 29824 bytes of CSS.

AMD EPYC 9V74 80-Core Processor, Chromium 156 at 4× CPU slowdown, 5,000 holds. The runner scores desktop. The raw sample summaries for both widths are in evidence/perf-4.jsonl. Times are p95 completion in ms, usable time for load, and frame duration for motion. Smaller is better.

| ID | Interaction | Result | p95 ms | Details |
|---|---|---|---:|---|
| P1 | load | Pass | 953 | Within limits |
| P2 | filter | Miss | 436.4 | inpP95Ms 208 > 200, maxFrameP95Ms 250 > 200, forcedLayoutP95Ms 103 > 50, completeP95Ms 436.4 > 300 |
| P3 | open | Miss | 140.6 | forcedLayoutP95Ms 62.9 > 50 |
| P4 | input | Miss | 56.1 | completeP95Ms 56.1 > 50 |
| P5 | navigate | Miss | 381.1 | inpP95Ms 216 > 200, maxFrameP95Ms 200 > 150, forcedLayoutP95Ms 58.1 > 50, probeDelayP95Ms 158 > 100 |
| P6 | refresh | Miss | 290.7 | maxFrameP95Ms 183.3 > 100, probeDelayP95Ms 126.6 > 50 |
| P7 | animation | Miss | 183.3 | frameP95Ms 183.3 > 20, maxFrameP95Ms 283.3 > 50, droppedPct 7.5 > 5 |

## Product Owner review

[Round 1](review/rounds/round-1.json) was rejected. The independent clean install passed the seven business scenarios. A missing favicon caused console assertions in the edge journeys to fail. The reviewer also identified missing accent folding, the press selector's mismatched accessible name, faint checklist text, limited color on supporting screens and performance misses.

The correction adds a local icon, PostgreSQL unaccent matching with literal substring search, always-visible copy buttons, the selected press in the accessible name and a full-opacity checklist using its published token. The settings preview follows the chart switch. The inbox summarizes outcomes in state colors. The sign-in uses the product label and the profile uses press registration colors with a session indicator. The mobile grid explains sideways scrolling. The new smoke journey checks accent matching, axe rules on the two affected controls, pointer activation and console errors. The last grid is retained during a visit to Account, refreshed on return and cleared at a change of identity. The branch tree is created on demand and the chart uses its lazy rendering option.

### Isolating c2-sheet opening cost

[Minimal fixture](evidence/sheet/README.md) and [raw results](evidence/sheet/results.jsonl). Use the base theme and a single title field in a right-side sheet. Trigger show() from a button at 4× CPU slowdown. Across 15 opens, forced layout reached 64.1 ms at p95 against the 50 ms limit. Five animations had 66.6 ms p95 frames against 20 ms. This reproduces a cost outside the SvelteKit application. The full form drops more frames. Profile the initial dialog style calculation, batch geometry reads and focus changes, and retest the first rendered frame.

### Grid interaction diagnosis

The [grid fixture](evidence/grid/README.md) runs only the c2n components, their base theme, Lit cell renderers and in-memory events. [Results](evidence/grid/results.jsonl) show a filtered c2-tree-select committing to ten c2-table rows at 300.7 ms p95, with 352 ms p95 input-to-paint. The full route additionally queries PostgreSQL and updates the chart. Profile overlay closing, row invalidation and rendering separately. The fixture toggled queue visibility in 71.7 ms with 48.2 ms probe delay. The full navigation still costs more. A bare refresh that updates only a timestamp sometimes missed the probe budget too, at 56.4 ms. This indicates sensitivity to browser and harness overhead. It does not isolate a defect to any one component.

[Round 2](review/rounds/round-2.json) passed all functional, accessibility and design checks. Performance alone failed. In round 3 the grid uses its built-in numeric formatter, truncation for long titles, deferred form creation, chart rendering when visible and a delayed progress hint on fast refreshes. The two intermediate checks had a request callback outlive the rapid press-change journey and a timeout waiting for all routes to detach. A disposable session cookie in the former log has been redacted. E2 now waits for all three out-of-order deliveries and verifies the unfiltered record count. The following full run passed all 42 tests. The recorded third run met P1, P4 and P6. Its P5 test measures returning from Account in the active session. Independent review additionally checks opening Holds from a fresh Account URL.

### Performance across revisions

The runner scores desktop at 1366 × 768 and records a second pass at 375 × 740. Each project used five loads, 20 selections, 20 drawer opens, 20 keystrokes, ten navigations, ten refreshes and five animations. A budget passes only if every associated limit is met. Click a round for the raw measurements. Each cell reports milliseconds at p95.

| Round | Met | Usable grid | Filter | Open | Type | Navigate | Refresh | Animation frame |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [1](evidence/perf.jsonl) | 1/7 | 1554 | 475 | 142.3 | 55.5 | 769.8 | 262.6 | 66.6 |
| [2](evidence/perf-2.jsonl) | 2/7 | 1286 | 463.3 | 197.4 | 47.5 | 208.2 | 324.7 | 33.4 |
| [3](evidence/perf-3.jsonl) | 3/7 | 952 | 452.2 | 151.7 | 39.8 | 167.5 | 133.5 | 33.4 |
| [4](evidence/perf-4.jsonl) | 1/7 | 953 | 436.4 | 140.6 | 56.1 | 381.1 | 290.7 | 183.3 |
| Final mobile | Comparison | 1113 | 541.2 | 157.1 | 43.8 | 559.9 | 197.6 | 100 |

Only load met all of its limits on every revision. The final desktop run took 953 ms to show the grid and 980 ms to paint the largest content element. On the final build title input and refresh missed limits they had met in round 3. Source changes and host scheduling can both affect the timings. These runs do not establish which caused the variation.

### Remaining performance issues

The following failures are tracked at the app level unless the independent review explicitly assigns a library defect. The isolated examples show where to profile the components. They do not prove that the library accounts for all time spent in the application.

- **P2, press selection.** Select Humber 01 then Humber 02 in c2-tree-select. The 200-leaf filter, URL change and ten-row c2-table update together took 436.4 ms against 300 ms. Investigate overlay-close layout and incremental updates to the cells that changed. The reduced fixture below also misses its input budget.
- **P3 and P7, opening New hold.** The c2-sheet title control appeared within 150 ms, while forced layout reached 62.9 ms against 50 ms. The animation reached 183.3 ms per frame at p95 against 20 ms. Inspect the first dialog layout, automatic focus and month grid together. Profile a form with optional readings collapsed, then compare against the single-field reproduction.
- **P4, title entry.** Enter successive characters into c2-text-field in the open sheet. The measured update reached 56.1 ms against 50 ms. Profile work between the input event and the first visible frame, including the surrounding draft update. No standalone text-field defect was established.
- **P5, returning from Account.** Follow Holds after visiting Account. Queue visibility changes and c2-table and c2-tree-select layout coincided with 158 ms of input delay against 100 ms. Separate first mount and reactivation in the next trace. Verify whether the press tree can defer construction of collapsed branches while retaining full keyboard search.
- **P6, refresh.** Refresh unchanged data with the row count in view. Probe delay reached 126.6 ms against 50 ms. An unchanged grid already skips row replacement. Capture the long animation frame and compare an idle c2-table against a grid with the loading indicator and probe running.

[Round 3](review/rounds/round-3.json) was rejected only for performance. The last correction starts the filter request on selection, adds indexes for the queue order and ownership and press filters, prepares controls while Account is idle and keeps a pristine form intact after closing it. The [full build](evidence/final-6-build.txt) and [42 workflow and smoke tests](evidence/final-6-e2e.txt) passed. See the [independent review](review.json) for the final verdict.

<!-- c2n-tooling:start -->
## Skill and MCP improvements

### c2n-components skill (P2)

Excluded by docs mode. Docs-only hypothesis. A search for status stopped at c2-status-light and missed c2-badge for compact table values.

**Hypothesis to test** — Include a status-cell decision example showing c2-badge with tone and state text versus a live indicator with c2-status-light.

**Verification** — Ask for four state labels in a 110px column. Check that the guide leads to c2-badge with visible wording for each state.

[Trial evidence](first-attempt.json)

### c2n MCP server (P2)

Excluded by docs mode. Docs-only hypothesis. Primary routes led to a horizontal menu with no breakpoint and c2-side-nav was missed.

**Hypothesis to test** — Rank c2-side-nav for “primary routes at 375px” and return the side-nav-content slot, over mode, and a comparison with navigation-menu mobile-breakpoint.

**Verification** — Query primary routes at 375px and verify both navigation entries and the explicit mobile trigger requirement appear in the first three results.

[Trial evidence](first-attempt.json)
<!-- c2n-tooling:end -->

## Trial outcome

The independent Product Owner rejected round 4 solely on performance. All eight requirements, seven business scenarios and nine edge journeys passed. Both sets of measurements passed one of seven budgets, initial load. In the [independent run](review/score.txt), filtering took 313.7 ms, drawer opening forced 61.2 ms of layout, typing took 65.4 ms, navigation delayed input by 122.8 ms and refresh delayed it by 99 ms. Drawer frames reached 33.4 ms at p95 with 6.4% dropped. The [raw independent records](review/round4.jsonl) cover the review copy. The scored developer measurements above cover the submitted source. The repeated misses prevent acceptance even though individual timings vary.

The fourth review exhausted the repository’s correction rounds. No library change was made. The measurements and isolated reproductions support investigating the tree and sheet components, while the app remains responsible for the six unresolved end-to-end budgets.

## Upstream pull requests

- [web-components#642](https://github.com/code2nguyen/web-components/pull/642) — Proposes responsive, read-only evidence review, deferred tree rows, sheet scroll locking before focus, and navigation and status guidance. Performance budgets remain unresolved.

## Follow-up

These proposed changes apply to the shared library and future trials. The four recorded rounds and their scores are unchanged.

| Finding IDs | Outcome | Change or reason and evidence |
| --- | --- | --- |
| improvementProposals1 | proposed | Library PR #642 adds responsive sizing and read-only review. The 300px grid and file-control regressions passed in Chromium, Firefox and WebKit. |
| workflowImprovements1, apiMistakes1 | proposed | The [benchmark skill](../../.agents/skills/c2n-benchmark/SKILL.md) now checks declaration defaults, slots, commands, long titles, evidence and navigation at 375px before desktop composition. This covers the unsupported shell mode and missing mobile trigger. |
| discoveryReview1, skill | proposed | The library table recipe now shows four labeled badge states and distinguishes a live indicator. Verified the generated guide and installer. |
| discoveryReview2 | app | A searchable selector and persistent branch navigation serve separate needs. The corrected app used both, as recorded in [component coverage](review/component-coverage.md). |
| discoveryReview3, mcp | proposed | The mobile primary routes query returned Navigation Menu and Side Nav first and second in the library MCP check. Both explain the mobile trigger. |
| improvementProposals2 | proposed | The sheet locks scrolling before focus. The isolated opening p95 improved, but forced layout and animation still exceeded their budgets. See the [library comparison](#upstream-pull-requests). |
| improvementProposals3 | proposed | The selector defers row creation and preserves search labels. Cold mounting improved. Selection latency and warm grid reactivation remain unresolved. See the same comparison and [original grid fixture](evidence/grid/README.md). |
| budget-P2, budget-P5 | inconclusive | Faster cold mounting did not establish the cause of slow selection or warm navigation. Compare selection with and without replacing rows, then trace warm visibility changes separately. |
| budget-P3, budget-P7 | inconclusive | The smaller sheet still missed layout and frame budgets. Compare a native dialog with the same content and focus behavior, then add the month grid. |
| budget-P4 | inconclusive | Title entry varied with readiness checks. Trace draft updates with the same listener on a native input in the full app. |
| budget-P6 | inconclusive | Refresh probe delay varied with the harness. A long frame remained. Capture a trace with the same response replayed and the loading indicator enabled and disabled. |
| measurementNotes1 | unsupported | Model build and token counters were unavailable. Bundle and source detector limits remain documented in the frozen metadata. |
| review1 | deferred | The [independent review](review/issues.md) rejected performance. Isolated component checks cannot resolve the six end-to-end misses. |

The benchmark and review instructions also cover region-scoped locators, strict preview ports, rendered-range readiness, shadow boundaries and separate cold and warm runs. No new component was justified by the repeated patterns review.

### Performance investigation

Foil pinned 1.0.40, the release on library develop at `e51ef24dd`. The comparisons below used Chromium 156.0.8078.79 at 1366×768 with 4× CPU throttling. These are diagnostic samples. No new c2n defect was confirmed and all six budgets remain open.

**Component controls.** Run `C2N_PERF_JSON=repeat.jsonl node bench.mjs` in disposable builds of the [sheet](evidence/sheet/README.md) and [grid](evidence/grid/README.md) fixtures. Comparing 1.0.40 with [PR #642](https://github.com/code2nguyen/web-components/pull/642), selection INP p95 went from 288 to 248 ms and warm navigation probe delay from 85 to 210.3 ms. The latter is a possible regression in eight samples. Repeat alternating builds before attributing it to the selector. Sheet forced layout went from 56.3 to 57.5 ms and animation frame p95 from 66.7 to 50 ms.

In the single-field sheet, mirror the input length to `data-length` on each input event and press `a` 20 times. Completion p95 was 20.1 ms with c2-text-field and 17.9 ms with a native input. The PR build measured 23.9 and 19.4 ms respectively. In the idle grid, ten stamp-only refreshes measured 24.6 ms probe delay p95 with the tree closed and 26.9 ms after opening and dismissing it. The PR build measured 27.5 and 44.5 ms. Neither fixture includes the full draft, request or loading state.

**Full app controls.** In a disposable copy with a dedicated PostgreSQL 17 database, run `npm run seed:perf` for 5,000 records, then `C2N_CHROMIUM_PATH=/usr/bin/chromium C2N_PERF_JSON=result.jsonl npm run test:perf -- --project desktop -g 'P4|P6'`. Keep the original app, 20 keystrokes, ten refreshes and completion attributes. For the selector-only control, return document matches directly in the frozen helper’s `deepAll` for just `c2-sheet c2-text-field` and `#count`. For the shared helper control, import the [updated helper](../../templates/perf/perf-helpers.js) and set `shadowPath: []` on both conditions.

With the original helper, P4 completion p95 was 49.5 ms and P6 probe delay p95 was 108.1 ms. Changing only selector traversal yielded 48.0 and 7.1 ms. The shared helper with document scope yielded 32.5 and 20.3 ms. This implicates full-tree polling in the refresh measurement. The shared helper run also had a 283.4 ms refresh frame against a 100 ms limit. The trials used separate runs, so these results cannot exclude a component contribution or establish a consistent improvement.
