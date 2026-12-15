# Component selection audit

I wrote the blind tests first. Afterwards I read only two sections of REPORT.md: "Component selection" (with Discovery) and "Skill and MCP improvements". The catalog is the pinned `@c2n/components` 1.0.36 `custom-elements.json` in the clean copy.

## Specialised controls used and exercised

| Need (case) | Component in the app | Source area | Exercised in | Observed |
| --- | --- | --- | --- | --- |
| Routing diagram | c2-flow | src/views/routing.js | S1, E3, E5, E10 | Covered by mouse, keyboard and touch; publish works; persists |
| Handbook | c2-page-editor + c2-table-of-contents (+ c2-markdown in the drawer) | src/views/handbook.js | S3, E6, E7 | Shortcuts, slash menu, format bar on touch, autosave |
| Step settings from the schema | c2-json-form + c2-json-field | src/views/inspector.js | S2 | A new schema property renders below |
| Teams, districts, assignee | c2-autocomplete | queue.js, inspector.js, drawer.js | S2, S5, S7 | Server type-ahead, accent-insensitive |
| Service-level target | c2-number-input | inspector.js | S2 | 0–365 enforced |
| Required documents | c2-reorder-list + c2-popconfirm | permit-type-settings.js | S4 | Drag and keyboard reorder, with announcements |
| Queue | c2-group-table + c2-search-field + c2-chip-group + c2-switch + c2-skeleton + c2-tooltip | queue.js | S5, E1–E4 | Windowed groups; sort restored from the URL (round 2) |
| Intake | c2-address-field, c2-date-fields, c2-money-input, c2-phone-input, c2-form, c2-fieldset | new-application.js | S6, E9 | Country-specific address; month names; euros |
| Drawer | c2-sheet, c2-tabs, c2-description-list, c2-timeline, c2-action-bar, c2-copy-button | drawer.js | S7, E8, E10 | Undo toast, bulk rollback |
| Insights | c2-area-chart, c2-date-selector, c2-stat, c2-delta, c2-toggletip | insights.js | S8 | Chart agrees with the API; week drill-down |
| Frame | c2-app-shell, c2-header, c2-side-nav, c2-bottom-nav, c2-page-header, c2-breadcrumb, c2-navigation-progress | main.js | S9 | Adapts at 375px |
| Notification choices | c2-choice-matrix (events x channels) | settings.js | S9 | Choices persist across contexts |
| Inbox | c2-notification-center + c2-indicator | main.js | S11 | Unread count, mark read |
| Password | c2-password-field | sign-in.js, account.js | S10 | Reveal works |

## Fallbacks and substitutions

- **componentFallbacks:** none. Every declared component renders (`review/rendered-components-*.md`).
- **nativeElements:** both reproduce.
  - `form` sits inside c2-form, as that component's own documentation asks.
  - `aside` gives a landmark to the outline pane of c2-split-panel.
- **c2-switch vs c2-choice-matrix (notification choices).** The case declares c2-switch for "Email and in-app notification choices per event". The app uses c2-choice-matrix, whose catalog description names "notification preferences (events × email, push, SMS)" as its use case. This is a better-fitting specialised control, not a generic fallback. c2-switch is still used for the overdue filter.
- **Truncated queue cells.** In round 1 they used a native `title`. In round 2 they open a c2-tooltip (S5-*-05-truncated-name.png).
- **Custom chart keyboard wrapper (ai.json customImplementations).** The developer says c2-area-chart has no keyboard cursor over its points, so they added a focusable wrapper. In S8, keyboard focus on the chart moves week by week with ArrowRight and Enter opens the queue for that week. The gap is plausible: the area chart exposes hover tooltips and a hidden data table but no arrow-key cursor. The developer reported it as a c2n gap in REPORT.md.

## Comparison with REPORT.md

The report's table matches what I observed. Its claim that there are no componentFallbacks is true. The discovery misses (c2-side-nav, c2-popconfirm, c2-tooltip) are judged in `review/component-coverage.md`; the c2-tooltip gap in the queue cells is closed in round 2.

Result: **pass**.

Round 2: the source changes since round 1 (src/views/queue.js, sign-in.js, drawer.js, account.js, insights.js, main.js) add c2-skeleton and c2-tooltip use and introduce no new fallback. Remaining axe findings come from c2-select (the app's insights aria-label "Permit type" against the visible placeholder) and from c2-phone-input's internal country button.
