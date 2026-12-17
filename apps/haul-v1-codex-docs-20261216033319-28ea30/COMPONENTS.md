# Expected c2n components

Revealed after the first-attempt checkpoint. Discovery before the reveal: 56 of 59. For each missed component, add ai.json discoveryReview { tag, cause, searched, evidence }; then use every component below in the final version or record a componentFallbacks entry.

## c2n components to build with

The product is specified around these c2n components. Build each one into the workflow that names it and exercise its specialized behaviour (not only render it). A component marked focus was rotated in so the benchmark covers the whole library; give it a real role. Use any other suitable c2n component as well. If a declared component cannot meet the requirement, keep a working alternative and record `{ tag, reason, alternative, evidence }` in ai.json.componentFallbacks with the reproducible limitation; that gap is a benchmark finding. Do not replace a declared component with hand-written markup to save time.

### Centerpiece screens

These screens exist to exercise c2n's workspace components. Build each screen around its component and use its signature interactions in full (create, edit, move or connect, keyboard and touch), persist its state through the backend, and do not reduce it to a read-only widget or replace it with custom markup.

- **week-planner** is built around `c2-week-planner` (a week of time blocks: shifts, sessions, bookings): Weekly shift board
- **chat** is built around `c2-chat-message-list` + `c2-chat-input` (conversation between people or with an assistant): Live depot handover
- **spreadsheet** is built around `c2-spreadsheet` (cells with formulas, ranges and bulk editing): Capacity calculations

- Page structure and containers: `c2-app-shell` — Signed-in application shell (R1); `c2-header` — Top bar (R1); `c2-page-header` — Current screen heading (R1); `c2-status-panel` — Empty and failed searches with actions (R2); `c2-card` — Dispatch checklist container (R4); `c2-details` — Expand metric definitions (R8); `c2-fieldset` — Group profile fields (R9)
- Moving between views and sections: `c2-side-nav` — Collapsible side navigation (R1); `c2-steps` — Edit and review progress (R3)
- Dialogs, sheets, popovers and palettes: `c2-command` — Keyboard navigation palette (R1); `c2-sheet` — Animated detail drawer (R3); `c2-confirm-dialog` — Confirm discarding edits (R3); `c2-toggletip` — Explain delay units (R8)
- Buttons, menus and bulk-action bars: `c2-kbd` — Palette key hint (R1); `c2-shortcut-sheet` — Shortcut reference (R1); `c2-button` — Save revised load (R3); `c2-save-bar` — Pending changes save and discard (R9); `c2-copy-button` — Copy token (R10)
- Loading, notifications and guidance: `c2-tour` — Dismissible first-run tour (R1); `c2-skeleton` — Pending results placeholders (R2); `c2-banner` — Persistent stale version warning (R3); `c2-toast` — Undo flag feedback (R4); `c2-notification-center` — Inbox of recent messages (R6); `c2-working-indicator` — Busy export label (R8)
- Standard form controls: `c2-search-field` — Freight search with clear (R2); `c2-select` — State filter (R2); `c2-textarea` — Optional driver note (R3); `c2-form` — Account preferences form (R9); `c2-text-field` — Login email (R11); `c2-password-field` — Password with visibility toggle (R11)
- Large or structured data views: `c2-table` — Sortable freight grid (R2); `c2-virtual-list` — Windowed load list (R2); `c2-spreadsheet` — Editable cell ranges and calculated totals (R7); `c2-aging-table` (focus) — Overdue pickups by age bucket (R8); `c2-json-viewer` — Structured audit data and export preview (R9)
- Values, records and status: `c2-truncate` — Reveal clipped consignee (R2); `c2-badge` — Load state (R2); `c2-format-number` — Localized record count (R2); `c2-progress` — Export completion meter (R8)
- Task-specific inputs: `c2-autocomplete` — Destination typeahead (R3); `c2-mask-input` (focus) — Four digit site mask (R10); `c2-secret-field` — Concealed demo token (R10); `c2-otp-input` (focus) — Reset code digits (R12)
- Boards, schedules and diagrams: `c2-todo-list` (focus) — Checkable dispatch duties (R4); `c2-week-planner` — Drag shifts between weekday slots (R5); `c2-timeline` — Load audit chronology (R9)
- Date, time and recurrence pickers: `c2-date-strip` (focus) — Pick active shift day (R5); `c2-relative-time` — Message age (R6)
- Chat, comments and AI output: `c2-chat-message-list` — Handover message history (R6); `c2-chat-input` — Message composer (R6); `c2-reaction-bar` (focus) — Emoji reactions on latest message (R6)
- Charts and visual analytics: `c2-boxplot-chart` (focus) — Delay quartiles and whiskers (R8)
- Theming, icons, motion and accessibility helpers: `c2-theme-select` — Color theme picker (R9)
- Uploads, files, images, audio and video: `c2-image-uploader` (focus) — Profile image upload (R9)
- Inputs that edit structured data: `c2-json-form` — Schema-generated depot form (R10); `c2-key-value-editor` (focus) — Export metadata pairs (R10); `c2-json-field` — Editable JSON preview for metadata validation (R10)
- Rich text, code and documents: `c2-code-viewer` (focus) — Sample export code (R10)

### Standard surfaces

These supporting screens are part of the product. Build them with the c2n components listed; build the application frame and page layouts from c2n layout and navigation components, not hand-written header, nav, aside or div grids. A native element with a c2n equivalent needs an ai.json nativeElements entry { element, reason, files }.

- **app-frame** — The frame of every signed-in screen: application shell, top bar, primary navigation that adapts down to 375px, page titles and location. Here: Responsive navigation, command palette, onboarding and help. Build it with `c2-app-shell`, `c2-header`, `c2-page-header`, `c2-side-nav` (R1).
- **page-layout** — How screens arrange content: resizable panes, list and detail, cards, collapsible sections, grouped fields, sticky bars and scroll regions. Here: Two-step load edit in animated drawer with required destination and optional note. Check optimistic version on save. Build it with `c2-card`, `c2-details`, `c2-fieldset`, `c2-sheet` (R3).
- **settings** — Preferences and notification choices that persist and apply immediately. Here: Account preferences and load edit history. Build it with `c2-form`, `c2-theme-select`, `c2-fieldset`, `c2-save-bar` (R9).
- **account-security** — Profile, password, two-factor sign-in, active sessions and personal tokens. Here: Register viewer accounts, reset password by email code and enforce expiry. Build it with `c2-password-field`, `c2-otp-input`, `c2-image-uploader` (R12).
- **activity-audit** — Who changed what and when, with the record before and after. Here: Account preferences and load edit history. Build it with `c2-timeline`, `c2-json-viewer`, `c2-relative-time` (R9).
- **notifications** — An inbox of what happened, unread counts and delivery preferences. Here: Live depot chat and recent message notifications. Build it with `c2-notification-center`, `c2-relative-time` (R6).
- **admin-config** — Admins configure the product without code: custom fields and forms defined as a schema, rules, tiers, labels and options. Here: Administrator configures export metadata and previews integration. Build it with `c2-json-form`, `c2-json-field`, `c2-key-value-editor` (R10).
- **integrations** — Webhooks, API keys and exports for developers: endpoints, secrets, payloads and delivery logs. Here: Administrator configures export metadata and previews integration. Build it with `c2-json-viewer`, `c2-secret-field`, `c2-code-viewer` (R10).
- **help** — Help in place: shortcuts, guided tours, hotspots and documentation pages. Here: Responsive navigation, command palette, onboarding and help. Build it with `c2-kbd`, `c2-shortcut-sheet` (R1).
- **import-export** — Bringing data in and out: upload, column mapping, validation and progress. Here: Analyze delays and export current overview. Build it with `c2-working-indicator`, `c2-progress` (R8).

### Experience moments

These moments are part of the requirements even where a requirement does not name them. Build each with its c2n component wherever it occurs, not only in the first place listed, and test it in the workflow that reaches it (force slow, empty and failing responses where needed).

- **loading** — A view, panel or page of data is loading or paging in; placeholders keep the layout steady. Here: Searching Use `c2-skeleton`.
- **empty-state** — A list, search or filter has no results, or a first-use screen has nothing yet; explain why and offer the next step. Here: loads|No Use `c2-status-panel`.
- **error-recovery** — A request fails, a page is missing or the user lacks access; say what happened and offer a retry or a way out. Here: matches|Failed Use `c2-status-panel`.
- **action-feedback** — A change succeeds or fails without leaving the screen; confirm it, and offer undo where possible. Here: search|Bulk Use `c2-toast`.
- **destructive-confirm** — Deleting, rejecting, revoking or discarding asks for confirmation (and a reason where the case needs one). Here: undo|Discard Use `c2-confirm-dialog`.
- **icon-labels** — Icon-only buttons and compact controls name and explain themselves on hover and focus. Here: edit|Hover Use `c2-tooltip`.
- **time-display** — Times and dates read naturally and in the user's locale ("3 minutes ago", localized dates). Here: or Use `c2-relative-time`.
- **page-notice** — A persistent condition the user must not miss: offline, stale or conflicting data, an expiring session, a form's error summary. Here: focus Use `c2-banner`.
- **unsaved-changes** — A form or settings page with unsaved edits shows it, offers save and discard, and warns before leaving. Here: icon-only Use `c2-save-bar`.
- **contextual-help** — A field, column, setting or metric needs an explanation without leaving the page. Here: palette Use `c2-toggletip`.
- **truncated-text** — Long names and descriptions cut to fit keep their full value reachable (expand, tooltip or preview). Here: trigger|Message Use `c2-truncate`.
- **status-at-a-glance** — State, counts and unread or new items are visible at a glance with text, not colour alone. Here: age|Version Use `c2-badge`.
- **number-display** — Amounts, percentages and changes are locale-formatted, with direction where it matters. Here: conflict|Account Use `c2-format-number`.
- **copy-value** — IDs, links, codes and references can be copied in one action with confirmation. Here: preferences|Delay Use `c2-copy-button`.
- **long-task** — A save, import, upload, export or bulk action takes more than a moment; show that it runs and how far. Here: units|Long Use `c2-working-indicator`.
- **shortcut-hints** — Keyboard shortcuts are shown where they apply and listed in one place. Here: consignee|Load Use `c2-kbd`.
- **onboarding** — A first-time or new feature is introduced in place and can be dismissed for good. Here: state|Load Use `c2-tour`.
- **live-activity** — Changes by other users or background jobs are signalled without reload. Here: totals|Demo Use `c2-notification-center`.

