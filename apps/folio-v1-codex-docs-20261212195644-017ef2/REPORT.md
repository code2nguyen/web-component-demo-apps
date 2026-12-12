# Folio engineering report

## Scope and implementation

Folio is a museum exhibition planner for viewers, curators and directors. The frozen brief targets 60 users, 12 concurrent users and 100,000 objects. The interaction benchmarks use one browser worker. They do not measure throughput under 12 simultaneous sessions.

SvelteKit serves the client and JSON endpoints on one origin. Better Auth uses its own PostgreSQL schema, eight-hour database sessions and single-use password links. The director invitation creates a viewer with a random password and uses the same password setup flow. Mailpit captures Nodemailer messages locally. Nodemailer uses MIT-0, a permissive license outside the runner's default list. Sign-in failures consume rate-limiter-flexible points. The handler checks JSON content type and origin, validates requests with Zod, logs server exceptions with Pino, and maps errors to readable responses.

The launcher uses embedded-postgres with loopback binding and postgres-migrations for ordered SQL. Better Auth migrates identity tables. The migration detector misses this package, so ai.json records the exception. PostgREST 13.0.7 exposes only gallery and requires a role token signed with jose. The service runs from a local release binary. The server calls it with @supabase/postgrest-js. The API pin is outside the detector's catalog. Check web/run.js, /api/health and scenario S2 to verify it. Each show stores its small ordered room lists together. Every mutation compares the expected version in the same SQL update. This simplifies atomic changes at the cost of rewriting the JSON document on reorder. The fixtures derive provenance events from the database view and lender names from deterministic IDs.

The runner classified approximately four fifths of the application lines as UI. The UI uses client rendering to register the custom elements before rendering interactive forms. Public HTML is a shell. Every private data fetch requires a session. The embedded cluster, seeded accounts, SMTP capture and service credentials are for a disposable single-machine benchmark.

## Workflow evidence and controls

- [Account](evidence/account.png) uses c2-text-field for email and c2-password-field for visibility and password entry. S1–S3 cover login, revocation, invitations, reset, permissions and direct PostgREST denial.
- [Catalog](evidence/catalog.png) uses c2-search-field, searchable c2-select, c2-list-item, c2-checkbox, c2-button, c2-pagination, c2-toast and c2-skeleton. Requests are cancelled on filter or route changes. A bounded list of matches keeps the 600 lenders searchable. The URL stores all filters and the accession. S4, S7, S11 and E1–E3 exercise the grid, retries, bulk actions and a ten-second undo.
- [Mobile object details](evidence/drawer.png) use c2-modal, bidirectional titles, localized currency and a ten-event UTC page. S5 and E8–E10 cover Escape, history, resizing and boundaries.
- Wizard.svelte uses c2-date-input, c2-checkbox and c2-textarea with an explicit review step. S6, E5, E7 and E12 cover validation, retries with the same UUID and session recovery.
- Studio.svelte combines a 12-row window, drag, keyboard and touch move buttons, inline labels, status-dependent actions, and a ten-second refresh with a manual equivalent. S8, S12, S13, E4 and E11 cover ordering, review and conflicts. The exit from a conflict is an explicit choice to accept the current server copy.
- [Overview](evidence/overview.png) and navigation in +page.svelte use the interactive c2-bar-list for labelled counts and c2-command inside c2-modal. S9–S10 exercise keyboard drilldown, browser Back, command filtering and accession lookup.

## Component decisions

The published 1.0.36 README, custom-elements.json, and declaration files under dist/types were the discovery sources. The c2n authoring skill and MCP server were excluded.

| Task and location | Candidate and constraint | Implementation |
| --- | --- | --- |
| Catalog.svelte collection | c2-table exposes column widths and renderCell. The narrow design needs a single record to reflow into three lines with different column spans without sideways scrolling. | CSS grid changes the row layout at the breakpoint and keeps c2 controls in light DOM. |
| Studio.svelte room order | c2-virtual-list exposes renderItem, selection and item clicks. Its published event contract has no reorder or controlled inline label edit. | The c2-reorder-list declaration contains no windowed row API to limit a 500-item room to fewer than 100 mounted rows. A fixed-height window keeps the keyed edit and drop targets in Svelte. Each drag action has explicit move controls. |
| +page.svelte status counts | c2-bar-chart would require a separate keyboard activation path for each label. | c2-bar-list exposes interactive rows. Its item-select event opens the filtered exhibitions. |
| Catalog.svelte bulk notice | c2-toast can retain custom behavior through its action slot. | A slotted c2-button issues the inverse write against the updated version. The action expires after ten seconds. |
| Catalog.svelte pages | A manual Previous and Next pair made the last page impractical to reach. | c2-pagination in simple mode provides first and last controls and page-change. E9 uses the visible [last-page control](evidence/last.png). |

The header, wizard and provenance pager implement different focus and state transitions. A component that only groups a pair of buttons would duplicate flex layout.

## Corrections and recommendations

The first production build passed. The first workflow run was interrupted after repeated timeouts targeting the host with an anchored text expression. The rendered accessible button was present. Using the button role and accessible name fixed the selector. The initial result records each unverified requirement as untested. Another interrupted run reused an older server after a rebuild. The workflow runner now starts a fresh server. The first-attempt file is frozen and subsequent runs are retained in ai.json.

The mobile axe audit exposed a label-content-name mismatch when the lender trigger showed “All lenders” but its accessible name was “Lender”. Catalog.svelte now carries the visible option label into aria-label. To reproduce, render a searchable select with those two strings and run axe against its trigger. A c2-select example should demonstrate naming the trigger across empty and selected states and keeping the field context available. Verify the default state and a selected accented lender with axe. A nested search field also consumed Escape with a nonempty query. The palette uses c2-command and handles dismissal in capture.

## Product Owner review

Round one passed the functional journeys and rejected the component substitutions and interaction performance. The developer run measured drawer opening at 164.1 ms p95, compared with a 150 ms limit. Forced layout reached 82.9 ms on the drawer and 61.8 ms on the command palette against 50 ms. The animation probe did not observe the keyframes applied to the modal shadow part. The independent clean-copy run also missed P4, P8 and P11.

The revision loads the tokens and individual @c2n/theme component mappings instead of the full 397 KB theme. Catalog.svelte immediately renders the available title from the selected record, then fills in its provenance. The animation runs on the slotted drawer content and respects reduced motion. The revised server drains child processes and handles idle database disconnects on shutdown. The updated test command also checks Svelte diagnostics, with TypeScript declarations for custom elements and museum data.

The second developer performance run passed 11 checks. The placement check stopped because Playwright matched both the toast host and its shadow container. The revised P10 reset targets the c2-toast host and waits for the refreshed exhibition list after Undo. This keeps the reset outside the timed placement action. [Second run log](evidence/perf-2.txt)

The [third run](evidence/perf-3.jsonl) measured all twelve interactions. P10 passed, but the longest frame at p95 was 100.1 ms for the desktop drawer and 33.4 ms on mobile. No layout properties were animated. The trace cannot establish the exact cause of the outlier. The final implementation indexes lender names once, stops after 30 matches, keeps the lender options stable across drawer navigation and avoids deep reactive proxies on read-only records. Twenty animation samples per viewport allow the helper to measure the 95th percentile separately from the maximum. All budgets and CPU throttling remain unchanged.

An environment interruption stopped a run after 21 measurements. Its [partial data](evidence/interrupted-perf.jsonl) are excluded from scoring. An orphaned PostgREST process held the local port on the [next attempt](evidence/perf-4.txt). After shutdown and restart, [the rerun](evidence/perf-5.jsonl) showed 33.3 ms p95 frame time against 20 ms. The final revision uses @c2n/theme tokens and component defaults, drops global per-component variable mappings and uses CSS scroll locking with a stable gutter while the drawer is open. The c2-modal retains focus trapping and dismissal.

Round two was accepted. All 13 requirements passed the independent review, including the [56 browser checks](review/r2/accept.txt) and [additional authorization and integrity checks](review/r2/integrity.txt). The initial [animation run](review/r2/initial-perf.jsonl) included browser role lookup and measured 33.3 ms p95 and 66.7 ms longest frame at p95. The reviewer positioned the pointer before timing the click and the entire slide. Across eight samples the [independent result](review/r2/perf-score.txt) was 16.8 ms and 50 ms respectively. The latter equals the limit. Results are sensitive to browser workload. Stopping the review stack with Ctrl+C ended the services with status 1 and a PostgreSQL 57P01 disconnect warning.

## Measurement

The [final developer run](evidence/perf-6.jsonl) met 12 of 12 desktop budgets. At p95 the catalog was usable in 342 ms, sorting took 156.9 ms, and the drawer opened in 44 ms. The animation measured 16.8 ms p95 per frame on both viewports. The longest frame at p95 was 33.4 ms on desktop and 50 ms on mobile. The production bundle totals 160,198 bytes of compressed JavaScript and 2,843 bytes of compressed CSS. The [workflow run](evidence/final-6-e2e.txt) passed all 56 tests.

Run the README commands and then use the repository runner's check, measure and perf commands for this trial. The browser checks run desktop and 375px projects. Bundle totals sum separately gzipped production JS and CSS under dist. Performance uses Chromium at 4× throttling, 15 interaction samples, eight navigation or refresh samples, three loads and twenty animation runs per viewport. Interaction samples allow 300 ms of settling. P7 activates the same refresh function as the timer after another request changes the notes. S12 separately waits for the real poll. P10 measures optimistic count feedback, while S7 checks persistence. The runner scores desktop and records mobile separately. Token counts and active model time were unavailable.

<!-- c2n-tooling:start -->
## Skill and MCP improvements

### c2n-components skill (high)

Excluded by docs mode. Docs-only hypothesis. Host text matching timed out on a visible sign-in button.

**Hypothesis to test** — Add a Svelte Playwright recipe using the native button role and accessible name inside the host. Include a task-first lookup for pagination and Undo before implementing button groups.

**Verification** — Run S1 on both projects and verify activation via the button role. Verify the catalog uses c2-pagination and c2-toast for navigation and undo.

[Trial evidence](evidence/first-e2e.txt)

### c2n MCP server (medium)

Excluded by docs mode. Docs-only hypothesis. The public select declarations separate search-change from the label fields needed by the lender filter.

**Hypothesis to test** — For a searchable lender picker query, rank c2-select and return its cancelable search-change detail and accessible trigger naming example together. Include c2-pagination for a last-page jump and c2-toast with its action slot for undoable changes.

**Verification** — Request a searchable selector for 600 lenders and check the response covers detail.query, preventDefault and an axe-safe visible name. Query for last-page and undo controls and inspect their event and slot results.

[Trial evidence](web/src/lib/Catalog.svelte)
<!-- c2n-tooling:end -->
