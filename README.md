# c2n app benchmarks

Independent applications built with [`@c2n/components`](https://github.com/code2nguyen/web-components) to measure how effectively AI coding agents can use c2n and to produce actionable library feedback.

## Run a trial

In a fresh Codex session, invoke `$c2n-benchmark simple`, `$c2n-benchmark medium`, or `$c2n-benchmark complex`. In Claude Code, use `/c2n-benchmark` with the same argument. The agent chooses the product, users, feature set, architecture, data, performance targets and tests, then builds one app at a time. It records a first-attempt checkpoint before corrections, validates the final app, and writes reports.

For a controlled comparison, reuse one case and run each condition in a **fresh session** with the same model version and c2n package version:

```text
$c2n-benchmark expense-v1 docs
$c2n-benchmark expense-v1 assisted
/c2n-benchmark expense-v1 docs
/c2n-benchmark expense-v1 assisted
```

`docs` permits c2n package types, README and public documentation. `assisted` also permits the official `c2n-components` skill and c2n MCP. The benchmark skill itself is available in both conditions. Record the exact tools available; never claim an unavailable tool was used.

## Repository layout

| Path | Purpose |
| --- | --- |
| `cases/` | Reusable product specifications and acceptance criteria |
| `apps/<trial-id>/` | One independent app, its source, tests, `ai.json`, `SUMMARY.md` and `REPORT.md` |
| `tools/trial.mjs` | Allocate, checkpoint and validate trials |
| `tools/results.mjs` | Summarize and compare completed trials |
| `templates/REPORT.md` | Detailed feedback report template |
| `BASELINE.md` | Verified build baseline for the minimal starter |
| `.agents/skills/c2n-benchmark/` | Codex benchmark skill |
| `.claude/skills/c2n-benchmark/` | Claude Code benchmark skill |
| `.agents/roles/product-owner.md` | Independent product review contract |

The starter is intentionally small. An agent may choose a frontend framework, backend and database that suit its case. Each app must import and use real c2n components. No central app dependency tree is shared. Commit each app's lockfile and report.

## Trial protocol

1. The Product Owner role writes or selects a case with measurable acceptance criteria, user scale, data volume and performance targets. Freeze the case before implementation.
2. Record agent, model, c2n version, condition, available tools and a unique trial ID. Start with `node tools/trial.mjs start --case <case-id> --mode docs|assisted --agent codex|claude --model <model>`.
3. Implement the app. Before fixing the first implementation, run `node tools/trial.mjs check <trial-id> --phase first`, record each requirement's first-attempt result, and call `node tools/trial.mjs checkpoint <trial-id>`. Do not rewrite this checkpoint.
4. Fix and retest. Record correction cycles, API mistakes, documentation lookups, component coverage, human intervention, performance and evidence in `ai.json` and `REPORT.md`.
5. Have the Product Owner role review acceptance criteria and give an `accepted`, `rejected` or `blocked` verdict. Iterate on rejections, retaining failed findings in the report.
6. Run the final check and `node tools/trial.mjs measure <trial-id>` after a successful build. Generate `SUMMARY.md`, run `node tools/trial.mjs validate <trial-id>` and `npm test`, then call `node tools/trial.mjs finish <trial-id>`. Push the completed app and updated catalog. If a metric is unavailable, use `null` and explain why.

The CLI can also be used directly:

```bash
node tools/trial.mjs start --case expense-v1 --mode docs --agent codex --model gpt-6
node tools/trial.mjs check <trial-id> --phase first
node tools/trial.mjs checkpoint <trial-id>
node tools/trial.mjs check <trial-id> --phase final
node tools/trial.mjs measure <trial-id>
node tools/trial.mjs summary <trial-id>
node tools/trial.mjs validate <trial-id>
node tools/trial.mjs finish <trial-id>
node tools/results.mjs expense-v1
```

`cases/expense-v1.json` is a fixed example for comparisons. For a new request such as `medium`, the agent creates a new case and freezes it before building. Trial IDs are unique, so runs never overwrite one another.

## Measurement rules

Measure requirements at first attempt and final result separately. Use the same case for cross-agent or tool comparisons. Capture build and test commands, exit codes, logs and dates. Distinguish observed failures from inferred problems. Do not invent token counts, elapsed time, p95 latency or MCP usage; report `null` when the host does not expose them. Record the c2n version used by each app and note version drift before comparing results. See the skill for the complete workflow and report contract.

Each finished trial includes at least one evidence-backed c2n improvement proposal and a concrete improvement to the agent's own process. The generated `SUMMARY.md` presents both; `REPORT.md` supplies reproduction and verification details.

This repository evaluates AI use of c2n. The [c2n component lab](https://github.com/code2nguyen/web-components/tree/develop/lab) in the library repo separately tests component behavior in product scenarios. Findings here can be proposed upstream with a reproduction, impact and suggested fix.
