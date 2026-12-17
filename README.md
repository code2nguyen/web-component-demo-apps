# c2n app benchmarks

Independent applications built with [`@c2n/components`](https://github.com/code2nguyen/web-components) to measure how effectively AI coding agents can use c2n and to produce actionable library feedback.

## Fix c2n from a report

In this repo, say **fix c2n** or invoke `$c2n-fix` in Codex or `/c2n-fix` in Claude Code. Name a trial, case or app to select it. For example, `$c2n-fix Repair Desk` covers the report’s upstream recommendations, while `$c2n-fix repair-desk-v1 only autocomplete accessibility` narrows the scope. Without a selector, the skill uses the trial in context or the latest finished trial.

The [skill](.agents/skills/c2n-fix/SKILL.md) checks every trial output. It opens or reuses a PR against `develop` in each affected repository. Library, consumer skill and MCP fixes go to [web-components](https://github.com/code2nguyen/web-components). The report PR here also carries reusable agent workflow, review, template and measurement fixes. Benchmark-only changes can proceed independently. No merge or release is performed.

Run `node tools/c2n-fix.mjs inspect "<trial-id>"` for the full structured inventory, including recommendations omitted from the short summary. Read the narrative and evidence too. Record each outcome in the report’s **Follow-up** table and run `node tools/c2n-fix.mjs check "<trial-id>"` to catch missing or duplicate IDs. Existing links do not skip this review. Keep frozen measurements and verdicts unchanged.

For untested or blocked issues, the skill investigates whether c2n caused the problem. It checks the pinned version and current develop in isolation, records evidence and keeps inconclusive findings open. When a new c2n defect is confirmed this way, the skill asks whether to fix it and waits for your decision on that defect. The `inspect` command flags structured coverage gaps under `investigate`, and `check` rejects generic outcomes for those IDs and flags pending decisions.

Use `node tools/c2n-fix.mjs list` to find trial IDs. To resume just the link step after a PR exists, use `node tools/c2n-fix.mjs link "<trial-id>" "<pr-url>" "<findings addressed>"` with authenticated GitHub CLI access. The helper edits the local report. The skill validates the report, pushes a feature branch and opens or updates the report PR. Neither repository receives a direct push to `develop`.

## Run a trial

In a fresh Codex session, invoke `$c2n-benchmark simple`, `$c2n-benchmark medium`, or `$c2n-benchmark complex`. In Claude Code, use `/c2n-benchmark` with the same argument. The agent chooses the product, users, feature set, architecture, data, performance targets and tests, then builds one app at a time. It records a first-attempt checkpoint before corrections, validates the final app, and writes reports.

For a controlled comparison, reuse one case and run each condition in a **fresh session** with the same model version and c2n package version. The runner renders the same frozen `PROMPT.md` from that case in both conditions:

```text
$c2n-benchmark expense-v1 docs
$c2n-benchmark expense-v1 assisted
/c2n-benchmark expense-v1 docs
/c2n-benchmark expense-v1 assisted
```

`docs` permits c2n package types, README and public documentation. `assisted` also permits the official `c2n-components` skill and c2n MCP. The benchmark skill itself is available in both conditions. Record the exact tools available; never claim an unavailable tool was used.

## 80% user experience, 20% backend

c2n gaps appear in rich interfaces, so each trial is a UI-heavy product on a thin backend:

- Each requirement has `focus: "ui"` or `"backend"`, and at least 75% are UI. The case lists `ui.screens` and `ui.patterns` from a catalog (data grid, virtualized list, complex form, wizard, autosave, combobox, date picker, file upload, drag and drop, dialog and drawer, master-detail, charts, bulk actions, optimistic undo, toasts, command palette, shortcuts, loading/empty/error states, responsive navigation, theming, i18n, real-time…). Each level has a minimum count and required patterns; see `.agents/roles/product-owner.md`.
- The case also declares `ui.components`, the c2n components the product is built from, chosen from the catalog in `benchmark.config.json` → `components` (268 components grouped into core and advanced families). Each level sets minimums (simple 15 distinct components, medium 30, complex 50, with required families and advanced components), and `trial.mjs plan` rotates in the least-tested advanced components as mandatory focus components so successive trials sweep the library. `trial.mjs check` records `ai.json.componentUsage`; `validate` fails on an unused declared component without a documented `componentFallbacks` entry. `node tools/results.mjs` reports catalog coverage across trials.
- Each case is built around centerpieces: c2n workspace components such as editors, planners, boards and chat (35 in `benchmark.config.json` → `components.centerpieces`, grouped by kind). `trial.mjs plan` rotates in the least-tested ones, one kind at a time (simple 1, medium 2, complex 3); the Product Owner chooses the product to need them, gives each a screen (`ui.screens[].centerpiece`) with must requirements, and verifies its full interactions and persistence (`centerpieces` check).
- **Discovery before coverage.** The frozen prompt describes every expected component as a need, without tag names. The first-attempt checkpoint records `ai.discovery` (expected components the agent found unaided, by kind), `trial.mjs reveal <trial-id>` then writes `COMPONENTS.md` with the tags, and each miss gets a cause in `ai.json.discoveryReview` (`not-searched`, `not-found`, `found-rejected`, `found-misused`). `node tools/results.mjs` compares discovery between docs and assisted trials: the difference is what the c2n skill and MCP contribute, and assisted `not-found` misses point at what they fail to surface.
- The case declares `ui.surfaces`: the supporting screens real products have (simple: app frame, page layout, settings; medium adds account security, activity history, notifications; complex adds admin configuration, integrations, help, import and export), each built from listed c2n components with required ones. `check` also reports native elements that have a c2n equivalent (`header`, `nav`, `dialog`, `table`, `select`, `button`…) and `validate` requires a reason for each in `ai.json.nativeElements`.
- The case declares `ui.experience` too: the feedback and polish moments each level requires (simple 7, medium 14, complex 18: loading, empty and error states, action feedback, destructive confirmation, unsaved changes, icon-only controls, truncated text, time and number display…) with where they happen and the c2n component serving each. The Product Owner reproduces every moment (`experience-moments`) and runs `auditHints` for unnamed icon-only controls.
- The prompt asks for about 80% of the effort on UI and UX and a backend kept to framework routes, an ORM and an auth library.
- The runner splits hand-written lines into UI and backend (`codeSize.uiShare`, shown as "UI share" in results) and warns below 65%.
- The Product Owner checks every declared pattern on desktop and at 375px (`ui-patterns`) and runs a heuristic UX review of every screen (`ux-heuristics`).

## A designed, multi-screen product

Early trials passed every functional check and still looked like demos: the default theme, placeholder wording, and a whole product on one page. A case now fixes both before any code is written, checked by `trial.mjs validate-case`:

- **Screens with their own URL.** Each `ui.screens` entry has a `route`, or `within` for an overlay. A simple case needs at least 4 routed screens, medium 7, complex 12. The Product Owner opens every URL, reloads it and uses back and forward (`screens` check); tabs of one page do not count.
- **A frozen design direction.** `design` names the brand and its personality, reference products, colors, typography, density, shape, voice and at least three product-specific principles. The runner renders it into `PROMPT.md`, with craft rules for every screen, and writes `DESIGN.md`. The developer applies it through the c2n theme; anything the theme cannot express is a c2n finding.
- **Screenshots as an output.** `e2e/screens.spec.js` captures every screen with seeded data at desktop and 375px into `screenshots/`, and `trial.mjs summary` builds `SCREENS.md`, a gallery beside `SUMMARY.md` and `REPORT.md`. `validate` fails while a screen has no picture.
- **A visual review.** The Product Owner scores each screen from screenshots, 1 to 5 on hierarchy, spacing, typography, color, content, fidelity to the direction and responsive layout (`benchmark.config.json` → `design.rubric`); a score below 3 on any screen rejects the app (`visual-design` check).
- **A detector as a signal.** `node tools/trial.mjs design <trial-id> [--url URL]` runs the pinned [Impeccable](https://impeccable.style) anti-pattern detector on the source and, with `--url`, on rendered pages, and records the findings in `ai.metrics.designDetector`. It never fails a trial: on 16 December 2026 its source scan found nothing in four earlier, plain-looking apps, so it catches generated-looking patterns, not plainness.

A case also describes the product in use (`product`), so the app is seeded and tested like something people already work in:

- **Personas.** Named users with seed accounts and a workload: at least one heavy user whose screens are full and one newcomer with no records.
- **Lived-in data.** Months of history (simple 1, medium 3, complex 12), workflow states with their share of the seed, and example record titles that set the domain vocabulary; filler such as lorem ipsum or "Item 12" is rejected. The Product Owner signs in as every persona (`lived-in-data` check).
- **A lifecycle.** At least one scenario follows a single record from creation to its final state across roles and screens, each hand-over reachable through a notification or an email link.
- **A first run.** One scenario signs in as the newcomer: empty screens guide the first action.
- **System pages.** Not found, forbidden, session expired and server unavailable are designed and triggered in tests and in review (`system-pages` check).

The design direction follows the `DESIGN.md` format used by tools such as designmd.ai. Cases in `design.legacyCases` predate these rules and keep their original prompt for paired comparisons.

## Smooth with large data

For a UI-focused benchmark, performance is part of the experience. From medium up, each case declares a dataset (≥ 5,000 records for medium, ≥ 100,000 for complex, loaded by `npm run seed:perf`) and the interactions users repeat most, each with a p95 budget:

| Kind | Default p95 budget | Measured from → to |
| --- | --- | --- |
| input, drag | 50 ms | input event → visible result |
| open | 150 ms | click or shortcut → drawer, dialog or palette ready |
| filter, sort, bulk | 300 ms | input → rows and totals updated |
| navigate | 1 s; input waits ≤ 100 ms; no frame > 150 ms | input → next view's data visible, while it loads |
| refresh | 1.5 s; input waits ≤ 50 ms; no frame > 100 ms | refresh, polling, paging or live data arriving while the user works |
| animation | frame p95 ≤ 20 ms, worst ≤ 50 ms, ≤ 5% dropped, no layout properties animated | drawer, dialog, accordion, toast, reorder transitions |
| scroll | frame p95 ≤ 20 ms, ≤ 5% dropped frames | while a large list or grid scrolls |
| load | LCP ≤ 2.5 s, CLS ≤ 0.1, usable ≤ 3 s | cold load of a data-heavy screen |

Every interaction is also judged on how it feels while it happens: input-to-paint ≤ 200 ms, longest frozen frame ≤ 200 ms (≤ 100 ms while data loads), layout shift after the result appears ≤ 0.05 (no content jumping), forced synchronous layout ≤ 50 ms. While data loads, a probe schedules a task every 50 ms and records how long it waits: that is how long a click or keypress would wait, so a fetch whose parse or render blocks the main thread fails even if the data arrives quickly. Animations are checked for frame times and for animated properties: animating `width`, `height`, `top` or `margin` fails, animating `transform` or `opacity` passes. Medium cases need at least load, filter, open, input, navigate, refresh and animation measurements; complex adds sort, scroll and bulk. Measurements run in Chromium with **4x CPU throttling** to stand in for a mid-range device. `templates/perf/perf-helpers.js` measures inside the page: it timestamps the real input event, checks every animation frame until the expected UI state appears (through shadow DOM), and records long tasks, LCP and CLS. `trial.mjs perf` runs `npm run test:perf`, scores each interaction, records the results against the checked source, and `validate` refuses an accepted app that misses a budget. The Product Owner re-measures on the clean copy with `trial.mjs perf-check`. Each trial freezes its `benchmark.config.json`, so later budget changes never alter it.

## Messy data and unpredictable users

Real apps fail in the gaps between tidy demos: a 150-character category in a select, a note containing `<script>`, an amount of 999,999,999.99 JPY, a user who keeps typing while the search is still running, or who opens the dashboard before the grid has loaded. Each case therefore declares two lists, checked by `trial.mjs validate-case`:

- **`data.traits`**: the kinds of messy data the seed must contain, and where they appear. The catalog in `benchmark.config.json` `realism.dataTraits` covers long-text, unicode, rtl, missing-optional, extreme-numbers, large-option-lists, near-duplicates, many-related, date-edges, markup-like and skewed-distribution. Simple cases need at least 4 (long-text, unicode, missing-optional, markup-like), medium cases at least 7 (adding extreme-numbers, large-option-lists and date-edges) and complex cases at least 10. Seeds are generated with an open-source generator such as Faker from a fixed seed, so every run gets the same data, and the traits are spread across the dataset rather than kept on one demo row.
- **`edgeCases`** (E1, E2, …): unpredictable interactions, each with steps and an expected outcome, from the catalog in `realism.edgeCases`: stale-response, filter-churn, switch-during-load, edit-while-refresh, rapid-repeat, slow-network, server-error, back-forward, empty-and-boundary, resize-overflow, concurrent-edit and session-expired. Medium needs at least 9 cases covering the first 9 kinds plus empty-and-boundary; complex needs all 12.

Edge cases are journeys like the acceptance scenarios: each needs a Playwright workflow test titled with its ID, and `validate` fails while one is missing. `templates/starter/chaos.js` (copied to `e2e/chaos.js` and to the Product Owner's `acceptance/tests/`) makes timing reproducible:

| Helper | What it does |
| --- | --- |
| `outOfOrder(page, pattern)` | Older requests answer later than newer ones (the stale-result race when typing or changing filters) |
| `delayResponses(page, pattern, ms)` | Slow network for matching requests |
| `holdResponses(page, pattern)` | Keeps responses pending until `release()`, to switch views or type mid-load |
| `failResponses(page, pattern, { status, times, timeout })` | Server errors or timeouts, then recovery |
| `countRequests(page, pattern, method)` | Proves a double-click sends one write |
| `watchErrors(page)` | Fails on console errors and unhandled rejections (cancelled fetches excluded) |
| `auditOverflow(page)` / `expectNoOverflow(page)` | Finds text that spills out of its box, is clipped without an ellipsis, is truncated with no way to read the full value, or makes anything wider than the viewport, including inside c2n shadow roots |

The starter smoke test already runs `expectNoOverflow`. On a demo page the helpers caught every planted bug (an older search result overwriting the newer one, a double POST, an injected `<script>`, and all four overflow kinds) and reported nothing on the fixed page. On a real c2n starter they found that `c2-button` with a long label does not wrap at 375px and pushes the page 351px wider than the viewport. That is the kind of c2n gap these cases exist to surface. The Product Owner adds two review checks, `data-variance` and `edge-cases`, and reproduces every E case in blind acceptance tests.

## Full-stack applications, run locally

Each trial builds the stack a production app of its kind would really have, so c2n is exercised in the flows where real gaps appear: sign-in and session expiry, server validation errors, notifications, uploads, loading and empty states, role-dependent screens and permission errors. **The only limit is that everything runs on one machine**: external services are replaced by local substitutes, started by `npm run dev` and Docker Compose.

| Concern | Required | Local substitute examples |
| --- | --- | --- |
| Backend, database, auth | Every level (`stack`), never `none` or browser-only | PostgreSQL / SQLite, Better Auth / Auth.js / custom sessions |
| Supporting services | `services` in the case, only when they serve the experience; ≥1 for complex | Mailpit (email), MinIO (S3), Keycloak or Dex (OAuth/SSO), Redis (queues, cache), Meilisearch (search), stripe-mock (payments) |
| Authorization | Server-enforced roles from medium, account lifecycle for complex | — |
| Production baseline | `realApp` in every case, checked at validation | Migrations, seed script, `.env.example`, one-command `dev`, health endpoint, logs, error handling, security headers, rate limiting, README |

Integration tests call the API and local services directly (401/403 responses, mail in Mailpit), and browser tests sign in through the c2n UI. `trial.mjs start` rejects a case that misses any of this, and `validate` checks the baseline files and scripts.

## Open-source libraries first

Trials should look like real projects, which assemble maintained libraries rather than rewriting them. Custom code is for domain logic, glue and c2n gaps.

- Every case requires these concerns: validation, migrations, logging, rate limiting, security headers and CSRF, plus the client of each supporting service (email, object storage, queue, search, cache, identity provider…). `benchmark.config.json` → `libraries.concerns` lists the libraries and framework features that satisfy each, such as zod, drizzle-kit, pino, rate-limiter-flexible, helmet, nodemailer, @aws-sdk/client-s3, bullmq or alembic.
- `trial.mjs stack <id>` reports each concern as `library`, `framework` or `missing`, the license of each npm dependency, and hand-written line counts.
- `validate` fails on a missing concern unless `ai.json.customImplementations` has `{ concern, reason, files, librariesConsidered }` for it, and warns on non-OSI licenses.
- The Product Owner's `library-use` check reads the source for unjustified rewrites that package detection cannot see (hand-made date pickers, CSV parsers, crypto and so on).
- For UI, c2n comes first. A missing c2n capability is a finding to record; a library that works with web components is preferred over writing a custom widget.

**Prefer specialized c2n components.** Before choosing a generic field, native control or custom composition, inspect the pinned package's public component catalog and types for a control designed for the task. Use it when it meets the case, including keyboard, touch and accessibility needs. For example, prefer `c2-password-field` for passwords and `c2-search-field` for search over changing the type of `c2-text-field`. Exercise the specialized behavior in a workflow. For each fallback, record the candidate, specific unmet requirement or reproducible issue, source location and chosen alternative in `REPORT.md`.

## Skill and MCP improvements

**Review the shared skill and MCP server separately.** Every trial must propose an evidence-backed improvement to the `c2n-components` authoring skill and another to the c2n MCP server. Record both in `ai.json.toolingReview`. In docs mode keep both tools disabled and label recommendations as hypotheses based on observed app or discovery problems. Never infer a tool failure from a trial that did not use it.

For each of `toolingReview.skill` and `toolingReview.mcp`, set `usage` (`excluded` in docs mode, or `used`, `unavailable`, `unused` in assisted mode), `priority`, `finding`, `evidence` (a nonempty trial-relative file), `proposal` and `verification`. Trace a concrete discovery or API mistake to its impact. Propose a specific instruction or example for the skill and a specific query, ranking or response change for MCP. Give a reproducible task and expected result for each. When a tool was used, describe its actual behavior. When it was unavailable or unused, explain why and keep the proposed change hypothetical.

Run `node tools/trial.mjs summary <trial-id>` before independent review and again after the verdict. It writes the recommendations to `SUMMARY.md` and updates the marked section in `REPORT.md` from the metadata. Keep hand-written analysis outside those markers. Revisit the proposals when the Product Owner finds a missed component. Validation and finish require current recommendations in both files.

## Product Owner acceptance

The Product Owner agent does not accept an app by reading the developer's logs. It runs it:

1. `trial.mjs review-start` opens a round with every scenario, requirement, production-baseline item and required check marked `pending` in `review.json`.
2. It writes **blind acceptance tests** in `acceptance/` (Playwright UI and API tests, one per scenario) from `case.json` alone, without reading the developer's tests.
3. `trial.mjs review-copy` gives it a **clean copy** without dependencies, env files, databases or evidence; it installs, starts services, migrates, seeds and runs the app from the README only.
4. It runs its tests and **probes** anonymous and wrong-role API access, keyboard-only and 375px journeys, axe accessibility and local services (Mailpit and so on), saving logs and screenshots in `review/`.
5. The reviewer audits specialized controls and fallback decisions against the installed package and the running UI, recording evidence for `component-selection`. An unjustified generic substitute fails the check.
6. `trial.mjs review` checks that every item has a result and existing evidence, derives the verdict (`accepted` only if everything passes), binds it to the hash of the source from the developer's last final check, and records per-requirement `acceptance` in `ai.json`.

`validate` fails without a recorded review, if the source changed after it, or if the review covers code other than the last final check. A rejection counts as a correction cycle and needs a new round. Rounds are paced: while fixing, the developer runs only the affected tests and `perf --only … --quick`, and runs the full final check and perf once per round (the `rounds` section of `benchmark.config.json`, with a 90-minute time box). From round 2 on, the Product Owner re-checks what failed and what the changed source files touch, carries the other passed audits over (`carriedFrom`), and still runs the clean checkout and the full blind suite. A criterion that fails only because of a reproduced c2n defect, logged by the developer, is recorded as `c2n-defect` and does not reject the app; c2n defects are reported, never worked around. After three correction rounds that still end in rejection, the trial stops with `trial.mjs finish ID --rejected` and the remaining failures are reported as app or c2n defects. Each trial therefore reports two success rates: the developer's tests (**Final**) and the Product Owner's blind run (**PO acceptance**). The gap shows misunderstood or untested requirements. In Claude Code the Product Owner is a subagent in the same workspace, so blindness relies on its instructions; run it in a separate session for stronger isolation.

## Choosing the technical stack

Add stack words after the complexity to pin layers; leave them out to let the trial decide:

```text
/c2n-benchmark medium                                   # frontend from rotation, rest chosen by the Product Owner
/c2n-benchmark medium nextjs postgresql                 # Next.js and PostgreSQL fixed; backend, ORM and the rest are the AI's choice
/c2n-benchmark complex sveltekit fastapi postgres orm=sqlalchemy
/c2n-benchmark medium assisted react backend=hono sqlite
```

| Who decides | What | How it is recorded |
| --- | --- | --- |
| You | Any layer you name. Known names map to a layer automatically (`nextjs` → frontend, `postgres` → database, `drizzle` → orm, `fastapi` → backend, `better-auth` → auth); otherwise write `layer=choice`. | `origin.stackPins` and `stack.<layer>.source = "user"` in the case; `start` refuses a case that drops a pin |
| Rotation | The frontend when you name none: the least-tested framework in `benchmark.config.json` → `stack.rotation`, so coverage spreads across vanilla, React, SvelteKit, Next.js, Vue, Svelte, Angular and Lit | `source = "rotation"` |
| Product Owner | Remaining required layers (frontend, backend, database, auth), each with a rationale | `source = "ai"` |
| Developer | Any other dependency: Drizzle, Prisma, Zod, FastAPI, styling, test tools | Detected from every `package.json`, `requirements*.txt` and `pyproject.toml` into `ai.json.stack.additionalDependencies` |

`node tools/trial.mjs plan --complexity medium --stack "nextjs postgresql"` shows the result before a case is written, and `node tools/trial.mjs stack <trial-id>` shows what an app really uses. `validate` fails when the frontend or a pinned layer is missing from the app's dependencies and warns for other changes. To support a new framework or tool, add it to `stack.frontends` or `stack.known` in `benchmark.config.json` with its detection packages and aliases.

Non-vanilla apps keep a small root `package.json` contract (`build`, `test`, `test:e2e`, `serve:e2e`) and put the scaffolded framework in `web/` and any separate backend in `api/`. Scripts start their own database, for example a disposable PostgreSQL cluster, so checks run unattended.

## Trial catalog

Completed, blocked, rejected and unfinished trials, newest last. An unfinished trial was accepted by the Product Owner but misses a recorded performance budget (`trial.mjs finish ID --unfinished`). Add a row when a trial finishes; `node tools/results.mjs` gives the full comparison table.

| Trial | Case | Complexity | Stack (frontend / backend / db) | Mode | Agent / model | c2n | First attempt | Final | PO acceptance | Verdict | App lines (custom) | UI share |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [Seedbank](apps/seedbank-v1-codex-docs-20261212153613-58b57f/SUMMARY.md) | seedbank-v1 | medium | Vite / none / localStorage | docs | Codex / GPT-6 | 1.0.36 | 5/6 | 6/6 | [6/6](apps/seedbank-v1-codex-docs-20261212153613-58b57f/REPORT.md#product-owner-review) | accepted | — | — |
| [Repair Desk](apps/repair-desk-v1-codex-docs-20261212162020-821fbf/SUMMARY.md) | repair-desk-v1 | medium | SvelteKit / SvelteKit server / PostgreSQL | docs | Codex / GPT-6 | 1.0.36 | 0/8 (untested) | 8/8 | 8/8 | accepted | 1255 (2) | 89% |
| [Permit routing studio](apps/permit-routing-v1-claude-docs-20261212213510-79be97/SUMMARY.md) | permit-routing-v1 | medium | Vanilla / Fastify / PostgreSQL | docs | Claude Code / see ai.json | 1.0.36 | 10/11 | 11/11 | [7/11](apps/permit-routing-v1-claude-docs-20261212213510-79be97/REPORT.md#product-owner-review) | rejected (stopped after 2 rounds) | 3730 (7) | 77% |
| [Folio](apps/folio-v1-codex-docs-20261212195644-017ef2/SUMMARY.md) | folio-v1 | complex | SvelteKit / SvelteKit server + PostgREST / PostgreSQL | docs | Codex / GPT-6 | 1.0.36 | 0/13 (untested) | 13/13 | 13/13 | accepted | 2071 (1) | 84% |
| [Bayline](apps/dock-booking-v1-claude-docs-20261216043038-00d216/SUMMARY.md) | dock-booking-v1 | medium | React / Hono / PostgreSQL | docs | Claude Code / claude-fable-5-2 | 1.0.36 | 3/12 | 12/12 | [12/12](apps/dock-booking-v1-claude-docs-20261216043038-00d216/REPORT.md#product-owner-review) | accepted in round 4; unfinished: [P8 missed](apps/dock-booking-v1-claude-docs-20261216043038-00d216/REPORT.md#trial-outcome-unfinished) (c2-chat-message-list) | 4300 (1) | 70% |
| [Foil print holds](apps/foil-v1-codex-docs-20261217053706-c68257/SUMMARY.md) | foil-v1 | medium | SvelteKit / SvelteKit server / PostgreSQL | docs | Codex / GPT-6 | 1.0.40 | 4/8 | 8/8 | [8/8](apps/foil-v1-codex-docs-20261217053706-c68257/REPORT.md#product-owner-review) | rejected in round 4 · [1/7 performance budgets](apps/foil-v1-codex-docs-20261217053706-c68257/REPORT.md#trial-outcome) · [Screens](apps/foil-v1-codex-docs-20261217053706-c68257/SCREENS.md) | 1641 (0) | 82% |
| [Cedar tutoring desk](apps/cedar-v1-codex-docs-20261217095415-89a3aa/SUMMARY.md) | cedar-v1 | complex | SvelteKit / SvelteKit server / PostgreSQL | docs | Codex / GPT-6 | 1.0.41 | 1/12 (1 untested) | 10/12 | [9/12](apps/cedar-v1-codex-docs-20261217095415-89a3aa/REPORT.md#product-owner-review) | rejected in round 4 · [2/12 performance budgets](apps/cedar-v1-codex-docs-20261217095415-89a3aa/SUMMARY.md#performance) · [Screens](apps/cedar-v1-codex-docs-20261217095415-89a3aa/SCREENS.md) | 2224 (0) | 77% |

## Repository layout

| Path | Purpose |
| --- | --- |
| `cases/` | Reusable product specifications and acceptance criteria |
| `apps/<trial-id>/` | One independent app, its source, tests, `ai.json`, `SUMMARY.md` and `REPORT.md` |
| `tools/trial.mjs` | Plan the stack, allocate, checkpoint and validate trials |
| `tools/stack.mjs` | Stack pins, framework rotation and dependency detection |
| `tools/results.mjs` | Summarize and compare completed trials |
| `templates/REPORT.md` | Detailed feedback report template |
| `templates/acceptance/` | Product Owner blind acceptance-test project copied into each trial at review time |
| `tools/perf.mjs` | Performance interactions, budgets and scoring |
| `tools/patterns.mjs` | Repeated c2n compositions and new component proposal checks |
| `tools/components.mjs` | c2n catalog coverage: case declarations, focus rotation, usage scan and enforcement |
| `tools/realism.mjs` | Data traits and edge cases: validation and prompt section |
| `templates/starter/chaos.js` | Edge-case helpers: racing, slow and failing responses, double submits, overflow audit |
| `templates/perf/` | In-page performance harness and example measurement |
| `tools/review.mjs` | Acceptance review rounds, clean copies and source-bound verdicts |
| `templates/starter/` | Playwright config and axe smoke test copied into apps whose case needs browser or accessibility tests |
| `benchmark.config.json` | c2n version selector, pinned Playwright and axe versions, the complexity rubric and the stack catalog |
| `BASELINE.md` | Verified build baseline for the minimal starter |
| `.agents/skills/c2n-benchmark/` | Codex benchmark skill |
| `.claude/skills/c2n-benchmark/` | Claude Code benchmark skill |
| `.agents/roles/product-owner.md` | Independent product review contract |

The starter is intentionally small. Each case records its stack layer by layer, as described above. Each app must import and use real c2n components. No central app dependency tree is shared. Commit each app's lockfile and report.

## Scenario generation

`cases/expense-v1.json` is a fixed example for controlled comparisons. It defines a product, scale, architecture, requirements and test journeys. It is not the only scenario and is not automatically selected when you request a complexity level.

For `$c2n-benchmark medium`, the Product Owner agent chooses a new product and writes a new case with a unique ID, sized by the complexity rubric in `.agents/roles/product-owner.md` (enforced by `trial.mjs start` from `benchmark.config.json`). The case records the original short request, the Product Owner's detailed specification and acceptance journeys. `trial.mjs start` validates that every requirement has a journey, then renders `apps/<trial-id>/PROMPT.md`. This is the full developer prompt; its hash is stored and validated so later fixes or paired test conditions cannot quietly change it. The AI creates the scenario; the CLI freezes and checks it.

## Trial protocol

1. The Product Owner role writes or selects a case with measurable acceptance criteria, user scale, data volume and performance targets. Freeze the case before implementation.
2. Record agent, model, c2n version, condition, available tools and a unique trial ID. Start with `node tools/trial.mjs start --case <case-id> --mode docs|assisted --agent codex|claude --model <model>`. By default, `start` resolves the npm `latest` tag for `@c2n/components` once and pins the exact version in the trial’s `ai.json` and `benchmark.config.json`. For a paired comparison or offline start, pass `--c2n-version X.Y.Z` with the first trial’s exact version. If npm lookup fails, the runner stops before creating a trial.
3. Implement the app. Before fixing the first implementation, run `node tools/trial.mjs check <trial-id> --phase first`, record each requirement's first-attempt result, and call `node tools/trial.mjs checkpoint <trial-id>`. Do not rewrite this checkpoint.
4. Fix and retest. Complete the [skill and MCP review](#skill-and-mcp-improvements) and run `trial.mjs summary` before independent review. Record correction cycles, API mistakes, documentation lookups, component coverage, human intervention, performance and evidence in `ai.json` and `REPORT.md`.
5. Have the Product Owner run its acceptance review (see above) and record an `accepted`, `rejected` or `blocked` verdict with `trial.mjs review`. Iterate on rejections, retaining failed findings in the report.
6. Run the final check and `node tools/trial.mjs measure <trial-id>` after a successful build. Run `node tools/trial.mjs design <trial-id>` to record the design detector's findings; `summary` also writes `SCREENS.md` from the screenshots of every screen. Generate `SUMMARY.md`, run `node tools/trial.mjs validate <trial-id>` and `npm test`, then call `node tools/trial.mjs finish <trial-id>`. Push the completed app and updated catalog. If a metric is unavailable, use `null` and explain why.

The CLI can also be used directly:

```bash
node tools/trial.mjs plan --complexity medium --stack "nextjs postgresql"
node tools/trial.mjs start --case expense-v1 --mode docs --agent codex --model gpt-6
node tools/trial.mjs check <trial-id> --phase first   # build, npm test if present, workflow tests (test:e2e); --timeout <s>
node tools/trial.mjs checkpoint <trial-id>
node tools/trial.mjs check <trial-id> --phase final
node tools/trial.mjs measure <trial-id>
node tools/trial.mjs validate-case <case-id>          # check a case before starting a trial
node tools/trial.mjs patterns <trial-id>             # repeated c2n compositions: candidates for new c2n components
node tools/trial.mjs components <trial-id>           # c2n components used in the UI source, by family
node tools/trial.mjs reveal <trial-id>               # after the first-attempt checkpoint: write COMPONENTS.md with the expected components
node tools/trial.mjs perf <trial-id>                # after npm run seed:perf: measures P1, P2… against budgets
node tools/trial.mjs perf-check <trial-id> --file review/perf.jsonl   # Product Owner: score its own measurements
node tools/trial.mjs stack <trial-id>
node tools/trial.mjs summary <trial-id>           # Render skill and MCP proposals for review
node tools/trial.mjs review-start <trial-id>      # Product Owner
node tools/trial.mjs review-copy <trial-id>       # Product Owner: clean copy to start from the README
node tools/trial.mjs review <trial-id>            # Product Owner: record and bind the verdict
node tools/trial.mjs summary <trial-id>
node tools/trial.mjs validate <trial-id>
node tools/trial.mjs finish <trial-id>
node tools/results.mjs expense-v1
```

For a new request such as `medium`, the agent creates a new case and freezes it before building. Trial IDs are unique, so runs never overwrite one another.

## Measurement rules

Measure requirements at first attempt and final result separately. Use the same case for cross-agent or tool comparisons. Capture build and test commands, exit codes, logs and dates. Tests are workflow tests: one Playwright journey per acceptance scenario, titled with its ID, through the real UI and backend. Unit tests are optional and discouraged. The runner reads the Playwright JSON report, records which scenarios each check covered, and fails final validation while any scenario lacks a workflow test, so a checkpoint cannot pass on tests that never exercised the scenarios. Distinguish observed failures from inferred problems. Do not invent token counts, elapsed time, p95 latency or MCP usage; report `null` when the host does not expose them. Record the c2n version used by each app and note version drift before comparing results. See the skill for the complete workflow and report contract.

Each finished trial includes at least one evidence-backed c2n improvement proposal and a concrete improvement to the agent's own process. The generated `SUMMARY.md` presents both; `REPORT.md` supplies reproduction and verification details.

### New component proposals from repeated patterns

When an app keeps building the same thing out of c2n parts, that is a missing c2n component. Every `check` runs `tools/patterns.mjs` over the app's UI source (HTML, JS/TS template strings, JSX, Svelte, Vue, Astro; not tests or backend) and records `ai.json.repeatedPatterns`:

- **repeated-markup**: the same element structure containing at least two c2n elements, written in three or more places, for example `div(c2-search-field,c2-select,c2-chip-group(c2-chip))` above every grid. Smaller repeats inside a larger one are not reported separately.
- **wrapper-component**: an app component or custom element that combines two or more c2n elements and is used from two or more files, for example `EmptyState wraps c2-button, c2-icon`.

`node tools/trial.mjs patterns <trial-id>` shows the current list. For each repeat that deserves a component, the agent adds an entry to `ai.json.componentProposals`:

```json
{ "name": "c2-filter-bar", "priority": "P2",
  "summary": "A responsive filter bar that collapses into a drawer at 375px.",
  "pattern": "search field, status select and chip group above every grid",
  "occurrences": [{ "file": "src/views/expenses.js", "line": 3 }, { "file": "src/views/reports.js", "line": 3 }],
  "replaces": ["c2-search-field", "c2-select", "c2-chip-group"],
  "whyNotComposition": "Each view re-implements collapsing, clear-all and URL sync.",
  "api": { "properties": ["filters", "collapsed"], "events": ["c2-filter-change"], "slots": ["default", "actions"] } }
```

`validate` checks the tag name is a new `c2-*` name, not one the installed c2n package already ships (read from its `custom-elements.json`; changes to existing components belong in `improvementProposals`). It also checks that each proposal has at least two occurrences in files that exist, and an API sketch. When repeats were found but no component is proposed, `componentProposalsNote` must say why. `SUMMARY.md` lists the proposals, and `npm run results` ranks them across trials. A component proposed by several independent trials, on different frontends, is the strongest signal for the c2n roadmap.

This repository evaluates AI use of c2n. The [c2n component lab](https://github.com/code2nguyen/web-components/tree/develop/lab) in the library repo separately tests component behavior in product scenarios. Findings here can be proposed upstream with a reproduction, impact and suggested fix.

## Completed trials

See the [Trial catalog](#trial-catalog) for first attempts, stack details and blocked trials. Each result shows the Product Owner verdict and final requirement count.

| Application | Scope | Mode | Result | Findings |
| --- | --- | --- | --- | --- |
| [Seedbank](apps/seedbank-v1-codex-docs-20261212153613-58b57f/SUMMARY.md) | Medium · garden seed inventory | Codex GPT-6 · docs · c2n 1.0.36 | Accepted · 6/6 | [Report](apps/seedbank-v1-codex-docs-20261212153613-58b57f/REPORT.md) |
| [Repair Desk](apps/repair-desk-v1-codex-docs-20261212162020-821fbf/SUMMARY.md) | Medium · bicycle repair tickets | Codex GPT-6 · docs · c2n 1.0.36 | Accepted · 8/8 | [Report](apps/repair-desk-v1-codex-docs-20261212162020-821fbf/REPORT.md) |
| [Folio](apps/folio-v1-codex-docs-20261212195644-017ef2/SUMMARY.md) | Complex · museum exhibition planning with PostgREST and Better Auth | Codex GPT-6 · docs · c2n 1.0.36 | Accepted · 13/13 | [Report](apps/folio-v1-codex-docs-20261212195644-017ef2/REPORT.md) |
