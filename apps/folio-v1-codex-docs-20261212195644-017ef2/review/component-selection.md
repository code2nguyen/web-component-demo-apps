# Component audit for Folio

I inspected the public declarations under web/node_modules/@c2n/components/dist/types at 1.0.36 after writing the independent journeys. The application registers controls in web/src/hooks.client.js. All screen references below are under web/src.

## Controls exercised

- routes/+page.svelte uses c2-password-field. S1 exercised its Show password toggle twice with mouse or touch in both projects. The button keeps the same name while aria-pressed changes. The native input changed to text and back to password. The sign-in flow restored the protected object, and the old cookie stopped working on logout.
- lib/Catalog.svelte uses c2-search-field. S4 searched cafe, chose a lender with keyboard input, applied sort and reloaded before pressing Clear search. The displayed value cleared at each width. The searchable c2-select exposed lender L-600 in the variance test. The native labeled button in c2-button is reachable by role.
- lib/Wizard.svelte uses c2-date-input for calendar dates and c2-checkbox for rooms. S6 reached the review step and persisted a draft. The accessible command palette in routes/+page.svelte uses c2-command inside c2-modal. S10 opened it with Ctrl+K and reached an accession. The drawer uses c2-modal with Escape and focus restoration in S5.

## Fallback audit

1. The CSS grid in lib/Catalog.svelte reflows lender and insurance to new lines on narrow displays. The pinned table declarations expose column widths and cell renderers. I did not find an equivalent multi-line rearrangement across columns. The grid retains operable c2-button and c2-checkbox controls.
2. The virtual window in lib/Studio.svelte positions keyed editable and draggable rows. The c2-virtual-list public event map covers selection, click and search. It has no first-class reorder or in-place editing contract. The room also exposes explicit move buttons. The S8 workflow covers these.
3. The overview in routes/+page.svelte now uses c2-bar-list in interactive mode. The pinned bar-list declaration explicitly exposes an accessible button and item-select for each actionable row. S9 compares the submitted count with the resulting cards and uses Enter and Back.
4. The custom inverse-write notice has been replaced with c2-toast. The action slot receives c2-button, and the application keeps the persisted revision and expiration timer in lib/Catalog.svelte. S7 checks the count before and after activating Undo by keyboard and opens the room after reload. The duplicate-placement probe in integrity.spec.js confirms server-side uniqueness across rooms.
5. The grid now uses c2-pagination with show-first-last, 20 items per page and the page-change event. E9 changed from direct URL navigation to activating Last with Enter. It verifies F-100000, the page=5000 URL and disabled Next.
6. I rechecked the room fallback against the reorder-list and virtual-list type declarations. A reorderable list of projected rows has no documented windowing API. Studio needs both a moving window and editable keyed controls. The current window mounts twelve rows, and there are separate keyboard moves. The 500-item scroller ran through 60,000 pixels at 4× CPU slowdown.

## Authoring and discovery

The docs-only proposals now include task-oriented searches for undo and last-page controls in addition to the existing button and lender examples. The role queries in the independent tests, the public search-change declaration and the updated toast and pagination integration provide concrete tasks to verify the proposed recommendations. The skill proposal targets role-based testing and a check before composing button groups. The MCP proposal specifies the action slot and pagination event to surface. I used the package declarations only. I did not activate the authoring skill or MCP. Round one's two unsupported substitutions are resolved. Second-round screenshots and logs are under review/r2.
