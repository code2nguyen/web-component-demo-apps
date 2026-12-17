# Cedar tutoring desk

Cedar is a local study support service with three roles. SvelteKit 3 renders the routes and serves authenticated endpoints. The server uses Better Auth sessions, pg transactions, node-pg-migrate SQL, Zod, Pino, Helmet, rate-limiter-flexible and local MailDev over Nodemailer. Compose binds PostgreSQL and mail to loopback. A GiST exclusion protects room intervals. An owner-scoped submission key prevents duplicate requests. A revision column prevents an older editor from overwriting newer notes.

## Reproduction and tests

Follow README.md. The first and final build, browser test listings and Playwright runs are in evidence. Browser tests use Chromium at desktop and 375px. The test script lists journeys, while test:e2e actually executes them. The 5,000-row profile is expanded to 100,000 before the timing run. The deterministic seed mixes a domain title bank with a fixed set of Faker names. Bulk history belongs to synthetic campus identifiers. Only the four named personas can sign in to the seed. The calendar seeds reservations for Booked and Teaching requests. Completed lessons retain stage history.

The first run passed 55 of 66 tests. Desktop and mobile wrote to one newcomer profile and tried to reserve one room at the same time. The corrected workflows use newly registered learners and booking dates derived from request IDs. Some of the journeys only exercise part of their scenarios. In particular S4 uses keyboard moves and does not prove every drag gesture or every scheduler conflict.

## Component discovery

The docs-only attempt used the package README, custom-elements.json and public declarations. No authoring skill or component MCP was available in this condition. The frozen discovery result is 56 of 62 including all three centerpieces. The wizard initially treated duration-input values as minutes. Its declaration says bare numeric input uses the unit but stored values are seconds, so the form converts in both directions. The chart examples in the bullet and bar declarations specify the series child. A fixed slot list replaced free time entry. See web/src/routes/[...path]/+page.svelte for each composition.

Two case mappings need attention. Checking two rows creates no text range. The selection-toolbar public API requires a text selection. Use an action-bar with the table's selected keys instead. Side-nav is a second complete responsive drawer layout requiring its own content and toggle. Nesting it in app-shell duplicates the navigation surface. The shell's own navigation slot handles the compact drawer, with app-shell-toggle and close-on-navigate. A future benchmark should distinguish equivalent layout choices.

## c2n defects found

**Keyboard activation needs investigation.** With 1.0.41, open the queue using a tutor account, focus the first title cell and press Enter. The public table declaration describes a row-activate event, but the first desktop and mobile S2 runs never reached the copy button. A direct Chromium probe confirmed focus and observed no activation. Verify the combination of checkbox selection and virtualization in a reduced component example. Add a regression test covering focus, Enter and restoration after closing the detail view. The independent reviewer classified the Enter failure as a c2n defect. The same review identified accessible name mismatches in c2-scheduler, c2-rich-text-editor and c2-upload. Run axe on the calendar, notes and upload views and compare each control’s visible label with its accessible name. Include the visible text in each internal accessible name. See [the audit records](review/views.jsonl).

## Visual review

The requested reference catalog returned HTTP 403. The frozen direction uses Tailwind palette values. The shared stylesheet sets teal primary and hover tokens, a light container, 6px corners, slate body text and Georgia headings. Stage labels use amber, blue, purple and green. The mobile menu overlays the queue and long unbroken titles wrap in the sheet. Compact c2n control interiors can be smaller than the intended 44px touch targets. No shadow internals are restyled. See SCREENS.md for the paired views.

## Measurement method

The browser helper samples real input to visible changes at 4× CPU throttling. Queue readiness uses rendered range and table update completion. The detail signal is the visible subject, the filter signal includes the returned query, and sort and pagination use the first row key. Input probes use a nonempty visible input inside the host. A separate assertion checks that two stars render after bulk pinning. P9 scrolls the viewport part. The bundle sums compressed JS and CSS over client assets, including lazy chunks. Token usage is unavailable.

## Developer checks

The full post-reveal run passed 64 of 66 checks. S2 failed at the keyboard assertion on both projects. The developer's requirement score describes the paths actually exercised. Some routes have only partial coverage, including booking moves, note revision formatting, goal bands, long titles, and realtime updates while another user is signed in. The independent review is the acceptance authority.

The source detector (Impeccable 4.13.16) reported zero findings. That says little about custom element internals. The chart and wide board particularly need human review on phones. Nodemailer uses MIT-0, a permissive zero-attribution license, and implements SMTP rather than introducing a custom protocol client. All email remains local. The runtime package name for the official scaffold is web. The runner's measure command reads a dist copy of the adapter client.

<!-- c2n-tooling:start -->
## Skill and MCP improvements

### c2n-components skill (high)

Excluded by docs mode. Hypothesis from docs mode. A meter was chosen for a target comparison and c2-bullet-chart was missed.

**Hypothesis to test** — Include a goal versus actual example with label-field, target-field and bands-field, plus the required series child.

**Verification** — Ask for completion compared with 85%. Check the chart shows a target marker.

[Trial evidence](first-attempt.json)

### c2n MCP server (high)

Excluded by docs mode. Hypothesis from docs mode. Searching by the word selection led to c2-selection-toolbar even though the task needed checkbox rows.

**Hypothesis to test** — Rank c2-action-bar first for bulk row selection and state the selection source for each match.

**Verification** — Query pin selected table rows and check for count and clear event in the first result.

[Trial evidence](COMPONENTS.md)
<!-- c2n-tooling:end -->

### Additional c2n defects from independent review

The recorded axe results in review/views.jsonl show label-content-name-mismatch for the default c2-rich-text-editor ordered list button on desktop and the default c2-upload picker on both sizes. Mount each with its default controls and run axe against the rendered document. The accessible name should contain the visible text of each control. Align default labels and add a voice-control regression check upstream.

## Round one measurements and corrections

The first full performance run (evidence/perf.jsonl) recorded ten of twelve interactions. P6 selected both the rail and content links during reset and failed to open the phone drawer. P12 waited for a modal used internally by the discard confirmation. The new probes open the mobile drawer when needed, reset from the content link, and wait for c2-command to detach. Reduced samples are diagnostic only. P10 and P11 passed all desktop budgets in that first run. The two profiles differed enough that a single fastest result would misrepresent the experience. For example, desktop P2 was 266.8 ms at the median and 622 ms at p95.

The independent reviewer rejected the first round. The corrected app passes the sample export through the documented data property, shows a distinct conflict notice with the latest notes, retains the pending query through sort and paging, and gives stage lanes, grid cells and booked sessions their own colors. The first seed omitted calendar intervals. The new seed assigns two-hour windows across three rooms, dates the preferences, expands title vocabulary and shows a daily list alongside the scheduler. S4 now changes the booked room, reloads it and attempts an overlapping write. E2 sorts immediately after the second search.

The initial installation missed optional chart engines in the README. ECharts and uPlot are now installed and the home screenshot waits for both ready states. The app loads the editors, calendar, charts, board, help and admin entries by route. The clients are copied into a fresh dist tree at build time. The loading indicator on refresh now overlays the occupied queue to reduce post-input layout shifts. Svelte's build emits warnings about custom elements, including self-closing tags and click handlers on controls that render their own native buttons. The browser probes and the independent accessibility audit remain necessary.

## Second full measurement

The scored desktop project has 12 measurements in evidence/perf-2.jsonl. Every interaction missed at least one limit. Navigation finished at 406.4 ms p95, but the longest frame reached 183.4 ms. Scrolling dropped frames and the sheet animation exceeded its frame target. Initial usability reached 3,642 ms. A higher bundle total after adding chart engines includes route-specific chunks. The data do not establish which individual packages caused the slowdown.

The desktop bulk test left two pinned records after the last sample. The mobile test started from that same account. Its undo correctly preserved pre-existing pins, so the zero-pins reset assertion stopped the run. There is no mobile P10 measurement in this round. The desktop S1 browser test clicked the drawer trigger before the wide layout settled. This closed the drawer before sign-out. The focused repeat log is evidence/signout-repeat.txt.

## Second independent review and follow-up

The clean review confirmed the handoff, conflict handling and all edge journeys. It found a missing first-use hotspot and failed eleven performance budgets. The default c2-scheduler resource and booking controls fail axe label-content-name-mismatch with populated bookings at /schedule?id=-10. Include the visible room and event names in the accessible labels and verify at both widths. The axe data is in review/views.jsonl.

The guide now mounts a c2-tour-step with the New request target and verifies dismissal across reloads. Desktop sign-out waits for the application shell before choosing the layout. P10 selects unpinned rows and undoes the last sample, preserving pins the account already had. The queue uses public cell parts for stage colors instead of allocating a web component per visible cell, reduces overscan, and keeps space for the bulk bar. Query changes use the universal SvelteKit loader with protected data endpoints. A short-lived shallow routing experiment left the rendered rows stale. E1, E2 and E8 verified the restored loader in both browser projects before the full run.

## Third review candidate

The first startup attempt used the wrong Compose project while the newer one held the same ports. This is the reason for the extra recorded invocation in this round. Evidence files with suffix 3 contain startup failures. The same source completed the full run with suffix 4, including 64 passed and two failed browser tests (S2 Enter on both projects). The corrected P10 reset worked on both browser projects. Initial use reached 2,220 ms at p95. The large gap between the median title sort of 300.4 ms and the p95 of 1,209.5 ms warrants more profiling. No interaction budgets were relaxed.

## Last correction round

The app loads the remaining secondary workspace components by route, fetches profile and dashboard data concurrently, keeps column definitions stable, retains the command palette between uses and only changes the pinned row objects. A pre-mounted sheet introduced a browser Forward regression during development. The route-controlled sheet was restored and history and role handoff were retested at both widths. The latest build, browser results and performance evidence have suffix 5. All 24 measurement jobs completed. Of twelve scored desktop interactions, bulk pinning and title entry passed every limit. Ten missed one or more limits.

The performance sample sizes are three cold loads, 15 samples per input, filter, open, sort and bulk interaction, eight per navigation and refresh, five animations and 307 desktop scroll frames. Compare evidence/perf-4.jsonl and evidence/perf-5.jsonl for variance. Cold load is especially sensitive to single outliers with only three samples. The last run measured usable rows at 3,662 ms and LCP at 3,700 ms. Sorting took 366.3 ms at p95 and filtering took 405.4 ms against 300 ms each. The command palette opened in 182.9 ms against 150 ms. CSS layout animations were absent but the sheet still dropped 13.8% of frames and scrolling dropped 50.8%.

The recorded developer suite still fails on Enter activation of the first title cell. The independent classification is in review.json. The developer's score conservatively marks both keyboard access and queue operation failed. The repeated check had no human interventions. Token counts are not available.

## Product Owner review

Rejected on performance alone. All 48 workflow and audit probes completed at the two widths. The onboarding hotspot now opens and stays dismissed. Internal label mismatches in c2-scheduler, c2-rich-text-editor and c2-upload and missing Enter activation in c2-table are library findings. 10 of 12 timing checks missed one or more limits at 4× CPU.

The final independent verdict was **rejected** in round 4. See [the full review](review.json), [workflow evidence](review/blind4.txt) and [the screen gallery](SCREENS.md). The developer and reviewer used independent test scripts. Their timing samples are separate runs and should not be pooled. The desktop project determines the score. Mobile results are supplementary.

## Remaining app performance failures in the developer run

Each entry below is an application-level miss. The affected component is a starting point for investigation. The evidence does not establish sole library responsibility. Reproduce on the seeded performance profile with Chromium throttled by 4×. The complete results are in [the summary](SUMMARY.md#performance) and [raw measurement records](evidence/perf-5.jsonl).

- **P1 · Queue startup** — Navigate directly to Requests after login. lcpP95Ms 3700 > 2500, usableP95Ms 3662 > 3000. Profile script evaluation and layout on a cold document, then move additional nonessential controls outside the first render.
- **P2 · c2-search-field and c2-table** — Replace the current query with cafe. forcedLayoutP95Ms 74.6 > 50, completeP95Ms 405.4 > 300. Separate server query time from table range replacement and inspect synchronous style calculation.
- **P3 · c2-table** — Alternate ascending and descending title order. maxFrameP95Ms 216.7 > 200, forcedLayoutP95Ms 54 > 50, completeP95Ms 366.3 > 300. Trace row recycling during replacement. Compare database order times and browser style costs.
- **P4 · c2-sheet** — Open a queue row. inpP95Ms 256 > 200, forcedLayoutP95Ms 117.6 > 50, completeP95Ms 205.9 > 150. Measure the first focused control and the sheet layout separately. Avoid reflow between the title and metadata.
- **P5 · c2-search-field** — Type one character into the empty search control. completeP95Ms 89.8 > 50. Profile each input event independently from the following network load.
- **P6 · Dashboard** — Navigate from the queue to Home. maxFrameP95Ms 316.6 > 150, forcedLayoutP95Ms 50.5 > 50, probeDelayP95Ms 244.7 > 100. Defer chart construction until totals have painted and inspect blocking tasks during navigation.
- **P7 · c2-pagination and c2-table** — Choose Next after page one renders. maxFrameP95Ms 333.3 > 100, forcedLayoutP95Ms 64.3 > 50, probeDelayP95Ms 201 > 50. Profile the virtual range change, reconciliation and 50 ms responsiveness probe together.
- **P8 · c2-sheet** — Animate request details into view. frameP95Ms 66.6 > 20, maxFrameP95Ms 283.3 > 50, droppedPct 13.8 > 5. Measure paint cost and focus handling with a minimal sheet and a populated virtual grid behind it.
- **P9 · c2-table** — Scroll through the virtualized viewport. frameP95Ms 50.1 > 20, droppedPct 50.8 > 5. Compare render counts for several overscan settings and isolate the checkbox column cost.
- **P12 · c2-command and c2-modal** — Open Commands from the header. inpP95Ms 224 > 200, forcedLayoutP95Ms 98.6 > 50, completeP95Ms 182.9 > 150. Separate dialog focus and positioning cost from command filtering and list initialization.

## Independent timing results

The [independent score](review/score4.txt) and [developer score](SUMMARY.md#performance) each met 2 of 12 budgets. Only cold load and search input passed independently. Only bulk pin and title input passed in the developer run. Filtering, sorting, drawer opening, navigation, paging, animation, scrolling and opening Commands missed budgets in both runs. The [review notes](review/round-4.md) describe the independent sampling procedure.

Two additional application failures appeared in the independent run.

- **P10 · c2-table and bulk controls** — Select two requests on each of multiple pages using keyboard pagination and pin them. Completion took 431.3 ms at p95 against 300 ms. Interaction latency reached 504 ms against 200 ms. Profile style recalculation when updating selection and pin state, then batch row updates and avoid synchronous layout reads.
- **P11 · title input** — Type into the request title and measure until the visible value matches. Completion took 56.2 ms at p95 against 50 ms. Trace the field update and defer unrelated form validation until after paint.

## Follow-up

| Finding IDs | Outcome | Change or reason and evidence |
| --- | --- | --- |
| improvementProposals1, requirement-R3, requirement-R5 | proposed | The table kept the header as its active cell after direct focus. The new virtual checkbox grid test focused Grace and observed no activation on 1.0.41. The focus handler now synchronizes the body coordinates. The test verifies both the selected key and one activation. Existing pointer, embedded control and editing cases also passed. See the table test and keyboard example in the library. |
| improvementProposals2 | proposed | The duration input docs now compare typing 30 with unit m to setting value 1800. Public storage remains seconds. |
| improvementProposals3 | proposed | The ordered-list SVG exposed two text nodes. Its new paths retain the numbered icon and the localized button name. The explicit axe rule failed at 1280px before the change and passed at 1280px and 375px afterward. |
| improvementProposals4 | proposed | The default upload drop zone now takes its name from the visible prompt and hint. Explicit and field labels retain precedence. The axe label rule failed before and passed after at both widths. |
| improvementProposals5 | proposed | Event titles and room labels were already present. The lane also contained the event buttons and the visible compact times differed from the spoken range. Scheduler now separates the focusable time cursor from the buttons inside each grid cell and presents the abbreviated time from CSS while retaining the localized range. Both axe checks now pass. |
| workflowImprovements1 | proposed | The starter config, prompt, both benchmark skills and owner role partition identities and booking windows. The performance helper now accepts optional cleanup after warmups, failures and the last sample. Two regression tests preserve pre-existing pins while removing new ones. See the initial S3/S4 collisions and missing mobile P10 in round two. |
| workflowImprovements2, componentFallbacks2, discoveryReview6 | proposed | The shared plan now recommends action-bar for bulk actions and selection-toolbar for selected text. The plan regression checks both lists. The owner checks the selection source before freezing the case. |
| discoveryReview1, componentFallbacks1 | app | Shell navigation already owns this drawer. The owner guide now calls for a complementary navigation control inside it. A second drawer remains a valid choice on a separate surface. |
| discoveryReview2, discoveryReview5 | app | The original native select and unrestricted time choices were author decisions. The final implementation uses the revealed select and time-slot picker. |
| discoveryReview3, discoveryReview4, skill | proposed | The dashboard recipe separates rankings, multi-series comparisons and goals. It shows an actual of 78 against 85 with a series, goal field and bands. The MCP smoke test checks the recipe. |
| mcp | proposed | The original search put table first for “pin selected table rows” and already ranked action-bar first for “bulk row selection”. Updated component descriptions and intents distinguish record keys from text ranges. Smoke tests cover both phrases, text actions and column pinning. |
| measurementNotes1 | unsupported | This session supplies no token counts. The browser test listing cannot establish a workflow pass. The scored checks use the separate execution logs. |
| review1, budget-P1, budget-P5, budget-P10, budget-P11 | deferred | Run-dependent misses. Developer and owner measured three and five cold loads respectively, then 15 samples per input and bulk operation. Each passed two different budgets. Repeat using identical reset state, marker and sample counts before assigning component cost. |
| budget-P2, budget-P3, budget-P7, budget-P9 | deferred | Both scripts missed the grid budgets. Compare a static data page with the same range backed by the loader, then vary only checkbox rendering. The desktop scroll traces contain 307 and 455 frames. They do not isolate database, rendering and scheduling cost. |
| budget-P4, budget-P6, budget-P8, budget-P12 | deferred | Both scripts missed overlay or navigation limits. Compare an idle frame trace with the same sheet and command content outside the grid and time the first dashboard total separately from chart initialization. See the timings and reproductions above. |

The initial check missed export data, conflict handling, seeded reservations, a favicon and a query race. The second review confirmed those app fixes. The third confirmed the first-use guide. The last review still failed performance. The developer's partial gesture, live-update and formatting coverage and the 375px clipped titles do not establish additional library defects. The detail sheet exposed the long value. The owner guidance now records the input method and all axe targets even when an alternate path completes a workflow. No new component was justified by repeated patterns.

The two suites used independent scripts. No benchmark thresholds, source, frozen checkpoints, recommendations, reviews or scores were changed. The new guidance scopes reset locators to the active surface, checks Compose identity, and keeps diagnostic samples separate from scored evidence.

### Verification against the library branch

In a disposable copy using PostgreSQL 17, MailDev, the 5,000-request seed and system Chromium, run `npm run test:e2e -- --grep 'S2 queue|S4 lesson' --timeout=120000`. The pinned 1.0.41 client failed both S2 assertions at workflows.spec.js line 121. S4 passed at both widths. A first packaging attempt still contained the old table chunk because two builds overlapped. Rebuilding the umbrella package separately and verifying the new cell focus handler in the SvelteKit client yielded four passes. This was a targeted retest, not a rescore.

The library tests separately covered drag, resize, keyboard moves and cancellation. The scorecard test rendered a target and the duration parser test checked bare values. The viewport scaling tests held from 1,000 to 250,000 rows. They check DOM work, not the latency budgets above. The live MCP smoke test and the reachability check for 268 components passed. Browser downloads for Firefox and WebKit returned HTTP 403, leaving those engines unverified locally.

## Upstream pull requests

- [web-components#646](https://github.com/code2nguyen/web-components/pull/646) — Table focus and Enter activation, scheduler, editor and upload accessible labels, duration and goal examples, and bulk selection discovery.
