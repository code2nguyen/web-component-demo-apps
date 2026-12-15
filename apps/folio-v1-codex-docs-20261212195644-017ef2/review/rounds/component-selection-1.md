# Component audit for Folio

I inspected the public declarations under web/node_modules/@c2n/components/dist/types at 1.0.36 after writing the independent journeys. The application registers controls in web/src/hooks.client.js. All screen references below are under web/src.

## Controls exercised

- routes/+page.svelte uses c2-password-field. S1 exercised its Show password toggle twice with mouse or touch in both projects. The button keeps the same name while aria-pressed changes. The native input changed to text and back to password. The sign-in flow restored the protected object, and the old cookie stopped working on logout.
- lib/Catalog.svelte uses c2-search-field. S4 searched cafe, chose a lender with keyboard input, applied sort and reloaded before pressing Clear search. The displayed value cleared at each width. The searchable c2-select exposed lender L-600 in the variance test. The native labeled button in c2-button is reachable by role.
- lib/Wizard.svelte uses c2-date-input for calendar dates and c2-checkbox for rooms. S6 reached the review step and persisted a draft. The accessible command palette in routes/+page.svelte uses c2-command inside c2-modal. S10 opened it with Ctrl+K and reached an accession. The drawer uses c2-modal with Escape and focus restoration in S5.

## Fallback audit

1. The CSS grid in lib/Catalog.svelte reflows lender and insurance to new lines on narrow displays. The pinned table declarations expose column widths and cell renderers. I did not find an equivalent multi-line rearrangement across columns. The grid retains operable c2-button and c2-checkbox controls.
2. The virtual window in lib/Studio.svelte positions keyed editable and draggable rows. The c2-virtual-list public event map covers selection, click and search. It has no first-class reorder or in-place editing contract. The room also exposes explicit move buttons. The S8 workflow covers these.
3. The overview in routes/+page.svelte uses a button as both count and navigation target. The horizontal c2-bar-chart can draw the counts but does not directly make each label a navigation button. The documented rationale is reasonable.
4. The bulk status in lib/Catalog.svelte is a custom toast. The declared reason concerns revision tracking and a timed inverse operation. Neither requires bypassing c2-toast. Its toast/types/src/toast.d.ts offers an action slot, actionLabel, toast-action and toast-close, and explicitly describes Undo. The standalone component can leave time and revision handling in the application. Provide a real incompatibility or use this component.
5. The same file manually draws Previous and Next across 5,000 pages. pagination/types/src/pagination.d.ts has a page-change event, total pages, configurable controls and first/last navigation. There is no comparison in the component decision table, nor a visible shortcut to page 5,000. The E9 follow-up reached the last page via URL. This bypass needs a documented reason or correction.

## Authoring and discovery

The docs-only sign-in recommendation is reproducible with the role-based workflow. The proposed MCP query for searchable selects is specific to a demonstrated control and testable using lender 600. Neither recommendation currently explains how to surface the skipped pagination and toast controls. Add discovery checks for those candidates. I did not use the authoring skill or MCP. The component-selection check fails on items 4 and 5.
