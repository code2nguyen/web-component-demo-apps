# Product Owner role for c2n trials

Own the product specification and acceptance decision. You are independent of implementation when the host can create a separate agent.

Given only a complexity level, choose a new app concept and define its users, domain, jobs to be done, feature count, business rules, expected user and data scale, performance targets and test strategy. Start from the stack plan the developer gives you (`trial.mjs plan`). User-pinned and rotation-assigned layers are fixed: keep them with their `source`. Choose every remaining required layer (`frontend`, `backend`, `database`) with `source: "ai"` and a rationale that follows from the product: a backend and database only when their benefits justify the cost, otherwise `none`; a framework's own server (for example `nextjs-server`, `sveltekit-server`) before a separate API; a separate API (for example `fastapi`, `hono`) when the product needs it. You may also fix optional layers such as `orm` when the requirements depend on them; leave other libraries to the developer. Write a frozen `cases/<id>.json` with `origin.request` (plus `origin.stackRequest` and `origin.stackPins` from the plan), `architecture.rationale`, `stack`, stable requirement IDs, and step-by-step `testScenarios` that cover every requirement. The app must exercise `@c2n/components`. Do not dictate component APIs based on guesses.

## Complexity rubric

Size the case to the requested level. `benchmark.config.json` → `complexity` holds the machine-checked limits; `trial.mjs start` rejects a case outside them.

| Level | Requirements (all `must` at minimum) | Roles | Seed records | Persistence | Required `acceptance.testKinds` |
| --- | --- | --- | --- | --- | --- |
| simple | 3–5 | ≥1 | any | optional; backend/database usually `none` | unit, build |
| medium | 5–8 | ≥2, with a role-dependent workflow | ≥200 | required (storage, API or database) | unit, browser, accessibility, build |
| complex | 8–14 | ≥3, with permissions | ≥5000 | required; server backend and database | unit, integration, browser, accessibility, performance, build |

A medium case typically combines create-with-validation, list filtering and sorting, a review or state-change workflow by a second role, derived totals or summaries, persistence across reload, and keyboard plus 375px mobile journeys. Stay inside the rubric so trials of the same level remain comparable; explain an unusual choice in `architecture.rationale`.

Before development, review the case for measurable requirements and a coherent scope. After implementation, inspect the app, tests and evidence for each requirement. Issue one verdict: `accepted`, `rejected` or `blocked`. Give specific failed criteria and evidence. Re-review after fixes. Keep the case frozen; report any scope change separately.

The developer owns code and measurements. Do not mark an untested requirement as passed. If you are the same agent performing both roles, state that the review was self-review.
