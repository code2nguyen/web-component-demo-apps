# Haul • Dispatch engineering report

## Findings

A depot needs to coordinate open pickups, shift coverage, handovers and pallet counts. The case assumes 80 users, ten concurrent operators and growth of 2,500 loads per month. This run measures single-browser workflows against 100,000 PostgreSQL rows. It does not measure concurrent throughput.

The first build succeeded. Knex rejected the migration without a down function. [The first Playwright log](evidence/first-e2e.txt) shows the server exiting before a browser journey ran. Reproducing startup with npm run serve:e2e exposed the missing rollback. All first-attempt requirements are untested. The [checkpoint](first-attempt.json) froze 56 of 59 expected tags, including all four centerpiece tags. Discovery measures source references. It does not establish runtime registration.

## Design and verification

Follow the [local setup](README.md) with Node 24, then run the repository runner from the repository root. The [frozen prompt](PROMPT.md) lists the acceptance scenarios and budgets. The trial uses Codex GPT-6 in docs mode with @c2n/components 1.0.36. The service uses the Node adapter and SvelteKit routes in a single origin. The user requested authentication. Better Auth was the implementation choice recorded as an auth pin in the plan.

- **Access** uses c2-text-field, c2-password-field and c2-otp-input. Better Auth stores scrypt credentials and HttpOnly sessions. Registration defaults to viewer. S11 and S12 cover access refusal, revocation and mail recovery. Cookie removal simulates a lost session in the developer suite. Database expiry is a distinct check.
- **Navigation** uses c2-app-shell, c2-header, c2-side-nav, c2-page-header, a command modal, Ctrl K, a shortcut sheet and a dismissible tour. S1 covers keyboard, help and axe. The smoke tests also check keyboard reachability, document overflow and axe on the public page.
- **Freight** uses c2-search-field, c2-select, c2-table, c2-virtual-list and numeric and state indicators. SQL handles ordering with a stable id tie-breaker. Each grid page has ten rows. List mode fetches 1,000 per window. Long consignees can be opened in c2-sheet with c2-truncate. E1–E3 exercise reversed requests, churn and switching. A sequence counter rejects obsolete responses. E6 and E8–E10 cover delay, URL history, empty results and resizing. E10 checks document width, not all shadow-root clipping.
- **Route changes** use the sheet, steps, destination autocomplete, note and discard confirmation. The server locks the affected row and compares versions inside the same transaction as the audit insert. E4, E5, E7, E11 and E12 cover drafts during refresh, duplicate submits, failed saves, concurrent edits and expired access. Bulk flagging updates locally and offers toast undo. The checklist uses c2-todo-list. Failed flag writes restore the previous rows.
- **Shifts, chat and capacity** use c2-date-strip and c2-week-planner, c2-chat-input and message history with emoji and notifications, and c2-spreadsheet. S5–S7 exercise time blocks, two sessions and range paste with a recalculated sum. Shared shifts and capacity are whole-document saves with last-writer-wins behavior. Chat polls every three seconds.
- **Insights** uses the aging table, ECharts box plot, progress, help and JSON preview. S8 compares the downloaded summary to the endpoint. The query groups open overdue pickups by days overdue. The box plot expands those counts into samples on the client.
- **Account and integration** use c2-theme-select, image uploader, save bar and audit timeline, then schema form, mask, key/value editor, schema-backed JSON textarea and secret/copy controls. The c2-json-field declaration places a schema field inside a form. A second schema field holds the raw label object as text for JSON validation. S9 and S10 cover persistence. The token is only a local demonstration value.

## Infrastructure

web/local.js manages embedded PostgreSQL 17 on loopback or a supplied DATABASE_URL. Knex owns versioned domain migrations, Better Auth owns identity migrations, and pg connects to both. The fixed Faker seeds 87 and 91 mix company names with repeated Arabic, Japanese, accented and combining text, markup-like strings, near duplicates and very long unbroken words. Weights include zero and 999999. Every hundredth pickup uses leap day. Two hundred initial depots have 500 loads each, with 300 destinations available in the editor. Notes start empty.

web/db.js configures eight-hour sessions and Nodemailer JSON transport for the disk mailbox. The API route validates writes with Zod, checks origin and JSON media type and reads roles by immutable user id. Sign-in uses rate-limiter-flexible. SvelteKit hooks apply Helmet headers and Pino logging. /api/health checks PostgreSQL and outbox directory access. The demo credentials and loopback defaults are unsuitable for public deployment. Run services locally only.

## Developer results

Runner count 1587 application lines, 1358 UI, 229 backend and 1072 test lines. UI share 86%. The runner classifies by file path.

| Requirement | Result | Workflows and log |
|---|---|---|
| R1 | pass | evidence/final-4-e2e.txt — S1 |
| R2 | pass | evidence/final-4-e2e.txt — S2, E1, E2, E3, E6, E8, E9, E10 |
| R3 | pass | evidence/final-4-e2e.txt — S3, E4, E5, E7, E11 |
| R4 | pass | evidence/final-4-e2e.txt — S4 |
| R5 | pass | evidence/final-4-e2e.txt — S5 |
| R6 | pass | evidence/final-4-e2e.txt — S6 |
| R7 | pass | evidence/final-4-e2e.txt — S7 |
| R8 | pass | evidence/final-4-e2e.txt — S8 |
| R9 | pass | evidence/final-4-e2e.txt — S9 |
| R10 | pass | evidence/final-4-e2e.txt — S10 |
| R11 | pass | evidence/final-4-e2e.txt — S11 |
| R12 | pass | evidence/final-4-e2e.txt — S12, E12 |

Run the following from the repository root after installing both locked dependency sets.

```sh
export C2N_CHROMIUM_PATH=/usr/bin/chromium
id=haul-v1-codex-docs-20261216033319-28ea30
node tools/trial.mjs check "$id" --phase final
node tools/trial.mjs measure "$id"
(cd "apps/$id" && npm run seed:perf)
node tools/trial.mjs perf "$id"
node tools/trial.mjs validate "$id"
```

## Performance

All built client chunks, including lazy screens, total 2928932 gzipped JavaScript bytes and 1785 CSS bytes. These sizes count all assets in dist, including optional engines. They are not initial network transfer sizes.

Chromium environment `{"cpuThrottle": 4, "cpu": "AMD EPYC 9V74 80-Core Processor", "viewport": {"width": 1366, "height": 768}}`. Full desktop and mobile observations are in [ai.json](ai.json) under metrics.performance.

| ID | Samples | Result | Desktop observations above budget |
|---|---:|---|---|
| P1 | 4 | Fail | lcpP95Ms 6100 > 2500, usableP95Ms 5992 > 3000 |
| P2 | 15 | Fail | inpP95Ms 448 > 200, maxFrameP95Ms 250 > 200, forcedLayoutP95Ms 65 > 50, completeP95Ms 322.2 > 300 |
| P3 | 15 | Fail | inpP95Ms 352 > 200, maxFrameP95Ms 283.4 > 200 |
| P4 | 15 | Fail | inpP95Ms 1352 > 200, maxFrameP95Ms 1283.3 > 200, forcedLayoutP95Ms 727.7 > 50, completeP95Ms 1201.4 > 150 |
| P5 | 15 | Fail | inpP95Ms 728 > 200, completeP95Ms 616.2 > 50 |
| P6 | 8 | Fail | inpP95Ms 896 > 200, maxFrameP95Ms 866.6 > 150, forcedLayoutP95Ms 205.6 > 50, completeP95Ms 1496.3 > 1000, probeDelayP95Ms 805.9 > 100 |
| P7 | 8 | Fail | inpP95Ms 840 > 200, maxFrameP95Ms 533.3 > 100, probeDelayP95Ms 609.8 > 50 |
| P8 | 4 | Fail | frameP95Ms 100.1 > 20, maxFrameP95Ms 1166.5 > 50, droppedPct 13 > 5 |
| P9 | 95 | Fail | 95 samples, need 100, frameP95Ms 166.6 > 20, droppedPct 92.6 > 5 |
| P10 | 15 | Fail | inpP95Ms 672 > 200, maxFrameP95Ms 300 > 200, forcedLayoutP95Ms 51.4 > 50, completeP95Ms 441.2 > 300 |
| P11 | 15 | Fail | completeP95Ms 100.1 > 50 |
| P12 | 15 | Fail | inpP95Ms 296 > 200, maxFrameP95Ms 233.3 > 200, forcedLayoutP95Ms 160.4 > 50, completeP95Ms 236 > 150 |

Load includes authentication and initial c2-table render. Filter and sort include PostgreSQL, fetch and row replacement. Drawer entrance mounts c2-autocomplete and the note control. The chat transition includes loading the shared secondary screen chunk. Scrolling measures the internal virtual-list viewport. These measurements do not separate library work from app work.

## Component selection

Final source has 65 distinct c2n tags in 17 families, including 25 advanced tags. See [the revealed list](COMPONENTS.md) and ai.json componentUsage for file locations.

- Assumed shortcut, upload and pivot-table registered all subcomponents. Their declaration headers identify separate subpaths.
- Used send for ChatInput.enterBehavior before checking submit versus newline.
- Assumed # represented digits in a mask before reading the 9 token.
- Assumed projected c2-form submit would initiate login. Added an explicit button listener.

**P1** Add exact import paths to each manifest entry. Importing upload alone then querying customElements.get for c2-image-uploader leaves the picker undefined. Use the nested upload/image-uploader entry and verify an image can be selected. Check the same boundary for shortcut-sheet and aging-table.

| Package | Version | License |
|---|---|---|
| @axe-core/playwright | 4.14.1 | MPL-2.0 |
| @playwright/test | 1.63.0 | Apache-2.0 |
| @c2n/components | 1.0.36 | MIT |
| @faker-js/faker | 10.6.0 | MIT |
| @sveltejs/adapter-node | 6.0.7 | MIT |
| @sveltejs/kit | 3.5.3 | MIT |
| @sveltejs/vite-plugin-svelte | 7.3.3 | MIT |
| better-auth | 1.7.30 | MIT |
| echarts | 6.1.0 | Apache-2.0 |
| embedded-postgres | 17.12.0-beta.19 | MIT |
| helmet | 9.0.0 | MIT |
| knex | 3.3.0 | MIT |
| nodemailer | 10.6.7 | MIT-0 |
| pg | 8.23.1 | MIT |
| pino | 10.4.0 | MIT |
| rate-limiter-flexible | 11.8.0 | ISC |
| svelte | 5.61.1 | MIT |
| vite | 8.4.4 | MIT |
| zod | 4.6.7 | MIT |

## Product Owner review

**Rejected after two independent rounds.** The reviewer ran the app from a fresh install and verified 12 acceptance scenarios and 12 edge cases after targeted rechecks. The [round two verdict](review.json) covers additional checks. Switching from Account to Shifts discards unsaved preferences. Broader axe scans found serious label or contrast defects on Loads, Shifts, Chat, Capacity, Account and Admin. Full keyboard operation and every component behavior were not independently verified. See the [reproduction notes](review/ux-heuristics.md).

The corrected developer run met zero of twelve budgets. The independent clean-copy run met one, the sort action. These runs differ in timing and interaction scripts and use the same thresholds. Independent p95 was 5,787 ms until rows appeared and 836.4 ms to open a route. The independent scroll probe saw 149.9 ms p95 over 223 frames. See [independent measurements](review/perf.jsonl) and the [scored results](review/budgets.txt).

The [first review](review/rounds/round-1.json) rejected the build for accent search, refresh selection, specialized controls, status display and performance. Its [evidence](review/rounds/1-artifacts/README.md) includes unsuccessful browser probes. The second round confirmed the search, selection, palette, load badge, time field and structured export preview corrections. Role checks, credential recovery and expiry passed. See [review methods](review/README.md).

**Specification limitation.** Space splitting fragmented several location hints in the frozen experience list. The moment IDs, descriptions and scenarios remained intact. The original prompt is preserved, and comparisons of discovery scores should account for this ambiguity. See [the review of experience moments](review/experience-moments.md).

## Code review of the round two build

A maintainer-requested code review by Claude Opus 5.5 found the app defects below. They are not c2n defects. They are left unfixed because a correction by a different agent would change the trial's model. The source is the build the Product Owner reviewed in round two. If a third round runs, it should fix them. The workflow tests did not catch them because every route edit types a note first.

| Defect | Where | Reproduction | Suggested fix |
| --- | --- | --- | --- |
| A route can't be saved without a driver note | `web/src/routes/Loads.svelte` `save()`, `edit` schema in `web/src/routes/api/[...path]/+server.js` | Open any seeded load, change only the destination and save. The seed stores `note` as null, `z.string()` rejects it and the drawer shows "Check the required values". | Accept a nullable note on the server or send `note ?? ''`. |
| Shared shifts and capacity cells are overwritten | `web/src/routes/Desk.svelte` `shift()` and `change()` | Two dispatchers open Shifts and each adds a shift. The second save posts its stale list and removes the first shift. | Version the setting and return 409 on a stale write, or store shifts as rows. |
| A like can't be removed | `like` handler in `web/src/routes/api/[...path]/+server.js` | Like the last handover, then click the reaction again. The count stays at 1 because `array_append(array_remove(...))` always keeps the user. | Remove the user when already present. |
| Search misses names with non-Latin combining marks | `web/migrations/002.cjs` and the `loads` query | The query strips every `\p{M}` mark but the column strips only U+0300–U+036F. "ガス" becomes "カス" while the column keeps the dakuten, so nothing matches. | Strip the same mark set on both sides. |
| A malformed sign-in body returns 500 | `auth/sign-in/email` branch of the API route | POST `null` as JSON. The email destructure throws before the rate limiter, and the user sees "Service unavailable". | Parse inside a try and return 400. |
| A failed checklist save is silent | `ontasks-change` in `Loads.svelte` | After the session expires, ticking a duty keeps the tick on screen with no error, and it is gone after a reload. | Catch the error, notify and restore the previous tasks. |
| Shifts opens on the UTC date | `date` default in `Desk.svelte` | At 06:00 in UTC+7 the strip opens on the previous day. | Use the local calendar date. |

## Workflow changes

- Inspect every package export declaration header alongside the manifest before choosing an import. Verify registration of each nested entry on a clean page.
- Require paired up and down functions in a Knex migration checklist. Preserve server stdout on failed webServer startup.

## Correction pass following review one

The first independent review identified an asymmetric accent transformation, loss of row selections on refresh, a generic shift time control and missing status and metadata components. Migration 002 stores a decomposed name without combining marks. S2 checks that ha noi finds Hà Nội. Refresh keeps selected ids. Each grid status uses a cell-slot badge. The shift form uses c2-time-input and limits one-hour starts to 23:00. Admin now includes a structured preview and an editable labels JSON schema field. Opening the command palette focuses the search input. Failed route saves reopen the note with its text intact.

The first performance run counted only 27 pixels of desktop scrolling and timed out on the mobile viewport. Do not treat its nominal P9 pass as evidence of smooth continuous scrolling. The correction sets virtual mode to always, gives the two-line rows a 56 px height and waits for 1,000 items with over 20,000 scrollable pixels before measuring. The earlier full theme attached catalog-wide style variables. The new build loads shared tokens and uses component defaults. Drawer content enters with transform and opacity. Startup now reads account and identity together and permits an anonymous session probe without a network error. The bundle directory references only the current Node adapter client build.

Nodemailer uses the MIT-0 license, which the runner flags outside its shortlist. Its JSON transport keeps development email on disk, requires no third-party service and permits redistribution. [Developer screenshots](evidence/screens) capture the earlier UI at 1280 and 375 pixels. Independent screenshots and limitations are in the review folder.


## Reading the corrected run

The same production build passed 54 Playwright tests, 27 per viewport. The final accessibility checks include both light and dark styling on Insights. They do not constitute an accessibility audit of every control. The local browser tests are separate from blind acceptance.

The corrected performance suite returned 24 records. Each desktop action missed at least one threshold. The register became usable in 5.99 seconds on desktop and 7.49 seconds at 375 px. Sorting met the desktop completion budget by 1.7 ms, but input-to-paint and the longest frame both exceeded 200 ms. The virtual list traveled 60,000 pixels in the desktop run. It provided only 95 frame samples against the required 100, with 92.6% over the frame deadline. Treat the percentile as provisional. The drawer used transform and opacity with no layout animation. Its longest sampled frame still exceeded one second.

| Interaction | Metric at p95 | Desktop ms | 375 px ms |
| --- | --- | ---: | ---: |
| P1 • load | usableP95Ms | 5992 | 7488 |
| P2 • filter | completeP95Ms | 322.2 | 290.8 |
| P3 • sort | completeP95Ms | 298.3 | 382.6 |
| P4 • open | completeP95Ms | 1201.4 | 1043.3 |
| P5 • input | completeP95Ms | 616.2 | 278 |
| P6 • navigate | completeP95Ms | 1496.3 | 1202.3 |
| P7 • refresh | completeP95Ms | 483.9 | 295.5 |
| P8 • animation | frameP95Ms | 100.1 | 233.3 |
| P9 • scroll | frameP95Ms | 166.6 | 133.4 |
| P10 • bulk | completeP95Ms | 441.2 | 411.9 |
| P11 • input | completeP95Ms | 100.1 | 61.1 |
| P12 • open | completeP95Ms | 236 | 474.1 |

The sharpest next experiments are to isolate c2-sheet opening without autocomplete or table selection, and to compare c2-virtual-list with single-line and two-line items on identical hardware. The current results include browser, app, server and harness work and cannot attribute the delay solely to the component library.

- [Corrected browser log](evidence/final-4-e2e.txt)
- [Corrected performance log](evidence/perf-2.txt)
- [Corrected measurements](evidence/perf-2.jsonl)
- [First independent review](review/rounds/round-1.json)
- [Latest review](review.json)

<!-- c2n-tooling:start -->
## Skill and MCP improvements

### c2n-components skill (P1)

Excluded by docs mode. Docs-only hypothesis. I missed c2-json-field when I interpreted a JSON preview as a source editor.

**Hypothesis to test** — Show c2-json-field with a scope inside c2-json-form alongside a code editor for raw JSON. Distinguish schema layout and JSON syntax validation.

**Verification** — Give the next agent a depot schema and a raw labels object. Verify it places the depot field and rejects malformed label JSON.

[Trial evidence](first-attempt.json)

### c2n MCP server (P1)

Excluded by docs mode. Docs-only hypothesis. Searching by task did not make the registration boundary clear to me. I used the parent upload entry, leaving the image picker unregistered.

**Hypothesis to test** — Return the exact registering import for each tag and list related entries separately. Rank c2-todo-list above checkbox groups for checkable dispatch duties.

**Verification** — Query profile portrait upload, verify the result loads upload/image-uploader and customElements.get resolves. Query dispatch checklist and verify the task list ranks first.

[Trial evidence](first-attempt.json)
<!-- c2n-tooling:end -->

## Upstream pull requests

- [web-components#637](https://github.com/code2nguyen/web-components/pull/637) — Proposes per-tag registration imports, accessible names for the select and spreadsheet controls, stronger text contrast, dispatch checklist discovery and guidance for schema fields and raw JSON. The changes are under review. This trial still uses c2n 1.0.36.
