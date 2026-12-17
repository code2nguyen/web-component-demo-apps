# Independent product review

I wrote the journeys from the frozen case and adapted selectors after inspecting the clean application. No developer tests or test logs informed this review. Read review.json for the verdict, component-selection.md and component-coverage.md for field choices, ux-heuristics.md for reproductions and centerpieces.md for the persistence gaps.

The independent browser results deliberately retain the unsuccessful attempts. The workflow runner recorded the expected anonymous session probe, and desktop Chromium also logged missing resources. Its final watchErrors assertion therefore fails even after some business assertions succeed. Use roles.txt and verification.txt to distinguish verified behavior from test failures. Do not interpret a screenshot of a control as a pass. The workflow run used three workers. The route walk ran at two widths concurrently.

## Replay

Start a clean copy per the app README on 127.0.0.1 port 4173 and run the following in acceptance/. Set ACCEPTANCE_PASSWORD to the local seed password in that README and MAIL_FILE to the absolute path of the copy's web/.data/mail.jsonl. Use a disposable database. These checks edit records and preferences.

```sh
export C2N_CHROMIUM_PATH=/usr/bin/chromium
npm ci
npm test -- probe --workers=2
node tests/roles.mjs
node tests/verification.mjs
npm test -- '[ES][0-9]+.spec' --workers=3 --timeout=25000
C2N_PERF_JSON=$PWD/../review/perf.jsonl npm test -- performance --project=desktop
```

Each Playwright invocation overwrites acceptance-results.json. Preserve a copy between runs. The 4× CPU performance script runs separately on the seeded clean copy. The harness tracks the data revision for server completions and data attributes for typed text and selected flags. Check budgets.txt for missed and missing measurements. The workload uses 250 ms post-result observation for interactive samples.

The additional expiry probe runs with CLEAN_ROOT set to the absolute clean copy path via `node tests/expiry.mjs`. It expires one disposable registered account and verifies PostgreSQL readback. The standalone `C2N_PERF_JSON=$PWD/../review/perf.jsonl node tests/drawer.mjs` isolates P4 after the palette intercepted its first click. The performance spec now closes the palette before P4. The follow-up verification script uses role-based button names after raw-text selectors timed out.

P9 also ran in isolation via `C2N_PERF_JSON=$PWD/../review/perf.jsonl node tests/list.mjs`, loading the list route directly and checking scroll travel inside the open shadow root. For the supplemental database readback, set CLEAN_ROOT as described above. The database probe records the raw inputs in the sheet, the shift times and the reactions present at the time of inspection.

All 12 independent measurements missed at least one budget. P9 observed only 58 frames against a minimum of 100, with 183.3 ms frame p95. This sample is insufficient for acceptance. P8 detected no animation in the observation window. These are measurements of the whole application and harness under throttling, not evidence that any single component caused the delay.
The reviewer stopped npm run dev with SIGINT after the checks. The command chain exited with 130. dev.txt records the database shutdown.
