# Expected c2n components

Revealed after the first-attempt checkpoint. Discovery before the reveal: 56 of 62. For each missed component, add ai.json discoveryReview { tag, cause, searched, evidence }; then use every component below in the final version or record a componentFallbacks entry.

## c2n components to build with

The product is specified around these c2n components. Build each one into the workflow that names it and exercise its specialized behaviour (not only render it). A component marked focus was rotated in so the benchmark covers the whole library; give it a real role. Use any other suitable c2n component as well. If a declared component cannot meet the requirement, keep a working alternative and record `{ tag, reason, alternative, evidence }` in ai.json.componentFallbacks with the reproducible limitation; that gap is a benchmark finding. Do not replace a declared component with hand-written markup to save time.

### Centerpiece screens

These screens exist to exercise c2n's workspace components. Build each screen around its component and use its signature interactions in full (create, edit, move or connect, keyboard and touch), persist its state through the backend, and do not reduce it to a read-only widget or replace it with custom markup.

- **board** is built around `c2-kanban` (work moved through stages by drag and keyboard): Move recent requests between stages
- **notes** is built around `c2-rich-text-editor` (formatted text: messages, descriptions, templates): Write lesson notes for a selected request
- **schedule** is built around `c2-scheduler` (resources and time slots: rooms, staff, equipment): Book and move room sessions

- Page structure and containers: `c2-app-shell` — Application frame with top bar, adaptive side navigation and page heading (R3); `c2-header` — Application frame with top bar, adaptive side navigation and page heading (R3); `c2-page-header` — Application frame with top bar, adaptive side navigation and page heading (R3); `c2-card` — Group review fields in a card and separate detail sections in the queue drawer (R5, R6); `c2-fieldset` — Group review fields in a card and separate detail sections in the queue drawer (R5, R6); `c2-separator` — Group review fields in a card and separate detail sections in the queue drawer (R5, R6); `c2-status-panel` — No matches with reset action (R5)
- Moving between views and sections: `c2-side-nav` — Application frame with top bar, adaptive side navigation and page heading (R3); `c2-steps` — Request wizard progress (R6); `c2-pagination` — Queue pages (R5)
- Dialogs, sheets, popovers and palettes: `c2-sheet` — Group review fields in a card and separate detail sections in the queue drawer (R5, R6); `c2-confirm-dialog` — Revealable password, initials portrait and discard confirmation (R1, R11); `c2-tooltip` — Navigation icon hint on hover or focus (R3); `c2-toggletip` — Explain goal on demand (R4); `c2-command` — Searchable navigation palette (R3)
- Standard form controls: `c2-form` — Preference form with live indicator toggle, sort dropdown and sticky save/discard actions (R11); `c2-switch` — Preference form with live indicator toggle, sort dropdown and sticky save/discard actions (R11); `c2-select` — Preference form with live indicator toggle, sort dropdown and sticky save/discard actions (R11); `c2-password-field` — Revealable password, initials portrait and discard confirmation (R1, R11); `c2-text-field` — Lesson title (R6); `c2-textarea` — Optional detail (R6); `c2-search-field` — Clearable title query (R5)
- Buttons, menus and bulk-action bars: `c2-save-bar` — Preference form with live indicator toggle, sort dropdown and sticky save/discard actions (R11); `c2-copy-button` — Expandable sample export payload, masked sample key and one-click copy (R11, R5); `c2-shortcut-sheet` — Keyboard reference and inline keycaps (R12); `c2-kbd` — Keyboard reference and inline keycaps (R12, R3); `c2-button` — Submit request (R6); `c2-icon-button` — Compact command trigger (R3); `c2-selection-toolbar` — Pin multiple selected requests (R5)
- Values, records and status: `c2-avatar` — Revealable password, initials portrait and discard confirmation (R1, R11); `c2-indicator` — Notification center with live unread dot (R10); `c2-progress` — Local practice file upload and progress bar (R12); `c2-truncate` — Reveal clipped request title (R5); `c2-badge` — Textual stage pill (R5); `c2-format-number` — Localized totals (R4)
- Boards, schedules and diagrams: `c2-timeline` — Chronological event history with relative timestamps and time spent in each stage (R10); `c2-state-timeline` (focus) — Chronological event history with relative timestamps and time spent in each stage (R10); `c2-kanban` — Stage board with movable cards (R7); `c2-scheduler` — Room and time planner (R9)
- Date, time and recurrence pickers: `c2-relative-time` — Chronological event history with relative timestamps and time spent in each stage (R10); `c2-time-slot-picker` (focus) — Preferred session time (R6); `c2-date-input` — Pick the preferred session date (R6)
- Loading, notifications and guidance: `c2-notification-center` — Notification center with live unread dot (R10); `c2-skeleton` — Queue load placeholders (R5); `c2-toast` — Pin confirmation with undo (R5); `c2-banner` — Persistent notes conflict warning (R8); `c2-beacon` — Dismissible hotspot for first request (R4)
- Inputs that edit structured data: `c2-json-form` — Schema-generated goal form with schema explorer and editable score tiers (R11); `c2-tier-editor` (focus) — Schema-generated goal form with schema explorer and editable score tiers (R11)
- Large or structured data views: `c2-schema-tree` (focus) — Schema-generated goal form with schema explorer and editable score tiers (R11); `c2-json-viewer` — Expandable sample export payload, masked sample key and one-click copy (R11); `c2-table` — Virtualized sortable grid (R5)
- Task-specific inputs: `c2-secret-field` — Expandable sample export payload, masked sample key and one-click copy (R11); `c2-duration-input` (focus) — Requested minutes (R6); `c2-autocomplete` (focus) — Course suggestions (R6)
- Uploads, files, images, audio and video: `c2-upload` — Local practice file upload and progress bar (R12); `c2-attachment` (focus) — Selected worksheet file (R12)
- Rich text, code and documents: `c2-rich-text-editor` — Formatted lesson notes (R8); `c2-math` (focus) — Typeset completion ratio (R12)
- Charts and visual analytics: `c2-bullet-chart` (focus) — Completion against goal (R4); `c2-bar-chart` — Stage comparison (R4)
- Chat, comments and AI output: `c2-citation` (focus) — Source reference for formula (R12)

### Standard surfaces

These supporting screens are part of the product. Build them with the c2n components listed; build the application frame and page layouts from c2n layout and navigation components, not hand-written header, nav, aside or div grids. A native element with a c2n equivalent needs an ai.json nativeElements entry { element, reason, files }.

- **app-frame** — The frame of every signed-in screen: application shell, top bar, primary navigation that adapts down to 375px, page titles and location. Here: Application frame with top bar, adaptive side navigation and page heading Build it with `c2-app-shell`, `c2-header`, `c2-side-nav`, `c2-page-header` (R3).
- **page-layout** — How screens arrange content: resizable panes, list and detail, cards, collapsible sections, grouped fields, sticky bars and scroll regions. Here: Group review fields in a card and separate detail sections in the queue drawer Build it with `c2-card`, `c2-fieldset`, `c2-sheet`, `c2-separator` (R5, R6).
- **settings** — Preferences and notification choices that persist and apply immediately. Here: Preference form with live indicator toggle, sort dropdown and sticky save/discard actions Build it with `c2-form`, `c2-switch`, `c2-select`, `c2-save-bar` (R11).
- **account-security** — Profile, password, two-factor sign-in, active sessions and personal tokens. Here: Revealable password, initials portrait and discard confirmation Build it with `c2-password-field`, `c2-avatar`, `c2-confirm-dialog` (R1, R11).
- **activity-audit** — Who changed what and when, with the record before and after. Here: Chronological event history with relative timestamps and time spent in each stage Build it with `c2-timeline`, `c2-relative-time`, `c2-state-timeline` (R10).
- **notifications** — An inbox of what happened, unread counts and delivery preferences. Here: Notification center with live unread dot Build it with `c2-notification-center`, `c2-indicator` (R10).
- **admin-config** — Admins configure the product without code: custom fields and forms defined as a schema, rules, tiers, labels and options. Here: Schema-generated goal form with schema explorer and editable score tiers Build it with `c2-json-form`, `c2-schema-tree`, `c2-tier-editor` (R11).
- **integrations** — Webhooks, API keys and exports for developers: endpoints, secrets, payloads and delivery logs. Here: Expandable sample export payload, masked sample key and one-click copy Build it with `c2-json-viewer`, `c2-secret-field`, `c2-copy-button` (R11).
- **help** — Help in place: shortcuts, guided tours, hotspots and documentation pages. Here: Keyboard reference and inline keycaps Build it with `c2-shortcut-sheet`, `c2-kbd` (R12).
- **import-export** — Bringing data in and out: upload, column mapping, validation and progress. Here: Local practice file upload and progress bar Build it with `c2-upload`, `c2-progress` (R12).

### Experience moments

These moments are part of the requirements even where a requirement does not name them. Build each with its c2n component wherever it occurs, not only in the first place listed, and test it in the workflow that reaches it (force slow, empty and failing responses where needed).

- **loading** — A view, panel or page of data is loading or paging in; placeholders keep the layout steady. Here: Queue load placeholders Use `c2-skeleton`.
- **empty-state** — A list, search or filter has no results, or a first-use screen has nothing yet; explain why and offer the next step. Here: No matches with reset action Use `c2-status-panel`.
- **error-recovery** — A request fails, a page is missing or the user lacks access; say what happened and offer a retry or a way out. Here: Queue failure with retry Use `c2-status-panel`.
- **action-feedback** — A change succeeds or fails without leaving the screen; confirm it, and offer undo where possible. Here: Pin confirmation with undo Use `c2-toast`.
- **destructive-confirm** — Deleting, rejecting, revoking or discarding asks for confirmation (and a reason where the case needs one). Here: Discard preference edits Use `c2-confirm-dialog`.
- **icon-labels** — Icon-only buttons and compact controls name and explain themselves on hover and focus. Here: Navigation icon hint on hover or focus Use `c2-tooltip`.
- **time-display** — Times and dates read naturally and in the user's locale ("3 minutes ago", localized dates). Here: Elapsed time since event Use `c2-relative-time`.
- **page-notice** — A persistent condition the user must not miss: offline, stale or conflicting data, an expiring session, a form's error summary. Here: Persistent notes conflict warning Use `c2-banner`.
- **unsaved-changes** — A form or settings page with unsaved edits shows it, offers save and discard, and warns before leaving. Here: Save or discard preference changes before leaving Use `c2-save-bar`.
- **contextual-help** — A field, column, setting or metric needs an explanation without leaving the page. Here: Explain goal on demand Use `c2-toggletip`.
- **truncated-text** — Long names and descriptions cut to fit keep their full value reachable (expand, tooltip or preview). Here: Reveal clipped request title Use `c2-truncate`.
- **status-at-a-glance** — State, counts and unread or new items are visible at a glance with text, not colour alone. Here: Textual stage pill Use `c2-badge`.
- **number-display** — Amounts, percentages and changes are locale-formatted, with direction where it matters. Here: Localized totals Use `c2-format-number`.
- **copy-value** — IDs, links, codes and references can be copied in one action with confirmation. Here: Copy request ID Use `c2-copy-button`.
- **long-task** — A save, import, upload, export or bulk action takes more than a moment; show that it runs and how far. Here: Worksheet read progress Use `c2-progress`.
- **shortcut-hints** — Keyboard shortcuts are shown where they apply and listed in one place. Here: Command shortcut keycap Use `c2-kbd`.
- **onboarding** — A first-time or new feature is introduced in place and can be dismissed for good. Here: Dismissible hotspot for first request Use `c2-beacon`.
- **live-activity** — Changes by other users or background jobs are signalled without reload. Here: Live unread signal Use `c2-indicator`.

