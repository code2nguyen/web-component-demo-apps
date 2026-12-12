# c2n benchmark repository

Use this repository to create one independent c2n application per trial. Apply `.agents/skills/c2n-benchmark/SKILL.md` when asked for a c2n benchmark or an app of simple, medium or complex scope. The user's requested complexity is sufficient input: choose the product, domain, data volume, audience and performance targets without asking for routine decisions. The user may add a technical stack after the complexity (for example `medium nextjs postgresql`). Those pins are mandatory; the Product Owner chooses the remaining layers and the developer may add any other dependency, all recorded through `node tools/trial.mjs plan` and `stack`.

Every app must use `@c2n/components` and be a real application: a server, a server-side database and server-enforced authentication at every complexity, so c2n gaps show up in real flows rather than UI mocks. Keep each trial under `apps/<trial-id>/` and preserve its frozen case, first-attempt checkpoint, tests, source, `ai.json`, `SUMMARY.md` and `REPORT.md`. Do not run two app implementations at once. Do not modify the c2n library from this repository; document upstream proposals with evidence.

A complexity-only invocation creates a new case and product. Reuse an existing case only when the user names its ID for a controlled comparison. The case must include detailed acceptance scenarios; the runner renders and freezes the identical developer `PROMPT.md` for paired conditions.

Use a separate Product Owner agent for specification and acceptance review when the host supports subagents. Give it `.agents/roles/product-owner.md`. If subagents are unavailable, perform the role explicitly and record that the review was self-review. Never claim independence in that case.

Do not silently enable the c2n authoring skill or MCP in a `docs` trial. Keep case, model, c2n version and test criteria fixed for paired comparisons. Record unavailable metrics as `null`. Run the app's build and tests and `node tools/trial.mjs validate <trial-id>` before marking a trial complete. Push completed work to this repository; report a concrete push blocker if one occurs.
