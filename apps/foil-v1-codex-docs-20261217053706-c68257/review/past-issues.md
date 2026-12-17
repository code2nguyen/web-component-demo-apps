# Second-round verification

The clean copy used a new dedicated PostgreSQL database named foil_review2. The independent suite ran 39 checks successfully across desktop and 375px. The remaining check, Ana's first use on a phone, ran separately against a fresh seed and passed in ana.txt. Axe reported no serious or critical findings in the page walks. The search journey confirmed equal accent and plain matches and activated account copy with a pointer. All nine edge cases passed at both widths with watchErrors enabled. The grid remains horizontally scrollable inside the mobile view by design.

See score.txt for independent performance budget comparisons. Earlier observations and evidence remain under rounds/one.

## Performance diagnosis

The cold Account to Holds journey reopens Account by URL before each sample. Navigation took 824.3 ms at p95 but queued the probe for 434.6 ms. Using the links between both views in an existing session reduced that delay to 242.2 ms, still over 100 ms. Refresh retained rows but measured 115.2 ms p95 probe delay. Independent samples are in round2.jsonl and isolated.jsonl. Performance checks include the benchmark observer's own work.

Under 4× slowdown, use acceptance/tests/isolated.spec.js with ISOLATE_FOIL=1 and C2N_PERF_JSON set. The press selector with 200 choices and ten local rows took 73 ms forced layout and 264 ms input to paint at p95 without server requests. This reproduces a c2-tree-select cost. The single-field c2-sheet reached 169.4 ms total opening time but 44.2 ms forced layout and 16.8 ms animation frame time. It did not independently reproduce the full form's 76 ms layout cost and 50 ms frame times. Navigation and refresh also lack an isolated sole library cause. Performance remains a failed check.
