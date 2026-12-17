# Fourth-round verification

The clean copy used a new foil_review4 database and all migrations, including the four recent-hold indexes. The suite passed 41 checks across desktop and 375px. Ana's mobile first use ran after a separate clean seed and passed in ana.txt. All seven business workflows and nine edge journeys passed on both viewports. No serious or critical axe violations were reported in the route walk. The search, filter and history races still reached the intended URL and records with the new request scheduling. The preloaded Holds controls did not intrude into Account on either viewport. Search returned the same 16 records for café and cafe.

See score.txt for the independent 5,000-record run with 4× Chromium CPU slowdown. The desktop measurements include the harness overhead of traversing rendered controls. Corroborating isolated probes from earlier rounds are in isolated.jsonl and isolated3.jsonl. They are separate from the fourth-round measurements.

## Performance ruling

Cold load passed. Press filtering took 313.7 ms at p95 against 300. Opening the form finished in 142.7 ms, but its forced layout took 61.2 ms against 50. Title entry regressed from 30.9 ms to 65.4 ms at p95 on this machine, exceeding 50. Account to Holds improved to 122.8 ms input delay, still above 100. Refresh queued the input probe for 99 ms against 50 despite no forced layout. Animation reached 33.4 ms per frame at p95 and 183.3 ms worst frame p95 with 6.4% dropped.

Earlier standalone tests reproduced expensive selector mounting, selector commitment and sheet opening. They did not reproduce all the measured misses for input, refresh and drawer motion. The performance criterion therefore remains failed. The evidence supports investigating layout in c2-tree-select and c2-sheet and profiling the cost of the page's full DOM during keystrokes and refresh. It does not establish a single cause for every missed budget.
