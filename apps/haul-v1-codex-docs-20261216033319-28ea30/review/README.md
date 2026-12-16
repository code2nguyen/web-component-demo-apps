# Round 2 acceptance review

The previous round's complete outputs are under rounds/1-artifacts, including its screenshots. Resolve the review-relative references in rounds/round-1.json against that directory. The current review was isolated in a fresh copy. No developer test sources, reports of test outcomes or evidence were used.

The same case-driven scenarios were rerun with narrower locators after the first round and with additional checks of the reported failures. The API matrix exercises each role, local recovery and expiry. The browser scripts run against a seeded disposable database. They change local settings and operational records. The performance run precedes the UI suite to avoid CPU contention, using desktop Chromium at 4× slowdown with the case minimum samples or more where measurable.

## Reproduction

Start from the app README on Linux with Node 24, npm and Chromium. Run npm ci in the clean app and in web, then npm run seed:perf and npm run dev. In acceptance/ set CLEAN_ROOT to that copy's absolute path, MAIL_FILE to its web/.data/mail.jsonl and ACCEPTANCE_PASSWORD to the local seed password documented there.

```sh
export C2N_CHROMIUM_PATH=/usr/bin/chromium
npm ci
node tests/roles.mjs
C2N_PERF_JSON=$PWD/../review/perf.jsonl npm test -- performance --project=desktop
node tests/verification.mjs
npm test -- probe --workers=2
npm test -- '[ES][0-9]+.spec' --workers=2 --timeout=48000
node tests/expiry.mjs
```

Save the Playwright JSON report between each npm test invocation. The performance suite records data revisions after server responses and the displayed controls or their bound data attributes for interaction completions. A 250 ms observation interval follows each interactive result. See budgets.txt for the scored results and timings.txt for the harness run. A successful timing collector alone does not establish a performance pass.

An additional `node tests/preferences.mjs` check followed the verification script because the save bar exposes an open property without reflecting an open attribute. This check captures the dirty state, the page after navigation and the preference when the user returns. The expected disabled value for the selection probe is false because Flag selected should still be available after refresh.

## Supplemental probes

The targeted recovery runs retain the initial JSON outcome and the follow-up evidence. Run `node tests/access-retry.mjs` to test the actual inner copy button, await sign-out completion and enter reset codes using the keyboard. See access-retry.txt. Use `npm test -- 'E7.spec|S6.spec|S9.spec' --workers=2 --timeout=48000` to reproduce the targeted recheck. The edit error now returns automatically to the editable field. The initial reviewer attempted an extra Back action. The reaction picker requires selecting an emoji button within the group. Timeline actor labels are properties rather than reflected attributes. The raw original run remains in acceptance-results.json and the recheck is in targeted-results.json. Re-run the expiry probe after those workflows for fresh database readback. The first round used the same scenarios with earlier locator choices.

The original 48 browser executions recorded 37 passes. The six targeted executions passed with the revised selectors, and the supplemental access probe passed admin copy, sign-out and password recovery at both widths. Together these establish the case workflows. The additional unsaved draft, accessibility, and performance checks still fail. The reviewer stopped the local server with SIGINT after the final probes. The command chain exited with zero and PostgreSQL shut down cleanly.
