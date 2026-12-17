# Round 2 acceptance notes

## Reproduction

The Product Owner installed the README dependencies in a second clean review copy and started the documented dev command. PostgreSQL and MailDev became healthy. Both migrations ran before seeding. Anonymous list access returned 401, learner access to administration returned 403, and reset mail appeared in MailDev. The suite used the local Chromium executable and the README password through the test environment.

## Reading the evidence

The original 42-test run in blind2.txt and acceptance-results.json includes all scenarios, both widths and separate route and availability checks. The two performance entries in that run were skipped intentionally because timing is measured in isolation. The browser suite recorded 36 passes and four failures. The follow-up probes below supersede the corresponding failures.

- routes2.txt repeats desktop URL access with a wait after back and forward. Navigation had been racing the next visit.
- updated2.txt repeats S2 using the keyboard to activate Copy. A pointer aimed at the internal button hit its host. The sheet still needs a pointer to open because the table does not emit row-activate from Enter on a focused data cell. Both widths completed the rest of the flow with the pointer. The same file records the separate unavailable-service, authorization and data probes.
- lifecycle2.txt repeats S4 at both widths. Keyboard movements targeted the list item instead of the title span. The extended time allowance let the history screenshot finish. Unique future booking dates avoided shared slots and an intentional overlap returned 409. The test captured the final history and checked a learner write could not succeed.
- All twelve edge journeys completed at desktop and mobile in blind2.txt. E12 expects a 401 when the session is deliberately removed. It verifies the draft title after signing back in. E2 retained the new query while paging and E11 showed the latest saved notes without replacing the unsaved draft.
- traits.jsonl records mobile and desktop drawer text and overflow observations. A title cut short in a grid cell was readable in the drawer, including the 150-character token, accents, Japanese, mixed RTL and literal markup. The grid's internal truncation and visually hidden labels appear in the raw audit. They did not hide the full value from the drawer.

## Measurement

The timing run used the separate clean copy, the 100,000-record profile, desktop Chromium, 4× CPU throttling, and a single performance test. Requests used a visible ready marker after grid rendering. Drawer open used the visible subject, input used the visible updated field, and navigation waited for the total. The animation and bulk probes repeated after the initial resets encountered overlays. Drawer sampling began from a freshly loaded queue. Bulk sampling used keyboard pagination since the selected-row action bar blocked a pointer on Next. See score2.txt and perf.jsonl for the final per-interaction observations. A budget violation is a failure even if navigation and workflow assertions otherwise pass.
