# Round 4 acceptance

The fresh copy installed successfully and ran through the README commands. The second migration added the calendar, the seed created 5,000 requests and the local health check reached PostgreSQL and MailDev. The direct probes returned 401 for a protected list and 403 for a learner accessing administrator operations. Reviewers signed in using the documented development accounts.

The browser suite passed all 48 workflow and audit probes. Six entries are reserved for timing and were skipped during the parallel workflow run. The performance test was run separately with the 100,000 profile. See blind4.txt, acceptance-results.json and performance4.txt. All 12 edge cases, the six scenarios, the empty account guide, the outage and unusual data probes, every direct route and the populated workspace probes ran at desktop and 375px.

## What changed

The server loads the profile and workspace concurrently. The grid reuses column definitions and row marks with fixed 44px rows and no column resizing. Padding changed in the action bar. The command palette stays mounted and resets on close. The guided first action still works. Both fresh registrations displayed a hotspot pointing at New request. Clicking it opened the lesson tip. Got it dismissed the guide and reloading kept it dismissed. See screenshots/feedback-desktop-open-tip.png and screenshots/feedback-mobile-375-open-tip.png.

Rapid query and sort changes, reload, browser back and forward, multiple selection, pin and undo passed after the routing changes. The queue retains semantic stage colors. A keyboard probe in S2 still needed a pointer after pressing Enter on a focused data cell failed to open details. See api4.txt. The separate accessibility audit in views.jsonl still found internal visible-label and accessible-name mismatches on the scheduler, editor and upload controls.

The direct route and supplementary settled captures were inspected at both widths in contact4.jpg. The script saved observations independently of the workflow result so axe findings are visible even when the journey succeeded. The long title audit reported clipping in grid cells at 375px. The drawer exposed the full string, including the 150-character token, accents, Japanese, mixed right-to-left text and literal markup. See traits.jsonl and screenshots/audit-*.png.

## Measurements

The clean copy used a single Chromium worker with 4× CPU throttling. Five cold loads measured usability against the rendered queue marker. Filter, sort and paging waited for the matching ready state. Drawer and command activation observed the visible title and commands. The animation probe started each sample with a fresh queue. Bulk tests used two rows per page and keyboard pagination. Input probes marked the visible field only when its typed value matched. Navigation waited for the home total. Scroll measured the actual internal grid scroller. The independent timings are in perf.jsonl and score4.txt. Workflows passing alone do not satisfy the timing criteria.

Two of the twelve budgets passed, P1 cold load and P5 search input. The others missed at least one limit. The throttled drawer animation dropped 20% of frames. The unthrottled 375px touch diagnostic after scoring opened a request, dismissed the drawer and searched for cafe. This returned 2,860 accented matches from 100,014 total records. No frame gap exceeded 50ms and there was no horizontal page shift or freeze. See phone4.txt and screenshots/phone4-*.png.
