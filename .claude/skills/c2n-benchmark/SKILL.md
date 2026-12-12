---
name: c2n-benchmark
description: Build one independent app using c2n and measure how effectively an AI agent can discover, use and evaluate the library.
---

# c2n benchmark

## Invocation

Accept a complexity (`simple`, `medium`, `complex`) or a case ID, optionally followed by `docs` or `assisted`, optionally followed by a technical stack. If mode is omitted, use `docs` and state that choice. A complexity alone is enough: decide the product and implementation details autonomously. Work on one app trial at a time.

Examples: `medium`, `medium nextjs postgresql`, `complex assisted sveltekit fastapi postgres orm=sqlalchemy`. Every word after the complexity and mode is a stack pin. Known names (frameworks, backends, databases, ORMs in `benchmark.config.json` → `stack`) map to their layer automatically; write anything else as `layer=choice`, for example `queue=bullmq`.

## 0. Plan the stack

Run `node tools/trial.mjs plan --complexity <level> [--stack "<the user's stack words>"]` before writing the case. It returns:

- `origin.stackPins`: the user's pins. They are mandatory: copy `origin` into the case and give each pinned layer `source: "user"`.
- `stack.frontend` with `source: "rotation"` when the user pinned no frontend: the least-tested framework so far. Treat it as mandatory too, so framework coverage spreads across trials.
- `productOwnerChooses`: required layers still open (`frontend`, `backend`, `database`, `auth`). The Product Owner chooses each with `source: "ai"` and a rationale.
- `scaffold`: the official generator command for the frontend.

**Spend about 80% of the effort on UI and user experience, 20% on the backend.** The case marks each requirement `focus: "ui"` or `"backend"` (at least 75% UI) and lists `ui.screens` and `ui.patterns`. Build every pattern completely with c2n (keyboard, touch, focus, loading, empty and error states, 375px), keep the backend to framework routes, an ORM and an auth library, and record c2n gaps met in complex UI. The runner splits hand-written lines into UI and backend (`codeSize.uiShare`) and warns when UI falls below 65%.

**Prefer open-source libraries over hand-written code.** Write custom code only for domain logic, glue and c2n gaps. Common infrastructure (validation, migrations, logging, rate limiting, security headers, CSRF and the client of every supporting service) must come from a maintained, OSI-licensed library or a framework feature; `trial.mjs stack` shows which concerns are covered. A custom implementation needs an `ai.json.customImplementations` entry `{ concern, reason, files, librariesConsidered }`, otherwise `validate` fails. For UI, use c2n first; when c2n lacks something, record the gap and prefer a web-component-friendly library to custom code. The runner records hand-written line counts (`metrics.firstCodeSize`, `metrics.finalCodeSize`) and dependency licenses.

Beyond the stack in the case, the developer may add any dependency that serves the requirements (ORM, validation, auth, styling, test tools, a Python backend such as FastAPI). Do not ask the user about these. The runner detects every dependency and records it in `ai.json.stack`; explain each significant choice in REPORT.md.

## 1. Product Owner and frozen case

Read `AGENTS.md` and `.agents/roles/product-owner.md`. If the host supports a separate agent, delegate the Product Owner role to it for case drafting and final acceptance review. Ask it to write the specification and requirements, but keep implementation with the developer. If no separate agent is available, perform the role and mark `reviewer.independent` false in `ai.json`.

For a named case, read `cases/<id>.json`. For a complexity-only request, **create a new case and product** with a unique ID; do not reuse `expense-v1` or any other existing app. Store the user's original short request in `origin.request`. Decide users, expected concurrency, features, business rules, the open stack layers from the plan, seed data, dataset size, performance targets and test strategy. Write the stack as `stack.<layer> = { choice, source, rationale }`; use the canonical names from the plan or the config catalog. Every trial is a full-stack application whose only limit is that it runs entirely on this machine: backend, server-side database and authentication at every level; `services` for every supporting integration (email, storage, queue, search, identity provider…) with a local substitute such as Mailpit, MinIO or Keycloak; `auth` (methods, session, one seed account per role); `realApp` copied from the plan; and requirements tagged with the rubric's `areas` (see `.agents/roles/product-owner.md`). Explain the overall shape in `architecture.rationale`. `trial.mjs start` rejects a case that drops or changes a user pin. Write concrete `testScenarios` with steps and expected outcomes that cover every requirement. Size the case with the complexity rubric in `.agents/roles/product-owner.md`; `trial.mjs start` rejects a case outside it. Use `expense-v1` only as a schema example. Freeze the case before implementation; do not rewrite it to make failures pass. Have the Product Owner validate that each must-have requirement is testable.

## 2. Condition and trial identity

Run the trial from a fresh agent session when making a controlled comparison. The `docs` condition permits the `@c2n/components` package, its types, README and public docs, but no c2n authoring skill or c2n MCP. The `assisted` condition adds the official `c2n-components` skill and c2n MCP if available. The benchmark skill and this repo's instructions apply in both conditions. Do not copy component API hints from an assisted run into a docs run. In `assisted`, use the official `@c2n/skill` installer inside the trial app; check its current instructions before relying on MCP. Record if the skill or MCP could not be activated.

Record exact agent, model, model version if exposed, c2n package version, condition, case ID, stack and available tools. Keep these, including the stack, fixed in a paired comparison. Run:

```bash
node tools/trial.mjs start --case <case-id> --mode docs|assisted --agent codex|claude --model <model-id>
```

The command prints the unique trial ID and creates `apps/<trial-id>/`. It renders `PROMPT.md` from the frozen case and records its hash. Use that exact prompt for development in both `docs` and `assisted` conditions; the only difference is tool availability. Install dependencies there and commit the lockfile. Implement every `realApp.baseline` item and run services through Docker Compose or local processes (start the Docker daemon with `dockerd` if it is not running; Docker Hub images are reachable). Build the sign-in, account and role-dependent screens with c2n components like the rest of the UI, enforce every auth rule on the server, and seed the case's accounts with development passwords documented in the app README. Record c2n gaps met in auth flows (form validation, password fields, error summaries, focus after redirects) like any other finding. For a `vanilla` frontend, the starter imports the c2n theme and one real component; replace it with the app. For any other frontend, the runner writes only the root contract `package.json` (failing `build`, `test` and `serve:e2e` placeholders) and the Playwright files: scaffold the framework with its official generator into `web/` (a separate backend into `api/`), add `@c2n/components` at the exact recorded version to the package that renders UI, and wire the root scripts. `serve:e2e` must serve the whole app, backend and database included, at http://127.0.0.1:4173. Scripts must start any database they need without manual steps (for PostgreSQL: a disposable local cluster with `initdb`/`pg_ctl`, Docker, or PGlite) through `DATABASE_URL`; record the method in REPORT.md. Run `node tools/trial.mjs stack <trial-id>` at any time to see the detected stack. The starter has a Playwright `test:e2e` script with desktop and 375px projects, an axe smoke test in `e2e/` and a JSON reporter driven by `C2N_E2E_JSON`; keep the reporter. If the app has a backend, add it to `webServer` in `playwright.config.js`. If Playwright's browser is not installed, run `npx playwright install chromium` in the app or set `C2N_CHROMIUM_PATH`. Inspect actual package APIs and examples before use. Record intended versus actual APIs and documentation lookups as they occur, including failed guesses.

## 3. First attempt

Implement against the frozen case. **Test workflows, not units:** this is a benchmark app, so write one Playwright test per acceptance scenario, titled with its ID (`S3 reviewer rejects with a reason`), following the scenario through the real UI, backend and database, with `request` calls for 401/403 and axe for accessibility. Do not write unit tests for components, routes or routine code; a small one is acceptable only for intricate pure logic. A root `test` script is optional. Add the workflow tests before this checkpoint. Do not patch failures before the first checkpoint. Run `node tools/trial.mjs check <trial-id> --phase first` to capture build, `npm test` when present and `npm run test:e2e` output (`--timeout <seconds>` per command, default 600). The runner maps every scenario to the workflow tests that name it (`checks.<phase>.e2e.scenarios`) and warns about uncovered scenarios; final validation fails while any scenario has no workflow test. Set each requirement's `firstAttempt` to `pass`, `fail` or `untested` in `ai.json` with an evidence path or reason. Run `node tools/trial.mjs checkpoint <trial-id>` exactly once. It stores a timestamped, immutable snapshot of those results and the source hashes. If tests cannot run, record the blocker and mark affected requirements `untested`; do not infer a pass.

## 4. Correct, test and review

Fix failures and run `node tools/trial.mjs check <trial-id> --phase final`. Exercise keyboard and mobile behavior. After a successful production build, run `node tools/trial.mjs measure <trial-id>` for bundle size. If p95 targets are included, run a repeatable workload and record sample count, hardware/browser, method and results; otherwise use `null` and explain the gap. Track correction cycles and human interventions. Keep a log of component use, missing c2n functionality, custom implementations, MCP/skill usefulness, accessibility and performance findings.

For every case requirement, set final result and evidence, then run `node tools/trial.mjs check <trial-id> --phase final` on the exact code to review (it may be re-run; earlier runs stay in `checks.finalHistory`).

## 4b. Product Owner acceptance review

Delegate the acceptance review to the Product Owner agent (`.claude/agents/c2n-product-owner.md`, or `.agents/roles/product-owner.md` in a separate agent). Give it only the trial ID and the instruction to follow the "Acceptance review" section of its role; do not summarize your own test results or point it at your tests. It opens a round with `trial.mjs review-start`, writes blind Playwright and API acceptance tests from `case.json`, starts a clean copy from `trial.mjs review-copy` using only the app README, probes auth, keyboard, 375px, accessibility and local services, records every scenario, requirement, baseline item and check in `review.json`, and stamps it with `trial.mjs review`.

Do not edit `acceptance/`, `review/` or `review.json`. On `rejected`, fix the listed failures, rerun final checks and ask for a new round; each rejection counts as a correction cycle. Any source change after an accepted round invalidates it. If subagents are unavailable, perform the review yourself with the same steps, set `reviewer.independent` to false and never describe it as independent. Rejected or blocked findings stay visible in the report. Stop if a real blocker prevents progress and report it.

## 5. Deliverables

Each app needs a `README.md` with local commands (the Product Owner starts the app from it alone), the frozen `case.json`, tested source, `ai.json`, `SUMMARY.md` and `REPORT.md`. Add at least one evidence-backed entry to `ai.json.improvementProposals` (`priority`, `summary`, `evidence`) and one specific entry to `workflowImprovements`. `SUMMARY.md` states product scope, delivered features, Product Owner verdict, performance versus targets, first-attempt and final success rates, and recommendations. `REPORT.md` includes architecture, test commands and evidence, API mistakes, documentation lookups, component coverage, bundle and p95 measurements, missing capabilities, workarounds, priority-ranked proposals with reproduction and suggested fixes, and what the agent would change in its own workflow.

Set missing metrics to `null` with a reason. Do not fabricate token usage or elapsed time. Name actual model and tools. Run `node tools/trial.mjs summary <trial-id>` to generate the executive summary, then `node tools/trial.mjs validate <trial-id>`; fix validation errors. Run `npm test` at the repo root and `node tools/trial.mjs finish <trial-id>` to release the single-app lock. When the trial is complete, add a row to the README `Trial catalog`, commit and push to this repo. A push failure must be reported with the exact branch and error. Do not change the c2n library without a separate request.

To compare trials, run `node tools/results.mjs [case-id]`. Treat comparisons across different cases, c2n versions or model versions as descriptive only.
