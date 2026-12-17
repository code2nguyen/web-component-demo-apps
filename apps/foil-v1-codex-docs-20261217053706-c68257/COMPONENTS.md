# Expected c2n components

Revealed after the first-attempt checkpoint. Discovery before the reveal: 39 of 42. For each missed component, add ai.json discoveryReview { tag, cause, searched, evidence }; then use every component below in the final version or record a componentFallbacks entry.

## c2n components to build with

The product is specified around these c2n components. Build each one into the workflow that names it and exercise its specialized behaviour (not only render it). A component marked focus was rotated in so the benchmark covers the whole library; give it a real role. Use any other suitable c2n component as well. If a declared component cannot meet the requirement, keep a working alternative and record `{ tag, reason, alternative, evidence }` in ai.json.componentFallbacks with the reproducible limitation; that gap is a benchmark finding. Do not replace a declared component with hand-written markup to save time.

### Centerpiece screens

These screens exist to exercise c2n's workspace components. Build each screen around its component and use its signature interactions in full (create, edit, move or connect, keyboard and touch), persist its state through the backend, and do not reduce it to a read-only widget or replace it with custom markup.

- **proof** is built around `c2-image-annotator` (regions marked and labelled on images): Mark defects and decide a hold
- **trace** is built around `c2-log-viewer` (streams of log lines searched, filtered and followed): Investigate machine events and audit changes

- Standard form controls: `c2-password-field` — reveal password (R1); `c2-search-field` — title query (R3); `c2-text-field` — title (R4); `c2-number-input` — sheets (R4); `c2-switch` — chart visibility (R8); `c2-form` — settings submission (R8)
- Buttons, menus and bulk-action bars: `c2-button` — sign in (R1); `c2-icon-button` — refresh (R3); `c2-copy-button` — hold ID (R5); `c2-save-bar` — preference edits (R8)
- Large or structured data views: `c2-table` — holds grid (R3); `c2-tree` (focus) — plant press branches (R3); `c2-log-viewer` — inspect stream (R6)
- Charts and visual analytics: `c2-bubble-chart` (focus) — risk plot (R3)
- Moving between views and sections: `c2-pagination` — pages (R3); `c2-side-nav` — primary routes (R8)
- Loading, notifications and guidance: `c2-skeleton` — loading rows (R3); `c2-banner` — error summary (R4); `c2-notification-center` — handovers (R7); `c2-toast` — read feedback and undo (R7)
- Page structure and containers: `c2-status-panel` — retry and empty (R3); `c2-app-shell` — frame (R8); `c2-page-header` — page title (R8); `c2-header` — top bar (R8); `c2-fieldset` — preference grouping (R8); `c2-card` — identity panel (R8); `c2-separator` — section rule (R8)
- Dialogs, sheets, popovers and palettes: `c2-tooltip` — refresh hint (R3); `c2-sheet` — new hold (R4); `c2-toggletip` — sheet limit help (R4); `c2-confirm-dialog` — discard edits (R8)
- Values, records and status: `c2-format-number` — sheet counts (R3); `c2-truncate` — expand long titles (R3); `c2-badge` — state (R3); `c2-avatar` — identity (R8)
- Date, time and recurrence pickers: `c2-month-picker` (focus) — batch month (R4); `c2-relative-time` — change age (R6)
- Task-specific inputs: `c2-autocomplete` (focus) — press search (R4)
- Inputs that edit structured data: `c2-key-value-editor` (focus) — machine readings (R4)
- Uploads, files, images, audio and video: `c2-image-annotator` — mark proof (R5)
- Boards, schedules and diagrams: `c2-document-checklist` (focus) — evidence availability (R5); `c2-timeline` — change history (R6)

### Standard surfaces

These supporting screens are part of the product. Build them with the c2n components listed; build the application frame and page layouts from c2n layout and navigation components, not hand-written header, nav, aside or div grids. A native element with a c2n equivalent needs an ai.json nativeElements entry { element, reason, files }.

- **app-frame** — The frame of every signed-in screen: application shell, top bar, primary navigation that adapts down to 375px, page titles and location. Here: All signed-in routes Build it with `c2-app-shell`, `c2-header`, `c2-page-header`, `c2-side-nav` (R8).
- **page-layout** — How screens arrange content: resizable panes, list and detail, cards, collapsible sections, grouped fields, sticky bars and scroll regions. Here: Hold creation, profile and chart preference Build it with `c2-sheet`, `c2-card`, `c2-fieldset`, `c2-separator` (R4, R8).
- **settings** — Preferences and notification choices that persist and apply immediately. Here: Chart preference Build it with `c2-form`, `c2-fieldset`, `c2-switch`, `c2-save-bar` (R8).
- **account-security** — Profile, password, two-factor sign-in, active sessions and personal tokens. Here: Sign in and profile with copyable account ID Build it with `c2-avatar`, `c2-password-field`, `c2-copy-button` (R1, R8).
- **activity-audit** — Who changed what and when, with the record before and after. Here: Trace history Build it with `c2-timeline`, `c2-log-viewer`, `c2-relative-time` (R6).
- **notifications** — An inbox of what happened, unread counts and delivery preferences. Here: Handover inbox Build it with `c2-notification-center`, `c2-toast` (R7).

### Experience moments

These moments are part of the requirements even where a requirement does not name them. Build each with its c2n component wherever it occurs, not only in the first place listed, and test it in the workflow that reaches it (force slow, empty and failing responses where needed).

- **loading** — A view, panel or page of data is loading or paging in; placeholders keep the layout steady. Here: Grid fetch Use `c2-skeleton`.
- **empty-state** — A list, search or filter has no results, or a first-use screen has nothing yet; explain why and offer the next step. Here: No matching holds Use `c2-status-panel`.
- **error-recovery** — A request fails, a page is missing or the user lacks access; say what happened and offer a retry or a way out. Here: Failed grid retry Use `c2-status-panel`.
- **action-feedback** — A change succeeds or fails without leaving the screen; confirm it, and offer undo where possible. Here: Read undo Use `c2-toast`.
- **destructive-confirm** — Deleting, rejecting, revoking or discarding asks for confirmation (and a reason where the case needs one). Here: Discard preferences Use `c2-confirm-dialog`.
- **icon-labels** — Icon-only buttons and compact controls name and explain themselves on hover and focus. Here: Refresh icon Use `c2-tooltip`.
- **time-display** — Times and dates read naturally and in the user's locale ("3 minutes ago", localized dates). Here: Trace timestamps Use `c2-relative-time`.
- **page-notice** — A persistent condition the user must not miss: offline, stale or conflicting data, an expiring session, a form's error summary. Here: Invalid hold summary Use `c2-banner`.
- **unsaved-changes** — A form or settings page with unsaved edits shows it, offers save and discard, and warns before leaving. Here: Chart edits Use `c2-save-bar`.
- **contextual-help** — A field, column, setting or metric needs an explanation without leaving the page. Here: Sheet limit Use `c2-toggletip`.
- **truncated-text** — Long names and descriptions cut to fit keep their full value reachable (expand, tooltip or preview). Here: Long titles Use `c2-truncate`.
- **status-at-a-glance** — State, counts and unread or new items are visible at a glance with text, not colour alone. Here: Hold state Use `c2-badge`.
- **number-display** — Amounts, percentages and changes are locale-formatted, with direction where it matters. Here: Sheet counts Use `c2-format-number`.
- **copy-value** — IDs, links, codes and references can be copied in one action with confirmation. Here: Proof reference Use `c2-copy-button`.

