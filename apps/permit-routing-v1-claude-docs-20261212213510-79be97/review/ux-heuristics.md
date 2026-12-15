# Heuristic UX review

Every screen was walked at desktop (1280x720) and at 375px, during the acceptance journeys and by hand through screenshots.

Severity scale:
- **major**: blocks or misleads a frequent task, or loses a user's work or context;
- **minor**: friction with a workaround;
- **cosmetic**: polish only.

| # | Screen | Heuristic | Finding | Severity | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Queue | Feedback and system status | While the queue (the reviewers' main screen) loads, only a small spinner shows. No placeholder rows or groups appear, so the screen looks empty and then jumps. The case asks for content-shaped placeholders for queue rows and groups. | **major** | S5-*-01-loading.png, E6-*-01-queue-loading.png |
| 2 | Queue | Recognition over recall, consistency | After reload or a shared link, a sorted queue keeps `sort=due_at:asc` in the URL but shows rows unsorted, with aria-sort "none". The user sees an order that contradicts the address and must sort again. | **major** | E2-*-after-reload.png, acceptance-results.json (E2) |
| 3 | Sign-in | Efficiency, keyboard | Pressing Enter in the email or password field does not submit; the user must Tab to the button. Everyone hits this on every sign-in. | **major** | KB-*.png, acceptance-results.json (KB) |
| 4 | Queue (desktop) | Visibility | The Due column clips the date ("10/31/2") with no ellipsis or other way to read it. | minor | DV-desktop-01-queue.png |
| 5 | Inbox | Visibility | Long notification bodies are cut with no way to read the full text in the inbox. | minor | DV-*-10-inbox.png |
| 6 | Queue | Recognition | Applicant names truncated in cells reveal the full value only through a native title tooltip, which touch and keyboard users cannot reach. The drawer shows the full name. | minor | S5-*-05-truncated-name.png |
| 7 | Routing at 375px | Efficiency | The canvas toolbar covers the top row of steps; the user must pan before working on those steps. | minor | S1-mobile-375-07-second-context-375.png |
| 8 | Queue groups | Consistency | Each group band shows its count twice (the app's badge and the table's own count), and the text reads "1 applications". | cosmetic | S5-*-02-groups.png |
| 9 | Insights to queue | Consistency | The drill-down filter chip shows raw ISO dates ("Received 2025-11-10 – 2025-11-16") while the rest of the UI uses locale dates. | cosmetic | S8-*-05-week-queue.png |
| 10 | Header (375px) | Accessibility, consistency | The brand link has no accessible name when its text is hidden. The account button's visible initials are not part of its label. | minor (counted under accessibility) | observations.jsonl "axe *" |

## What works well

- **Error prevention.** Destructive actions are confirmed. Refusal requires a reason. Invalid service-level targets are refused before saving. Publishing is blocked with a list of the problems.
- **Recovery.** The undo toast, bulk rollback with an error, and retry on a failed load all work. Failed saves keep the edits.
- **Focus management.**
  - The drawer takes focus and returns it to the row.
  - Dialogs trap focus.
  - The background refresh keeps the selection, typed text, focus and scroll (E4).
- **Unsaved changes.** Save bars and leave warnings protect the intake form, the inspector and the settings.

Result: **fail**. Three major issues: the queue loading state, sort not restored from the URL, and Enter not submitting sign-in.
