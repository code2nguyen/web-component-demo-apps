# Heuristic UX review — round 2

I re-walked every screen at desktop (1280x720) and at 375px during the round-2 acceptance run.

Severity scale:
- **major**: blocks or misleads a frequent task, or loses a user's work or context;
- **minor**: friction with a workaround;
- **cosmetic**: polish only.

## Round 1 findings, rechecked

| # | Round 1 finding | Round 2 |
| --- | --- | --- |
| 1 | Queue loading showed only a spinner (major) | **Fixed.** Skeleton group bands and rows appear (S5-*-01-loading.png, E6-*-01-queue-loading.png). |
| 2 | Sort not restored from the URL after reload (major) | **Fixed.** E2 passes: aria-sort and row order match after reload. |
| 3 | Enter did not submit sign-in (major) | **Fixed.** KB passes. |
| 4 | Due column clipped the date (minor) | **Fixed** (DV-desktop-01-queue.png). |
| 5 | Inbox bodies cut without full text (minor) | **Fixed.** auditOverflow finds nothing; bodies wrap (DV-*-10-inbox.png). |
| 6 | Queue cells relied on a title attribute (minor) | **Fixed.** A c2-tooltip shows the full name. |
| 7 | Canvas toolbar covers the top row of steps at 375px (minor) | Unchanged. |
| 8 | Group count shown twice, "1 applications" (cosmetic) | Unchanged. |
| 9 | Drill-down chip shows raw ISO dates (cosmetic) | Unchanged. |
| 10 | Brand link with no name at 375px; account button label mismatch | **Fixed** (no longer reported by axe). |

## New in round 2

| # | Screen | Heuristic | Finding | Severity | Evidence |
| --- | --- | --- | --- | --- | --- |
| 11 | Every screen, cold load | Feedback and system status | On a slow network the app renders nothing until `/api/me` answers: a white page with an empty `#app`, with no frame, progress or placeholder. With 2.5 s latency the user stares at a blank page for about 2.6 s before the frame and the queue skeleton appear. | **major** | screenshots/R2-E6-desktop-00-first-700ms.png, screenshots/E6-*-00-queue-cold-600ms.png |
| 12 | Insights, settings, new application | Accessibility, consistency | Two select buttons are named differently from what they show. The insights permit-type select is labelled "Permit type" while it shows "All permit types". The phone country button is labelled "Country: France (+33)" while it shows a flag and "+33". See accessibility. | minor | observations.jsonl "axe *" |

## Overall

Result: **fail**. One major issue remains: the blank page on a cold load over a slow network. Everything else from round 1 that was major is fixed.
