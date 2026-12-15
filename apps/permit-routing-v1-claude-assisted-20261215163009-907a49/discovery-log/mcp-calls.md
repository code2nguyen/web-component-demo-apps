### 2026-12-15T16:30:46Z list 
```
list_components: Lists every c2n component (tag, package, category, one-line description, installed version in the current project).
  input: {"category":{"description":"Only this category","type":"string","enum":["Inputs","Buttons","Navigation","Layout","Data display","Table","Editors & viewers","Chart","Planning","Feedback","Chat","Icons"]},"keyword":{"description":"Substring filter on tag, title or description","type":"string"},"installedOnly":{"description":"Only packages installed in the current project","type":"boolean"},"format":{"default":"markdown","description":"Output format","type":"string","enum":["markdown","json"]}}
get_component: Full API of one component: install/import lines, attributes, script-only properties (renderers, data sources) and methods, slots, events, native CSS parts, CSS variables grouped by semantic target and state (with the theme token each follows), composition and preset names. A long answer is shortened to fit one response and says how to ask for the rest; pass `include` for one section in full. Examples are served by get_examples.
  input: {"tag":{"type":"string","minLength":1,"description":"Component tag, id or package: `c2-button`, `button`, `@c2n/button`, `c2-tab`, or a concrete icon tag such as `c2-feather-arrow-right`"},"include":{"description":"Sections to include (default: all)","type":"array","items":{"type":"string","enum":["attributes","script","slots","events","parts","css","composition","presets"]}},"format":{"default":"markdown","description":"Output format","type":"string","enum":["markdown","json"]}}
search_components: Free-text search across component names, descriptions, intents (what each component is for), attributes, slots, events, example labels and, for a query about icons or one that is an icon name, icon names. Use it to find the component for a UI need, worded as a requirement or a widget name ("let users turn a setting on or off", "dropdown", "avatar with status", "arrow icon").
  input: {"query":{"type":"string","minLength":2,"description":"What you are looking for"},"limit":{"default":10,"type":"integer","minimum":1,"maximum":25}}
get_examples: Markup examples of a component: usage rows from the docs, styled gallery cards (the looks shown on the docs site, each with a summary of what it changes and light/dark screenshots) and the landing preview. Start with `view: "index"` to see every look on one page, then fetch the chosen card by its slug.
  input: {"tag":{"type":"string","minLength":1,"description":"Component tag, id or package: `c2-button`, `button`, `@c2n/button`, `c2-tab`, or a concrete icon tag such as `c2-feather-arrow-right`"},"view":{"default":"full","description":"`index`: one line per example (label, slug, summary, screenshot), no code and no paging; `full`: markup and CSS","type":"string","enum":["full","index"]},"kind":{"description":"Only this kind","type":"string","enum":["usage","gallery","preview"]},"label":{"description":"Substring filter on the example label, or a gallery slug from the index","type":"string"},"section":{"description":"Gallery section filter (e.g. \"Variants\", \"Sizes\")","type":"string"},"query":{"description":"Search label, section, description, use case, accessibility note and component tags","type":"string"},"limit":{"default":8,"type":"integer","minimum":1,"maximum":20},"offset":{"default":0,"type":"integer","minimum":0,"maximum":9007199254740991},"format":{"default":"markdown","description":"Output format","type":"string","enum":["markdown","json"]}}
search_examples: Search every component's gallery for a look or a use case ("compact", "glass", "pill", "danger", "underline input", "KPI"): returns matching cards across components with their summary and screenshot. Fetch one with get_examples `label: <slug>`.
  input: {"query":{"type":"string","minLength":2,"description":"The look or situation you want"},"tag":{"description":"Limit to one component","type":"string","minLength":1},"limit":{"default":12,"type":"integer","minimum":1,"maximum":30}}
get_presets: Curated presets of a component ("inspiration" looks): base markup plus each preset as CSS variable values and attributes.
  input: {"tag":{"type":"string","minLength":1,"description":"Component tag, id or package: `c2-button`, `button`, `@c2n/button`, `c2-tab`, or a concrete icon tag such as `c2-feather-arrow-right`"},"name":{"description":"Substring filter on the preset name","type":"string"},"format":{"default":"markdown","description":"Output format","type":"string","enum":["markdown","json"]}}
get_theme: The @c2n/theme design tokens (--c2-theme--*) with light/dark defaults, how to install and map your own tokens, and dark mode. With `tag`: which of that component's variables follow which token.
  input: {"tag":{"type":"string","minLength":1,"description":"Component tag, id or package: `c2-button`, `button`, `@c2n/button`, `c2-tab`, or a concrete icon tag such as `c2-feather-arrow-right`"},"format":{"default":"markdown","description":"Output format","type":"string","enum":["markdown","json"]}}
generate_variant: Turns CSS variable / attribute overrides of a component into copy-paste code: a CSS class, HTML + <style>, a Lit subclass registered under your own tag, or JSON. Validates variable and attribute names against the component API. Start from a curated preset with `preset`, or from a gallery card with `example` (its slug or label).
  input: {"tag":{"type":"string","minLength":1,"description":"Component tag, id or package: `c2-button`, `button`, `@c2n/button`, `c2-tab`, or a concrete icon tag such as `c2-feather-arrow-right`"},"name":{"type":"string","pattern":"^[a-z][a-z0-9]*(-[a-z0-9]+)+$","description":"Class / tag name of the variant (kebab-case, must contain a hyphen, not c2-*)"},"css":{"description":"Component CSS variables to fix, e.g. {\"--c2-button__container--background-color\": \"var(--c2-theme--color-error)\"}","type":"object","propertyNames":{"type":"string"},"additionalProperties":{"type":"string"}},"attribut
```
### 2026-12-15T16:31:11Z search_components {"query":"workflow pipeline graph edited as nodes and edges","limit":6}
```
6 result(s) for "workflow pipeline graph edited as nodes and edges"

- **Flow** `c2-flow` (@c2n/flow) — A pipeline, dependency graph or database schema on a pannable canvas: steps with a status, smooth edges, rows joined row to row, auto layout, draggable nodes saved to localStorage, a hover card and a context menu.
  use it to: Visualise a pipeline or job as connected steps with statuses.
  matched: description, intents, intro, attr:nodes, attr:edges, attr:edge-type
- **Area chart** `c2-area-chart`, `c2-chart-series`, `c2-chart-legend`, `c2-chart-tooltip` (@c2n/chart) — A line chart with the region under each line filled — every line-chart attribute, plus a fill opacity.
  matched: keywords, attr:placement
- **Bar chart** `c2-bar-chart`, `c2-chart-series`, `c2-chart-legend`, `c2-chart-tooltip` (@c2n/chart) — Bars over categories or time buckets, with several series drawn side by side within each band.
  matched: keywords, attr:placement
- **Line chart** `c2-line-chart`, `c2-chart-series`, `c2-chart-legend`, `c2-chart-tooltip` (@c2n/chart) — A line chart over a time or numeric x axis, drawn on canvas by uPlot, with series declared as children.
  matched: keywords, attr:placement
- **Beam** `c2-beam` (@c2n/beam) — An animated line between two elements, for data-flow and integration diagrams.
  use it to: Connect logos or nodes on a marketing page with moving light.
  matched: intents, intro, example:Pipeline
- **Kanban** `c2-kanban`, `c2-kanban-column` (@c2n/kanban) — Board layout and card movement by pointer or keyboard, with cards drawn by your own renderItem.
  use it to: Track deals or tickets as they progress through a pipeline.
  matched: intents, attr:editable, attr:drop-kind, attr:drag-kind, example:Default cards, editable, example:Default

```
### 2026-12-15T16:31:18Z search_components {"query":"long-form document editor with headings lists and blocks slash menu markdown shortcuts","limit":6}
```
6 result(s) for "long-form document editor with headings lists and blocks slash menu markdown shortcuts"

- **Page Editor** `c2-page-editor` (@c2n/page-editor) — A Notion-style editor for long text: Markdown shortcuts while you type, a / menu for blocks, a toolbar over selected text, code blocks with syntax colours and eight named colours.
  use it to: Write long documents with Markdown shortcuts and a slash menu.
  matched: title, id, tag, description, intents, category
- **Rich Text Editor** `c2-rich-text-editor` (@c2n/rich-text-editor) — A compact formatted-text field for comments, replies and email bodies: bold, links, lists, quotes and code, a one-tab-stop toolbar, and a Markdown value.
  use it to: Compose a formatted reply or email body and store it as Markdown.
  matched: title, id, tag, description, intents, intro
- **Markdown** `c2-markdown` (@c2n/markdown) — Safe markdown renderer that streams: chat answers and READMEs, with code, math and diagrams.
  use it to: Display markdown content with code blocks, math and diagrams safely.
  matched: title, id, tag, keywords, description, intents
- **Table Of Contents** `c2-table-of-contents` (@c2n/table-of-contents) — An "On this page" navigation that lists the headings of a document, nests them by level and highlights the section being read.
  use it to: Add an on this page menu beside long documentation.
  matched: description, intents, intro, attr:for, attr:selector, attr:items
- **Menubar** `c2-menubar`, `c2-menubar-menu` (@c2n/menubar) — Desktop-style File, Edit and View menus in one bar, with the arrow-key and hover movement of an application menu bar.
  use it to: Organise many editor commands in a persistent row along the top.
  matched: title, id, tag, description, intents, intro
- **Context Menu** `c2-context-menu` (@c2n/context-menu) — A menu opened by right-clicking or long-pressing an area, built from a slotted c2-menu or a render function per clicked spot.
  use it to: Open a menu on long press on touch devices.
  matched: title, id, tag, keywords, description, intents

```
### 2026-12-15T16:31:19Z search_components {"query":"outline of document headings that follows scrolling and jumps to a section","limit":6}
```
6 result(s) for "outline of document headings that follows scrolling and jumps to a section"

- **Table Of Contents** `c2-table-of-contents` (@c2n/table-of-contents) — An "On this page" navigation that lists the headings of a document, nests them by level and highlights the section being read.
  use it to: List a page's headings so readers can jump to a section.
  matched: description, intents, intro, attr:for, attr:selector, attr:items
- **Index Bar** `c2-index-bar` (@c2n/table-of-contents) — The A to Z rail beside a long list: tap or drag along it to jump between sections, a bubble shows the key, empty keys are dimmed.
  use it to: Let users drag along A to Z to scroll quickly through sections.
  matched: description, intents, intro, attr:keys, attr:items, attr:for
- **Group table** `c2-group-table`, `c2-table-column` (@c2n/table) — c2-table with collapsible groups of rows: aggregates per group, group bands, groups kept under the header and a group checkbox that selects its rows.
  use it to: Keep the current group's heading visible while scrolling a long table.
  matched: intents, attr:expanded-groups, slot:group:{groupKey}, event:page-change, event:range-change, attr:column-id
- **Sticky** `c2-sticky` (@c2n/sticky) — Pins content to the top or bottom of its scroll container and tells you when it is stuck, optionally hiding it while the reader scrolls down or while a watched element is on screen.
  use it to: Know when a section header becomes stuck to restyle it.
  matched: description, intents, intro, attr:edge, attr:hide-on-scroll, attr:show-when-hidden
- **Breadcrumb** `c2-breadcrumb` (@c2n/breadcrumb) — Navigation trail of link buttons with separators, a current page and optional collapsing.
  use it to: Let users jump back to a parent folder or section.
  matched: intents
- **Chat Message List** `c2-chat-message-list` (@c2n/chat-message-list) — Scrolling conversation log that follows new messages, counts unread ones and loads older history.
  use it to: Show a scrolling conversation that follows new messages as they arrive.
  matched: description, intents, intro, attr:jump-label, slot:jump-icon, event:load-older

```
### 2026-12-15T16:31:20Z search_components {"query":"form generated from JSON Schema with validation","limit":6}
```
6 result(s) for "form generated from JSON Schema with validation"

- **JSON Form** `c2-json-form`, `c2-json-field` (@c2n/json-form) — A form generated from a JSON Schema, laid out by the schema, a UI schema or your own markup.
  use it to: Generate a form automatically from a JSON Schema definition.
  matched: title, id, tag, keywords, description, intents
- **Schema Tree** `c2-schema-tree` (@c2n/json-viewer) — A JSON Schema or OpenAPI schema as a tree of its properties: types, required and deprecated marks, constraints, allowed values and options.
  use it to: Document the fields of a JSON Schema with types and required marks.
  matched: title, id, tag, description, intents, intro
- **Flow** `c2-flow` (@c2n/flow) — A pipeline, dependency graph or database schema on a pannable canvas: steps with a status, smooth edges, rows joined row to row, auto layout, draggable nodes saved to localStorage, a hover card and a context menu.
  use it to: Show a database schema with tables joined row to row.
  matched: description, intents, intro, attr:nodes, attr:edges, attr:no-double-click-add
- **Form** `c2-form`, `c2-form-list` (@c2n/form) — Form container with validation timing, an error summary, server errors, dirty tracking and async submit.
  use it to: Validate a form and show an error summary on submit.
  matched: title, id, tag, description, intents, intro
- **Form Field** `c2-form-field` (@c2n/form-field) — Label, hint, error, warning and character counter around any form control, wired for assistive technology.
  use it to: Announce a control's validation error and hint to screen readers.
  matched: title, id, tag, keywords, description, intents
- **Questionnaire** `c2-questionnaire` (@c2n/questionnaire) — A multi-step single- and multiple-choice flow with validation, shortcuts and form submission.
  use it to: Collect single or multiple choice answers with validation.
  matched: description, intents, intro, attr:questions, attr:inline, attr:name

```
### 2026-12-15T16:31:21Z search_components {"query":"place chosen schema fields in a custom layout while other fields render below","limit":6}
```
6 result(s) for "place chosen schema fields in a custom layout while other fields render below"

- **JSON Form** `c2-json-form`, `c2-json-field` (@c2n/json-form) — A form generated from a JSON Schema, laid out by the schema, a UI schema or your own markup.
  use it to: Validate user input against a schema's rules and required fields.
  matched: tag, keywords, description, intents, intro, attr:schema
- **Flow** `c2-flow` (@c2n/flow) — A pipeline, dependency graph or database schema on a pannable canvas: steps with a status, smooth edges, rows joined row to row, auto layout, draggable nodes saved to localStorage, a hover card and a context menu.
  use it to: Show a database schema with tables joined row to row.
  matched: description, intents, attr:direction, attr:storage-key, attr:actions-placement, attr:fit-min-zoom
- **Schema Tree** `c2-schema-tree` (@c2n/json-viewer) — A JSON Schema or OpenAPI schema as a tree of its properties: types, required and deprecated marks, constraints, allowed values and options.
  use it to: Document the fields of a JSON Schema with types and required marks.
  matched: title, id, tag, description, intents, intro
- **Kanban** `c2-kanban`, `c2-kanban-column` (@c2n/kanban) — Board layout and card movement by pointer or keyboard, with cards drawn by your own renderItem.
  use it to: Draw custom cards for each item in a column layout.
  matched: description, intents, intro, attr:item-key, attr:column-field, attr:label-field
- **Table** `c2-table`, `c2-table-column` (@c2n/table) — Virtualized data grid with declarative columns, sorting, selection, pinning and resizing.
  use it to: Render thousands of rows smoothly with virtualization.
  matched: intents, intro, attr:aria-label, attr:row-key, attr:value, attr:sort
- **View Options** `c2-view-options`, `c2-view-field`, `c2-view-toggle` (@c2n/view-options) — The Display popover of a collection: layout, grouping, ordering on several levels, Show switches and visible properties, reported as one plain value.
  use it to: Let users choose list or board layout and grouping for a collection.
  matched: tag, description, intents, intro, attr:value, attr:fields

```
### 2026-12-15T16:31:23Z search_components {"query":"type-ahead picker over hundreds of options","limit":6}
```
6 result(s) for "type-ahead picker over hundreds of options"

- **Autocomplete** `c2-autocomplete` (@c2n/autocomplete) — Searchable combobox for local or remote items with customizable list rows.
  use it to: Suggest matching options while the user types in a field.
  matched: phrase, keywords, intents, intro, attr:selection-behavior, event:change
- **Select** `c2-select` (@c2n/select) — Dropdown that pairs a themeable trigger with an anchored list of c2-list-item options.
  use it to: Let users pick one option from a long list in a dropdown.
  matched: keywords, description, intents, intro, attr:searchable, attr:creatable
- **Treemap chart** `c2-treemap-chart`, `c2-chart-series`, `c2-chart-legend`, `c2-chart-tooltip` (@c2n/chart) — A whole split into nested rectangles, each sized by its value: market maps, budgets and disk usage.
  matched: intro, attr:label-content, attr:aria-label, attr:x-type, attr:highlighted, attr:annotations
- **Radar chart** `c2-radar-chart`, `c2-chart-series`, `c2-chart-legend` (@c2n/chart) — Compare several profiles across the same set of normalized indicators.
  use it to: Overlay two or three options to compare their shapes.
  matched: intents, attr:aria-label, attr:x-type, attr:highlighted, attr:annotations, slot:actions
- **Native Select** `c2-native-select` (@c2n/select) — A field around the browser's own select, themed like the text field: the phone's own picker, the platform's keyboard and typeahead, and no popover code.
  use it to: Pick one option using the phone's built-in picker.
  matched: description, intents, intro, attr:value, attr:options, attr:placeholder
- **Choice Matrix** `c2-choice-matrix` (@c2n/choice-matrix) — Rows × columns of checkboxes or radio buttons in one form control: permissions, notification settings, agreement scales.
  use it to: Collect a choice for each row across shared column options.
  matched: intents, attr:type, attr:required, slot:detail-<row>, example:Scale, example:Medication reconciliation

```
### 2026-12-15T16:31:24Z search_components {"query":"number of days between 0 and 365","limit":6}
```
6 result(s) for "number of days between 0 and 365"

- **Gantt** `c2-gantt`, `c2-gantt-task` (@c2n/gantt) — A read-only project timeline: tasks, groups, milestones and dependencies on a day, week or month scale.
  use it to: Show project tasks as bars over days, weeks or months.
  matched: description, intents, intro, attr:scale, attr:start, attr:end
- **Heatmap chart** `c2-heatmap-chart`, `c2-chart-legend`, `c2-chart-tooltip` (@c2n/chart) — Rows binned into cells by two keys, aggregated, and coloured by a sequential, diverging or stepped scale: a currency matrix, pair × tenor, hour × weekday, or a calendar of days. Drawn by ECharts, with a colour key that counts, marks and filters.
  matched: description, attr:x-bin, attr:range, attr:week-start, attr:time-zone, attr:data
- **Date Input** `c2-date-input` (@c2n/date-input) — Form-associated single-date input with native picker, constraints, helper text and error states.
  use it to: Constrain a date between a minimum and maximum.
  matched: intents, intro, attr:step, example:From two days ago (d-2 onwards)
- **Scatter chart** `c2-scatter-chart`, `c2-chart-series`, `c2-chart-legend`, `c2-chart-tooltip` (@c2n/chart) — An ECharts scatter plot for finding relationships, clusters and outliers across two numeric measures.
  use it to: Show the relationship between two numeric measures across many points.
  matched: intents, intro, attr:data, event:point-hover
- **Scheduler** `c2-scheduler` (@c2n/scheduler) — Resource timeline: people, rooms or machines down the side, time across the top, each booking a bar you can drag.
  use it to: Show each resource's reservations across hours or days side by side.
  matched: intents, intro, attr:date, attr:view, attr:day-start, attr:day-end
- **Month Planner** `c2-month-planner` (@c2n/month-planner) — Month calendar that draws events and trips as bars across the days they cover.
  use it to: Show multi-day events as bars spanning the days they cover.
  matched: description, intents, intro, attr:locale, attr:week-start, attr:editable

```
### 2026-12-15T16:31:25Z search_components {"query":"ordered list reordered by drag touch and keyboard with announced moves","limit":6}
```
6 result(s) for "ordered list reordered by drag touch and keyboard with announced moves"

- **Reorder List** `c2-reorder-list` (@c2n/reorder-list) — Reorder a vertical queue with pointer or keyboard input while the application owns persistence.
  use it to: Reorder a queue of items with the keyboard as well as the mouse.
  matched: title, id, tag, description, intents, intro
- **Todo List** `c2-todo-list` (@c2n/todo-list) — A to-do list with the feel of paper: hand-drawn ticks, notes, highlighters, swipe and drag, and a remembered look.
  use it to: Reorder and swipe tasks in a personal checklist.
  matched: title, id, tag, description, intents, intro
- **Image uploader** `c2-image-uploader` (@c2n/upload) — A grid of image thumbnails with an add tile: per-tile progress, retry and removal, a count, drag or keyboard reordering, a cover, and a single-image mode.
  use it to: Reorder uploaded images and pick one as the cover.
  matched: description, intents, intro, attr:reorderable, attr:variant, attr:paste
- **Kanban** `c2-kanban`, `c2-kanban-column` (@c2n/kanban) — Board layout and card movement by pointer or keyboard, with cards drawn by your own renderItem.
  use it to: Move cards between status columns by dragging or with the keyboard.
  matched: description, intents, intro, attr:items, attr:editable, attr:drop-kind
- **Matrix board** `c2-matrix-board` (@c2n/kanban) — A grid of cells, rows by columns, whose cards people drag or move with the keyboard between cells: 9-box talent grids, risk matrices, Eisenhower matrices.
  use it to: Build a talent 9-box review with draggable cards.
  matched: description, intents, intro, attr:items, attr:editable, attr:drop-kind
- **Split Panel** `c2-split-panel` (@c2n/split-panel) — Two panels separated by a divider the user drags, or moves with the keyboard, to resize them.
  use it to: Let users resize two panels by dragging the divider between them.
  matched: description, intents, intro, attr:snap, attr:snap-threshold, attr:disabled

```
### 2026-12-15T16:31:26Z search_components {"query":"table grouped by category in collapsible groups with counts selection and virtual scrolling","limit":6}
```
6 result(s) for "table grouped by category in collapsible groups with counts selection and virtual scrolling"

- **Group table** `c2-group-table`, `c2-table-column` (@c2n/table) — c2-table with collapsible groups of rows: aggregates per group, group bands, groups kept under the header and a group checkbox that selects its rows.
  use it to: Group table rows by a field with collapsible sections and subtotals.
  matched: title, id, tag, description, intents, category
- **Flowsheet** `c2-flowsheet`, `c2-table-column` (@c2n/table) — A measure per row and a column per reading time, as a chart of vital signs or lab results reads: readings flagged against each row’s normal and critical range, measures grouped by system.
  use it to: Group clinical measures by body system with a column per time.
  matched: tag, description, intents, category, intro, attr:readings-field
- **Table** `c2-table`, `c2-table-column` (@c2n/table) — Virtualized data grid with declarative columns, sorting, selection, pinning and resizing.
  use it to: Render thousands of rows smoothly with virtualization.
  matched: title, id, tag, keywords, description, intents
- **List Item** `c2-list-item`, `c2-list-group` (@c2n/list-item) — Selectable row with icon slots, used on its own, as the option of list and select, as a navigation link with collapsible groups, or as a settings row around a control.
  use it to: Create navigation links with collapsible groups in a sidebar.
  matched: tag, description, intents, intro, attr:selected, attr:value
- **Select** `c2-select` (@c2n/select) — Dropdown that pairs a themeable trigger with an anchored list of c2-list-item options.
  use it to: Pick a country or category from a collapsed list to save space.
  matched: title, id, tag, intents, intro, attr:placeholder
- **Virtual List** `c2-virtual-list` (@c2n/virtual-list) — Windowed list with built-in search, sorting, selection and an async data source.
  use it to: Load more items from the server as the user scrolls.
  matched: phrase, title, id, tag, keywords, description

```
### 2026-12-15T16:31:27Z search_components {"query":"search field clearable","limit":6}
```
6 result(s) for "search field clearable"

- **Search Field** `c2-search-field` (@c2n/search-field) — A search box with a debounced search event, a clear button, a keyboard shortcut hint and recent searches.
  use it to: Provide a search input with a clear button and shortcut hint.
  matched: phrase, title, id, tag, keywords, description
- **Text Field** `c2-text-field`, `c2-text-field-clear` (@c2n/text-field) — Single-line input with icon slots, clear button, helper and error text, and a character counter.
  use it to: Add an icon and clear button to a text input.
  matched: title, id, tag, keywords, description, intents
- **Tree Select** `c2-tree-select` (@c2n/tree-select) — A dropdown for picking one or several rows from a hierarchy, with checkboxes, search and a form value.
  use it to: Search a hierarchy and choose items as a form value.
  matched: description, intents, intro, attr:searchable, attr:clearable, attr:search-placeholder
- **Autocomplete** `c2-autocomplete` (@c2n/autocomplete) — Searchable combobox for local or remote items with customizable list rows.
  use it to: Search a large or remote list of items and pick one from the matches.
  matched: keywords, description, intents, intro, attr:suggestions, attr:item-key
- **Query Input** `c2-query-input` (@c2n/query-input) — A key:value query field whose filters are chips you can switch off or remove, with syntax highlighting and field and value suggestions, as in Datadog, GitHub and Sentry.
  use it to: Build a log or issue search box like GitHub or Datadog.
  matched: description, intents, intro, attr:placeholder, attr:aria-label, attr:name
- **Facet List** `c2-facet-list` (@c2n/facet-list) — One facet of a filter sidebar: an attribute’s values with counts, to include or exclude from a search.
  use it to: Include or exclude values of a field in a log search.
  matched: description, intents, intro, attr:searchable

```
### 2026-12-15T16:31:28Z search_components {"query":"removable filter chips","limit":6}
```
6 result(s) for "removable filter chips"

- **Chip** `c2-chip`, `c2-chip-part` (@c2n/chip) — A compact pill for a filter, a choice or an entered value: selectable as a toggle, removable with a button or the keyboard.
  use it to: Show active filters as small removable pills.
  matched: phrase, title, id, tag, keywords, description
- **Filter Builder** `c2-filter-builder` (@c2n/filter-builder) — A filter bar of sentence chips (Status is any of Active), an add-filter picker and an editor for each part; it reports a plain JSON filter tree.
  use it to: Add, edit and remove filter conditions shown as readable chips.
  matched: title, id, tag, description, intents, intro
- **Query Input** `c2-query-input` (@c2n/query-input) — A key:value query field whose filters are chips you can switch off or remove, with syntax highlighting and field and value suggestions, as in Datadog, GitHub and Sentry.
  use it to: Turn filters into chips that can be toggled or removed.
  matched: description, intents, intro, attr:fields, event:input, event:change
- **Tag Input** `c2-tag-input` (@c2n/tag-input) — Turns typed or pasted text into removable tags — recipients, keywords, labels — with configurable delimiters, parsing and validation.
  use it to: Let users enter several email recipients as removable chips.
  matched: keywords, description, intents, slot:remove-icon, event:tag-remove, example:Pills
- **Promo Code Field** `c2-promo-code-field` (@c2n/promo-code-field) — Apply a promo code with checking and refusal states; applied codes stay as removable tokens with their saving.
  use it to: Display applied codes as removable chips.
  matched: description, intents, intro, attr:disabled, event:remove
- **Chip Group** `c2-chip-group` (@c2n/chip-group) — A single row of chips or badges that collapses whatever does not fit into a +N indicator, recomputed as the row or its items change size.
  matched: title, id, tag, description, intro, slot:default

```
### 2026-12-15T16:31:29Z search_components {"query":"structured postal address by country","limit":6}
```
6 result(s) for "structured postal address by country"

- **Address field** `c2-address-field` (@c2n/address-field) — A postal address input with the parts, order and labels of each country, optional autocomplete from your address provider.
  use it to: Collect a postal address with the right fields and order per country.
  matched: title, id, tag, description, intents, intro
- **Phone Input** `c2-phone-input` (@c2n/phone-input) — A phone number field with a searchable country picker, as-you-type grouping and an E.164 value.
  use it to: Collect a phone number with a country dial code picker.
  matched: keywords, description, intents, intro, attr:value, attr:country
- **Select** `c2-select` (@c2n/select) — Dropdown that pairs a themeable trigger with an anchored list of c2-list-item options.
  use it to: Pick a country or category from a collapsed list to save space.
  matched: intents, example:Default, example:Soft filled, example:Pill, example:Underline, example:Brand outline
- **Cascader** `c2-cascader` (@c2n/cascader) — Select a value from related, multi-level data in one floating panel.
  use it to: Pick a value from nested options like country, region and city.
  matched: intents
- **Filter Builder** `c2-filter-builder` (@c2n/filter-builder) — A filter bar of sentence chips (Status is any of Active), an add-filter picker and an editor for each part; it reports a plain JSON filter tree.
  use it to: Combine several conditions into a structured filter.
  matched: intents
- **JSON Viewer** `c2-json-viewer` (@c2n/json-viewer) — Browse a JSON value as a collapsible tree, search it, and copy any path or value.
  use it to: Inspect structured debug data without a raw text dump.
  matched: intents

```
### 2026-12-15T16:31:30Z search_components {"query":"date typed as separate day month year fields","limit":6}
```
6 result(s) for "date typed as separate day month year fields"

- **Date Fields** `c2-date-fields` (@c2n/date-input) — A memorable date typed as three labelled fields, day, month and year, in one form control, with errors that name the wrong part.
  use it to: Ask for a date of birth typed as day, month and year.
  matched: title, id, tag, description, intents, intro
- **Date Time Picker** `c2-date-time-picker` (@c2n/date-time-picker) — Form-associated date-and-time field with a calendar and time popup, min/max/step constraints and an IANA time zone.
  use it to: Pick a date and a time of day in one field.
  matched: title, id, tag, keywords, description, intents
- **Date Input** `c2-date-input` (@c2n/date-input) — Form-associated single-date input with native picker, constraints, helper text and error states.
  use it to: Let users pick a single date in a form field.
  matched: title, id, tag, keywords, description, intents
- **Date Selector** `c2-date-selector` (@c2n/date-selector) — Accessible one- or two-month calendar for choosing a date range, one date or several dates.
  use it to: Select several individual dates from a month view.
  matched: title, id, tag, description, intents, intro
- **Recurrence Editor** `c2-recurrence-editor` (@c2n/recurrence-editor) — Edits how something repeats: every N days, weeks, months or years, weekdays, the third Tuesday, an end; reads and writes RRULE or cron.
  use it to: Choose repeat frequency, weekdays and an end date for a task.
  matched: description, intents, intro, attr:name, attr:frequencies, attr:week-start
- **Month Picker** `c2-month-picker` (@c2n/month-picker) — Pick a month, a quarter, a half-year or a year: billing periods, fiscal reports and card expiry.
  use it to: Choose a month and year without picking a specific day.
  matched: title, id, tag, description, intents, intro

```
### 2026-12-15T16:31:31Z search_components {"query":"money amount in euros","limit":6}
```
6 result(s) for "money amount in euros"

- **Money Input** `c2-money-input` (@c2n/money-input) — Currency amount field that groups digits as you type, follows the locale and stores an integer count of minor units.
  use it to: Enter a money amount with thousands separators as you type.
  matched: title, id, tag, keywords, description, intents
- **Format Number** `c2-format-number` (@c2n/format-number) — A number formatted for its locale: currency, percent, units, compact counts and byte sizes, from Intl.NumberFormat.
  use it to: Write an amount of money inside a sentence, formatted for the locale.
  matched: intents, attr:currency-sign
- **Sankey chart** `c2-sankey-chart`, `c2-chart-legend`, `c2-chart-tooltip` (@c2n/chart) — Quantities moving through stages, where one row is one flow and each band is as wide as what it carries.
  use it to: Show where traffic or money goes between steps, sized by volume.
  matched: intents, example:Default, example:Legend · tooltip · actions, example:Loading · empty · error
- **Task icons** `c2-task-icon-{name}` (@c2n/task-icons) — 191 duotone icons for to-do items: work, home, health, sport, learning, food, money, travel and more.
  matched: description, intro
- **Chord chart** `c2-chord-chart`, `c2-chart-legend`, `c2-chart-tooltip` (@c2n/chart) — Flows between groups around a circle, where one row is one flow from a source to a target.
  matched: intro, example:Default, example:Legend · tooltip · actions, example:Loading · empty · error
- **FX Converter** `c2-fx-converter` (@c2n/fx-converter) — Two linked amount and currency fields: type what you send or what arrives, with the fee, a swap and a guaranteed rate.
  use it to: Show the exchange rate and transfer fee while an amount is typed.
  matched: description, intents, intro, attr:amount, attr:fixed, attr:locale

```
### 2026-12-15T16:31:32Z search_components {"query":"phone number with country code","limit":6}
```
6 result(s) for "phone number with country code"

- **Phone Input** `c2-phone-input` (@c2n/phone-input) — A phone number field with a searchable country picker, as-you-type grouping and an E.164 value.
  use it to: Collect a phone number with a country dial code picker.
  matched: phrase, title, id, tag, keywords, description
- **Keypad** `c2-keypad` (@c2n/keypad) — A phone-style numeric keypad that types an amount, fills PIN dots or drives another field, with a slot for a biometric key.
  use it to: Type an amount on a phone-style number pad.
  matched: description, intents, intro, attr:currency, event:complete
- **Native Select** `c2-native-select` (@c2n/select) — A field around the browser's own select, themed like the text field: the phone's own picker, the platform's keyboard and typeahead, and no popover code.
  use it to: Pick one option using the phone's built-in picker.
  matched: description, intents, intro, attr:autocomplete, example:In a form field
- **Share Sheet** `c2-share-sheet` (@c2n/share-sheet) — Share a link anywhere: copy it, send it to email or a network, scan it as a QR code, or hand it to the device’s own share sheet.
  use it to: Show a QR code so a page can be opened on a phone.
  matched: description, intents, intro, attr:qr, example:With a QR code, from the right
- **QR Code** `c2-qr-code` (@c2n/qr-code) — Generate accessible, themeable QR codes locally as crisp SVG graphics.
  use it to: Let visitors open a page on their phone by scanning.
  matched: title, id, tag, description, intents, intro
- **Code Viewer** `c2-code-viewer` (@c2n/code-viewer) — Syntax-highlighted code with line numbers, copy button and dark mode, powered by shiki.
  use it to: Show example code with line numbers and a copy button.
  matched: title, id, tag, description, intents, intro

```
### 2026-12-15T16:31:33Z search_components {"query":"form with submit validation and error summary","limit":6}
```
6 result(s) for "form with submit validation and error summary"

- **Form** `c2-form`, `c2-form-list` (@c2n/form) — Form container with validation timing, an error summary, server errors, dirty tracking and async submit.
  use it to: Validate a form and show an error summary on submit.
  matched: title, id, tag, description, intents, intro
- **Form Field** `c2-form-field` (@c2n/form-field) — Label, hint, error, warning and character counter around any form control, wired for assistive technology.
  use it to: Announce a control's validation error and hint to screen readers.
  matched: title, id, tag, keywords, description, intents
- **Questionnaire** `c2-questionnaire` (@c2n/questionnaire) — A multi-step single- and multiple-choice flow with validation, shortcuts and form submission.
  use it to: Run an onboarding survey that submits as a form.
  matched: description, intents, intro, attr:questions, attr:inline, attr:completed
- **Import Mapper** `c2-import-mapper` (@c2n/import-mapper) — The mapping step of a spreadsheet import: match each column of the file to a field, check the required ones, then preview the rows with their errors.
  use it to: Preview imported rows and highlight values that fail validation.
  matched: description, intents, intro, attr:fields, attr:mapping, attr:errors-only
- **Number Input** `c2-number-input` (@c2n/number-input) — Form-associated numeric input with native validation, step controls, adornments and helper states.
  use it to: Validate numeric input natively inside a form.
  matched: description, intents, intro, attr:value, attr:name, attr:required
- **Time Input** `c2-time-input` (@c2n/time-input) — Form-associated time-of-day input with a scroll-wheel picker, step and range constraints, helper text and error states.
  use it to: Collect an appointment time with validation and helper text.
  matched: description, intents, intro, attr:name, attr:required, attr:readonly

```
### 2026-12-15T16:31:34Z search_components {"query":"label hint and inline error around a field","limit":6}
```
6 result(s) for "label hint and inline error around a field"

- **Form Field** `c2-form-field` (@c2n/form-field) — Label, hint, error, warning and character counter around any form control, wired for assistive technology.
  use it to: Show a label, help text and error message around any input.
  matched: title, id, tag, keywords, description, intents
- **Text Field** `c2-text-field`, `c2-text-field-clear` (@c2n/text-field) — Single-line input with icon slots, clear button, helper and error text, and a character counter.
  use it to: Show a form input with helper text and an error message.
  matched: title, id, tag, keywords, description, intents
- **Native Select** `c2-native-select` (@c2n/select) — A field around the browser's own select, themed like the text field: the phone's own picker, the platform's keyboard and typeahead, and no popover code.
  use it to: Keep a themed field while relying on the browser's own select.
  matched: description, intents, intro, attr:name, attr:disabled, attr:error
- **Search Field** `c2-search-field` (@c2n/search-field) — A search box with a debounced search event, a clear button, a keyboard shortcut hint and recent searches.
  use it to: Provide a search input with a clear button and shortcut hint.
  matched: title, id, tag, description, intents, intro
- **Textarea** `c2-textarea` (@c2n/textarea) — Multiline text input with resizing, helper and error text, and a character counter.
  use it to: Show helper and error text under a multi-line field.
  matched: description, intents, intro, attr:label, attr:aria-label, attr:placeholder
- **Date Input** `c2-date-input` (@c2n/date-input) — Form-associated single-date input with native picker, constraints, helper text and error states.
  use it to: Show helper and error text under a date field.
  matched: description, intents, intro, attr:name, attr:autocomplete, attr:error

```
### 2026-12-15T16:31:35Z search_components {"query":"text field","limit":6}
```
6 result(s) for "text field"

- **Text Field** `c2-text-field`, `c2-text-field-clear` (@c2n/text-field) — Single-line input with icon slots, clear button, helper and error text, and a character counter.
  use it to: Collect a single line of text like a name or email.
  matched: phrase, title, id, tag, keywords, description
- **Textarea** `c2-textarea` (@c2n/textarea) — Multiline text input with resizing, helper and error text, and a character counter.
  use it to: Show helper and error text under a multi-line field.
  matched: title, id, tag, keywords, description, intents
- **Form Field** `c2-form-field` (@c2n/form-field) — Label, hint, error, warning and character counter around any form control, wired for assistive technology.
  use it to: Show a label, help text and error message around any input.
  matched: title, id, tag, keywords, intents, intro
- **Inline Edit** `c2-inline-edit` (@c2n/inline-edit) — Text that turns into a field on click: Enter (Ctrl/⌘+Enter when multiline) commits, Escape cancels, and any control with a value that fires change can be the editor.
  use it to: Turn read-only text into a field only while editing.
  matched: description, intents, intro, attr:placeholder, attr:label, attr:name
- **Duration Input** `c2-duration-input` (@c2n/duration-input) — A text field for an amount of time: reads 1h 30m, 90m, 1.5h or 1:30 and stores seconds.
  use it to: Enter an amount of time like 1h 30m in a text field.
  matched: description, intents, intro, attr:name, attr:format, attr:step
- **Date Input** `c2-date-input` (@c2n/date-input) — Form-associated single-date input with native picker, constraints, helper text and error states.
  use it to: Show helper and error text under a date field.
  matched: description, intents, intro, attr:name, attr:help, attr:error-text

```
### 2026-12-15T16:31:36Z search_components {"query":"multi-line text","limit":6}
```
6 result(s) for "multi-line text"

- **Textarea** `c2-textarea` (@c2n/textarea) — Multiline text input with resizing, helper and error text, and a character counter.
  use it to: Show helper and error text under a multi-line field.
  matched: title, id, tag, keywords, description, intents
- **Chat Input** `c2-chat-input` (@c2n/chat-input) — Auto-growing message composer with keyboard submission, toolbar actions and native form support.
  use it to: Allow multi-line messages with Shift+Enter for a new line.
  matched: intents, attr:value, attr:min-rows, attr:aria-label, event:select, example:Three lines tall, Enter adds a line
- **Tag Input** `c2-tag-input` (@c2n/tag-input) — Turns typed or pasted text into removable tags — recipients, keywords, labels — with configurable delimiters, parsing and validation.
  use it to: Turn comma-separated or pasted text into separate tags.
  matched: keywords, description, intents, intro, attr:placeholder, attr:delimiters
- **Steps** `c2-steps`, `c2-step` (@c2n/steps) — The trace of a task as it runs, or a stepper across the top of a view: statuses, durations, stages that open while they work, and steps the reader can select.
  use it to: Show progress through a multi-step form or checkout.
  matched: intents, intro, attr:summary, slot:summary, attr:label, attr:detail
- **Questionnaire** `c2-questionnaire` (@c2n/questionnaire) — A multi-step single- and multiple-choice flow with validation, shortcuts and form submission.
  use it to: Collect single or multiple choice answers with validation.
  matched: description, intents, intro, attr:questions, attr:inline, attr:skipped-label
- **Code Editor** `c2-code-editor` (@c2n/code-editor) — Editable, syntax-highlighted source field on CodeMirror 6, themed entirely through CSS variables.
  use it to: Edit JSON, SQL or configuration in a form field with line numbers.
  matched: intents, intro, attr:placeholder, attr:line-numbers, attr:wrap, attr:error

```
### 2026-12-15T16:31:37Z search_components {"query":"select a choice from a list","limit":6}
```
6 result(s) for "select a choice from a list"

- **List** `c2-list` (@c2n/list) — Vertical list container with single or multiple selection.
  use it to: Show a sidebar of choices with the current one highlighted.
  matched: title, id, tag, description, intents, intro
- **Select** `c2-select` (@c2n/select) — Dropdown that pairs a themeable trigger with an anchored list of c2-list-item options.
  use it to: Let users pick one option from a long list in a dropdown.
  matched: title, id, tag, keywords, description, intents
- **Radio** `c2-radio`, `c2-radio-group` (@c2n/radio) — Radio options built on native inputs, grouped into one value with keyboard navigation.
  use it to: Offer mutually exclusive choices with arrow-key navigation in a form.
  matched: intents, intro, attr:checked, attr:required, event:input, event:change
- **Choice Matrix** `c2-choice-matrix` (@c2n/choice-matrix) — Rows × columns of checkboxes or radio buttons in one form control: permissions, notification settings, agreement scales.
  use it to: Collect a choice for each row across shared column options.
  matched: title, id, tag, intents, intro, attr:value
- **Todo List** `c2-todo-list` (@c2n/todo-list) — A to-do list with the feel of paper: hand-drawn ticks, notes, highlighters, swipe and drag, and a remembered look.
  use it to: Let users keep a list of tasks and tick them off.
  matched: title, id, tag, description, intents, intro
- **Virtual List** `c2-virtual-list` (@c2n/virtual-list) — Windowed list with built-in search, sorting, selection and an async data source.
  use it to: Search, sort and select within a very long list.
  matched: title, id, tag, keywords, description, intents

```
### 2026-12-15T16:31:38Z search_components {"query":"group of form fields under a legend","limit":6}
```
6 result(s) for "group of form fields under a legend"

- **Fieldset** `c2-fieldset` (@c2n/fieldset) — Groups related controls under a legend, with a description, a group-level error and a disabled state that reaches every control inside.
  use it to: Group related form controls under a shared legend.
  matched: title, id, tag, description, intents, intro
- **Group table** `c2-group-table`, `c2-table-column` (@c2n/table) — c2-table with collapsible groups of rows: aggregates per group, group bands, groups kept under the header and a group checkbox that selects its rows.
  use it to: Group table rows by a field with collapsible sections and subtotals.
  matched: title, id, tag, description, intents, intro
- **Box plot chart** `c2-boxplot-chart`, `c2-chart-series`, `c2-chart-legend`, `c2-chart-tooltip` (@c2n/chart) — The distribution of each category as its median, quartiles, whiskers and outliers: latency per service, test scores, A/B results.
  use it to: Summarise test scores or measurements by group statistically.
  matched: tag, intents, attr:revision, attr:x-field, attr:label-field, attr:x-type
- **Chord chart** `c2-chord-chart`, `c2-chart-legend`, `c2-chart-tooltip` (@c2n/chart) — Flows between groups around a circle, where one row is one flow from a source to a target.
  use it to: Show how much flows between groups arranged around a circle.
  matched: tag, description, intents, intro, attr:source-field, attr:target-field
- **Butterfly chart** `c2-butterfly-chart`, `c2-chart-series`, `c2-chart-legend`, `c2-chart-tooltip` (@c2n/chart) — Two series back to back on a shared category axis, the categories named between them. The population pyramid is the classic case.
  use it to: Compare two groups category by category with bars pointing away from each other.
  matched: tag, intents, intro, attr:revision, attr:x-field, attr:label-field
- **Bar chart** `c2-bar-chart`, `c2-chart-series`, `c2-chart-legend`, `c2-chart-tooltip` (@c2n/chart) — Bars over categories or time buckets, with several series drawn side by side within each band.
  use it to: Show several series side by side for each category.
  matched: tag, intents, intro, attr:bar-width, attr:bar-gap, attr:stack

```
### 2026-12-15T16:31:39Z search_components {"query":"drawer panel that slides over the page","limit":6}
```
6 result(s) for "drawer panel that slides over the page"

- **Sheet** `c2-sheet` (@c2n/sheet) — Dialog pinned to an edge of the screen, for content that complements the page rather than interrupting it.
  use it to: Open a panel sliding in from the edge to edit details.
  matched: phrase, keywords, description, intents, intro, attr:side
- **Side Nav** `c2-side-nav` (@c2n/side-nav) — Responsive navigation drawer beside the page: pushes the content on large screens, slides over it with a backdrop on small ones.
  use it to: Slide navigation over the content on small screens.
  matched: keywords, description, intents, intro, attr:opened, attr:desktop-mode
- **Floating Panel** `c2-floating-panel` (@c2n/floating-panel) — A window inside the page that the user drags, resizes, minimises and maximises, without blocking the page.
  use it to: Minimise or maximise an in-page panel like a chat or call.
  matched: title, id, tag, description, intents, intro
- **Tabs** `c2-tabs`, `c2-tab` (@c2n/tabs) — Tab strip that shows one content panel at a time.
  use it to: Switch between several content panels within the same page.
  matched: keywords, description, intents, intro, attr:selected-tab, attr:sync-key
- **App Shell** `c2-app-shell`, `c2-app-shell-toggle` (@c2n/app-shell) — The frame of an application: header, navigation, main, an optional details panel, banner and footer, laid out from its own width.
  use it to: Add an optional details panel beside the main content of the app.
  matched: description, intents, intro, attr:navigation-opened, attr:tablet-mode, attr:scrolling
- **Master Detail** `c2-master-detail` (@c2n/master-detail) — A list beside the record it opens, one pane at a time with a Back step when the element is narrow.
  use it to: Switch to one pane with a Back step on narrow screens.
  matched: description, intents, intro, attr:open, attr:collapse, attr:detail-label

```
### 2026-12-15T16:31:40Z search_components {"query":"sections of a panel collapsible","limit":6}
```
6 result(s) for "sections of a panel collapsible"

- **Accordion** `c2-accordion` (@c2n/accordion) — Connected, animated panels with shared borders and single or multiple expansion.
  use it to: Show several collapsible sections in one bordered block with shared dividers.
  matched: keywords, description, intents, intro, attr:multiple, example:Single open panel
- **Group table** `c2-group-table`, `c2-table-column` (@c2n/table) — c2-table with collapsible groups of rows: aggregates per group, group bands, groups kept under the header and a group checkbox that selects its rows.
  use it to: Group table rows by a field with collapsible sections and subtotals.
  matched: description, intents, intro, attr:expanded-groups, attr:groups-collapsed, attr:detail-height
- **Navigation Menu** `c2-navigation-menu`, `c2-navigation-menu-item`, `c2-navigation-menu-link` (@c2n/navigation-menu) — Site navigation bar whose triggers open panels of links below the header.
  use it to: Show top-level site sections that open panels of links.
  matched: description, intents, intro, attr:value, attr:open-on, attr:open-delay
- **Details** `c2-details` (@c2n/details) — Collapsible disclosure built on native details and summary.
  use it to: Let users expand one section to reveal more information.
  matched: keywords, description, intents, intro, attr:name, attr:title-not-clickable
- **Tabs** `c2-tabs`, `c2-tab` (@c2n/tabs) — Tab strip that shows one content panel at a time.
  use it to: Organize settings into sections where one panel shows at a time.
  matched: keywords, description, intents, intro, attr:selected-tab, slot:tab-content
- **Card** `c2-card` (@c2n/card) — Groups related content and actions on a single bordered surface.
  use it to: Wrap a section of a page in a visually distinct container.
  matched: keywords, intents, intro

```
### 2026-12-15T16:31:41Z search_components {"query":"read-only fields of a record as label value pairs","limit":6}
```
6 result(s) for "read-only fields of a record as label value pairs"

- **Description List** `c2-description-list`, `c2-description-item`, `c2-description-value`, `c2-description-group` (@c2n/description-list) — Read-only label and value pairs for a detail page, in columns that wrap with the available width.
  use it to: Lay out field-value pairs in columns that wrap responsively.
  matched: tag, description, intents, intro, attr:value-labels, attr:label-heading
- **Record Merge** `c2-record-merge` (@c2n/choice-matrix) — Duplicate records side by side, one row per field, to pick the value each field keeps: the duplicate merge of a CRM, with a preview of the result.
  use it to: Resolve conflicting field values between records during deduplication.
  matched: title, id, tag, description, intents, intro
- **Heatmap chart** `c2-heatmap-chart`, `c2-chart-legend`, `c2-chart-tooltip` (@c2n/chart) — Rows binned into cells by two keys, aggregated, and coloured by a sequential, diverging or stepped scale: a currency matrix, pair × tenor, hour × weekday, or a calendar of days. Drawn by ECharts, with a colour key that counts, marks and filters.
  use it to: Compare values across a matrix of pairs to spot hot spots.
  matched: description, intents, attr:y-field, attr:value-field, attr:value-label, attr:unit
- **Facet List** `c2-facet-list` (@c2n/facet-list) — One facet of a filter sidebar: an attribute’s values with counts, to include or exclude from a search.
  use it to: Show how many records have each value in a sidebar.
  matched: description, intents, intro, attr:label, attr:values, attr:include
- **Key Value Editor** `c2-key-value-editor` (@c2n/key-value-editor) — Editable KEY=value rows for environment variables and headers: paste a .env file to split it into rows, mask secret values, and flag duplicate or malformed keys.
  use it to: Let users add custom HTTP headers or metadata pairs.
  matched: title, id, tag, description, intents, intro
- **Autocomplete** `c2-autocomplete` (@c2n/autocomplete) — Searchable combobox for local or remote items with customizable list rows.
  use it to: Let users find a record by typing part of its name.
  matched: intents, intro, attr:value, attr:aria-label, attr:item-key, attr:label-field

```
### 2026-12-15T16:31:43Z search_components {"query":"selected count and bulk actions bar","limit":6}
```
6 result(s) for "selected count and bulk actions bar"

- **Action Bar** `c2-action-bar` (@c2n/action-bar) — A floating bar for the current selection: the count, the bulk actions and a button that clears it; or, open, a floating toolbar.
  use it to: Offer bulk actions once the user selects several rows or cards.
  matched: title, id, tag, description, intents, intro
- **Table** `c2-table`, `c2-table-column` (@c2n/table) — Virtualized data grid with declarative columns, sorting, selection, pinning and resizing.
  use it to: Let users select rows and pin columns in a large dataset.
  matched: description, intents, intro, attr:row-key, attr:selection, attr:checkbox-selection
- **Group table** `c2-group-table`, `c2-table-column` (@c2n/table) — c2-table with collapsible groups of rows: aggregates per group, group bands, groups kept under the header and a group checkbox that selects its rows.
  use it to: Select all rows of a group with one checkbox.
  matched: description, intents, intro, attr:row-key, attr:selection, attr:checkbox-selection
- **Tree table** `c2-tree-table`, `c2-table-column` (@c2n/table) — c2-table with rows nested to any depth: rolled-up figures on parent rows, cascading selection, and children loaded the first time a row opens.
  use it to: Cascade selection from parent rows to their children.
  matched: description, intents, intro, attr:row-key, attr:selection, attr:checkbox-selection
- **Bar chart** `c2-bar-chart`, `c2-chart-series`, `c2-chart-legend`, `c2-chart-tooltip` (@c2n/chart) — Bars over categories or time buckets, with several series drawn side by side within each band.
  use it to: Visualise counts per weekday, team or plan.
  matched: title, id, tag, keywords, description, intents
- **Allocation grid** `c2-allocation-grid`, `c2-table-column` (@c2n/table) — People down the side and periods across: each cell an amount of the row’s capacity, coloured under, at or over it, with totals per person and per period.
  matched: attr:tolerance, attr:row-key, attr:selection, attr:checkbox-selection, attr:value, attr:virtual-threshold

```
### 2026-12-15T16:31:44Z search_components {"query":"activity history timeline with author and time","limit":6}
```
6 result(s) for "activity history timeline with author and time"

- **Timeline** `c2-timeline`, `c2-timeline-item` (@c2n/timeline) — A vertical sequence of dated events on a connected rail: order history, activity feeds, changelogs.
  use it to: Display an activity feed with dates on a vertical rail.
  matched: title, id, tag, keywords, description, intents
- **State Timeline** `c2-state-timeline` (@c2n/state-timeline) — One band per series, coloured by the discrete state it was in over time: service health, CI runs, host power.
  use it to: Display uptime history with colour per status, like up or down.
  matched: title, id, tag, description, intents, intro
- **Candlestick chart** `c2-candlestick-chart`, `c2-chart-series`, `c2-chart-legend`, `c2-chart-tooltip` (@c2n/chart) — An ECharts OHLC chart for market sessions and other open-close ranges, with semantic positive and negative colours.
  use it to: Plot a stock or crypto price history with up and down colours.
  matched: intents, intro, attr:annotations, event:chart-ready, attr:position
- **Gantt** `c2-gantt`, `c2-gantt-task` (@c2n/gantt) — A read-only project timeline: tasks, groups, milestones and dependencies on a day, week or month scale.
  use it to: Display a read-only plan of phases and deliverables over time.
  matched: keywords, description, intents, intro
- **Scheduler** `c2-scheduler` (@c2n/scheduler) — Resource timeline: people, rooms or machines down the side, time across the top, each booking a bar you can drag.
  use it to: Book rooms, people or machines on a timeline and drag bookings.
  matched: description, intents, intro, attr:date, attr:scroll-time, attr:time-zone
- **Radial bar chart** `c2-radial-bar-chart`, `c2-chart-series`, `c2-chart-legend`, `c2-chart-tooltip` (@c2n/chart) — Concentric rings, each filling toward its own goal: activity rings, a readiness score, a budget per category.
  use it to: Display daily activity rings like a fitness tracker.
  matched: description, intents, attr:annotations, event:chart-ready, attr:position, example:Activity rings

```
### 2026-12-15T16:31:45Z search_components {"query":"area chart filled series over time","limit":6}
```
6 result(s) for "area chart filled series over time"

- **Area chart** `c2-area-chart`, `c2-chart-series`, `c2-chart-legend`, `c2-chart-tooltip` (@c2n/chart) — A line chart with the region under each line filled — every line-chart attribute, plus a fill opacity.
  use it to: Compare a few overlapping series with the area under each filled.
  matched: phrase, title, id, tag, keywords, description
- **Line chart** `c2-line-chart`, `c2-chart-series`, `c2-chart-legend`, `c2-chart-tooltip` (@c2n/chart) — A line chart over a time or numeric x axis, drawn on canvas by uPlot, with series declared as children.
  use it to: Plot how values change over time for one or more series.
  matched: title, id, tag, keywords, description, intents
- **Radial bar chart** `c2-radial-bar-chart`, `c2-chart-series`, `c2-chart-legend`, `c2-chart-tooltip` (@c2n/chart) — Concentric rings, each filling toward its own goal: activity rings, a readiness score, a budget per category.
  use it to: Visualise a set of scores each filling a circle.
  matched: title, id, tag, description, intents, category
- **Overlap chart** `c2-overlap-chart`, `c2-chart-series` (@c2n/chart) — A Venn diagram of two or three sets, where each circle is a set and each shared area counts the members of exactly that combination.
  use it to: Show how two or three groups overlap and how many share each combination.
  matched: title, id, tag, description, intents, category
- **Candlestick chart** `c2-candlestick-chart`, `c2-chart-series`, `c2-chart-legend`, `c2-chart-tooltip` (@c2n/chart) — An ECharts OHLC chart for market sessions and other open-close ranges, with semantic positive and negative colours.
  use it to: Visualise market sessions as candles over time.
  matched: title, id, tag, description, intents, category
- **Gauge chart** `c2-gauge-chart`, `c2-chart-series`, `c2-chart-legend`, `c2-chart-tooltip` (@c2n/chart) — A focused radial KPI gauge drawn by ECharts, with a configurable scale, progress arc and pointer.
  matched: title, id, tag, category, attr:progress, attr:aria-label

```
### 2026-12-15T16:31:46Z search_components {"query":"date range picker","limit":6}
```
6 result(s) for "date range picker"

- **Time Range Picker** `c2-time-range-picker` (@c2n/time-range-picker) — Dashboard time range control: searchable quick ranges, an absolute range typed or picked on a calendar, time zone, shift and zoom, and auto-refresh.
  use it to: Pick an absolute start and end date-time with a calendar.
  matched: phrase, title, id, tag, keywords, description
- **Date Input** `c2-date-input` (@c2n/date-input) — Form-associated single-date input with native picker, constraints, helper text and error states.
  use it to: Collect a due date or start date with a native picker.
  matched: title, id, tag, keywords, description, intents
- **Time Input** `c2-time-input` (@c2n/time-input) — Form-associated time-of-day input with a scroll-wheel picker, step and range constraints, helper text and error states.
  use it to: Restrict time entry to a range and minute step.
  matched: keywords, description, intents, intro, attr:min
- **Date Time Picker** `c2-date-time-picker` (@c2n/date-time-picker) — Form-associated date-and-time field with a calendar and time popup, min/max/step constraints and an IANA time zone.
  use it to: Pick a date and a time of day in one field.
  matched: title, id, tag, keywords, description, intents
- **Time Slot Picker** `c2-time-slot-picker` (@c2n/time-slot-picker) — Pick a free time from someone's calendar: a row of days, then that day's times grouped into morning, afternoon and evening.
  matched: title, id, tag, intro, attr:date, attr:disabled-dates
- **Date Selector** `c2-date-selector` (@c2n/date-selector) — Accessible one- or two-month calendar for choosing a date range, one date or several dates.
  use it to: Pick a start and end date on a calendar.
  matched: title, id, tag, description, intents, intro

```
### 2026-12-15T16:31:47Z search_components {"query":"KPI stat with change against previous period","limit":6}
```
6 result(s) for "KPI stat with change against previous period"

- **Stat** `c2-stat` (@c2n/stat) — Displays a KPI with an optional icon, trend and supporting description.
  use it to: Show a key metric with its trend versus the previous period.
  matched: title, id, tag, keywords, description, intents
- **Delta** `c2-delta` (@c2n/format-number) — A change formatted for its locale, the delta chip of a dashboard: an up or down arrow, the good or bad colour, and what it is compared with.
  use it to: Display a percentage change with an arrow next to a KPI.
  matched: keywords, description, intents, intro, slot:comparison, example:Change
- **Bullet chart** `c2-bullet-chart`, `c2-chart-series`, `c2-chart-legend`, `c2-chart-tooltip` (@c2n/chart) — One measure against a target and qualitative bands, a row per KPI, as Stephen Few drew it for scorecards.
  use it to: Show a row of KPIs each against its goal on a scorecard.
  matched: description, intents, intro, attr:loading, event:tooltip-change, event:legend-change
- **Allocation grid** `c2-allocation-grid`, `c2-table-column` (@c2n/table) — People down the side and periods across: each cell an amount of the row’s capacity, coloured under, at or over it, with totals per person and per period.
  use it to: Highlight people who are over- or under-allocated in a given period.
  matched: description, intents, intro, attr:allocations-field, attr:periods, attr:period-format
- **Sparkline** `c2-sparkline`, `c2-chart-series`, `c2-chart-legend`, `c2-chart-tooltip` (@c2n/chart) — A chromeless trend line sized for a table cell, a list row or the trend slot of a c2-stat.
  use it to: Add a tiny chart to a KPI tile to show the trend.
  matched: description, intents, intro, attr:loading, event:tooltip-change, event:legend-change
- **Flowsheet** `c2-flowsheet`, `c2-table-column` (@c2n/table) — A measure per row and a column per reading time, as a chart of vital signs or lab results reads: readings flagged against each row’s normal and critical range, measures grouped by system.
  matched: description, intro, attr:group-by, attr:expanded-groups, attr:animate-updates, attr:highlight-updates

```
### 2026-12-15T16:31:48Z search_components {"query":"resizable split panes","limit":6}
```
6 result(s) for "resizable split panes"

- **Split Panel** `c2-split-panel` (@c2n/split-panel) — Two panels separated by a divider the user drags, or moves with the keyboard, to resize them.
  use it to: Create a resizable horizontal or vertical two-pane layout.
  matched: title, id, tag, description, intents, intro
- **Dashboard** `c2-dashboard`, `c2-dash-card` (@c2n/dashboard) — Grid of resizable panes, dragged by the edges they share.
  use it to: Let users rebalance space between neighbouring panes.
  matched: description, intents, intro, slot:default, attr:resize, slot:footer
- **Pan Zoom** `c2-pan-zoom` (@c2n/pan-zoom) — A viewport that pans and zooms its content: an image, an SVG diagram, a floor plan or a board.
  use it to: Pan around a board or SVG that is bigger than the screen.
  matched: title, id, tag, description, intents, intro
- **Master Detail** `c2-master-detail` (@c2n/master-detail) — A list beside the record it opens, one pane at a time with a Back step when the element is narrow.
  use it to: Switch to one pane with a Back step on narrow screens.
  matched: description, intents, intro, attr:collapse, attr:detail-label, slot:master
- **Split Button** `c2-split-button` (@c2n/split-button) — A main action with a caret menu of alternatives, such as "Send ▾", or a remembered choice like a merge method.
  matched: title, id, tag, intro, example:Split
- **Flow** `c2-flow` (@c2n/flow) — A pipeline, dependency graph or database schema on a pannable canvas: steps with a status, smooth edges, rows joined row to row, auto layout, draggable nodes saved to localStorage, a hover card and a context menu.
  use it to: Let users pan the canvas and drag nodes around.
  matched: intents, attr:fit-min-zoom

```
### 2026-12-15T16:31:49Z search_components {"query":"application shell with top bar and side navigation","limit":6}
```
6 result(s) for "application shell with top bar and side navigation"

- **App Shell** `c2-app-shell`, `c2-app-shell-toggle` (@c2n/app-shell) — The frame of an application: header, navigation, main, an optional details panel, banner and footer, laid out from its own width.
  use it to: Lay out a whole application with header, side navigation and main area.
  matched: title, id, tag, keywords, description, intents
- **Navigation Progress** `c2-navigation-progress` (@c2n/progress) — The thin loading bar across the top of the page during a route change or a request: start() trickles it forward, done() fills it and fades it out.
  use it to: Show a thin bar at the top of the page while a new route loads.
  matched: title, id, tag, keywords, description, intents
- **Header** `c2-header` (@c2n/header) — Arranges brand, navigation, actions and a mobile trigger in a reusable site shell.
  use it to: Provide a responsive page shell with a menu button on small screens.
  matched: description, intents, intro, attr:sticky, attr:navigation-label, slot:default
- **Side Nav** `c2-side-nav` (@c2n/side-nav) — Responsive navigation drawer beside the page: pushes the content on large screens, slides over it with a backdrop on small ones.
  use it to: Show app navigation in a sidebar that collapses on mobile.
  matched: title, id, tag, keywords, description, intents
- **Navigation Menu** `c2-navigation-menu`, `c2-navigation-menu-item`, `c2-navigation-menu-link` (@c2n/navigation-menu) — Site navigation bar whose triggers open panels of links below the header.
  use it to: Provide accessible keyboard navigation through site link panels.
  matched: title, id, tag, description, intents, category
- **Menubar** `c2-menubar`, `c2-menubar-menu` (@c2n/menubar) — Desktop-style File, Edit and View menus in one bar, with the arrow-key and hover movement of an application menu bar.
  use it to: Provide File, Edit and View menus like a desktop application.
  matched: description, intents, category, intro, attr:aria-label, attr:disabled

```
### 2026-12-15T16:31:50Z search_components {"query":"bottom navigation on phones","limit":6}
```
6 result(s) for "bottom navigation on phones"

- **Bottom Nav** `c2-bottom-nav`, `c2-bottom-nav-item` (@c2n/bottom-nav) — The mobile tab bar: three to five destinations along the bottom of the screen, each an icon over a short label with a count or dot badge.
  use it to: Give a phone layout icon-and-label navigation along the bottom.
  matched: title, id, tag, description, intents, category
- **Side Nav** `c2-side-nav` (@c2n/side-nav) — Responsive navigation drawer beside the page: pushes the content on large screens, slides over it with a backdrop on small ones.
  use it to: Open a hamburger-triggered navigation with a backdrop on phones.
  matched: keywords, description, intents, category, intro, attr:opened
- **Index Bar** `c2-index-bar` (@c2n/table-of-contents) — The A to Z rail beside a long list: tap or drag along it to jump between sections, a bubble shows the key, empty keys are dimmed.
  use it to: Navigate a long grouped list on a phone with one thumb.
  matched: intents, category, attr:label
- **Sheet** `c2-sheet` (@c2n/sheet) — Dialog pinned to an edge of the screen, for content that complements the page rather than interrupting it.
  use it to: Display a bottom panel of options on mobile devices.
  matched: keywords, intents, intro, attr:swipe-close, example:Bottom sheet
- **App Shell** `c2-app-shell`, `c2-app-shell-toggle` (@c2n/app-shell) — The frame of an application: header, navigation, main, an optional details panel, banner and footer, laid out from its own width.
  use it to: Lay out a whole application with header, side navigation and main area.
  matched: description, intents, intro, attr:layout, attr:navigation-opened, attr:desktop-mode
- **Navigation Menu** `c2-navigation-menu`, `c2-navigation-menu-item`, `c2-navigation-menu-link` (@c2n/navigation-menu) — Site navigation bar whose triggers open panels of links below the header.
  use it to: Provide accessible keyboard navigation through site link panels.
  matched: title, id, tag, description, intents, category

```
### 2026-12-15T16:31:51Z search_components {"query":"page header with title and primary action","limit":6}
```
6 result(s) for "page header with title and primary action"

- **Page Header** `c2-page-header` (@c2n/page-header) — The top of a page: breadcrumb or parent link, your heading with status badges, description, metadata, page actions that fold into a menu, tabs and a toolbar.
  use it to: Place primary page actions beside the heading that fold into a menu.
  matched: phrase, title, id, tag, description, intents
- **Header** `c2-header` (@c2n/header) — Arranges brand, navigation, actions and a mobile trigger in a reusable site shell.
  use it to: Lay out the logo, main navigation and account actions across the top of a site.
  matched: title, id, tag, description, intents, intro
- **Card** `c2-card` (@c2n/card) — Groups related content and actions on a single bordered surface.
  use it to: Show an item with an image, title, body text and footer buttons.
  matched: description, intents, intro, slot:header, slot:footer, example:Header, body, footer
- **Icon Button** `c2-icon-button` (@c2n/icon-button) — Round, hoverable button wrapping a slotted SVG icon.
  use it to: Place small round actions in a card header or table row.
  matched: keywords, intents, example:Primary
- **Status Panel** `c2-status-panel` (@c2n/status-panel) — Communicate empty states, operation outcomes and recoverable errors with clear next steps.
  use it to: Display a success or error outcome with next-step actions.
  matched: keywords, intents, intro, attr:heading, attr:heading-level, slot:title
- **Split Button** `c2-split-button` (@c2n/split-button) — A main action with a caret menu of alternatives, such as "Send ▾", or a remembered choice like a merge method.
  use it to: Offer a primary action with alternatives in an attached menu.
  matched: description, intents, intro, attr:mode, event:action

```
### 2026-12-15T16:31:52Z search_components {"query":"breadcrumb","limit":6}
```
6 result(s) for "breadcrumb"

- **Breadcrumb** `c2-breadcrumb` (@c2n/breadcrumb) — Navigation trail of link buttons with separators, a current page and optional collapsing.
  matched: title, id, tag, intro, attr:aria-label
- **Page Header** `c2-page-header` (@c2n/page-header) — The top of a page: breadcrumb or parent link, your heading with status badges, description, metadata, page actions that fold into a menu, tabs and a toolbar.
  use it to: Show the page title with breadcrumb, status and description.
  matched: description, intents, intro, attr:parent-href, attr:parent-label, slot:breadcrumb
- **File browser** `c2-file-browser` (@c2n/file-browser) — Folders and files with a folder tree, breadcrumbs, search, list and grid views, selection, a context menu, renaming and drag and drop.
  use it to: Browse folders and files with a tree, breadcrumbs and search.
  matched: description, intents, intro
- **Sunburst chart** `c2-sunburst-chart`, `c2-chart-series`, `c2-chart-legend`, `c2-chart-tooltip` (@c2n/chart) — A hierarchy drawn as rings, the whole at the centre and each ring splitting its parent: budgets, disk usage and org spend, with click to zoom.
  matched: attr:breadcrumb, event:zoom-change, example:No separator or arrow
- **Page Editor** `c2-page-editor` (@c2n/page-editor) — A Notion-style editor for long text: Markdown shortcuts while you type, a / menu for blocks, a toolbar over selected text, code blocks with syntax colours and eight named colours.
  matched: slot:header
- **Link Button** `c2-link-button` (@c2n/link-button) — Text-styled control for link and navigation actions, rendered as a real anchor or a button.
  matched: example:Breadcrumb

```
### 2026-12-15T16:31:53Z search_components {"query":"notification inbox with unread count","limit":6}
```
6 result(s) for "notification inbox with unread count"

- **Notification Center** `c2-notification-center` (@c2n/notification-center) — An inbox panel of notifications grouped by day, with read and unread states and mark all as read.
  use it to: Open an inbox of updates from a bell icon.
  matched: title, id, tag, keywords, description, intents
- **Indicator** `c2-indicator` (@c2n/indicator) — Solid dot or count pinned to an edge or corner of any element, with an accessible name for the count.
  use it to: Cap a large notification count at a maximum like 99+.
  matched: description, intents, intro, attr:count, attr:max, attr:show-zero
- **Badge** `c2-badge` (@c2n/badge) — Tinted pill for status text, counts and dots, optionally pinned to a corner of another element.
  use it to: Show an unread count pinned to the corner of an icon.
  matched: keywords, description, intents, intro, attr:count, attr:max
- **Bottom Nav** `c2-bottom-nav`, `c2-bottom-nav-item` (@c2n/bottom-nav) — The mobile tab bar: three to five destinations along the bottom of the screen, each an icon over a short label with a count or dot badge.
  use it to: Show a badge count on a navigation destination like inbox.
  matched: description, intents, intro, attr:count, attr:max, attr:dot
- **Toast** `c2-toast`, `c2-toast-region` (@c2n/toast) — Notification cards and a manager for stacked, queued notifications with independent lifetimes.
  use it to: Display temporary notifications that disappear on their own.
  matched: keywords, description, intents, intro, attr:show-progress, attr:close-label
- **Chat Message List** `c2-chat-message-list` (@c2n/chat-message-list) — Scrolling conversation log that follows new messages, counts unread ones and loads older history.
  use it to: Count unread messages while the user is scrolled away from the bottom.
  matched: description, intents, intro, slot:default

```
### 2026-12-15T16:31:54Z search_components {"query":"password field with reveal","limit":6}
```
6 result(s) for "password field with reveal"

- **Password Field** `c2-password-field` (@c2n/password-field) — A password input with a show/hide toggle, a strength meter, a requirements checklist, a Caps Lock warning and a password generator.
  use it to: Let users show or hide the password they type.
  matched: phrase, title, id, tag, keywords, description
- **Secret Field** `c2-secret-field` (@c2n/secret-field) — Shows an API key or other secret masked, with buttons to reveal it, copy it and ask for a new one.
  use it to: Show an API key masked with buttons to reveal and copy it.
  matched: title, id, tag, description, intents, intro
- **OTP Input** `c2-otp-input` (@c2n/otp-input) — Form-associated one-time-code field with one cell per character, paste and SMS autofill, grouping and masking.
  matched: keywords, description, intro, attr:name
- **Key Value Editor** `c2-key-value-editor` (@c2n/key-value-editor) — Editable KEY=value rows for environment variables and headers: paste a .env file to split it into rows, mask secret values, and flag duplicate or malformed keys.
  matched: intro, attr:name, attr:key-label, attr:value-label, attr:key-placeholder, attr:value-placeholder
- **Text Field** `c2-text-field`, `c2-text-field-clear` (@c2n/text-field) — Single-line input with icon slots, clear button, helper and error text, and a character counter.
  matched: title, id, tag, keywords, intro, attr:disabled
- **Form Field** `c2-form-field` (@c2n/form-field) — Label, hint, error, warning and character counter around any form control, wired for assistive technology.
  matched: title, id, tag, keywords, intro, attr:necessity

```
### 2026-12-15T16:31:56Z search_components {"query":"button","limit":6}
```
6 result(s) for "button"

- **Button** `c2-button` (@c2n/button) — Themeable button with slots for text, prefix, suffix and running icons.
  matched: title, id, tag, description, category, intro
- **Float Button** `c2-float-button`, `c2-float-button-action` (@c2n/float-button) — A floating action button for the main action of a screen, which can expand into a speed dial of related actions.
  use it to: Keep a screen's main action in a floating corner button.
  matched: title, id, tag, keywords, description, intents
- **Copy Button** `c2-copy-button` (@c2n/copy-button) — Button that copies text to the clipboard — the element it sits in, another element by id, or a literal string.
  matched: title, id, tag, description, category, intro
- **Icon Button** `c2-icon-button` (@c2n/icon-button) — Round, hoverable button wrapping a slotted SVG icon.
  use it to: Trigger an action with a compact button that shows only an icon.
  matched: title, id, tag, keywords, description, intents
- **Button Group** `c2-button-group` (@c2n/button-group) — Joined actions and polished segmented controls with single or multiple selection.
  use it to: Join related action buttons into one connected control.
  matched: title, id, tag, keywords, intents, category
- **Link Button** `c2-link-button` (@c2n/link-button) — Text-styled control for link and navigation actions, rendered as a real anchor or a button.
  use it to: Render a real anchor for navigation instead of a button.
  matched: title, id, tag, description, intents, intro

```
### 2026-12-15T16:32:01Z search_components {"query":"numeric input with min and max and stepper","limit":6}
```
6 result(s) for "numeric input with min and max and stepper"

- **Number Input** `c2-number-input` (@c2n/number-input) — Form-associated numeric input with native validation, step controls, adornments and helper states.
  use it to: Validate numeric input natively inside a form.
  matched: title, id, tag, keywords, description, intents
- **Unit Input** `c2-unit-input` (@c2n/number-input) — A quantity with its unit of measure: a number field with a unit picker that converts the number on a pick and shows the equivalent in the base unit.
  matched: title, id, tag, category, intro, attr:value
- **Steps** `c2-steps`, `c2-step` (@c2n/steps) — The trace of a task as it runs, or a stepper across the top of a view: statuses, durations, stages that open while they work, and steps the reader can select.
  matched: keywords, description, example:Horizontal stepper, example:Stage path, example:Closed won and lost
- **Angle Slider** `c2-angle-slider` (@c2n/angle-slider) — A round knob to pick a direction on a full circle, or a value along an arc like a thermostat or volume dial, by drag or keys.
  use it to: Adjust a numeric value along an arc instead of a straight track.
  matched: intents, category, attr:value, attr:min, attr:max, event:input
- **Month Picker** `c2-month-picker` (@c2n/month-picker) — Pick a month, a quarter, a half-year or a year: billing periods, fiscal reports and card expiry.
  matched: category, intro, attr:stepper, attr:min, attr:max, event:input
- **Date Input** `c2-date-input` (@c2n/date-input) — Form-associated single-date input with native picker, constraints, helper text and error states.
  use it to: Constrain a date between a minimum and maximum.
  matched: title, id, tag, keywords, description, intents

```
### 2026-12-15T16:32:03Z search_components {"query":"skeleton placeholder while loading","limit":6}
```
6 result(s) for "skeleton placeholder while loading"

- **Skeleton** `c2-skeleton` (@c2n/skeleton) — Placeholder block standing in for content that has not arrived, in three shapes and three animations.
  use it to: Show placeholder shapes while content is still loading.
  matched: title, id, tag, keywords, description, intents
- **Loading Overlay** `c2-loading-overlay` (@c2n/loading-overlay) — Covers a region while it loads: the content stays in place, dimmed and blocked, with a spinner and an announced label.
  use it to: Keep content in place but prevent interaction during loading.
  matched: title, id, tag, description, intents, intro
- **Image** `c2-image` (@c2n/image) — Image with lazy loading, a loading placeholder, an error fallback, click-to-load for untrusted URLs and a full-screen preview.
  use it to: Load images lazily with a placeholder while they download.
  matched: description, intents, intro, attr:src, attr:alt, attr:width
- **Navigation Progress** `c2-navigation-progress` (@c2n/progress) — The thin loading bar across the top of the page during a route change or a request: start() trickles it forward, done() fills it and fades it out.
  use it to: Show a thin bar at the top of the page while a new route loads.
  matched: keywords, description, intents, intro, attr:label
- **Spinner** `c2-spinner` (@c2n/spinner) — Circular progress indicator, indeterminate or showing a value, with optional text.
  use it to: Show that something is loading while waiting for a response.
  matched: keywords, intents, intro, attr:label, slot:default
- **Native Select** `c2-native-select` (@c2n/select) — A field around the browser's own select, themed like the text field: the phone's own picker, the platform's keyboard and typeahead, and no popover code.
  use it to: Keep a themed field while relying on the browser's own select.
  matched: intents, intro, attr:placeholder, attr:required, example:Placeholder, example:Options loaded later

```
### 2026-12-15T16:32:04Z search_components {"query":"empty state explaining no results with next step","limit":6}
```
6 result(s) for "empty state explaining no results with next step"

- **Status Panel** `c2-status-panel` (@c2n/status-panel) — Communicate empty states, operation outcomes and recoverable errors with clear next steps.
  use it to: Display a success or error outcome with next-step actions.
  matched: phrase, keywords, description, intents, intro, example:Empty state
- **Image annotator** `c2-image-annotator` (@c2n/image-annotator) — Arrows, boxes, text, numbered steps, blur and redaction over an image, exported as a PNG and as shapes.
  use it to: Add numbered steps to an image to explain a process.
  matched: description, intents, intro, event:shape-select, example:Brand review
- **Tour** `c2-tour` (@c2n/tour) — A guided product tour that spotlights one element at a time and explains it in a panel beside it.
  use it to: Guide new users through key features step by step.
  matched: description, intents, intro, attr:open, attr:current, attr:placement
- **Waterfall chart** `c2-waterfall-chart`, `c2-chart-series`, `c2-chart-legend`, `c2-chart-tooltip` (@c2n/chart) — A running total bridged by the steps that move it, where one row is one step and totals mark where the bridge lands.
  use it to: Explain revenue to profit with positive and negative contributions.
  matched: description, intents, intro, attr:total-label, attr:value-labels, attr:loading
- **Symbols** `c2-symbol-{name}` (@c2n/symbols) — 157 themeable spot illustrations for empty states, status panels, onboarding and error pages.
  use it to: Illustrate a no-results, offline or permission-denied message.
  matched: description, intents, intro, attr:label
- **Pagination** `c2-pagination` (@c2n/pagination) — Page navigation in three layouts: numbered pages, a simple page status, or a table-footer row with rows-per-page.
  use it to: Let users move between pages of results.
  matched: keywords, intents, intro, attr:page-size-options, attr:show-first-last, attr:hide-nav-labels

```
### 2026-12-15T16:32:05Z search_components {"query":"error state with retry","limit":6}
```
6 result(s) for "error state with retry"

- **Status Panel** `c2-status-panel` (@c2n/status-panel) — Communicate empty states, operation outcomes and recoverable errors with clear next steps.
  use it to: Show a recoverable error page with a retry button.
  matched: keywords, description, intents, intro, example:Empty state, example:Error with details
- **Toast** `c2-toast`, `c2-toast-region` (@c2n/toast) — Notification cards and a manager for stacked, queued notifications with independent lifetimes.
  use it to: Notify the user of an error with an undo or retry action.
  matched: intents, example:Error, example:Custom close icon, example:Editorial
- **Attachment** `c2-attachment`, `c2-attachment-group` (@c2n/attachment) — File and image attachments with metadata, upload progress, failure states, and actions.
  use it to: Display upload progress and a retry option when a file fails to upload.
  matched: description, intents, intro, attr:status, slot:actions, event:attachment-retry
- **Upload** `c2-upload` (@c2n/upload) — Drag-and-drop file selection with validation, upload progress, retry, cancellation, and attachment results.
  use it to: Show upload progress with cancel and retry per file.
  matched: description, intents, intro, event:upload-error, example:Empty state
- **Image uploader** `c2-image-uploader` (@c2n/upload) — A grid of image thumbnails with an add tile: per-tile progress, retry and removal, a count, drag or keyboard reordering, a cover, and a single-image mode.
  use it to: Retry or remove a failed image upload from a grid.
  matched: description, intents, intro, event:upload-error, example:Upload states
- **Confirm Dialog** `c2-confirm-dialog` (@c2n/confirm-dialog) — Asks the user to confirm an action: await show() or confirm() for a true/false answer, with a destructive variant and an async confirm action.
  matched: intro, attr:open, attr:destructive, event:confirm-error, example:Soft warning, example:Async validation

```
### 2026-12-15T16:32:06Z search_components {"query":"toast confirmation with undo","limit":6}
```
6 result(s) for "toast confirmation with undo"

- **Toast** `c2-toast`, `c2-toast-region` (@c2n/toast) — Notification cards and a manager for stacked, queued notifications with independent lifetimes.
  use it to: Show a brief confirmation message after an action like saved.
  matched: title, id, tag, intents, intro, attr:show-progress
- **Popconfirm** `c2-popconfirm` (@c2n/popconfirm) — A small "Are you sure?" popup anchored to the button that asked for it.
  use it to: Ask for confirmation right next to a destructive button.
  matched: keywords, intents, intro, slot:trigger, slot:default
- **Confirm Dialog** `c2-confirm-dialog` (@c2n/confirm-dialog) — Asks the user to confirm an action: await show() or confirm() for a true/false answer, with a destructive variant and an async confirm action.
  matched: keywords, attr:destructive, example:Typed confirmation
- **Signature Pad** `c2-signature-pad` (@c2n/signature-pad) — A box to sign in with a mouse, a pen or a finger, with undo and clear, that exports the signature as SVG or an image.
  use it to: Let users draw their signature with undo and clear.
  matched: description, intents, attr:readonly, event:input
- **Code Editor** `c2-code-editor` (@c2n/code-editor) — Editable, syntax-highlighted source field on CodeMirror 6, themed entirely through CSS variables.
  use it to: Provide an in-browser editor with undo and bracket matching.
  matched: intents, intro, attr:value
- **Banner** `c2-banner` (@c2n/banner) — A persistent, full-width message in the page flow for system notices, outages and account status.
  matched: intro

```
### 2026-12-15T16:32:07Z search_components {"query":"persistent page notice banner","limit":6}
```
6 result(s) for "persistent page notice banner"

- **Banner** `c2-banner` (@c2n/banner) — A persistent, full-width message in the page flow for system notices, outages and account status.
  use it to: Display an important notice that stays in the page flow, not a popup.
  matched: title, id, tag, keywords, description, intents
- **Side Nav** `c2-side-nav` (@c2n/side-nav) — Responsive navigation drawer beside the page: pushes the content on large screens, slides over it with a backdrop on small ones.
  use it to: Keep a persistent navigation panel beside the main content on desktop.
  matched: description, intents, intro, slot:default
- **App Shell** `c2-app-shell`, `c2-app-shell-toggle` (@c2n/app-shell) — The frame of an application: header, navigation, main, an optional details panel, banner and footer, laid out from its own width.
  use it to: Build the frame of an admin console with banner, header and footer.
  matched: description, intents, intro, attr:scrolling, attr:navigation-label, slot:banner
- **Menubar** `c2-menubar`, `c2-menubar-menu` (@c2n/menubar) — Desktop-style File, Edit and View menus in one bar, with the arrow-key and hover movement of an application menu bar.
  use it to: Organise many editor commands in a persistent row along the top.
  matched: intents
- **Pagination** `c2-pagination` (@c2n/pagination) — Page navigation in three layouts: numbered pages, a simple page status, or a table-footer row with rows-per-page.
  use it to: Let users move between pages of results.
  matched: keywords, description, intents, intro, attr:variant, attr:page
- **Page Header** `c2-page-header` (@c2n/page-header) — The top of a page: breadcrumb or parent link, your heading with status badges, description, metadata, page actions that fold into a menu, tabs and a toolbar.
  use it to: Show the page title with breadcrumb, status and description.
  matched: title, id, tag, description, intents, intro

```
### 2026-12-15T16:32:08Z search_components {"query":"confirmation dialog before destructive action","limit":6}
```
6 result(s) for "confirmation dialog before destructive action"

- **Confirm Dialog** `c2-confirm-dialog` (@c2n/confirm-dialog) — Asks the user to confirm an action: await show() or confirm() for a true/false answer, with a destructive variant and an async confirm action.
  use it to: Warn about a destructive action with a red confirm button.
  matched: title, id, tag, keywords, description, intents
- **Popconfirm** `c2-popconfirm` (@c2n/popconfirm) — A small "Are you sure?" popup anchored to the button that asked for it.
  use it to: Ask for confirmation right next to a destructive button.
  matched: keywords, intents, intro, attr:pending, slot:trigger, example:Destructive
- **Modal** `c2-modal` (@c2n/modal) — Dialog built on the native dialog element: focus trap, backdrop, Escape, title, body and footer.
  matched: keywords, description, intro, attr:open, attr:no-backdrop-close, attr:no-escape
- **Toast** `c2-toast`, `c2-toast-region` (@c2n/toast) — Notification cards and a manager for stacked, queued notifications with independent lifetimes.
  use it to: Show a brief confirmation message after an action like saved.
  matched: intents, intro, attr:action-label, attr:action-placement, slot:action, event:toast-action
- **Menu** `c2-menu`, `c2-menu-item`, `c2-menu-row` (@c2n/menu) — Commands, links, checkboxes and submenus in a popover anchored to a trigger.
  use it to: Offer row actions like edit, duplicate and delete behind a button.
  matched: keywords, intents, attr:destructive, slot:prefix-icon
- **Tooltip** `c2-tooltip` (@c2n/tooltip) — Contextual hint shown when its target is hovered or focused, rendered in the top layer.
  use it to: Show supplementary info over other layers like dialogs.
  matched: intents, attr:delay, attr:hide-delay

```
### 2026-12-15T16:32:09Z search_components {"query":"save bar for unsaved changes","limit":6}
```
6 result(s) for "save bar for unsaved changes"

- **Save Bar** `c2-save-bar` (@c2n/save-bar) — A floating bar that appears while a form has unsaved changes, with Discard and Save.
  use it to: Show Save and Discard while a form has unsaved edits.
  matched: phrase, title, id, tag, keywords, description
- **Form** `c2-form`, `c2-form-list` (@c2n/form) — Form container with validation timing, an error summary, server errors, dirty tracking and async submit.
  use it to: Warn about unsaved changes when the form is dirty.
  matched: intents, attr:warn-unsaved, event:dirty-change, event:rows-change, event:change, example:Press Save to see the summary
- **Master Detail** `c2-master-detail` (@c2n/master-detail) — A list beside the record it opens, one pane at a time with a Back step when the element is narrow.
  matched: intro, event:layout-change, event:close-request
- **Inline Edit** `c2-inline-edit` (@c2n/inline-edit) — Text that turns into a field on click: Enter (Ctrl/⌘+Enter when multiline) commits, Escape cancels, and any control with a value that fires change can be the editor.
  use it to: Edit a value in place and save it with Enter or cancel with Escape.
  matched: description, intents, intro, attr:value, attr:controls, slot:editor
- **Reorder List** `c2-reorder-list` (@c2n/reorder-list) — Reorder a vertical queue with pointer or keyboard input while the application owns persistence.
  use it to: Rank items by priority and save the new order.
  matched: intents, event:input, event:change
- **Toast** `c2-toast`, `c2-toast-region` (@c2n/toast) — Notification cards and a manager for stacked, queued notifications with independent lifetimes.
  use it to: Show a brief confirmation message after an action like saved.
  matched: intents, attr:show-progress, example:Countdown

```
### 2026-12-15T16:32:11Z search_components {"query":"tooltip on icon-only button","limit":6}
```
6 result(s) for "tooltip on icon-only button"

- **Tooltip** `c2-tooltip` (@c2n/tooltip) — Contextual hint shown when its target is hovered or focused, rendered in the top layer.
  use it to: Display a label for an icon-only action on hover.
  matched: title, id, tag, intents, intro, attr:open
- **Icon Button** `c2-icon-button` (@c2n/icon-button) — Round, hoverable button wrapping a slotted SVG icon.
  use it to: Trigger an action with a compact button that shows only an icon.
  matched: title, id, tag, keywords, description, intents
- **Toggletip** `c2-toggletip` (@c2n/toggletip) — A small ⓘ button that opens a help bubble on click or tap; the bubble can hold links and is announced to screen readers.
  use it to: Add an inline help icon next to a confusing label.
  matched: keywords, description, intents, intro, attr:label, attr:placement
- **Radial bar chart** `c2-radial-bar-chart`, `c2-chart-series`, `c2-chart-legend`, `c2-chart-tooltip` (@c2n/chart) — Concentric rings, each filling toward its own goal: activity rings, a readiness score, a budget per category.
  matched: tag, attr:value-suffix, attr:precision, attr:x-type, attr:tooltip, attr:locale
- **Text Field** `c2-text-field`, `c2-text-field-clear` (@c2n/text-field) — Single-line input with icon slots, clear button, helper and error text, and a character counter.
  use it to: Add an icon and clear button to a text input.
  matched: description, intents, intro, attr:clearable, slot:prefix-icon, slot:suffix-icon
- **Line chart** `c2-line-chart`, `c2-chart-series`, `c2-chart-legend`, `c2-chart-tooltip` (@c2n/chart) — A line chart over a time or numeric x axis, drawn on canvas by uPlot, with series declared as children.
  use it to: Show a metric's trend over dates with a tooltip per point.
  matched: tag, intents, intro, attr:x-type, attr:tooltip, attr:locale

```
### 2026-12-15T16:32:12Z search_components {"query":"contextual help popover next to a field","limit":6}
```
6 result(s) for "contextual help popover next to a field"

- **Toggletip** `c2-toggletip` (@c2n/toggletip) — A small ⓘ button that opens a help bubble on click or tap; the bubble can hold links and is announced to screen readers.
  use it to: Add an inline help icon next to a confusing label.
  matched: keywords, description, intents, intro, slot:default, example:Beside a field label
- **Tooltip** `c2-tooltip` (@c2n/tooltip) — Contextual hint shown when its target is hovered or focused, rendered in the top layer.
  matched: description, intro
- **View Options** `c2-view-options`, `c2-view-field`, `c2-view-toggle` (@c2n/view-options) — The Display popover of a collection: layout, grouping, ordering on several levels, Show switches and visible properties, reported as one plain value.
  use it to: Offer a display settings popover above a list of items.
  matched: tag, description, intents, attr:value, attr:fields, attr:placement
- **Date Input** `c2-date-input` (@c2n/date-input) — Form-associated single-date input with native picker, constraints, helper text and error states.
  use it to: Show helper and error text under a date field.
  matched: description, intents, intro, attr:name, attr:help, attr:error-text
- **Number Input** `c2-number-input` (@c2n/number-input) — Form-associated numeric input with native validation, step controls, adornments and helper states.
  use it to: Show a unit or symbol next to a numeric value.
  matched: description, intents, intro, attr:name, attr:placeholder, attr:help
- **Password Field** `c2-password-field` (@c2n/password-field) — A password input with a show/hide toggle, a strength meter, a requirements checklist, a Caps Lock warning and a password generator.
  matched: title, id, tag, intro, attr:name, attr:placeholder

```
### 2026-12-15T16:32:13Z search_components {"query":"truncated text with full value reachable","limit":6}
```
6 result(s) for "truncated text with full value reachable"

- **Truncate** `c2-truncate` (@c2n/truncate) — Clamps text to a number of lines, with an optional Show more button.
  use it to: Let users expand a truncated paragraph to read it all.
  matched: title, id, tag, description, intents, intro
- **Angle Slider** `c2-angle-slider` (@c2n/angle-slider) — A round knob to pick a direction on a full circle, or a value along an arc like a thermostat or volume dial, by drag or keys.
  use it to: Set a value with a round dial like a thermostat or volume knob.
  matched: description, intents, intro, attr:mode, attr:value, attr:min
- **Treemap chart** `c2-treemap-chart`, `c2-chart-series`, `c2-chart-legend`, `c2-chart-tooltip` (@c2n/chart) — A whole split into nested rectangles, each sized by its value: market maps, budgets and disk usage.
  use it to: Show how a total splits into parts sized by value.
  matched: description, intents, intro, attr:color-max, attr:color-suffix, attr:label-content
- **Color Select** `c2-color-select` (@c2n/color-select) — Colour swatch that opens a full picker built from area and slider.
  matched: description, intro, event:change
- **Tag Input** `c2-tag-input` (@c2n/tag-input) — Turns typed or pasted text into removable tags — recipients, keywords, labels — with configurable delimiters, parsing and validation.
  use it to: Validate each entered value and mark invalid ones.
  matched: keywords, description, intents, intro, attr:value, attr:placeholder
- **Banner** `c2-banner` (@c2n/banner) — A persistent, full-width message in the page flow for system notices, outages and account status.
  matched: description, intro, attr:message, attr:callout

```
### 2026-12-15T16:32:14Z search_components {"query":"status badge with text","limit":6}
```
6 result(s) for "status badge with text"

- **Badge** `c2-badge` (@c2n/badge) — Tinted pill for status text, counts and dots, optionally pinned to a corner of another element.
  use it to: Label an item's status with a small coloured pill.
  matched: title, id, tag, keywords, description, intents
- **Avatar** `c2-avatar`, `c2-avatar-group` (@c2n/avatar) — Image, initials or icon for a person, with status dot and badge.
  use it to: Show who is online with a status dot on their picture.
  matched: description, intents, intro, attr:alt, attr:status, slot:badge
- **Video Tile** `c2-video-tile` (@c2n/video-tile) — One participant of a call: their video or avatar, with their name, a live microphone meter and status badges.
  use it to: Show status badges on a video conferencing tile.
  matched: description, intents, intro, slot:badge, example:Badges, example:No status icons
- **Page Header** `c2-page-header` (@c2n/page-header) — The top of a page: breadcrumb or parent link, your heading with status badges, description, metadata, page actions that fold into a menu, tabs and a toolbar.
  use it to: Show the page title with breadcrumb, status and description.
  matched: description, intents, intro, attr:parent-label, slot:title-suffix
- **Description List** `c2-description-list`, `c2-description-item`, `c2-description-value`, `c2-description-group` (@c2n/description-list) — Read-only label and value pairs for a detail page, in columns that wrap with the available width.
  use it to: Display a record's properties like status, owner and dates.
  matched: intents, intro, attr:highlight, attr:empty-text, attr:edit-value, attr:value
- **Status Panel** `c2-status-panel` (@c2n/status-panel) — Communicate empty states, operation outcomes and recoverable errors with clear next steps.
  matched: title, id, tag, intro, attr:status, attr:media

```
### 2026-12-15T16:32:15Z search_components {"query":"relative time ago","limit":6}
```
6 result(s) for "relative time ago"

- **Relative Time** `c2-relative-time` (@c2n/relative-time) — Time relative to now, such as "3 minutes ago" or "in 2 days", that keeps itself current and shows the full date on hover.
  use it to: Show when something happened as a phrase like five minutes ago.
  matched: phrase, title, id, tag, keywords, description
- **Time Range Picker** `c2-time-range-picker` (@c2n/time-range-picker) — Dashboard time range control: searchable quick ranges, an absolute range typed or picked on a calendar, time zone, shift and zoom, and auto-refresh.
  use it to: Select a time zone and quick relative range for monitoring data.
  matched: title, id, tag, keywords, description, intents
- **Format Date** `c2-format-date` (@c2n/format-date) — A date and time formatted for the reader's language and, optionally, a fixed time zone.
  use it to: Show a timestamp in the reader's own language and date conventions.
  matched: description, intents, intro, attr:date, attr:time-style, attr:time-zone-name
- **Timeline** `c2-timeline`, `c2-timeline-item` (@c2n/timeline) — A vertical sequence of dated events on a connected rail: order history, activity feeds, changelogs.
  matched: title, id, tag, intro, attr:layout, slot:default
- **Beam** `c2-beam` (@c2n/beam) — An animated line between two elements, for data-flow and integration diagrams.
  matched: intro
- **Border Beam** `c2-border-beam` (@c2n/border-beam) — A decorative beam that travels around the border of any positioned container.
  matched: intro

```
### 2026-12-15T16:32:16Z search_components {"query":"format date in locale","limit":6}
```
6 result(s) for "format date in locale"

- **Format Date** `c2-format-date` (@c2n/format-date) — A date and time formatted for the reader's language and, optionally, a fixed time zone.
  use it to: Pick a short, medium or long date and time style per locale.
  matched: phrase, title, id, tag, keywords, description
- **Format Number** `c2-format-number` (@c2n/format-number) — A number formatted for its locale: currency, percent, units, compact counts and byte sizes, from Intl.NumberFormat.
  use it to: Write an amount of money inside a sentence, formatted for the locale.
  matched: title, id, tag, keywords, description, intents
- **Relative Time** `c2-relative-time` (@c2n/relative-time) — Time relative to now, such as "3 minutes ago" or "in 2 days", that keeps itself current and shows the full date on hover.
  use it to: Show a relative date with the exact date available on hover.
  matched: description, intents, intro, attr:date, attr:format, attr:locale
- **Countdown** `c2-countdown` (@c2n/countdown) — Time left until a date, or through a timer, drawn as segments, a clock or a phrase, and kept current to the second.
  matched: description, intro, attr:date, attr:duration, attr:format, attr:paused
- **Date Selector** `c2-date-selector` (@c2n/date-selector) — Accessible one- or two-month calendar for choosing a date range, one date or several dates.
  use it to: Pick a start and end date on a calendar.
  matched: title, id, tag, description, intents, intro
- **Date Input** `c2-date-input` (@c2n/date-input) — Form-associated single-date input with native picker, constraints, helper text and error states.
  use it to: Let users pick a single date in a form field.
  matched: title, id, tag, keywords, description, intents

```
### 2026-12-15T16:32:17Z search_components {"query":"format number currency locale","limit":6}
```
6 result(s) for "format number currency locale"

- **Format Number** `c2-format-number` (@c2n/format-number) — A number formatted for its locale: currency, percent, units, compact counts and byte sizes, from Intl.NumberFormat.
  use it to: Show a price with the correct currency symbol for the locale.
  matched: phrase, title, id, tag, keywords, description
- **Money Input** `c2-money-input` (@c2n/money-input) — Currency amount field that groups digits as you type, follows the locale and stores an integer count of minor units.
  use it to: Accept amounts formatted for the user's locale and currency.
  matched: keywords, description, intents, intro, attr:currency, attr:currency-display
- **Delta** `c2-delta` (@c2n/format-number) — A change formatted for its locale, the delta chip of a dashboard: an up or down arrow, the good or bad colour, and what it is compared with.
  matched: description, intro, attr:value, attr:type, attr:currency, attr:currency-display
- **Heatmap chart** `c2-heatmap-chart`, `c2-chart-legend`, `c2-chart-tooltip` (@c2n/chart) — Rows binned into cells by two keys, aggregated, and coloured by a sequential, diverging or stepped scale: a currency matrix, pair × tenor, hour × weekday, or a calendar of days. Drawn by ECharts, with a colour key that counts, marks and filters.
  matched: description, attr:unit, attr:diagonal, attr:data, attr:x-type, attr:locale
- **Phone Input** `c2-phone-input` (@c2n/phone-input) — A phone number field with a searchable country picker, as-you-type grouping and an E.164 value.
  use it to: Format a phone number as it is typed for the chosen country.
  matched: keywords, description, intents, intro, attr:value, attr:country
- **FX Converter** `c2-fx-converter` (@c2n/fx-converter) — Two linked amount and currency fields: type what you send or what arrives, with the fee, a swap and a guaranteed rate.
  use it to: Let users enter what they send or what the recipient receives in another currency.
  matched: description, intents, intro, attr:from, attr:to, attr:amount

```
### 2026-12-15T16:32:18Z search_components {"query":"copy to clipboard button","limit":6}
```
6 result(s) for "copy to clipboard button"

- **Copy Button** `c2-copy-button` (@c2n/copy-button) — Button that copies text to the clipboard — the element it sits in, another element by id, or a literal string.
  use it to: Copy an API key or ID to the clipboard and confirm it was copied.
  matched: phrase, title, id, tag, keywords, description
- **Secret Field** `c2-secret-field` (@c2n/secret-field) — Shows an API key or other secret masked, with buttons to reveal it, copy it and ask for a new one.
  use it to: Copy a hidden access token to the clipboard safely.
  matched: description, intents, intro, attr:value, attr:revealed, attr:regenerable
- **Code Viewer** `c2-code-viewer` (@c2n/code-viewer) — Syntax-highlighted code with line numbers, copy button and dark mode, powered by shiki.
  use it to: Show example code with line numbers and a copy button.
  matched: description, intents, intro, attr:copyable, attr:variant, slot:copy-icon
- **Payment Card** `c2-payment-card` (@c2n/payment-card) — A company card face that stays masked until the reader asks, then shows each detail with a copy button.
  use it to: Let users copy the card number, expiry and CVC.
  matched: description, intents, intro, slot:actions, event:field-copy, example:Silver
- **TOTP Code** `c2-totp-code` (@c2n/secret-field) — The rotating one-time code of an authenticator app, computed in the browser from a TOTP secret, with a countdown ring, show and copy.
  use it to: Let users copy the current authenticator code.
  matched: description, intents, intro, attr:value, attr:revealed, attr:regenerable
- **JSON Viewer** `c2-json-viewer` (@c2n/json-viewer) — Browse a JSON value as a collapsible tree, search it, and copy any path or value.
  use it to: Copy the path or value of any nested property.
  matched: description, intents, intro, event:copy-error, event:copied

```
### 2026-12-15T16:32:20Z search_components {"query":"top loading progress bar between routes","limit":6}
```
6 result(s) for "top loading progress bar between routes"

- **Navigation Progress** `c2-navigation-progress` (@c2n/progress) — The thin loading bar across the top of the page during a route change or a request: start() trickles it forward, done() fills it and fades it out.
  use it to: Show a thin bar at the top of the page while a new route loads.
  matched: title, id, tag, keywords, description, intents
- **Progress** `c2-progress` (@c2n/progress) — Progress bar or ring, indeterminate or filling to a value, with an optional label and count.
  use it to: Display a percentage in a bar or circular ring.
  matched: phrase, title, id, tag, keywords, description
- **Google Map** `c2-google-map`, `c2-google-map-marker`, `c2-google-map-route`, `c2-google-street-view` (@c2n/google-map) — Google Maps with markers, a road route from A to B, and Street View, loaded once per page from a browser key.
  use it to: Draw a driving route between two addresses on a map.
  matched: tag, description, intents, intro, slot:default, event:map-error
- **Radial bar chart** `c2-radial-bar-chart`, `c2-chart-series`, `c2-chart-legend`, `c2-chart-tooltip` (@c2n/chart) — Concentric rings, each filling toward its own goal: activity rings, a readiness score, a budget per category.
  use it to: Show progress toward several goals as concentric rings.
  matched: title, id, tag, intents, intro, attr:data
- **Scroll Progress** `c2-scroll-progress` (@c2n/scroll-progress) — How far the reader got: a bar that fills or a ring that closes as the page or a container scrolls.
  use it to: Display a bar at the top that fills as the page scrolls.
  matched: title, id, tag, description, intents, intro
- **Gauge chart** `c2-gauge-chart`, `c2-chart-series`, `c2-chart-legend`, `c2-chart-tooltip` (@c2n/chart) — A focused radial KPI gauge drawn by ECharts, with a configurable scale, progress arc and pointer.
  use it to: Display a score or rate within a range as a curved progress arc.
  matched: description, intents, attr:progress, attr:data, attr:label-field, attr:loading

```
### 2026-12-15T16:32:21Z search_components {"query":"avatar","limit":6}
```
6 result(s) for "avatar"

- **Avatar** `c2-avatar`, `c2-avatar-group` (@c2n/avatar) — Image, initials or icon for a person, with status dot and badge.
  matched: title, id, tag, intro, attr:editable, attr:disabled
- **Chat Message** `c2-chat-message` (@c2n/chat-message) — Flexible message row for conversations, assistant answers and activity updates.
  use it to: Show a single message with the sender's avatar, name and time.
  matched: intents, intro, attr:align, slot:avatar, example:Plain text, no avatar
- **Video Tile** `c2-video-tile` (@c2n/video-tile) — One participant of a call: their video or avatar, with their name, a live microphone meter and status badges.
  use it to: Show one call participant's video or avatar with their name.
  matched: description, intents, intro, attr:avatar-src, example:Large name
- **Image uploader** `c2-image-uploader` (@c2n/upload) — A grid of image thumbnails with an add tile: per-tile progress, retry and removal, a count, drag or keyboard reordering, a cover, and a single-image mode.
  use it to: Upload a single avatar or product image with preview.
  matched: intents, example:Round avatar
- **Indicator** `c2-indicator` (@c2n/indicator) — Solid dot or count pinned to an edge or corner of any element, with an accessible name for the count.
  use it to: Mark a user as online with a small dot on their avatar.
  matched: intents, intro
- **Skeleton** `c2-skeleton` (@c2n/skeleton) — Placeholder block standing in for content that has not arrived, in three shapes and three animations.
  use it to: Indicate loading of text lines and avatars without a spinner.
  matched: intents, intro, example:Avatar

```
### 2026-12-15T16:32:22Z search_components {"query":"account menu dropdown","limit":6}
```
6 result(s) for "account menu dropdown"

- **Menu** `c2-menu`, `c2-menu-item`, `c2-menu-row` (@c2n/menu) — Commands, links, checkboxes and submenus in a popover anchored to a trigger.
  matched: title, id, tag, keywords, intro, attr:open
- **Split Button** `c2-split-button` (@c2n/split-button) — A main action with a caret menu of alternatives, such as "Send ▾", or a remembered choice like a merge method.
  use it to: Offer a primary action with alternatives in an attached menu.
  matched: keywords, description, intents, intro, attr:main-disabled, attr:open
- **Autocomplete** `c2-autocomplete` (@c2n/autocomplete) — Searchable combobox for local or remote items with customizable list rows.
  matched: keywords, example:Pick several records
- **Header** `c2-header` (@c2n/header) — Arranges brand, navigation, actions and a mobile trigger in a reusable site shell.
  use it to: Lay out the logo, main navigation and account actions across the top of a site.
  matched: intents, intro, slot:default, slot:actions
- **Select** `c2-select` (@c2n/select) — Dropdown that pairs a themeable trigger with an anchored list of c2-list-item options.
  use it to: Let users pick one option from a long list in a dropdown.
  matched: keywords, description, intents, intro, attr:open, attr:readonly
- **Native Select** `c2-native-select` (@c2n/select) — A field around the browser's own select, themed like the text field: the phone's own picker, the platform's keyboard and typeahead, and no popover code.
  use it to: Offer a simple dropdown with native keyboard typeahead.
  matched: keywords, intents

```
### 2026-12-15T16:32:23Z search_components {"query":"toggle switch for settings","limit":6}
```
6 result(s) for "toggle switch for settings"

- **Switch** `c2-switch` (@c2n/switch) — On/off toggle on a native switch input, with label, description and thumb icons.
  use it to: Let users turn a setting on or off with immediate effect.
  matched: phrase, title, id, tag, keywords, description
- **List Item** `c2-list-item`, `c2-list-group` (@c2n/list-item) — Selectable row with icon slots, used on its own, as the option of list and select, as a navigation link with collapsible groups, or as a settings row around a control.
  use it to: Build a settings row with a switch or control at the end.
  matched: description, intents, intro, attr:selected, slot:control, attr:open
- **View Options** `c2-view-options`, `c2-view-field`, `c2-view-toggle` (@c2n/view-options) — The Display popover of a collection: layout, grouping, ordering on several levels, Show switches and visible properties, reported as one plain value.
  use it to: Offer a display settings popover above a list of items.
  matched: tag, description, intents, attr:value, attr:toggles, attr:layouts
- **Tabs** `c2-tabs`, `c2-tab` (@c2n/tabs) — Tab strip that shows one content panel at a time.
  use it to: Switch between several content panels within the same page.
  matched: keywords, intents, intro, attr:sync-key
- **Button Group** `c2-button-group` (@c2n/button-group) — Joined actions and polished segmented controls with single or multiple selection.
  use it to: Let users switch views by choosing one of a few visible options.
  matched: keywords, intents, attr:selection, example:Pill toggles
- **Query Input** `c2-query-input` (@c2n/query-input) — A key:value query field whose filters are chips you can switch off or remove, with syntax highlighting and field and value suggestions, as in Datadog, GitHub and Sentry.
  use it to: Turn filters into chips that can be toggled or removed.
  matched: description, intents, intro, attr:value, event:search

```
### 2026-12-15T16:32:24Z search_components {"query":"checkbox","limit":6}
```
6 result(s) for "checkbox"

- **Checkbox** `c2-checkbox` (@c2n/checkbox) — Native checkbox behaviour in a quiet, themeable box with an opt-in hover layer.
  matched: title, id, tag, description, intro, attr:checked
- **Checkbox group** `c2-checkbox-group`, `c2-checkbox` (@c2n/checkbox) — Checkboxes grouped into one form control with a value array, a group label and an at-least-one rule.
  matched: title, id, tag, description, intro, slot:default
- **Group table** `c2-group-table`, `c2-table-column` (@c2n/table) — c2-table with collapsible groups of rows: aggregates per group, group bands, groups kept under the header and a group checkbox that selects its rows.
  use it to: Select all rows of a group with one checkbox.
  matched: description, intents, attr:checkbox-selection, attr:bulk-select, attr:editor, example:Default
- **Tree** `c2-tree`, `c2-tree-item` (@c2n/tree) — Hierarchical tree view with expansion, selection, checkboxes and lazy loading.
  use it to: Let users check several nodes in a hierarchy with checkboxes.
  matched: description, intents, intro, attr:checkbox-selection, attr:selection-propagation, attr:disabled
- **Tree Select** `c2-tree-select` (@c2n/tree-select) — A dropdown for picking one or several rows from a hierarchy, with checkboxes, search and a form value.
  use it to: Select departments from an org tree with checkboxes inside a form.
  matched: description, intents, intro, attr:checkbox-selection, attr:selection-propagation, attr:value-display
- **Menu** `c2-menu`, `c2-menu-item`, `c2-menu-row` (@c2n/menu) — Commands, links, checkboxes and submenus in a popover anchored to a trigger.
  matched: description, intro, attr:type, attr:checked, attr:keep-open, event:checked-change

```
### 2026-12-15T16:32:26Z search_components {"query":"tabs","limit":6}
```
6 result(s) for "tabs"

- **Tabs** `c2-tabs`, `c2-tab` (@c2n/tabs) — Tab strip that shows one content panel at a time.
  matched: title, id, tag, keywords, description, intro
- **Tab Nav** `c2-tab-nav`, `c2-tab` (@c2n/tabs) — Tabs that are links: a row of pages with the tabs look, the current one marked, for navigation rather than panels.
  use it to: Navigate between pages using a row of links styled as tabs.
  matched: title, id, tag, keywords, description, intents
- **Page Header** `c2-page-header` (@c2n/page-header) — The top of a page: breadcrumb or parent link, your heading with status badges, description, metadata, page actions that fold into a menu, tabs and a toolbar.
  use it to: Add tabs and a toolbar under the title of a detail page.
  matched: description, intents, intro, slot:navigation, example:Record with tabs
- **Skip Link** `c2-skip-link` (@c2n/skip-link) — A "Skip to main content" link that appears when a keyboard user tabs onto it and moves focus into the main content.
  use it to: Add a skip to main content link that appears on Tab.
  matched: description, intents, intro, example:Click the frame, then press Tab
- **Terminal** `c2-terminal` (@c2n/terminal) — An interactive prompt for commands your app answers: history, Tab completion, streaming output, Ctrl+C, ANSI colours.
  use it to: Provide a command prompt with history and Tab completion.
  matched: description, intents, intro
- **Bottom Nav** `c2-bottom-nav`, `c2-bottom-nav-item` (@c2n/bottom-nav) — The mobile tab bar: three to five destinations along the bottom of the screen, each an icon over a short label with a count or dot badge.
  matched: description, intro

```
### 2026-12-15T16:32:27Z search_components {"query":"card","limit":6}
```
6 result(s) for "card"

- **Card** `c2-card` (@c2n/card) — Groups related content and actions on a single bordered surface.
  matched: title, id, tag, intro, attr:disabled, attr:interactive
- **Dashboard** `c2-dashboard`, `c2-dash-card` (@c2n/dashboard) — Grid of resizable panes, dragged by the edges they share.
  use it to: Build a dashboard of cards with adjustable sizes.
  matched: tag, intents, intro, attr:min-column-width, attr:min-row-height, attr:storage-key
- **Card Input** `c2-card-input` (@c2n/card-input) — Card number, expiry date and security code in one field, formatted as the brand prints them and checked as they are typed.
  use it to: Collect a credit card number, expiry date and security code.
  matched: title, id, tag, description, intents, intro
- **Payment Card** `c2-payment-card` (@c2n/payment-card) — A company card face that stays masked until the reader asks, then shows each detail with a copy button.
  use it to: Show a payment card with its number masked until revealed.
  matched: title, id, tag, description, intents, intro
- **Hover Card** `c2-hover-card` (@c2n/hover-card) — Interactive preview card shown when a link or mention is hovered or focused, rendered in the top layer.
  matched: title, id, tag, keywords, description, intro
- **Kanban** `c2-kanban`, `c2-kanban-column` (@c2n/kanban) — Board layout and card movement by pointer or keyboard, with cards drawn by your own renderItem.
  use it to: Move cards between status columns by dragging or with the keyboard.
  matched: description, intents, intro, attr:items, attr:label-field, attr:editable

```
### 2026-12-15T16:32:28Z search_components {"query":"divider","limit":6}
```
6 result(s) for "divider"

- **Separator** `c2-separator` (@c2n/separator) — Horizontal or vertical rule with an optional label, for dividing content and toolbars.
  use it to: Visually divide sections of content with a line.
  matched: keywords, intents, intro, example:Inset list dividers
- **Split Panel** `c2-split-panel` (@c2n/split-panel) — Two panels separated by a divider the user drags, or moves with the keyboard, to resize them.
  use it to: Let users resize two panels by dragging the divider between them.
  matched: description, intents, intro, attr:snap, attr:disabled, attr:label
- **Image Compare** `c2-image-compare` (@c2n/image-compare) — A before/after slider: two layers on top of each other, the after layer cut at a divider the reader drags.
  use it to: Compare two versions of an image by dragging a divider.
  matched: description, intents, intro, attr:hover, slot:before, slot:after
- **Accordion** `c2-accordion` (@c2n/accordion) — Connected, animated panels with shared borders and single or multiple expansion.
  use it to: Show several collapsible sections in one bordered block with shared dividers.
  matched: intents, intro
- **List** `c2-list` (@c2n/list) — Vertical list container with single or multiple selection.
  matched: intro, slot:default, example:Headings and dividers
- **Page Editor** `c2-page-editor` (@c2n/page-editor) — A Notion-style editor for long text: Markdown shortcuts while you type, a / menu for blocks, a toolbar over selected text, code blocks with syntax colours and eight named colours.
  matched: intro, attr:value, attr:blocks

```
### 2026-12-15T16:32:29Z search_components {"query":"list of navigation links","limit":6}
```
6 result(s) for "list of navigation links"

- **Navigation Menu** `c2-navigation-menu`, `c2-navigation-menu-item`, `c2-navigation-menu-link` (@c2n/navigation-menu) — Site navigation bar whose triggers open panels of links below the header.
  use it to: Provide accessible keyboard navigation through site link panels.
  matched: title, id, tag, description, intents, category
- **List Item** `c2-list-item`, `c2-list-group` (@c2n/list-item) — Selectable row with icon slots, used on its own, as the option of list and select, as a navigation link with collapsible groups, or as a settings row around a control.
  use it to: Create navigation links with collapsible groups in a sidebar.
  matched: title, id, tag, description, intents, intro
- **Overflow List** `c2-overflow-list` (@c2n/overflow-list) — One row of actions or links that shows what fits and folds the rest into a "More" menu, refitting as its width changes.
  use it to: Fold extra navigation links into a menu on small widths.
  matched: title, id, tag, description, intents, intro
- **Tab Nav** `c2-tab-nav`, `c2-tab` (@c2n/tabs) — Tabs that are links: a row of pages with the tabs look, the current one marked, for navigation rather than panels.
  use it to: Navigate between pages using a row of links styled as tabs.
  matched: keywords, description, intents, category, intro, slot:default
- **Menu** `c2-menu`, `c2-menu-item`, `c2-menu-row` (@c2n/menu) — Commands, links, checkboxes and submenus in a popover anchored to a trigger.
  use it to: Open a short list of links anchored to a trigger.
  matched: description, intents, category, intro, attr:href
- **Side Nav** `c2-side-nav` (@c2n/side-nav) — Responsive navigation drawer beside the page: pushes the content on large screens, slides over it with a backdrop on small ones.
  use it to: Show app navigation in a sidebar that collapses on mobile.
  matched: keywords, description, intents, category, slot:side-nav-content

```
### 2026-12-15T16:32:30Z search_components {"query":"modal dialog","limit":6}
```
6 result(s) for "modal dialog"

- **Modal** `c2-modal` (@c2n/modal) — Dialog built on the native dialog element: focus trap, backdrop, Escape, title, body and footer.
  matched: title, id, tag, keywords, description, intro
- **Confirm Dialog** `c2-confirm-dialog` (@c2n/confirm-dialog) — Asks the user to confirm an action: await show() or confirm() for a true/false answer, with a destructive variant and an async confirm action.
  use it to: Keep the dialog open while the confirmed action runs asynchronously.
  matched: title, id, tag, keywords, intents, intro
- **Popconfirm** `c2-popconfirm` (@c2n/popconfirm) — A small "Are you sure?" popup anchored to the button that asked for it.
  use it to: Confirm an action without opening a full dialog.
  matched: intents, intro
- **Sheet** `c2-sheet` (@c2n/sheet) — Dialog pinned to an edge of the screen, for content that complements the page rather than interrupting it.
  matched: description, intro
- **File Preview** `c2-file-preview` (@c2n/attachment) — Previews any file by type in one frame: an image with zoom, video, audio, a PDF, text, or a download, with previous and next across a set.
  matched: intro, attr:modal, event:close, example:Dialog
- **Floating Panel** `c2-floating-panel` (@c2n/floating-panel) — A window inside the page that the user drags, resizes, minimises and maximises, without blocking the page.
  use it to: Show secondary content in a movable non-modal window.
  matched: intents, intro

```
### 2026-12-15T16:32:31Z search_components {"query":"segmented control","limit":6}
```
6 result(s) for "segmented control"

- **Button Group** `c2-button-group` (@c2n/button-group) — Joined actions and polished segmented controls with single or multiple selection.
  use it to: Join related action buttons into one connected control.
  matched: phrase, keywords, description, intents, intro, attr:appearance
- **Tabs** `c2-tabs`, `c2-tab` (@c2n/tabs) — Tab strip that shows one content panel at a time.
  matched: keywords, event:selection-change, attr:for, example:Segmented
- **Sunburst chart** `c2-sunburst-chart`, `c2-chart-series`, `c2-chart-legend`, `c2-chart-tooltip` (@c2n/chart) — A hierarchy drawn as rings, the whole at the centre and each ring splitting its parent: budgets, disk usage and org spend, with click to zoom.
  use it to: Let users click a segment to zoom into a sub-hierarchy.
  matched: intents, attr:color-field, attr:labels, slot:actions, example:Market map by change, example:Opened on one branch
- **Butterfly chart** `c2-butterfly-chart`, `c2-chart-series`, `c2-chart-legend`, `c2-chart-tooltip` (@c2n/chart) — Two series back to back on a shared category axis, the categories named between them. The population pyramid is the classic case.
  use it to: Compare survey answers of two segments mirrored around the centre.
  matched: intents, slot:actions
- **Overlap chart** `c2-overlap-chart`, `c2-chart-series` (@c2n/chart) — A Venn diagram of two or three sets, where each circle is a set and each shared area counts the members of exactly that combination.
  use it to: Visualise audience overlap between products or segments.
  matched: intents, slot:actions
- **Comparison Bar** `c2-comparison-bar` (@c2n/comparison-bar) — Segmented ratio bar comparing two or three quantities, such as the bid/ask balance of an order book.
  matched: description, intro, attr:start-value, attr:middle-value, attr:end-value, attr:start-label

```
### 2026-12-15T16:32:32Z search_components {"query":"accessible data table for chart values","limit":6}
```
6 result(s) for "accessible data table for chart values"

- **Table** `c2-table`, `c2-table-column` (@c2n/table) — Virtualized data grid with declarative columns, sorting, selection, pinning and resizing.
  use it to: Let users select rows and pin columns in a large dataset.
  matched: phrase, title, id, tag, keywords, description
- **Sparkline** `c2-sparkline`, `c2-chart-series`, `c2-chart-legend`, `c2-chart-tooltip` (@c2n/chart) — A chromeless trend line sized for a table cell, a list row or the trend slot of a c2-stat.
  use it to: Add a tiny chart to a KPI tile to show the trend.
  matched: tag, keywords, description, intents, category, intro
- **Line chart** `c2-line-chart`, `c2-chart-series`, `c2-chart-legend`, `c2-chart-tooltip` (@c2n/chart) — A line chart over a time or numeric x axis, drawn on canvas by uPlot, with series declared as children.
  use it to: Plot how values change over time for one or more series.
  matched: title, id, tag, keywords, description, intents
- **Heatmap chart** `c2-heatmap-chart`, `c2-chart-legend`, `c2-chart-tooltip` (@c2n/chart) — Rows binned into cells by two keys, aggregated, and coloured by a sequential, diverging or stepped scale: a currency matrix, pair × tenor, hour × weekday, or a calendar of days. Drawn by ECharts, with a colour key that counts, marks and filters.
  use it to: Colour a grid of cells by value across two categories, like hour by weekday.
  matched: title, id, tag, keywords, intents, category
- **Flowsheet** `c2-flowsheet`, `c2-table-column` (@c2n/table) — A measure per row and a column per reading time, as a chart of vital signs or lab results reads: readings flagged against each row’s normal and critical range, measures grouped by system.
  matched: tag, description, category, intro, attr:readings-field, attr:group-by
- **Area chart** `c2-area-chart`, `c2-chart-series`, `c2-chart-legend`, `c2-chart-tooltip` (@c2n/chart) — A line chart with the region under each line filled — every line-chart attribute, plus a fill opacity.
  use it to: Emphasise the volume of a trend rather than individual data points.
  matched: title, id, tag, description, intents, category

```
### 2026-12-15T16:32:33Z search_components {"query":"spinner progress indicator","limit":6}
```
6 result(s) for "spinner progress indicator"

- **Spinner** `c2-spinner` (@c2n/spinner) — Circular progress indicator, indeterminate or showing a value, with optional text.
  use it to: Display a circular indicator with a percentage of completion.
  matched: title, id, tag, keywords, description, intents
- **Progress** `c2-progress` (@c2n/progress) — Progress bar or ring, indeterminate or filling to a value, with an optional label and count.
  matched: title, id, tag, keywords, description, intro
- **Working Indicator** `c2-working-indicator` (@c2n/working-indicator) — A live "work in progress" line: animated mark, shimmering label, trailing dots and elapsed time.
  use it to: Indicate a long-running task is in progress, then done or failed.
  matched: title, id, tag, description, intents, intro
- **Status Light** `c2-status-light` (@c2n/status-light) — Coloured dot plus a short label for the state of something, such as Live, Building or Failed.
  matched: keywords, intro, attr:pulse
- **Navigation Progress** `c2-navigation-progress` (@c2n/progress) — The thin loading bar across the top of the page during a route change or a request: start() trickles it forward, done() fills it and fades it out.
  use it to: Indicate that a background request is in progress without blocking.
  matched: title, id, tag, keywords, intents, intro
- **Button** `c2-button` (@c2n/button) — Themeable button with slots for text, prefix, suffix and running icons.
  use it to: Show a spinner and block repeat clicks while an action is running.
  matched: intents, intro, slot:running-icon, example:Slow spinner

```
### 2026-12-15T16:32:43Z search_components {"query":"choose start and end dates of a period on a calendar","limit":6}
```
6 result(s) for "choose start and end dates of a period on a calendar"

- **Date Selector** `c2-date-selector` (@c2n/date-selector) — Accessible one- or two-month calendar for choosing a date range, one date or several dates.
  use it to: Pick a start and end date on a calendar.
  matched: title, id, tag, description, intents, intro
- **Time Range Picker** `c2-time-range-picker` (@c2n/time-range-picker) — Dashboard time range control: searchable quick ranges, an absolute range typed or picked on a calendar, time zone, shift and zoom, and auto-refresh.
  use it to: Pick an absolute start and end date-time with a calendar.
  matched: keywords, description, intents, intro, attr:from, attr:to
- **Time Slot Picker** `c2-time-slot-picker` (@c2n/time-slot-picker) — Pick a free time from someone's calendar: a row of days, then that day's times grouped into morning, afternoon and evening.
  use it to: Let visitors book an available time from someone's calendar.
  matched: description, intents, intro, attr:slots, attr:value, attr:date
- **Date Input** `c2-date-input` (@c2n/date-input) — Form-associated single-date input with native picker, constraints, helper text and error states.
  use it to: Collect a due date or start date with a native picker.
  matched: title, id, tag, keywords, description, intents
- **Recurrence Editor** `c2-recurrence-editor` (@c2n/recurrence-editor) — Edits how something repeats: every N days, weeks, months or years, weekdays, the third Tuesday, an end; reads and writes RRULE or cron.
  use it to: Choose repeat frequency, weekdays and an end date for a task.
  matched: description, intents, intro, attr:start, attr:week-start, example:Calendar event
- **Month Picker** `c2-month-picker` (@c2n/month-picker) — Pick a month, a quarter, a half-year or a year: billing periods, fiscal reports and card expiry.
  use it to: Filter data by billing period.
  matched: description, intents, intro, attr:value, attr:fiscal-start, attr:stepper

```
### 2026-12-15T16:32:44Z search_components {"query":"email and in-app notification choices per event","limit":6}
```
6 result(s) for "email and in-app notification choices per event"

- **Choice Matrix** `c2-choice-matrix` (@c2n/choice-matrix) — Rows × columns of checkboxes or radio buttons in one form control: permissions, notification settings, agreement scales.
  use it to: Configure notification channels per event type.
  matched: title, id, tag, description, intents, intro
- **Chip** `c2-chip`, `c2-chip-part` (@c2n/chip) — A compact pill for a filter, a choice or an entered value: selectable as a toggle, removable with a button or the keyboard.
  use it to: Display entered values like email recipients that can be removed.
  matched: description, intents, intro, attr:value, attr:remove-label, event:part-click
- **Toast** `c2-toast`, `c2-toast-region` (@c2n/toast) — Notification cards and a manager for stacked, queued notifications with independent lifetimes.
  use it to: Display temporary notifications that disappear on their own.
  matched: keywords, description, intents, intro, attr:close-label, attr:position
- **Notification Center** `c2-notification-center` (@c2n/notification-center) — An inbox panel of notifications grouped by day, with read and unread states and mark all as read.
  use it to: Show a list of recent notifications grouped by day.
  matched: title, id, tag, keywords, description, intents
- **OTP Input** `c2-otp-input` (@c2n/otp-input) — Form-associated one-time-code field with one cell per character, paste and SMS autofill, grouping and masking.
  use it to: Enter a six-digit verification code sent by SMS or email.
  matched: description, intents, attr:error
- **Master Detail** `c2-master-detail` (@c2n/master-detail) — A list beside the record it opens, one pane at a time with a Back step when the element is narrow.
  use it to: Build an email-style layout with list and reading pane.
  matched: intents, intro, attr:open, event:layout-change

```
### 2026-12-15T16:32:45Z search_components {"query":"document checklist ticked items","limit":6}
```
6 result(s) for "document checklist ticked items"

- **Document checklist** `c2-document-checklist` (@c2n/upload) — A list of expected documents, each with a status, a due or expiry date and its own upload target: KYC, mortgage, vendor and HR onboarding portals.
  use it to: Collect a list of required documents, each with its own upload.
  matched: phrase, title, id, tag, description, intents
- **Todo List** `c2-todo-list` (@c2n/todo-list) — A to-do list with the feel of paper: hand-drawn ticks, notes, highlighters, swipe and drag, and a remembered look.
  use it to: Reorder and swipe tasks in a personal checklist.
  matched: description, intents, intro, attr:pens, attr:highlights
- **Notepad** `c2-notepad` (@c2n/notepad) — A rich-text notepad that looks like paper: handwriting on ruled lines, a formatting toolbar over the selection, checklists and tear-off pages.
  use it to: Write checklists and formatted notes with a selection toolbar.
  matched: description, intents, intro, attr:value, attr:inks, attr:highlights
- **List** `c2-list` (@c2n/list) — Vertical list container with single or multiple selection.
  use it to: Build a checklist where multiple rows can be selected.
  matched: intents, intro, slot:default, example:Checklist
- **Checkbox** `c2-checkbox` (@c2n/checkbox) — Native checkbox behaviour in a quiet, themeable box with an opt-in hover layer.
  use it to: Show a partially selected state for a parent of several items.
  matched: keywords, intents, slot:trailing, example:Tick only
- **Upload** `c2-upload` (@c2n/upload) — Drag-and-drop file selection with validation, upload progress, retry, cancellation, and attachment results.
  use it to: Attach documents to a form and list the uploaded results.
  matched: intents, attr:paste, event:upload-start, event:upload-success, event:upload-error, event:upload-remove

```
### 2026-12-15T16:32:46Z search_components {"query":"unread count dot on a button","limit":6}
```
6 result(s) for "unread count dot on a button"

- **Badge** `c2-badge` (@c2n/badge) — Tinted pill for status text, counts and dots, optionally pinned to a corner of another element.
  use it to: Show an unread count pinned to the corner of an icon.
  matched: keywords, description, intents, intro, attr:count, attr:max
- **Indicator** `c2-indicator` (@c2n/indicator) — Solid dot or count pinned to an edge or corner of any element, with an accessible name for the count.
  use it to: Show an unread count on the corner of an icon or button.
  matched: description, intents, intro, attr:count, attr:max, attr:show-zero
- **Chat Message List** `c2-chat-message-list` (@c2n/chat-message-list) — Scrolling conversation log that follows new messages, counts unread ones and loads older history.
  use it to: Count unread messages while the user is scrolled away from the bottom.
  matched: description, intents, intro, attr:jump-label, slot:default, slot:start
- **Bottom Nav** `c2-bottom-nav`, `c2-bottom-nav-item` (@c2n/bottom-nav) — The mobile tab bar: three to five destinations along the bottom of the screen, each an icon over a short label with a count or dot badge.
  use it to: Show a badge count on a navigation destination like inbox.
  matched: description, intents, intro, attr:count, attr:max, attr:dot
- **Overlap chart** `c2-overlap-chart`, `c2-chart-series` (@c2n/chart) — A Venn diagram of two or three sets, where each circle is a set and each shared area counts the members of exactly that combination.
  use it to: Count members that belong to exactly one, two or all sets.
  matched: description, intents, attr:layout, attr:labels, attr:x-field, attr:legend
- **Notification Center** `c2-notification-center` (@c2n/notification-center) — An inbox panel of notifications grouped by day, with read and unread states and mark all as read.
  use it to: Distinguish unread alerts from ones already seen.
  matched: description, intents, intro, attr:filter, attr:has-more, attr:loading

```
### 2026-12-15T16:32:47Z search_components {"query":"locale language choice","limit":6}
```
6 result(s) for "locale language choice"

- **Format Date** `c2-format-date` (@c2n/format-date) — A date and time formatted for the reader's language and, optionally, a fixed time zone.
  use it to: Pick a short, medium or long date and time style per locale.
  matched: description, intents, intro, attr:hour-format, attr:locale, example:Locale
- **Format Number** `c2-format-number` (@c2n/format-number) — A number formatted for its locale: currency, percent, units, compact counts and byte sizes, from Intl.NumberFormat.
  use it to: Show a price with the correct currency symbol for the locale.
  matched: description, intents, intro, attr:currency-sign, attr:locale, example:Locale
- **Choice Matrix** `c2-choice-matrix` (@c2n/choice-matrix) — Rows × columns of checkboxes or radio buttons in one form control: permissions, notification settings, agreement scales.
  use it to: Collect a choice for each row across shared column options.
  matched: title, id, tag, intents, intro, attr:value
- **Chip** `c2-chip`, `c2-chip-part` (@c2n/chip) — A compact pill for a filter, a choice or an entered value: selectable as a toggle, removable with a button or the keyboard.
  matched: description, intro, attr:remove-label, example:Solid choice
- **Cascader** `c2-cascader` (@c2n/cascader) — Select a value from related, multi-level data in one floating panel.
  use it to: Let each choice reveal the next level of related options.
  matched: intents, example:En français
- **Money Input** `c2-money-input` (@c2n/money-input) — Currency amount field that groups digits as you type, follows the locale and stores an integer count of minor units.
  use it to: Accept amounts formatted for the user's locale and currency.
  matched: description, intents, intro, attr:locale, example:Currencies and locales, example:Default

```
### 2026-12-15T16:32:49Z search_components {"query":"sticky toolbar at the bottom","limit":6}
```
6 result(s) for "sticky toolbar at the bottom"

- **Sticky** `c2-sticky` (@c2n/sticky) — Pins content to the top or bottom of its scroll container and tells you when it is stuck, optionally hiding it while the reader scrolls down or while a watched element is on screen.
  use it to: Hide a toolbar while scrolling down and show it on scroll up.
  matched: title, id, tag, description, intents, intro
- **Page Header** `c2-page-header` (@c2n/page-header) — The top of a page: breadcrumb or parent link, your heading with status badges, description, metadata, page actions that fold into a menu, tabs and a toolbar.
  use it to: Add tabs and a toolbar under the title of a detail page.
  matched: description, intents, intro, attr:sticky, attr:large-title, slot:toolbar
- **Selection Toolbar** `c2-selection-toolbar` (@c2n/selection-toolbar) — A toolbar that appears over the text a reader selects: Ask AI, Comment, Bold, or any action the app slots in, and an inline prompt at the same spot.
  matched: title, id, tag, description, intro, attr:placement
- **Notepad** `c2-notepad` (@c2n/notepad) — A rich-text notepad that looks like paper: handwriting on ruled lines, a formatting toolbar over the selection, checklists and tear-off pages.
  use it to: Write checklists and formatted notes with a selection toolbar.
  matched: description, intents, attr:toolbar, attr:pad, attr:inks, attr:highlights
- **Action Bar** `c2-action-bar` (@c2n/action-bar) — A floating bar for the current selection: the count, the bulk actions and a button that clears it; or, open, a floating toolbar.
  matched: description, intro, attr:open, example:Named label and a toolbar, example:Floating toolbar, nothing selected, example:Toolbar
- **Rich Text Editor** `c2-rich-text-editor` (@c2n/rich-text-editor) — A compact formatted-text field for comments, replies and email bodies: bold, links, lists, quotes and code, a one-tab-stop toolbar, and a Markdown value.
  use it to: Add a compact formatting toolbar to a message field.
  matched: description, intents, attr:formats, attr:toolbar-position, attr:disabled, attr:readonly

```
### 2026-12-15T16:32:50Z search_components {"query":"cards laid out in a grid","limit":6}
```
6 result(s) for "cards laid out in a grid"

- **Matrix board** `c2-matrix-board` (@c2n/kanban) — A grid of cells, rows by columns, whose cards people drag or move with the keyboard between cells: 9-box talent grids, risk matrices, Eisenhower matrices.
  use it to: Place people or items in a grid by two criteria and move them between cells.
  matched: description, intents, intro, attr:cells, attr:items, attr:label-field
- **Mind Map** `c2-mind-map` (@c2n/mind-map) — An idea tree laid out around a central topic, with keyboard editing as in XMind and Miro.
  use it to: Brainstorm ideas branching out from a central topic.
  matched: description, intents, intro, attr:controls, example:One-sided brainstorm, example:Quiet outline
- **JSON Form** `c2-json-form`, `c2-json-field` (@c2n/json-form) — A form generated from a JSON Schema, laid out by the schema, a UI schema or your own markup.
  use it to: Lay out a generated form with a separate UI schema.
  matched: description, intents, intro, example:UI schema: grid, group and a rule
- **Masonry** `c2-masonry`, `c2-masonry-item` (@c2n/masonry) — Automatically pack differently sized dashboard tiles, then move or resize them in edit mode.
  use it to: Lay out cards of uneven sizes in a dense grid.
  matched: intents, intro, attr:save-layout, event:c2-masonry-item-pinned
- **Dashboard** `c2-dashboard`, `c2-dash-card` (@c2n/dashboard) — Grid of resizable panes, dragged by the edges they share.
  use it to: Arrange panels in a grid the user can resize by dragging edges.
  matched: tag, description, intents, intro, attr:min-column-width, attr:min-row-height
- **Card** `c2-card` (@c2n/card) — Groups related content and actions on a single bordered surface.
  use it to: Present items as tiles in a grid of summaries.
  matched: title, id, tag, intents, intro, attr:disabled

```
### 2026-12-15T16:32:51Z search_components {"query":"undo toast countdown","limit":6}
```
6 result(s) for "undo toast countdown"

- **Toast** `c2-toast`, `c2-toast-region` (@c2n/toast) — Notification cards and a manager for stacked, queued notifications with independent lifetimes.
  use it to: Notify the user of an error with an undo or retry action.
  matched: title, id, tag, intents, intro, attr:show-progress
- **Countdown** `c2-countdown` (@c2n/countdown) — Time left until a date, or through a timer, drawn as segments, a clock or a phrase, and kept current to the second.
  matched: title, id, tag, intro, attr:warn-at, attr:paused
- **TOTP Code** `c2-totp-code` (@c2n/secret-field) — The rotating one-time code of an authenticator app, computed in the browser from a TOTP secret, with a countdown ring, show and copy.
  use it to: Display a two-factor code with a countdown until it expires.
  matched: description, intents, example:Early warning, example:Thick ring, example:No copy button or countdown
- **Signature Pad** `c2-signature-pad` (@c2n/signature-pad) — A box to sign in with a mouse, a pen or a finger, with undo and clear, that exports the signature as SVG or an image.
  use it to: Let users draw their signature with undo and clear.
  matched: description, intents, attr:readonly, event:input
- **Code Editor** `c2-code-editor` (@c2n/code-editor) — Editable, syntax-highlighted source field on CodeMirror 6, themed entirely through CSS variables.
  use it to: Provide an in-browser editor with undo and bracket matching.
  matched: intents, intro, attr:value
- **Banner** `c2-banner` (@c2n/banner) — A persistent, full-width message in the page flow for system notices, outages and account status.
  matched: intro

```
### 2026-12-15T16:32:52Z search_components {"query":"session about to expire","limit":6}
```
6 result(s) for "session about to expire"

- **Banner** `c2-banner` (@c2n/banner) — A persistent, full-width message in the page flow for system notices, outages and account status.
  use it to: Warn users about an outage, maintenance window or degraded service.
  matched: intents, intro, attr:callout
- **Confirm Dialog** `c2-confirm-dialog` (@c2n/confirm-dialog) — Asks the user to confirm an action: await show() or confirm() for a true/false answer, with a destructive variant and an async confirm action.
  use it to: Warn about a destructive action with a red confirm button.
  matched: intents
- **Form** `c2-form`, `c2-form-list` (@c2n/form) — Form container with validation timing, an error summary, server errors, dirty tracking and async submit.
  use it to: Warn about unsaved changes when the form is dirty.
  matched: intents
- **Selection Toolbar** `c2-selection-toolbar` (@c2n/selection-toolbar) — A toolbar that appears over the text a reader selects: Ask AI, Comment, Bold, or any action the app slots in, and an inline prompt at the same spot.
  use it to: Let readers comment on or ask AI about a highlighted passage.
  matched: intents
- **Countdown** `c2-countdown` (@c2n/countdown) — Time left until a date, or through a timer, drawn as segments, a clock or a phrase, and kept current to the second.
  use it to: Tell users how long until an offer expires.
  matched: intents
- **TOTP Code** `c2-totp-code` (@c2n/secret-field) — The rotating one-time code of an authenticator app, computed in the browser from a TOTP secret, with a countdown ring, show and copy.
  use it to: Display a two-factor code with a countdown until it expires.
  matched: intents

```
### 2026-12-15T16:32:53Z search_components {"query":"list of active sessions with revoke","limit":6}
```
6 result(s) for "list of active sessions with revoke"

- **Candlestick chart** `c2-candlestick-chart`, `c2-chart-series`, `c2-chart-legend`, `c2-chart-tooltip` (@c2n/chart) — An ECharts OHLC chart for market sessions and other open-close ranges, with semantic positive and negative colours.
  use it to: Visualise market sessions as candles over time.
  matched: description, intents, event:point-click, example:AAPL sessions · complete OHLC tooltip
- **Popconfirm** `c2-popconfirm` (@c2n/popconfirm) — A small "Are you sure?" popup anchored to the button that asked for it.
  matched: intro, attr:pending, example:Destructive, example:Inline
- **Virtual List** `c2-virtual-list` (@c2n/virtual-list) — Windowed list with built-in search, sorting, selection and an async data source.
  use it to: Render a list of thousands of items without slowing the page.
  matched: title, id, tag, keywords, description, intents
- **Camera Capture** `c2-camera-capture` (@c2n/camera-capture) — A camera viewfinder for documents, cards and faces: a framing guide, quality hints, auto-capture when steady, retake or keep, front/back switch and a list of required shots. Each photo is a Blob.
  matched: description, attr:shots, slot:done, event:camera-error
- **Highlight** `c2-highlight`, `c2-find-bar` (@c2n/highlight) — Marks the parts of a text that match a search query.
  use it to: Bold or tint matching words in a filtered list or command palette.
  matched: intents, intro, attr:active-index, example:Find bar, example:Find in a list, example:Editor find widget
- **Filter Builder** `c2-filter-builder` (@c2n/filter-builder) — A filter bar of sentence chips (Status is any of Active), an add-filter picker and an editor for each part; it reports a plain JSON filter tree.
  use it to: Let users build filters like Status is any of Active.
  matched: description, intents, attr:value

```
### 2026-12-15T16:32:57Z list_components {"keyword":"range"}
```
9 components

| Tag | Package | Category | Description | Installed |
| --- | --- | --- | --- | --- |
| `c2-candlestick-chart`, `c2-chart-series`, `c2-chart-legend`, `c2-chart-tooltip` | @c2n/chart | Chart | An ECharts OHLC chart for market sessions and other open-close ranges, with semantic positive and negative colours. | — |
| `c2-date-selector` | @c2n/date-selector | Inputs | Accessible one- or two-month calendar for choosing a date range, one date or several dates. | — |
| `c2-flowsheet`, `c2-table-column` | @c2n/table | Table | A measure per row and a column per reading time, as a chart of vital signs or lab results reads: readings flagged against each row’s normal and critical range, measures grouped by system. | — |
| `c2-header` | @c2n/header | Layout | Arranges brand, navigation, actions and a mobile trigger in a reusable site shell. | — |
| `c2-meter` | @c2n/meter | Data display | A measurement inside a known range — storage, quota, strength — with native meter thresholds and an optional segmented breakdown. | — |
| `c2-range-indicator` | @c2n/meter | Data display | One value placed on a banded scale — a lab result against its reference ranges, a salary inside its pay band — with labelled bands, a pointer and off-scale ends. | — |
| `c2-slider` | @c2n/slider | Inputs | Range input with a themeable track, thumb, step ticks and value bubble. | — |
| `c2-time-input` | @c2n/time-input | Inputs | Form-associated time-of-day input with a scroll-wheel picker, step and range constraints, helper text and error states. | — |
| `c2-time-range-picker` | @c2n/time-range-picker | Inputs | Dashboard time range control: searchable quick ranges, an absolute range typed or picked on a calendar, time zone, shift and zoom, and auto-refresh. | — |

Next: `get_component` for the API, `get_examples` for markup, `get_theme` before writing CSS.

```
### 2026-12-15T16:32:58Z list_components {}
```
268 components

| Tag | Package | Category | Description | Installed |
| --- | --- | --- | --- | --- |
| `c2-accordion` | @c2n/accordion | Layout | Connected, animated panels with shared borders and single or multiple expansion. | — |
| `c2-action-bar` | @c2n/action-bar | Layout | A floating bar for the current selection: the count, the bulk actions and a button that clears it; or, open, a floating toolbar. | — |
| `c2-address-field` | @c2n/address-field | Inputs | A postal address input with the parts, order and labels of each country, optional autocomplete from your address provider. | — |
| `c2-aging-table` | @c2n/pivot-table | Table | Open invoices or bills by customer or vendor, in columns of days past due against an as-of date (Current, 1–30, 31–60, 61–90, Over 90), with row and column totals. | — |
| `c2-allocation-grid`, `c2-table-column` | @c2n/table | Table | People down the side and periods across: each cell an amount of the row’s capacity, coloured under, at or over it, with totals per person and per period. | — |
| `c2-angle-slider` | @c2n/angle-slider | Inputs | A round knob to pick a direction on a full circle, or a value along an arc like a thermostat or volume dial, by drag or keys. | — |
| `c2-app-shell`, `c2-app-shell-toggle` | @c2n/app-shell | Layout | The frame of an application: header, navigation, main, an optional details panel, banner and footer, laid out from its own width. | — |
| `c2-area-chart`, `c2-chart-series`, `c2-chart-legend`, `c2-chart-tooltip` | @c2n/chart | Chart | A line chart with the region under each line filled — every line-chart attribute, plus a fill opacity. | — |
| `c2-attachment`, `c2-attachment-group` | @c2n/attachment | Data display | File and image attachments with metadata, upload progress, failure states, and actions. | — |
| `c2-audio-player` | @c2n/audio-player | Data display | Waveform playback for voice notes and recordings: the waveform is the seek bar, with the time, a speed toggle and an optional transcript. | — |
| `c2-audio-visualizer` | @c2n/audio-visualizer | Data display | Live audio level as bars, a waveform or an orb: the mic meter of a call, a voice message, a voice assistant. | — |
| `c2-autocomplete` | @c2n/autocomplete | Inputs | Searchable combobox for local or remote items with customizable list rows. | — |
| `c2-avatar`, `c2-avatar-group` | @c2n/avatar | Data display | Image, initials or icon for a person, with status dot and badge. | — |
| `c2-backdrop` | @c2n/backdrop | Layout | A container that draws a decorative pattern behind its content: dots, a grid, stripes, flicker, aurora or meteors. | — |
| `c2-badge` | @c2n/badge | Data display | Tinted pill for status text, counts and dots, optionally pinned to a corner of another element. | — |
| `c2-banner` | @c2n/banner | Feedback | A persistent, full-width message in the page flow for system notices, outages and account status. | — |
| `c2-bar-chart`, `c2-chart-series`, `c2-chart-legend`, `c2-chart-tooltip` | @c2n/chart | Chart | Bars over categories or time buckets, with several series drawn side by side within each band. | — |
| `c2-bar-list` | @c2n/bar-list | Data display | A ranked list whose rows carry their own bar: top pages, referrers, countries, or the changes between two periods. | — |
| `c2-barcode` | @c2n/barcode | Data display | A 1D or 2D barcode drawn as SVG in the browser: Code 128, EAN-13, EAN-8, UPC-A, Code 39 and Data Matrix. | — |
| `c2-barcode-scanner` | @c2n/barcode-scanner | Inputs | Reads barcodes and QR codes with the camera: a scan window, single or continuous scanning, a beep, the camera light, and a scan event with the value and the format. | — |
| `c2-beacon`, `c2-tour-step` | @c2n/tour | Feedback | Pulsing hotspots that point at new or unfamiliar features and open a short tip when clicked, dismissed once and remembered. | — |
| `c2-beam` | @c2n/beam | Layout | An animated line between two elements, for data-flow and integration diagrams. | — |
| `c2-border-beam` | @c2n/border-beam | Layout | A decorative beam that travels around the border of any positioned container. | — |
| `c2-bottom-nav`, `c2-bottom-nav-item` | @c2n/bottom-nav | Navigation | The mobile tab bar: three to five destinations along the bottom of the screen, each an icon over a short label with a count or dot badge. | — |
| `c2-boxplot-chart`, `c2-chart-series`, `c2-chart-legend`, `c2-chart-tooltip` | @c2n/chart | Chart | The distribution of each category as its median, quartiles, whiskers and outliers: latency per service, test scores, A/B results. | — |
| `c2-breadcrumb` | @c2n/breadcrumb | Navigation | Navigation trail of link buttons with separators, a current page and optional collapsing. | — |
| `c2-bubble-chart`, `c2-chart-series`, `c2-chart-legend`, `c2-chart-tooltip` | @c2n/chart | Chart | An ECharts scatter plot with a third measure encoded as bubble area, for comparing how two measures relate while showing how much each point weighs. | — |
| `c2-bullet-chart`, `c2-chart-series`, `c2-chart-legend`, `c2-chart-tooltip` | @c2n/chart | Chart | One measure against a target and qualitative bands, a row per KPI, as Stephen Few drew it for scorecards. | — |
| `c2-butterfly-chart`, `c2-chart-series`, `c2-chart-legend`, `c2-chart-tooltip` | @c2n/chart | Chart | Two series back to back on a shared category axis, the categories named between them. The population pyramid is the classic case. | — |
| `c2-button` | @c2n/button | Buttons | Themeable button with slots for text, prefix, suffix and running icons. | — |
| `c2-button-group` | @c2n/button-group | Buttons | Joined actions and polished segmented controls with single or multiple selection. | — |
| `c2-camera-capture` | @c2n/camera-capture | Inputs | A camera viewfinder for documents, cards and faces: a framing guide, quality hints, auto-capture when steady, retake or keep, front/back switch and a list of required shots. Each photo is a Blob. | — 
```
### 2026-12-15T16:33:07Z get_component {"tag":"c2-flow"}
```
# Flow (c2-flow)
A pipeline, dependency graph or database schema on a pannable canvas: steps with a status, smooth edges, rows joined row to row, auto layout, draggable nodes saved to localStorage, a hover card and a context menu.

Use it to:
- Visualise a pipeline or job as connected steps with statuses.
- Draw a dependency graph with automatic layout.
- Show a database schema with tables joined row to row.
- Let users pan the canvas and drag nodes around.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Editors & viewers · Docs: https://code2nguyen.github.io/web-components/components/flow
- Register: `import '@c2n/components/flow'` · Class: `import { Flow } from '@c2n/components/flow'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `nodes` | `FlowNode[]` | `[]` | The steps. A property, or a JSON attribute. |
| `edges` | `FlowEdge[]` | `[]` | The dependencies between steps. A property, or a JSON attribute. |
| `direction` | `FlowDirection` | `'LR'` | Main axis of the auto layout. The user can switch it from the context menu; the choice is saved with the layout. |
| `edge-type` | `FlowEdgeType` | `'bezier'` | Edge shape: smooth curves or rounded orthogonal segments. |
| `storage-key` | `string` | `''` | `localStorage` key the custom layout and direction are saved under. Empty disables persistence. |
| `editable` | `boolean` | `false` | Lets the user add, rename, connect and delete nodes and delete edges. The flow fires `node-add`, `node-edit`, `node-delete`, `edge-add` and `edge-delete` and the application updates `nodes` and `edges`. |
| `no-double-click-add` | `boolean` | `false` | Turns off adding a node by double-clicking (or double-tapping) empty canvas, for an application whose `actions` toolbar has an add button calling `addNode()`: a double-click then only selects nothing, and no node appears where the user merely meant to deselect or zoom. The canvas menu's **Add node**, `N` and Enter still add one. |
| `actions-placement` | `FlowActionsPlacement` | `'top'` | Edge of the canvas the `actions` toolbar sits on: `top` or `bottom` lay the buttons out in a row, `left` or `right` in a column (and the arrow keys follow). |
| `fit-min-zoom` | — | `DEFAULT_FIT_MIN_ZOOM` | Least zoom fitting the view may choose (`fitView()`, the first render, a resize or new data while the user has not panned or zoomed), from 0.25 to 1. A flow too large for its box at this zoom shows its start instead of its middle: the first rank sits at the left edge (`LR`) or the top edge (`TB`), centred across if it fits that way. Raise it for a small preview whose labels must stay readable. Zooming by hand still goes down to 25%. |
| `row-limit` | `number` | `0` | How many rows a node shows before the rest fold into a "+ N more" row the user clicks to show them (Shift+Enter or the context menu from the keyboard); a node's own `rowLimit` wins. Rows an edge meets always show. 0 shows every row. Which nodes are open is saved with the layout under `storage-key`. |
| `locked` | `boolean` | `false` | Turns off moving nodes; panning, zooming, selection and the hover card still work. |
| `selected` | `string \| null` | `null` | Id of the selected node, or `null`. |
| `no-card` | `boolean` | `false` | Turns off the hover card. |
| `no-context-menu` | `boolean` | `false` | Turns off the context menu, so the browser shows its own. |
| `open-delay` | `number` | `400` | Delay before the hover card opens, in milliseconds. |
| `close-delay` | `number` | `200` | Delay before the hover card closes once the pointer or focus has left the node and the card, in milliseconds. |

### Slots

| Slot | Description |
| --- | --- |
| `node:{id}` | Body of the node whose `id` is `{id}`, e.g. `slot="node:build"`. Replaces `renderNode` and the default body for that node. |
| `card:{id}` | Content of the hover card of node `{id}`. Replaces `renderCard` and the default card for that node. |
| `actions` | Buttons drawn over the canvas, along the edge `actions-placement` names, e.g. add node, auto layout (`resetLayout()`) or fit view (`fitView()`). They form a toolbar: the arrow keys move between them. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `layout-change` | `CustomEvent<FlowLayoutChangeDetail>` | The user moved a node, switched direction or went back to auto layout, or `setLayout()` was called. Does not bubble. |
| `selection-change` | `CustomEvent<FlowSelectionChangeDetail>` | The selected node changed through the user. `detail.selected` is its id, or `null`. Does not bubble. |
| `node-click` | `CustomEvent<FlowNodeEventDetail>` | A node was clicked, activated with Enter or Space, or chosen with a `flow:details` context-menu row. Does not bubble. |
| `rows-toggle` | `CustomEvent<FlowRowsToggleDetail>` | The user showed or folded the rows of node `detail.id` past the `row-limit` (the "+ N more" row, Shift+Enter or the context menu). Does not bubble. |
| `row-move` | `CustomEvent<FlowRowMoveDetail>` | `editable` only: the user moved row `detail.row` of node `detail.id` from index `detail.from` to `detail.to` of its `rows`, by its grip, the keyboard (`R`) or the row's context menu. Move it in `rows`. Does not bubble. |
| `node-add` | `CustomEvent<FlowNodeAddDetail>` | `editable` only: the user asked for a node at `detail.position` (canvas pixels, the node's top-left corner), connected from `detail.source` (by its side `detail.sourceSide`, into the new node's `detail.targetSide`) when it came from a connection dropped on empty canvas. Append it to `nodes`. Does not bubble. |
| `edge-add` | `CustomEvent<FlowEdgeAddDetail>` | `editable` only: the user connected `detail.source` to `detail.target`, from side `detail.sourceSide` of the source to side `detail.targetSide` of the target, or between rows `detail.sourcePort` and `detail.targetPort` (an end on a row h
```
### 2026-12-15T16:33:07Z get_component {"tag":"c2-page-editor"}
```
# Page Editor (c2-page-editor)
A Notion-style editor for long text: Markdown shortcuts while you type, a / menu for blocks, a toolbar over selected text, code blocks with syntax colours and eight named colours.

Use it to:
- Write long documents with Markdown shortcuts and a slash menu.
- Insert headings, lists, quotes and code blocks while typing.
- Format selected text from a floating toolbar.
- Provide a Notion-style editing experience in an app.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Editors & viewers · Docs: https://code2nguyen.github.io/web-components/components/page-editor
- Register: `import '@c2n/components/page-editor'` · Class: `import { PageEditor } from '@c2n/components/page-editor'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` | `''` | The page as Markdown: headings, lists, to-dos, quotes, fenced code, dividers, pipe tables, emphasis and links, with `<u>`, `<span data-color>` and `<mark data-color>` for underline and colours. |
| `name` | `string` | `''` | Name submitted with the form. |
| `label` | `string` | `''` | Accessible name of the page. |
| `aria-label` | `string \| null` | `null` | Accessible name forwarded from the host. |
| `placeholder` | `string` | `''` | Shown while the page is empty. |
| `blocks` | `string` | `''` | Space-separated block types the writer may use (`paragraph heading1 heading2 heading3 bullet ordered todo quote code divider table image`). The menus and Markdown shortcuts offer only these, and pasted blocks outside the list become text. Empty allows all. |
| `disabled` | `boolean` | `false` | Prevents editing and removes the page from keyboard navigation. |
| `readonly` | `boolean` | `false` | Prevents editing while allowing selection, copying and following links. |
| `required` | `boolean` | `false` | Requires some text for form validation. |

### Slots

| Slot | Description |
| --- | --- |
| `header` | Content above the page, such as a title field or a breadcrumb. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `input` | `Event` | Fired on each edit, after `value` is updated. |
| `format-change` | `CustomEvent<PageEditorFormat>` | Fired when the block or the formatting at the selection changes. Does not bubble. |
| `change` | `Event` | Fired when the editor loses focus after its value changed. |
| `image-error` | `CustomEvent<{ error: unknown }>` | A pasted or dropped image could not be saved: `imageUpload` rejected. Its block is removed, but a pasted web image keeps its address. Does not bubble. |

### Properties (set from script)

No attribute: assign them on the element (`el.renderCell = …`), or bind them as properties in a framework.

| Property | Type | Description |
| --- | --- | --- |
| `imageUpload` | `ImageUploader \| null` | Saves a pasted or dropped image and resolves to the `src` the page stores for it (an id, a URL). Unset, the image is stored in the page as a data URL. A rejection fires `image-error`. Set, an image pasted from another page with its web address is copied through it too, when its site lets the page read it (CORS); otherwise it keeps its address. |
| `imageResolver` | `ImageResolver \| null` | Turns a stored image `src` into a URL to draw (an object URL from the application's store). Unset, the `src` is drawn as it is. |
| `text` (read-only) | `string` | The page as plain text, one block per line. |

### Methods

| Method | Signature | Description |
| --- | --- | --- |
| `isDirty()` | `()` | Whether the writer has edited the page since the last reset. |
| `reset()` | `()` | Restores the `value` attribute. |
| `setBlock()` | `(block: PageEditorBlock) => boolean` | Turns the blocks at the selection into `block` (`divider` and `table` insert one). Returns whether anything was applied. |
| `toggleMark()` | `(mark: PageEditorMark) => boolean` | Toggles bold, italic, underline, strike or inline code on the selection, or on what is typed next. |
| `setColor()` | `(color: PageEditorColor \| null) => boolean` | Colours the selected text with a named colour, or removes the colour with `null`. |
| `setBackground()` | `(color: PageEditorColor \| null) => boolean` | Gives the selected text a named background colour, or removes it with `null`. |
| `setLink()` | `(href: string \| null) => boolean` | Links the selection (or the link at the caret) to `href`, or removes the link with `null`. |
| `clearFormatting()` | `() => boolean` | Removes every inline format and colour from the selection. |
| `toHTML()` | `() => string` | The page as HTML, with real `<ul>`/`<ol>` lists, for showing it outside the editor. |

### CSS parts

17 parts for `::part()`: `content`, `toolbar`, `slash-menu`, `palette`, `format-bar`, `plus-button`, `code-header`, `code-language-button`, `code-language-caret`, `code-wrap-button`, `code-copy-button`, `code-copy-icon`, `table-tools`, `table-add-row-button`, `table-add-column-button`, `table-tool-icon`, `menu-icon`.

### CSS variables

77 variables, by part: content (8), block (1), placeholder (1), selection (1), heading1 (1), heading2 (1), heading3 (1), heading (2), link (1), quote (2), item (1), checkbox (4), todo (1), divider (1), image (2), image-handle (2), image-missing (2), code (1), inline-code (3), code-block (5), code-header (1), syntax-keyword (1), syntax-string (1), syntax-function (1), syntax-constant (1), syntax-comment (1), syntax-parameter (1), syntax-punctuation (1), syntax-link (1), color-gray (1), color-brown (1), color-orange (1), color-yellow (1), color-green (1), color-blue (1), color-purple (1), color-red (1), background-gray (1), background-brown (1), background-orange (1), background-yellow (1), background-green (1), background-blue (1), background-purple (1), background-red (1), popover (5), menu-item (1), menu-label (1), plus-button (1), hint (1), (root) (2).

Exam
```
### 2026-12-15T16:33:08Z get_component {"tag":"c2-table-of-contents"}
```
# Table Of Contents (c2-table-of-contents)
An "On this page" navigation that lists the headings of a document, nests them by level and highlights the section being read.

`c2-table-of-contents` turns the headings of a long page into a navigation landmark. It reads the `h2` and `h3` elements of the page's `<main>` (or of the element named by `for`, with any `selector`), nests them by level, and keeps up with the reader: the section at the top of the scroll area becomes current, its link gets `aria-current="true"`, and an indicator slides to it along the rail. Activating a link scrolls to the section, moves focus to its heading so the next Tab continues there, and updates the URL fragment (`keep-url` leaves the URL alone, for an app that routes on it).

Use it to:
- List a page's headings so readers can jump to a section.
- Highlight the section currently being read in a side outline.
- Generate nested navigation from document headings automatically.
- Add an on this page menu beside long documentation.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Navigation · Docs: https://code2nguyen.github.io/web-components/components/table-of-contents
- Register: `import '@c2n/components/table-of-contents'` · Class: `import { TableOfContents } from '@c2n/components/table-of-contents'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `for` | `string` | `''` | `id` of the element whose headings are listed. Without it the page's `<main>` is read, or the whole body. |
| `selector` | `string` | `'h2, h3'` | Which elements of that element are listed, in document order. The level of `h1`–`h6` is its number; any other element's is its `aria-level`, or 1. |
| `items` | `TableOfContentsItem[] \| undefined` | — | The sections to list, in place of reading the headings. Each needs the `id` of an element on the page. |
| `label` | `string` | `''` | Title of the list and name of the navigation landmark. Defaults to the translatable "On this page". |
| `offset` | `number` | `0` | Distance in pixels from the top of the scroll area where a section becomes current, and where a link scrolls its section to. Set it to the height of a sticky header. |
| `keep-url` | `boolean` | `false` | Leave the page URL alone when a link is activated, for an app that routes on the fragment. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `active-change` | `CustomEvent<TableOfContentsActiveChangeEventDetail>` | The current section changed, by scrolling or by activating a link. Does not bubble. |

### Properties (set from script)

No attribute: assign them on the element (`el.renderCell = …`), or bind them as properties in a framework.

| Property | Type | Description |
| --- | --- | --- |
| `activeId` (read-only) | `string \| null` | `id` of the current section. |
| `entries` (read-only) | `TableOfContentsItem[]` | The entries listed: `items` when set, otherwise the headings read from the page. |

### Methods

| Method | Signature | Description |
| --- | --- | --- |
| `scrollToSection()` | `(id: string, options: { focus?: boolean; behavior?: ScrollBehavior })` | Moves to the section `id`, as activating its link does. `behavior` replaces the smooth scroll (`'instant'` jumps), and `focus: false` leaves focus where it is. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `nav` | The `<nav>` landmark around the whole list. |
| `title` | The heading above the list. |
| `list` | Every `<ul>`, the nested ones included. |
| `link` | Every entry's `<a>`; the current one also has the `active` part. |
| `active` | The current entry's link. |
| `track` | The rail along the start edge of the list. |
| `indicator` | The marker that slides along the rail to the current entry. |
| `progress` | The part of the rail from the top to the current entry. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### root
- `--c2-table-of-contents--font-family` = `inherit` (font-family)
- `--c2-table-of-contents--font-size` = `14px` (font-size) → `--c2-theme--font-size-md`
- `--c2-table-of-contents--transition-duration` = `150ms` (time) → `--c2-theme--motion-scale` — How long the indicator takes to slide.
#### title
- `--c2-table-of-contents__title--display` = `block` (display) — `none` hides the title; it still names the navigation.
- `--c2-table-of-contents__title--color` = `#71717a` (color) → `--c2-theme--color-on-surface-variant`
- `--c2-table-of-contents__title--font-size` = `12px` (font-size) → `--c2-theme--font-size-sm`
- `--c2-table-of-contents__title--font-weight` = `600` (font-weight) → `--c2-theme--font-weight-semibold`
- `--c2-table-of-contents__title--letter-spacing` = `0.06em` (letter-spacing)
- `--c2-table-of-contents__title--text-transform` = `uppercase` (text-transform)
- `--c2-table-of-contents__title--margin` = `0 0 8px` (margin)
#### link
- `--c2-table-of-contents__link--color` = `#71717a` (color) → `--c2-theme--color-on-surface-variant`
- `--c2-table-of-contents__link--background-color` = `transparent` (color)
- `--c2-table-of-contents__link--font-weight` = `400` (font-weight)
- `--c2-table-of-contents__link--padding-block` = `4px` (pixel)
- `--c2-table-of-contents__link--padding-inline` = `12px` (pixel) — Space between the rail and the text, and after the text.
- `--c2-table-of-contents__link--line-height` = `1.4` (line-height)
- `--c2-table-of-contents__link--border-radius` = `0` (border-radius)
- `--c2-table-of-contents__link--indent` = `12px` (pixel) — Added to the start padding for each level of nesting.
*hover*
- `--c2-table-of-contents__link__hover--color` = `#18181b` (color) → `--c2-theme--color-on-surface`
- `--c2-table-of-contents__link__
```
### 2026-12-15T16:33:08Z get_component {"tag":"c2-json-form"}
```
# JSON Form (c2-json-form)
A form generated from a JSON Schema, laid out by the schema, a UI schema or your own markup.

`c2-json-form` turns a [JSON Schema](https://json-schema.org/) into a form. The schema describes the data and how it is validated; the form picks a control for each property from its `type`, `format` and `enum`: a text field, a number input, a checkbox, a radio group (five options or fewer) or a select, a date or time input, a tag input for a list of strings, a checkbox group for a list of choices, a card for an object and a repeatable group for a list of objects. Labels come from `title`, hints from `description`, the required marker from `required`.

Use it to:
- Generate a form automatically from a JSON Schema definition.
- Render settings or configuration forms without hand-coding each field.
- Validate user input against a schema's rules and required fields.
- Lay out a generated form with a separate UI schema.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Inputs · Docs: https://code2nguyen.github.io/web-components/components/json-form
- Register: `import '@c2n/components/json-form'` · Class: `import { JsonForm } from '@c2n/components/json-form'`

## c2-json-form

A form generated from a JSON Schema. The schema describes the data and how it is validated; how the form looks is
decided in three layers, each optional:

- **Nothing**: one field per property, in schema order, each control picked from the property's `type`, `format`
  and `enum` (text field, number input, checkbox, select or radio group, date input, tag input…). Objects become
  groups, arrays of objects repeatable groups.
- **`ui-schema`**: a layout tree in the JSON Forms shape. `VerticalLayout`, `HorizontalLayout`, `GridLayout`
  (`options.columns`, default 2; a child takes one column unless it sets `options.span`), `Group` (`options.collapsible`), `Categorization` (tabs, or
  `options.variant: "stepper"`) and `Label` hold `Control`s, each pointing at the data with a `scope`
  (`#/properties/name`). A `rule` shows, hides, enables or disables any element from the data; `options.widget`
  picks another control. `{ "type": "Control", "scope": "*" }` stands for every field not placed elsewhere.
- **Markup**: put `c2-json-field` elements (with any HTML around them) inside the form and they replace the
  generated layout, each rendering the field its `scope` names.

A new kind of control or layout is a renderer: `registerRenderer({ name, tester, render })` for every form, or the
form's `renderers` property for one. The highest tester rank wins.

Validation runs on every change with the built-in validator (or `validator`). A field shows its error once it is
committed (`change`), or for every field after `reportValidity()` or a submit attempt. Errors of fields a rule hides
are ignored. Inside a `<form>`, the element is a form control: it submits its value as JSON under `name`, blocks
submit while invalid and resets with the form.

The value is a plain object. An emptied text field removes its key, so `required` reports it.

### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `schema` | `JsonSchema` | `{}` | The JSON Schema of the value. A JSON string is parsed. |
| `ui-schema` | `UiElement \| undefined` | `undefined` | The layout: a UI schema element tree. Without it, one field per property in schema order. A JSON string is parsed. |
| `name` | `string` | `''` | Submitted as JSON under this name by an enclosing `<form>`. |
| `disabled` | `boolean` | `false` | Disables every control; the value is not submitted and does not block a form while disabled. |
| `readonly` | `boolean` | `false` | Every control is read-only. |
| `value` | `unknown` | — | The data the form edits. Defaults from the schema are filled in where the value has none. |

### Slots

| Slot | Description |
| --- | --- |
| `(default)` | `c2-json-field` elements and any markup around them. When present, they replace the generated layout. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `input` | `Event` | Fired on every edit, after `value` is updated. |
| `change` | `Event` | Fired when an edit is committed (a text field loses focus, a checkbox toggles, an item is added). |

### Properties (set from script)

No attribute: assign them on the element (`el.renderCell = …`), or bind them as properties in a framework.

| Property | Type | Description |
| --- | --- | --- |
| `validator` | `JsonFormValidator \| undefined` | Replaces the built-in validator, e.g. Ajv through `fromAjvErrors`. |
| `renderers` | `JsonFormRenderer[]` | Renderers for this form only, on top of the ones registered with `registerRenderer`. |
| `errors` (read-only) | `JsonFormError[]` | Every current validation error, except those of fields a rule hides. |

### Methods

| Method | Signature | Description |
| --- | --- | --- |
| `reset()` | `()` | Puts back the last value the application set and hides every error. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `field` | Every `c2-form-field`; `field-<key>` names one by its property, e.g. `::part(field-email)`. |
| `group` | An object, a list or a `Group` (`group-<key>` for a property). |
| `group-label` | A group's heading. |
| `group-error` | An error about a whole group or list. |
| `layout` | A vertical, horizontal or grid layout. |
| `label` | A `Label` element. |
| `categorization` | The tabs or the stepper of a `Categorization`. |
| `stepper-actions` | The Back and Next buttons of a stepper. |
| `array-item` | One item of a list. Every element also carries the names in its `options.part`. |
| `array-item-header` | The row above a list item holding its number and its Remove button. |
| `array-actions` | The row holding the Add button. |

### CSS 
```
### 2026-12-15T16:33:08Z get_component {"tag":"c2-group-table"}
```
# Group table (c2-group-table)
c2-table with collapsible groups of rows: aggregates per group, group bands, groups kept under the header and a group checkbox that selects its rows.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Table · Docs: https://code2nguyen.github.io/web-components/components/group-table
- Register: `import '@c2n/components/table/group-table'` · Class: `import { GroupTable } from '@c2n/components/table/group-table'`
- Children: put `c2-pagination`, `c2-table-column` inside it (see the Composition section and get_examples).

## c2-group-table

`c2-table` with groups: the same grid, columns, sorting, selection, pinning, windowing, paging, summary row, editing and realtime updates, plus collapsible groups of rows (`group-by`). Every attribute, property, event, part and CSS variable of `c2-table` works here as well; what follows is what the groups add. Use `c2-table` when the rows are flat, and `c2-tree-table` when they nest: each leaves…

### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `group-by` | `(string \| TableGroupBy)[]` | `[]` | Groups the rows by these fields, outermost first: `group-by="region,status"` in the attribute, and field names or TableGroupBy objects in the property. |
| `group-display` | `TableGroupDisplay` | `'row'` | `row` gives each group a row of the grid with its column aggregates; `band` draws a full-width band per group. |
| `expanded-groups` | `string[] \| undefined` | — | Keys of the open groups (`region=EMEA/status=Paid`). |
| `groups-collapsed` | `boolean` | `false` | Starts every group closed while `expandedGroups` is unset. |
| `empty-group-label` | `string` | `''` | Label of the group of rows whose value is empty. |
| `aria-label` | `string \| null` | `null` | The host's `aria-label`, observed so the grid inside the shadow root is named after it: the host is not the grid, so a name set on it would otherwise name nothing. |
| `aria-labelledby` | `string \| null` | `null` | The host's `aria-labelledby`. |
| `rows` | `TableRow[]` | `[]` | The rows to display. |
| `columns` | `TableColumnConfig[] \| undefined` | — | Column definitions, as an alternative to `c2-table-column` children. |
| `row-key` | `string` | `''` | Field holding the identity of a row — its key — used for selection, DOM reuse, animated updates and cell slots; may be a dotted path. |
| `selection` | `TableSelectionMode` | `'none'` | `single` selects one row at a time, `multiple` supports ⌘/ctrl-click and shift-click ranges. |
| `checkbox-selection` | `boolean` | `false` | Adds a leading checkbox column, pinned to the start. |
| `value` | `string[]` | `[]` | Keys of the selected rows (see `row-key`): an array in the property, `;`-separated in the attribute. |
| `sort` | `SortModel[]` | `[]` | The sort, in priority order: `SortModel[]` in the property, `field:asc;other:desc` in the `sort` attribute. |
| `multi-sort` | `boolean` | `false` | Lets shift-click add a column to the sort instead of replacing it. |
| `sortable` | `boolean` | `false` | Makes every column sortable; a column's own `sortable` still wins. |
| `resizable` | `boolean` | `true` | Columns are resizable by default; `resizable="false"` turns it off. |
| `stripe` | `boolean` | `false` | Tints odd rows with `--c2-table__row__odd--background`. |
| `animate-updates` | `boolean` | `false` | Smoothly interpolates changed finite numbers when `rows` is replaced. |
| `update-duration` | `number` | `400` | Duration of an animated rows update in milliseconds. |
| `highlight-updates` | `boolean` | `false` | Pulses changed row backgrounds: green for additions/increases, red for removals/decreases, blue otherwise. |
| `update-highlight-field` | `string` | `''` | Numeric field that determines whether a modified row highlights as increased or decreased. |
| `virtual` | `TableVirtualMode` | `'auto'` | `auto` virtualizes past `virtual-threshold` rows; `always` and `never` force it. |
| `wrap` | `boolean` | `false` | Wraps body cell text onto several lines: rows grow to their content (at least `--c2-table__row--height`) and cells are top-aligned and no longer clipped. |
| `row-height` | `number` | `36` | Row height in pixels used before the first row has been measured. |
| `overscan` | `number` | `6` | Rows rendered above and below the viewport while virtualizing. |
| `virtual-threshold` | `number` | `100` | Row count past which `virtual="auto"` starts windowing. |
| `block-size` | `number` | `100` | Number of rows the table asks a `dataSource` for at a time. |
| `loading` | `boolean` | `false` | Shows the loading state; implied while a `dataSource` resolves its first block. |
| `error` | `string` | `''` | Shows the error state with this message. |
| `empty-message` | `string \| undefined` | — | Message shown when there are no rows. |
| `page` | `number` | `1` | The page on show, 1-based. |
| `page-size` | `number` | `0` | Rows per page. |
| `summary-values` | `Record<string, unknown> \| undefined` | — | Values of the summary row keyed by column `id` (its `field` unless set), such as totals computed by a server. |
| `summary-scope` | `TableSummaryScope` | `'all'` | Rows the summary aggregates cover: `all` rows, or only the `page` on show. |
| `detail-height` | `number` | `0` | Height in pixels of a row's detail panel, and the switch of the feature: above 0, every row gets a chevron that opens a panel of this height under it. |
| `expanded-details` | `string[] \| undefined` | — | Keys of the rows whose detail panel is open, `;`-separated in the attribute. |
| `detail-label` | `string` | `''` | Accessible name of the chevron that opens a row's detail panel. |
| `bulk-select` | `boolean` | `false` | Adds a caret beside the header checkbox (`selection="multiple"` with `checkbox-selection`) that opens a menu: select this page, select all N rows, or cle
```
### 2026-12-15T16:33:09Z get_component {"tag":"c2-sheet"}
```
# Sheet (c2-sheet)
Dialog pinned to an edge of the screen, for content that complements the page rather than interrupting it.

`c2-sheet` is a dialog that spans one edge of the screen and slides in from it — filters, details, a form beside the record it edits. It is built on the native `<dialog>` like `c2-modal`, so focus is trapped and restored, the page behind is inert and covered by a backdrop, and Escape closes. `side` picks the edge (`right` by default), and `--c2-sheet--size` is the width of a left/right sheet or the height of a top/bottom one while the other axis fills the screen. `--c2-sheet--size: auto` fits the sheet to its content, up to `--c2-sheet--max-size`, past which the body scrolls. `swipe-close` lets the user drag the sheet toward its edge by the header to dismiss it, and gives a top or bottom sheet a grab handle — the phone bottom sheet is `side="bottom" swipe-close` with an `auto` size. Open it with the `open` attribute or `show()`, close it with `close(returnValue)`, the × button, a backdrop click or Escape — `hide-close`, `no-backdrop-close` and `no-escape` turn those off. The heading goes in `title` (it labels the sheet; use `label` when there is none), the content in the default slot, the actions in `footer`; only the body scrolls, so the header and footer stay put.

Use it to:
- Open a panel sliding in from the edge to edit details.
- Show supplementary content beside the page without leaving it.
- Display a bottom panel of options on mobile devices.
- Edit a selected record in a side panel over the list.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Feedback · Docs: https://code2nguyen.github.io/web-components/components/sheet
- Register: `import '@c2n/components/sheet'` · Class: `import { Sheet } from '@c2n/components/sheet'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `open` | `boolean` | `false` | Open state. Setting it shows or closes the sheet. |
| `side` | `SheetSide` | `'right'` | Edge the sheet is pinned to and slides in from. |
| `label` | `string \| undefined` | `undefined` | Accessible name when there is no `title` slot. |
| `no-backdrop-close` | `boolean` | `false` | Keep the sheet open when the backdrop is clicked. |
| `no-escape` | `boolean` | `false` | Keeps the sheet open when Escape is pressed. |
| `hide-close` | `boolean` | `false` | Hide the built-in × button. |
| `swipe-close` | `boolean` | `false` | Let the user drag the sheet toward its edge by the header (or the grab handle a top or bottom sheet then shows) to close it. Released past 35% of its depth, or flicked, it closes; otherwise it springs back. A left or right sheet drags by its header only, so it needs a title or the close button to be swipeable. |
| `no-scroll-lock` | `boolean` | `false` | Leave the page scrollable while the sheet is open. |

### Slots

| Slot | Description |
| --- | --- |
| `(default)` | Body content. |
| `title` | Heading shown in the header; the sheet is labelled by it. |
| `footer` | Actions row (a flex row, see the `footer--*` variables). |
| `close-icon` | Replaces the default × icon of the close button. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `open` | `Event` | Fired after the sheet has been shown. |
| `close` | `CustomEvent<{ returnValue: string }>` | Fired after the sheet has closed; `detail.returnValue` is what `close()` received (`''` for Escape / backdrop / the × button). |
| `cancel` | `Event` | Native, cancelable: fired on Escape before closing. |

### Properties (set from script)

No attribute: assign them on the element (`el.renderCell = …`), or bind them as properties in a framework.

| Property | Type | Description |
| --- | --- | --- |
| `returnValue` | `string` | Value passed to the last `close()` call, mirrors `HTMLDialogElement.returnValue`. |

### Methods

| Method | Signature | Description |
| --- | --- | --- |
| `show()` | `()` | Opens the sheet (modal). |
| `close()` | `(returnValue)` | Closes the sheet with an optional `returnValue`. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `panel` | The sheet surface positioned over the overlay. |
| `header` | Header containing the title and optional close button. |
| `close` | The native close button. |
| `body` | Scrollable container for the default slot. |
| `footer` | Container wrapping the assigned `footer` slot actions. |
| `handle` | The grab handle of a `swipe-close` top or bottom sheet. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### root
- `--c2-sheet--size` = `380px` (pixel) — Width of a `left`/`right` sheet, height of a `top`/`bottom` one. The other axis fills the screen. `auto` fits the content.
- `--c2-sheet--max-size` = `100%` (pixel) — Upper bound of `size` on the same axis, e.g. `90dvh` to keep the page in view above a content-sized bottom sheet; past it the body scrolls.
- `--c2-sheet--background` = `#ffffff` (background) → `--c2-theme--color-surface`
- `--c2-sheet--color` = `#18181b` (color) → `--c2-theme--color-on-surface`
- `--c2-sheet--border` = `none` (border)
- `--c2-sheet--border-radius` = `0px` (border-radius) — Rounds the two corners facing the page; the edge stays square.
- `--c2-sheet--box-shadow` = `0 24px 60px rgba(0, 0, 0, 0.25)` (box-shadow) → `--c2-theme--shadow-lg`
- `--c2-sheet--transition-duration` = `280ms` (time) → `--c2-theme--motion-scale` — Slide in and out; `0ms` disables it.
#### header
- `--c2-sheet__header--padding-top` = `20px` (padding)
- `--c2-sheet__header--padding-right` = `20px` (padding)
- `--c2-sheet__header--padding-bottom` = `0px` (padding)
- `--c2-sheet__header--padding-left` = `24px` (padding)
- `--c2-sheet__header--f
```
### 2026-12-15T16:33:09Z get_component {"tag":"c2-reorder-list"}
```
# Reorder List (c2-reorder-list)
Reorder a vertical queue with pointer or keyboard input while the application owns persistence.

Use it to:
- Let users change the order of items by dragging them.
- Reorder a queue of items with the keyboard as well as the mouse.
- Rank items by priority and save the new order.
- Rearrange a vertical list while my app persists the order.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Data display · Docs: https://code2nguyen.github.io/web-components/components/reorder-list
- Register: `import '@c2n/components/reorder-list'` · Class: `import { ReorderList } from '@c2n/components/reorder-list'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `editable` | `boolean` | `false` | Enables pointer and keyboard reordering. |
| `drop-kind` | `string` | `''` | The kind of item payload the list takes from outside (another list, another window), as a source writes it with `writeItemPayload(dataTransfer, kind, items)` from `@c2n/core/controllers/drop-zone.js` (MIME type `application/x-c2n-<kind>+json`). Empty (the default) takes none. Needs `editable`. The list draws no rows of its own: a drop fires `item-drop` with the place under the pointer, the application adds the rows there, and the list announces how many were added. A drop not cancelled counts as taken, and a source with a `drag-kind` then lets its items go. A drop whose `detail.items` no `item-drop` listener read during the event adds nothing (the list warns once), so no item leaves its source for a list that never adds it: read it in the listener itself (`const { items, before } = event.detail`), not later in a state updater or after an `await`. |
| `drag-kind` | `string` | `''` | The kind of item payload rows leave the list as, for a list, board or tree whose `drop-kind` is the same. Empty (the default), rows stay in the list. Set, on an `editable` list: a pointer drag carried off the list drops the row on the zone under the pointer that takes this kind; each movable row shows a drag handle (the `drag-handle` part) whose drag the browser carries (dropped back on the list, it reorders the row; a drop outside c2n, in another window too, is a copy); and `moveItemTo` moves a row from code, the keyboard path an application wires to a command. A row is carried as `dragData` returns it, else as `{ id, label }`. The list draws no rows of its own: when another place took one, `item-move-out` asks the application to remove it. |
| `drag-start-threshold` | `number` | `10` | Minimum summed pointer movement in CSS pixels before pickup. Invalid values use 10. |
| `auto-scroll-disabled` | `boolean` | `false` | Prevents component-driven scrolling of the nearest eligible vertical ancestor. |
| `swipeable` | `boolean` | `false` | Lets users swipe an item sideways to reveal its swipe actions. Items with `data-swipe="false"` do not swipe. |
| `swipe-actions` | `ReorderSwipeAction[]` | `[...defaultSwipeActions]` | The actions a swipe reveals, as an array of `ReorderSwipeAction` (a JSON array in the attribute). The first action of each side is the outermost one, which a full swipe runs. Defaults to a single red Delete on the end side. |
| `ranked` | `boolean` | `false` | Shows each row's position, from 1, in a `rank` badge before it. |
| `name` | `string` | `''` | Form field name. With a name, the list submits the `data-reorder-key` of each keyed row, in the displayed order, as one entry per row under it; rows without a key are not submitted. |
| `value` | `string[]` | — | Puts the movable rows with these keys first, in this order, and the other movable rows after them in their current order; fixed rows keep their positions and unknown keys are ignored. The light DOM is not moved. A value set before the rows exist applies once they arrive. In markup, the `value` attribute lists the keys of the initial order separated by `;` (`value="price;speed"`, or a JSON array when a key holds a `;`); a form reset returns to it. |

### Slots

| Slot | Description |
| --- | --- |
| `(default)` | Ordinary direct-child items. Numeric or private slot metadata is assigned internally and is not consumer API. |
| `placeholder` | Optional destination feedback shown only during pointer reordering. |
| `dragging-item` | Optional pointer preview shown only during pointer reordering. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `input` | `Event` | Fired after `reorder` when a user reorder changes `value`. Bubbles and crosses shadow boundaries. |
| `item-drop` | `CustomEvent<ReorderItemDropEventDetail>` | Fired when items of the `drop-kind` payload are dropped on the list from outside it. The application adds a row for each, before `detail.before`. Cancelable: `preventDefault()` announces them as not added. Does not bubble: each of `c2-kanban`, `c2-reorder-list` and `c2-tree` sends its own `detail`, so a drop on one nested in another must not reach the outer one's listeners. Listen on the element itself. |
| `item-move-out` | `CustomEvent<ReorderItemMoveOutEventDetail>` | Fired when another place took rows of the `drag-kind` payload (a pointer drag carried off the list, the drag handle's drag ending in a move, or `moveItemTo`). The list draws no rows of its own: the application removes `detail.rows`; when no listener reads them during the event, they stay (a copy) and the list warns once. Cancelable, like the board's and the tree's: `preventDefault()` says the rows stay (a copy), and the list announces no move. Does not bubble. |
| `swipe-action` | `CustomEvent<ReorderSwipeActionEventDetail>` | Fired when a swipe action runs, from its button, a full swipe or its key. Bubbles, crosses shadow boundaries and is cancelable: the `delete` action removes the item unless the event is canceled. |
| `reorder` | `CustomEvent<ReorderEventDetail>` | Fired once after a real com
```
### 2026-12-15T16:33:10Z get_component {"tag":"c2-area-chart"}
```
# Area chart (c2-area-chart)
A line chart with the region under each line filled — every line-chart attribute, plus a fill opacity.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Chart · Docs: https://code2nguyen.github.io/web-components/components/area-chart
- Register: `import '@c2n/components/chart/area-chart'` · Class: `import { AreaChart } from '@c2n/components/chart/area-chart'`
- Children: put `c2-chart-series` inside it (see the Composition section and get_examples).

## c2-area-chart

A line chart with the region under each line filled — an area chart *is* a line chart plus a fill, so it extends `c2-line-chart` and every one of its attributes (`curve`, `points`, `zoom`, the axis bounds) means the same thing here.

### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `fill-opacity` | `number \| undefined` | — | Opacity of the fill under each line. |
| `curve` | `'linear' \| 'smooth' \| 'step'` | `'linear'` | Interpolation between points. |
| `points` | `'auto' \| 'always' \| 'none'` | `'auto'` | When point markers are drawn. |
| `reference-lines` | `ChartReferenceLine[] \| undefined` | — | Horizontal rules at a y value, or bands between `value` and `value2`, each `{ value, value2?, label?, tone? }`, drawn behind the series in the annotation tones and read out in the chart's accessible name. |
| `grid` | `'both' \| 'x' \| 'y' \| 'none'` | `'y'` | Which grid lines are drawn. |
| `axes` | `'both' \| 'x' \| 'y' \| 'none'` | `'both'` | Which axes are drawn. |
| `y-min` | `number \| undefined` | — | Lower bound of the y scale. |
| `y-max` | `number \| undefined` | — | Upper bound of the y scale. |
| `zoom` | `boolean` | `false` | Lets the user drag horizontally to zoom the x scale. |
| `cursor` | `'x' \| 'none'` | `'x'` | The cursor crosshair. |
| `aria-label` | — | — | The chart's accessible name, read by a screen reader on the plot before its data table. |
| `data` | `ChartInput \| undefined` | — | The data to plot. |
| `revision` | `number` | `0` | Bump after mutating `data` in place. |
| `series` | `ChartSeriesConfig[] \| undefined` | — | Series definitions, as an alternative to `c2-chart-series` children. |
| `x-field` | `string` | `''` | Row field holding the x value; may be a dotted path. |
| `label-field` | `string` | `''` | Row field holding each row's label: the slice names of a pie, the category axis of a bar chart, and the x tick labels of a line, area or sparkline chart (`label-field="month"`, or `"year"` to print 2021 rather than 2,021). |
| `x-type` | `'time' \| 'linear' \| 'category'` | `'linear'` | How x values are interpreted, which decides the axis and the tooltip format. |
| `legend` | `'none' \| 'top' \| 'bottom' \| 'start' \| 'end'` | `'bottom'` | Where the legend sits, or `none` to hide it. |
| `legend-action` | `'toggle' \| 'highlight'` | `'highlight'` | What clicking a legend entry does. |
| `highlighted` | `string \| null` | `null` | Key of the series drawn emphasised, the others dimmed: the series `field`, or a pie's slice label, or an overlap chart's set key. |
| `tooltip` | `'none' \| 'item' \| 'axis'` | `'axis'` | Whether the tooltip follows the whole x position or only the hovered datum. |
| `animation` | `'none' \| 'auto'` | `'auto'` | Whether the chart animates its initial draw. |
| `locale` | `string \| undefined` | — | BCP 47 locale for the axis and tooltip formatting. |
| `loading` | `boolean` | `false` | Shows the loading state instead of the plot. |
| `error` | `string` | `''` | Shows an error message instead of the plot. |
| `empty-message` | `string \| undefined` | — | Replaces the built-in "no data" text (the translatable `noData` message); an empty string shows none. |
| `max-points` | `number` | `0` | Caps how many points a streaming chart keeps; older points fall off the front. |
| `lazy-render` | `boolean` | `false` | Defers loading the engine until the host first scrolls into view. |
| `annotations` | `ChartAnnotation[] \| undefined` | — | Markers at an x value and shaded x ranges, drawn over the plot of a cartesian chart (line, area, bar, sparkline, scatter, bubble, candlestick) and placed by the engine's own x scale, so they follow the axes, a resize and a zoom. |

### Slots

| Slot | Description |
| --- | --- |
| `default` | The series definitions: `c2-chart-series` elements. |
| `legend` | Replaces the built-in legend. |
| `tooltip` | Replaces the built-in tooltip body. |
| `actions` | Controls pinned to the top-right of the plot area, for a range picker or an export button. |
| `empty` | Replaces the built-in "no data" message. |
| `loading` | Replaces the built-in message shown while `loading` is set. |
| `error` | Replaces the built-in message shown when `error` is set. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `tooltip-change` | `CustomEvent<ChartTooltipContext \| null>` | Fired with the complete tooltip model as the pointer moves, and with `null` when it leaves. |
| `series-toggle` | `CustomEvent<ChartSeriesToggleEventDetail>` | Fired when a series is hidden or shown, from the legend with `legend-action="toggle"` or through `setSeriesVisible`. |
| `series-highlight` | `CustomEvent<ChartSeriesHighlightEventDetail>` | Fired when the reader highlights a series, from the legend or by clicking it in the plot, or clears the highlight. |
| `legend-change` | `CustomEvent<ChartLegendChangeEventDetail>` | Fired when legend entries or visibility change. |
| `chart-ready` | `CustomEvent<{ engine: string }>` | Fired after the engine has loaded and drawn for the first time. |
| `chart-error` | `CustomEvent<{ error: unknown }>` | Fired when the engine fails to load or to draw. |
| `range-change` | `CustomEvent<ChartRangeEventDetail>` | Fired after the user zooms or brushes. |
| `point-hover` | `CustomEvent<ChartPointEventDetail \| nul
```
### 2026-12-15T16:33:10Z get_component {"tag":"c2-notification-center"}
```
# Notification Center (c2-notification-center)
An inbox panel of notifications grouped by day, with read and unread states and mark all as read.

`c2-notification-center` is the panel behind a bell icon, like GitHub's notifications or Linear's inbox: newest first, grouped by day, unread ones marked, with an All / Unread filter and "Mark all as read". It is a panel only, so it fits a dropdown (`c2-overlay`), a side sheet (`c2-sheet`) or a page column.

Use it to:
- Show a list of recent notifications grouped by day.
- Mark notifications as read individually or all at once.
- Distinguish unread alerts from ones already seen.
- Open an inbox of updates from a bell icon.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Feedback · Docs: https://code2nguyen.github.io/web-components/components/notification-center
- Register: `import '@c2n/components/notification-center'` · Class: `import { NotificationCenter } from '@c2n/components/notification-center'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `notifications` | `NotificationItem[]` | `[]` | The notifications. As an attribute, a JSON array of `{ id, title, body, time, read, href, avatar, group }`. |
| `filter` | `'all' \| 'unread'` | `'all'` | Which notifications are listed. The All / Unread buttons set it. |
| `group-by` | `'day' \| 'field' \| 'none'` | `'day'` | How the list is grouped: by day (Today, Yesterday, then the date), by each item's `group`, or not at all. |
| `has-more` | `boolean` | `false` | Adds a Load more button at the end of the list, which fires `load-more`. |
| `loading` | `boolean` | `false` | Marks the Load more button busy while the next page arrives. |
| `label` | `string` | `''` | The title. Defaults to "Notifications" in the page's language. |

### Slots

| Slot | Description |
| --- | --- |
| `empty` | Replaces the message shown when there is nothing to list. |
| `header-actions` | More controls at the end of the header, such as a settings button. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `read-change` | `CustomEvent<{ ids: (string \| number)[]; read: boolean }>` | The user marked items read or unread. Cancelable: cancel it to leave `notifications` unchanged. |
| `notification-click` | `CustomEvent<{ notification: NotificationItem }>` | An item was activated. Cancelable: cancelling it keeps the item unread and stops a link from being followed. |
| `filter-change` | `CustomEvent<{ filter: 'all' \| 'unread' }>` | The user switched between All and Unread; `filter` is already updated. |
| `load-more` | `Event` | The Load more button was pressed. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `header` | The row with the title, the unread count and the actions. |
| `title` | The heading text of the panel. |
| `filters` | The All / Unread buttons. |
| `mark-all` | The Mark all as read button. |
| `group-title` | A day's (or group's) title. |
| `item` | The `<li>` of one notification. |
| `dot` | The unread dot. |
| `item-title` | An item's title. |
| `body` | An item's second line. |
| `time` | An item's time. |
| `toggle` | An item's read / unread toggle. |
| `empty` | The message shown when there is nothing to list. |
| `load-more` | The Load more button. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### root
- `--c2-notification-center--width` = `380px` (pixel)
- `--c2-notification-center--max-height` = `520px` (pixel) — The list scrolls past it.
- `--c2-notification-center--background-color` = `#ffffff` (color) → `--c2-theme--color-surface`
- `--c2-notification-center--border` = `1px solid #e4e4e7` (border) → `--c2-theme--color-outline-variant`
- `--c2-notification-center--border-radius` = `8px` (border-radius) → `--c2-theme--radius-lg`
- `--c2-notification-center--box-shadow` = `none` (shadow)
- `--c2-notification-center--color` = `#18181b` (color) → `--c2-theme--color-on-surface`
- `--c2-notification-center--font-size` = `14px` (font-size) → `--c2-theme--font-size-md`
*focus*
- `--c2-notification-center__focus--outline` = `2px solid rgba(2, 101, 220, 0.4)` (outline) → `--c2-theme--focus-ring`
#### header
- `--c2-notification-center__header--padding` = `12px 16px 8px` (padding)
#### title
- `--c2-notification-center__title--font-weight` = `600` (font-weight) → `--c2-theme--font-weight-semibold`
#### group-title
- `--c2-notification-center__group-title--color` = `#71717a` (color) → `--c2-theme--color-on-surface-variant`
- `--c2-notification-center__group-title--font-size` = `12px` (font-size) → `--c2-theme--font-size-sm`
#### item
- `--c2-notification-center__item--padding` = `10px 16px` (padding)
- `--c2-notification-center__item--gap` = `12px` (pixel)
*hover*
- `--c2-notification-center__item__hover--background-color` = `#fafafa` (color) → `--c2-theme--color-surface-container-low`
#### item/unread
- `--c2-notification-center__item__unread--background-color` = `#edf1fe` (color) → `--c2-theme--color-primary-container` — An unread item's background.
#### dot
- `--c2-notification-center__dot--color` = `rgb(2, 101, 220)` (color) → `--c2-theme--color-primary`
- `--c2-notification-center__dot--size` = `8px` (pixel) — Width and height of the dot.
#### item-title/unread
- `--c2-notification-center__item-title__unread--font-weight` = `600` (font-weight) → `--c2-theme--font-weight-semibold`
#### body
- `--c2-notification-center__body--color` = `#52525b` (color) → `--c2-theme--color-on-surface-variant-strong`
- `--c2-notification-center__body--font-size` = `13px` (font-size)
#### time
- `--c2-notification-center__time--color` = `#52525b` (color) → `--c2-theme--color-on-surface-variant-strong`
- `--c2-not
```
### 2026-12-15T16:33:10Z get_component {"tag":"c2-app-shell"}
```
# App Shell (c2-app-shell)
The frame of an application: header, navigation, main, an optional details panel, banner and footer, laid out from its own width.

`c2-app-shell` lays out a whole application: a `banner` strip, the `header` (usually a `c2-header`), a `navigation` with its own `navigation-header` and `navigation-footer`, the main content in the default slot, an `aside` details panel and a `footer`. Each region is rendered in its own landmark, and a skip link to main comes first in the tab order.

Use it to:
- Lay out a whole application with header, side navigation and main area.
- Give the app a collapsible sidebar that adapts to the available width.
- Add an optional details panel beside the main content of the app.
- Build the frame of an admin console with banner, header and footer.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Layout · Docs: https://code2nguyen.github.io/web-components/components/app-shell
- Register: `import '@c2n/components/app-shell'` · Class: `import { AppShell } from '@c2n/components/app-shell'`

## c2-app-shell

The frame of an application: a banner, a header, a navigation, the main content, an optional aside (a details panel)
and a footer, each in its own slot and landmark, plus a built-in skip link to main.

The layout follows the shell's **own width**, not the window's, so the same markup behaves inside an iframe, a split
view or a docs example frame. Below 600px the navigation is a modal drawer (`over`); from 600px `tablet-mode` and from
960px `desktop-mode` choose between `side` (pushes main), `rail` (collapses to its icons; expanded it pushes) and
`over`. The aside is a column from 960px and a sheet from the end edge below that. Container queries draw the
layout, so the server-rendered first paint is already right.

Put a `c2-app-shell-toggle` (or any element with `app-shell-toggle="navigation"` / `"aside"`) anywhere inside the
shell, including inside the slotted `c2-header`, to open and close the navigation or the aside with no script. With
the drawer open, focus moves into it and stays there, Escape and the backdrop close it, and focus returns to the
toggle. In a collapsed rail, hide the item labels with
`c2-app-shell:state(rail):not(:state(navigation-opened)) .label { display: none }`.

With `scrolling="page"` (default) the page scrolls and the header region sticks to the top; with `scrolling="main"` the
shell takes `--c2-app-shell--height` and only main scrolls. Either way the shell sets
`--c2-app-shell--sticky-offset` to the height that sticky content in main must clear, which `c2-page-header` reads.

### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `layout` | `AppShellLayout` | `'header-first'` | `header-first`: the header spans the width. `navigation-first`: the navigation runs the full height and the header sits above main. |
| `navigation-opened` | `boolean` | `false` | Whether the navigation is open: the side panel shown, the rail expanded, the drawer open. The shell changes it itself when its width changes, so it does not reflect; style the live state with `:state(navigation-opened)`. Below 600px the initial value is ignored and the drawer starts closed. |
| `desktop-mode` | `AppShellMode` | `'side'` | Presentation of the navigation at 960px of width and up. |
| `tablet-mode` | `AppShellMode` | `'rail'` | Presentation of the navigation from 600px to 959px. Below 600px it is always `over`. |
| `aside-opened` | `boolean` | `false` | Whether the aside is shown: a column from 960px, a sheet below. Does not reflect; style it with `:state(aside-opened)`. |
| `scrolling` | `AppShellScrolling` | `'page'` | `page`: the page scrolls and the header sticks. `main`: the shell takes `--c2-app-shell--height` and only main scrolls. |
| `close-on-navigate` | `boolean` | `false` | In `over` mode, a click on a link inside the navigation closes the drawer and moves focus to main. |
| `navigation-label` | `string` | `''` | Accessible name of the navigation landmark. Empty: "Main" in the page language. |
| `aside-label` | `string` | `''` | Accessible name of the aside landmark, for slotted content that does not name itself. |
| `storage-key` | `string` | `''` | When set, the user's choice to expand or collapse a `side` or `rail` navigation is kept in `localStorage` under this key. |

### Slots

| Slot | Description |
| --- | --- |
| `banner` | A strip above everything, such as a `c2-banner` for test mode or impersonation. |
| `header` | The application header, usually a `c2-header`. Kept outside `<main>` in both layouts, so it stays the banner landmark. |
| `navigation-header` | Above the navigation: a logo or a workspace switcher. |
| `navigation` | The navigation itself, such as a `c2-list` of `c2-list-item` links with their icons in the prefix slot. |
| `navigation-footer` | Pinned to the bottom of the navigation: settings, help, the user. |
| `(default)` | The main content, rendered inside `<main>`. |
| `aside` | A details panel or inspector beside main. |
| `footer` | A status bar or page footer below main. |
| `skip-link` | Replaces the built-in "Skip to main content" link. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `mode-change` | `CustomEvent<ModeChangeEventDetail>` | The shell's width crossed 600px or 960px, or a mode attribute changed the presentation in effect. Does not bubble. |
| `navigation-opened-change` | `CustomEvent<NavigationOpenedChangeEventDetail>` | The user (a toggle, the backdrop, Escape, a link with `close-on-navigate`) or a width change opened or closed the navigation. Not fired when `navigationOpened` is set from code. Does not bubble. |
| `aside-opened-change` | `CustomEvent<AsideOpenedChangeEventDetail>` | The user or a width change opened or closed the aside. Not fired when `asideOpened` is set from code. Does not bubble. |

### Propert
```
### 2026-12-15T16:33:10Z get_component {"tag":"c2-form"}
```
# Form (c2-form)
Form container with validation timing, an error summary, server errors, dirty tracking and async submit.

`c2-form` wraps a native `<form>` and its `c2-form-field`s. The native form stays in charge of its controls, so `FormData`, reset, `requestSubmit`, `<fieldset disabled>` and framework bindings work as they do without it. On a submit attempt it suppresses the browser's validation bubbles, shows every field's error, and focuses either an error summary (two or more errors, each linking to its control) or the one invalid control. When every control is valid it runs `validator` for cross-field checks, then fires `valid-submit` instead of submitting the page.

Use it to:
- Validate a form and show an error summary on submit.
- Display server-side errors next to the right fields.
- Warn about unsaved changes when the form is dirty.
- Submit asynchronously while showing a pending state.
- Mark required fields and show each error on its field when the form is submitted.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Inputs · Docs: https://code2nguyen.github.io/web-components/components/form
- Register: `import '@c2n/components/form'` · Class: `import { Form } from '@c2n/components/form'`

## c2-form

Form container around a native `<form>`: validation timing, an error summary, server errors, dirty tracking and
an async submit. Put one `<form>` in the default slot and wrap its controls in `c2-form-field`.

The native form stays in charge of its controls: `FormData`, reset, `requestSubmit`, `<fieldset disabled>` and
framework bindings work as they do without this element. On a submit attempt (a submit button, `submit()`), it
suppresses the browser's validation bubbles, shows every field's error, and either focuses the error summary (two
or more errors) or the one invalid control, then fires `invalid-submit`. When every control is valid it runs
`validator`, then fires `valid-submit` instead of submitting the page; `waitUntil` keeps the form busy while the
app saves.

Server errors (`errors`, `setErrors`, or a rejected `waitUntil`) show on the field whose control has that `name`
and clear when the user edits it. `necessity` and `validate-on` are the defaults of every `c2-form-field` inside.

The form is laid out as a grid of its children: `--c2-form--columns: repeat(auto-fill, minmax(220px, 1fr))` gives
several columns, and `--c2-form-field--grid-column: 1 / -1` on a field spans them all. Put the buttons in a row
container of their own.

The host exposes custom states: `:state(dirty)`, `:state(submitting)`, `:state(submitted)` (a submit was
attempted) and `:state(invalid)` (the last attempt found errors).

### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `validate-on` | `FormValidateOn` | `'submit'` | When an error first shows, for every field inside: `submit`, `blur` or `input`. A field's own `validate-on` wins. |
| `necessity` | `FormNecessity` | `'required'` | Marker style of every field inside: `required` (asterisk), `optional` ("Optional") or `none`. A field's own `necessity` wins. |
| `error-summary` | `FormErrorSummary` | `'auto'` | `auto`: a summary above the form for two or more errors, focus on the control for one. `always`: a summary for one too. `none`: never. |
| `errors` | `FormErrors` | `{}` | Server errors keyed by control `name`, e.g. `{"email": "Already registered"}`. Each one clears when its control is edited. |
| `warn-unsaved` | `boolean` | `false` | Asks before the page unloads while the form has unsaved changes. |

### Slots

| Slot | Description |
| --- | --- |
| `default` | The native `<form>`, holding the controls (`c2-text-field`, `c2-checkbox`, a `c2-select` of `c2-list-item` options, …), usually each in a `c2-form-field`. |
| `error-summary-heading` | Replaces the summary heading ("There are 2 problems with this form"). |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `valid-submit` | `CustomEvent<ValidSubmitEventDetail>` | Every control is valid and `validator` passed. Detail: `{ formData, values, submitter, waitUntil(promise) }`. The page does not navigate. |
| `invalid-submit` | `CustomEvent<InvalidSubmitEventDetail>` | A submit attempt found errors. Detail: `{ errors: { name, message, control }[] }`. |
| `dirty-change` | `CustomEvent<DirtyChangeEventDetail>` | The values started or stopped differing from the pristine state. Detail: `{ dirty }`. |

### Properties (set from script)

No attribute: assign them on the element (`el.renderCell = …`), or bind them as properties in a framework.

| Property | Type | Description |
| --- | --- | --- |
| `validator` | `FormValidator \| undefined` | Cross-field and async checks, run once every control passes its own constraints. |
| `values` (read-only) | `FormValues` | The current values as a plain object; a name that appears more than once becomes an array. |
| `dirty` (read-only) | `boolean` | True while the values differ from the pristine state (the authored values, or the last `markPristine()`). |
| `submitting` (read-only) | `boolean` | True while a `waitUntil` promise is pending. |
| `invalidFields` (read-only) | `readonly FormFieldError[]` | The errors found by the last submit attempt or `validate()`. |

### Methods

| Method | Signature | Description |
| --- | --- | --- |
| `submit()` | `()` | Submits the form as a submit button would: validation always runs. |
| `reset()` | `()` | Resets the form to its authored values and clears every error and the summary. |
| `setErrors()` | `(errors: FormErrors)` | Shows errors keyed by control `name` on their fields, as if the server had returned them. `{}` clears them. |
| `validate()` | `() => Promise<boolean>` | Runs every check without submitting and shows the result. Resolves to true when the form is valid. |
| `markPristine()` | `()` | Takes the current values as the ne
```
### 2026-12-15T16:33:10Z get_component {"tag":"c2-form-field"}
```
# Form Field (c2-form-field)
Label, hint, error, warning and character counter around any form control, wired for assistive technology.

`c2-form-field` wraps one form control and draws everything around it: the label with a required or "Optional" marker, a `label-action` link, the hint, the error or a non-blocking warning, and a `length / maxlength` counter. It reads `required`, `disabled`, `maxLength`, `value` and `validity` from the control, so you state those once, on the control. The `c2-*` controls receive the label and the hint or error as text and put them on their own focusable element, which `aria-labelledby` and `aria-describedby` could not reach across the shadow boundary; while a field wraps a control that draws its own hint line, the control hides it.

Use it to:
- Show a label, help text and error message around any input.
- Announce a control's validation error and hint to screen readers.
- Display a remaining-characters counter under a text input.
- Give custom form controls a consistent caption and description layout.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Inputs · Docs: https://code2nguyen.github.io/web-components/components/form-field
- Register: `import '@c2n/components/form-field'` · Class: `import { FormField } from '@c2n/components/form-field'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | `''` | Plain-text label. The `label` slot wins. |
| `hint` | `string` | `''` | Plain-text hint shown under the control while there is no error or warning. The `hint` slot wins. |
| `error-text` | `string` | `''` | A custom error. Setting it makes the control invalid (`setCustomValidity`), so a form blocks submit until it is cleared. |
| `warning-text` | `string` | `''` | A non-blocking warning, shown when there is no error. The form still submits. |
| `counter` | `boolean` | `false` | Shows `length / maxlength` under the control when the control has a `maxlength`. |
| `necessity` | `FormFieldNecessity \| undefined` | `undefined` | Marker style: `required` puts an asterisk on required fields, `optional` puts "Optional" on fields that are not required, `none` shows neither. Unset, it follows the enclosing `c2-form`, then `required`. |
| `validate-on` | `FormFieldValidateOn \| undefined` | `undefined` | When an error first shows: `submit` (default; a submit attempt, `reportValidity()` or `validate()`), `blur` (when focus leaves an edited control) or `input` (on every edit). Unset, it follows the enclosing `c2-form`, then `submit`. |

### Slots

| Slot | Description |
| --- | --- |
| `default` | The control: one form-associated `c2-*` element (`c2-text-field`, `c2-textarea`, a `c2-select` of `c2-list-item` options, `c2-checkbox`, `c2-switch`, …) or a native input, select or textarea. |
| `label` | Rich label content; replaces `label`. |
| `label-action` | A link or button at the end of the label row, e.g. "Forgot password?". |
| `hint` | Rich hint content shown under the control; replaces `hint`. |
| `error` | Error messages, read as text. Give one `data-match="valueMissing"` (or any other validity key) to show it only for that failure; one without `data-match` is used for any failure. |

### Properties (set from script)

No attribute: assign them on the element (`el.renderCell = …`), or bind them as properties in a framework.

| Property | Type | Description |
| --- | --- | --- |
| `controlElement` (read-only) | `FormFieldControl \| null` | The wrapped control. |
| `invalid` (read-only) | `boolean` | True while an error is shown. |
| `errorMessage` (read-only) | `string` | The error text currently shown, or `''`. |

### Methods

| Method | Signature | Description |
| --- | --- | --- |
| `validate()` | `() => boolean` | Runs validation now and shows the result. Returns true when the control is valid. |
| `reset()` | `()` | Clears the shown error, the server error and the interaction state; called by `c2-form` on reset. |
| `setServerError()` | `(message: string)` | Shows an error from outside the control, typically a server response, and makes the control invalid until the user edits it. An empty string clears it. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `label-row` | The row holding the label, the necessity marker and the label action. |
| `label` | The label text. |
| `supporting-text` | The line under the control holding the hint, error or warning and the counter. |
| `counter` | The character counter. |
| `required-indicator` | The asterisk after the label of a required field. Hide it with `::part(required-indicator) { display: none }`. |
| `status-icon` | The round icon before the error or warning message. Hide it with `::part(status-icon) { display: none }`. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### root
- `--c2-form-field--direction` = `column` (flex-direction) — `row` puts the label beside the control.
- `--c2-form-field--gap` = `6px` (pixel) — Space between the label row, the control and the supporting line.
- `--c2-form-field--column-gap` = `16px` (pixel) — Space between the label and the control in `row` direction.
- `--c2-form-field--grid-column` = `auto` (grid-column) — `1 / -1` spans every column of a `c2-form` grid.
*error*
- `--c2-form-field__error--color` = `#dc2626` (color) → `--c2-theme--color-error`
#### body
- `--c2-form-field__body--min-width` = `240px` (pixel) — In `row` direction, the label moves above the control once the control would be narrower than this.
#### label
- `--c2-form-field__label--width` = `auto` (pixel) — Label column width in `row` direction.
- `--c2-form-field__label--padding-top` = `0px` (pixel) — Aligns the label 
```
### 2026-12-15T16:33:11Z get_component {"tag":"c2-address-field"}
```
# Address field (c2-address-field)
A postal address input with the parts, order and labels of each country, optional autocomplete from your address provider.

`c2-address-field` asks for a postal address the way each country writes it: a ZIP code and a state for the United States, a postcode and an optional county for the United Kingdom, the postal code and prefecture first for Japan. It is one form control, for checkout, shipping and billing forms.

Use it to:
- Collect a postal address with the right fields and order per country.
- Ask for a shipping or billing address with country-aware labels.
- Suggest full addresses from a provider as the user types the street.
- Capture structured address parts like postcode, state and city.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Inputs · Docs: https://code2nguyen.github.io/web-components/components/address-field
- Register: `import '@c2n/components/address-field'` · Class: `import { AddressField } from '@c2n/components/address-field'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `AddressValue` | `{ ...EMPTY }` | The address. Set it as an object, or as JSON on the attribute. |
| `country` | `string` | `'US'` | The country to start with, when `value` has none. Ignored when `countries` holds a single code, which is then the country. |
| `countries` | `string[]` | `[]` | The countries offered, as ISO codes; every country with a format when empty. With one code, the field is fixed to that country and shows no country picker. |
| `name` | `string` | `''` | The form field name: the form receives `name[part]` for each part. |
| `label` | `string` | `''` | The group's accessible name; "Address" by default, or "Address (France)" in a field fixed to one country (with a `label`, or the label of a `c2-form-field` around it, the country is announced as the group's description instead). |
| `required` | `boolean` | `false` | The address must be given; otherwise it may be left empty, but once started, the country's required parts are. |
| `disabled` | `boolean` | `false` | Turns every part off; a disabled address is not submitted. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `input` | `Event` | A part changed. |
| `change` | `Event` | A part was committed, a suggestion filled the address, or a change to `countries` moved a filled address to its one country. |
| `address-change` | `CustomEvent<AddressChangeEventDetail>` | The address changed: `detail.value` and whether it is complete. |

### Properties (set from script)

No attribute: assign them on the element (`el.renderCell = …`), or bind them as properties in a framework.

| Property | Type | Description |
| --- | --- | --- |
| `provider` | `AddressProvider \| undefined` | An address search service for the first line. |
| `address` (read-only) | `AddressValue` | The address, with every part as a string. |
| `complete` (read-only) | `boolean` | Whether every part the country needs is filled and valid. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `address` | The grid of parts. |
| `row` | A row of parts. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### root
- `--c2-address-field--width` = `100%` (length) — The field's width; its rows wrap to one part each when narrow.
- `--c2-address-field--gap` = `12px` (length) — Space between parts on a row.
- `--c2-address-field--row-gap` = `12px` (length) — Space between rows.
#### part
- `--c2-address-field__part--min-width` = `120px` (length) — A row wraps when its parts would be narrower.

Examples: `get_examples` with `tag: "c2-address-field"` (9 available, including gallery variants).

```
### 2026-12-15T16:33:11Z get_component {"tag":"c2-date-fields"}
```
# Date Fields (c2-date-fields)
A memorable date typed as three labelled fields, day, month and year, in one form control, with errors that name the wrong part.

`c2-date-fields` is the companion of `c2-date-input` for dates people know by heart: a date of birth, the issue date on a passport, the day a policy started. Typing three short numbers is quicker there than paging a calendar back forty years, so it draws a day, a month and a year field with their labels, in the order of the page's language (month first in American English, day first in British English and French). It is one form control: its `value` is the ISO date (`YYYY-MM-DD`) once the three parts make a real one, and empty until then.

Use it to:
- Ask for a date of birth typed as day, month and year.
- Collect a known date without making users scroll a calendar.
- Point to which part of a date is wrong in the error message.
- Enter a passport or document issue date as separate fields.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Inputs · Docs: https://code2nguyen.github.io/web-components/components/date-fields
- Register: `import '@c2n/components/date-input/date-fields'` · Class: `import { DateFields } from '@c2n/components/date-input/date-fields'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` | `''` | The date as `YYYY-MM-DD`, or empty while the fields do not make one. The attribute is the initial (and reset) date and is never rewritten, as on a native input, so a server render keeps an authored date that is not a real one. |
| `min` | `string` | `''` | Earliest valid date as `YYYY-MM-DD`. |
| `max` | `string` | `''` | Latest valid date as `YYYY-MM-DD`. |
| `name` | `string` | `''` | Form field name. |
| `order` | `string` | `''` | Field order, as the letters `d`, `m` and `y` (`dmy`, `mdy`, `ymd`). Empty follows the language. |
| `autocomplete` | `string` | `''` | Autocomplete hint for the group: `bday` gives the fields `bday-day`, `bday-month` and `bday-year`. |
| `required` | `boolean` | `false` | Requires a date before the form can be submitted. |
| `readonly` | `boolean` | `false` | Prevents editing while keeping the value in form submission. |
| `disabled` | `boolean` | `false` | Prevents interaction and excludes the value from form submission. |
| `error` | `boolean` | `false` | Shows the error state, with `error-text` or else the validation message. |
| `help` | `string` | `''` | Helper text shown below the fields. |
| `error-text` | `string` | `''` | Message shown while `error` is set. |
| `aria-label` | `string \| null` | `null` | Accessible name of the group. |

### Slots

| Slot | Description |
| --- | --- |
| `supporting-text` | Rich helper content below the fields. `help` and `error-text` are plain-text shortcuts. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `input` | `InputEvent` | Re-dispatched from a field on every edit. |
| `change` | `Event` | Re-dispatched from a field when its edit is committed. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `fields` | The group around the three fields. |
| `part` | Each field with its label. |
| `label` | The label above each field. |
| `input` | Each of the day, month and year inputs. |
| `supporting-text` | The line below the fields: the help, or the error in its place. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### root
- `--c2-date-fields--gap` = `12px` (pixel) — Between the fields.
*disabled*
- `--c2-date-fields__disabled--opacity` = `0.38` (opacity) → `--c2-theme--disabled-opacity`
#### label
- `--c2-date-fields__label--gap` = `4px` (pixel)
- `--c2-date-fields__label--color` = `#18181b` (color) → `--c2-theme--color-on-surface`
- `--c2-date-fields__label--font-size` = `14px` (font-size) → `--c2-theme--font-size-md`
#### input
- `--c2-date-fields__input--width` = `3.5em` (pixel) — Day and month.
- `--c2-date-fields__input--min-height` = `36px` (pixel)
- `--c2-date-fields__input--padding` = `6px 8px` (padding)
- `--c2-date-fields__input--border` = `1px solid #bcbcc6` (border) → `--c2-theme--border`
- `--c2-date-fields__input--border-radius` = `6px` (border-radius) → `--c2-theme--radius-md`
- `--c2-date-fields__input--color` = `#18181b` (color) → `--c2-theme--color-on-surface`
- `--c2-date-fields__input--background` = `#ffffff` (color) → `--c2-theme--color-surface`
- `--c2-date-fields__input--font-size` = `14px` (font-size) → `--c2-theme--font-size-md`
- `--c2-date-fields__input--font-family` = `inherit` (font-family)
*hover*
- `--c2-date-fields__input__hover--border` = `1px solid #a1a1aa` (border) → `--c2-theme--color-outline-strong`
*focus*
- `--c2-date-fields__input__focus--border` = `1px solid #0265dc` (border) → `--c2-theme--color-primary`
- `--c2-date-fields__input__focus--outline` = `2px solid rgba(2, 101, 220, 0.4)` (outline) → `--c2-theme--focus-ring`
*error*
- `--c2-date-fields__input__error--border` = `1px solid #dc2626` (border) → `--c2-theme--color-error`
*read-only*
- `--c2-date-fields__input__read-only--background` = `#fafafa` (color) → `--c2-theme--color-surface-container-low`
#### year
- `--c2-date-fields__year--width` = `5em` (pixel)
#### supporting-text
- `--c2-date-fields__supporting-text--gap` = `4px` (pixel)
- `--c2-date-fields__supporting-text--font-size` = `12px` (font-size) → `--c2-theme--font-size-sm`
- `--c2-date-fields__supporting-text--line-height` = `16px` (pixel)
- `--c2-date-fields__supporting-text--color` = `#71717a` (color) → `--c2-theme--color-on-surface-variant`
*error*
- `--c2-date-fields__supporting-text__error--color` = `#dc2626` (color) → `--c2-theme--color-error`

Examples: `get_exam
```
### 2026-12-15T16:33:11Z get_component {"tag":"c2-money-input"}
```
# Money Input (c2-money-input)
Currency amount field that groups digits as you type, follows the locale and stores an integer count of minor units.

`c2-money-input` is the amount field of a payments dashboard. Its `value` is an integer count of minor units (`value="1050"` is $10.50, and ¥1,050 in `JPY`), so an amount never passes through floating point on its way to your API. Set `currency` for the symbol and the number of decimals, `locale` (or a `lang` on the page) for the separators and the symbol position, and `currencies` to let the user pick the currency next to the amount.

Use it to:
- Enter a money amount with thousands separators as you type.
- Store prices as integer cents to avoid rounding errors.
- Accept amounts formatted for the user's locale and currency.
- Collect a payment or invoice amount in a form.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Inputs · Docs: https://code2nguyen.github.io/web-components/components/money-input
- Register: `import '@c2n/components/money-input'` · Class: `import { MoneyInput } from '@c2n/components/money-input'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` | `''` | The amount as an integer count of minor units (`'1050'` for 10.50 USD), or an empty string. |
| `currency` | `string` | `'USD'` | ISO 4217 code of the currency (`USD`, `EUR`, `JPY`). Decides the symbol and the minor-unit digits. |
| `currencies` | `string[]` | `[]` | Currencies the user may pick from, as ISO codes. With two or more a picker is shown. As an attribute, separated by semicolons (`EUR;USD`) or a JSON array (`["EUR","USD"]`). |
| `currency-display` | `CurrencyDisplay` | `'symbol'` | How the currency is written next to the amount: `symbol` (`CA$`), `narrowSymbol` (`$`) or `code` (`CAD`). |
| `locale` | `string` | `''` | BCP 47 locale for separators and the symbol position. Empty uses the nearest `lang`, then the browser's language. |
| `min` | `string` | `''` | Smallest valid value, in minor units. A negative `min` lets the user type a minus sign. |
| `max` | `string` | `''` | Largest valid value, in minor units. |
| `name` | `string` | `''` | Form field name of the value. |
| `currency-name` | `string` | `''` | Form field name of the currency code. Empty submits the value only. |
| `currency-label` | `string` | `''` | Accessible name of the currency picker, when two fields with pickers sit together ("You send currency"). Default: "Currency". |
| `autocomplete` | `string` | `''` | Browser autocomplete hint, such as `transaction-amount`. |
| `placeholder` | `string` | `''` | Text shown while the field is empty. Empty shows zero in the currency's format (`0.00`). |
| `required` | `boolean` | `false` | Requires an amount before the form can be submitted. |
| `readonly` | `boolean` | `false` | Prevents editing while keeping the value in form submission. |
| `disabled` | `boolean` | `false` | Prevents interaction and excludes the value from form submission. |
| `error` | `boolean` | `false` | Applies the visual error state and sets `aria-invalid`. |
| `help` | `string` | `''` | Helper text shown below the field. |
| `error-text` | `string` | `''` | Message shown below the field while `error` is set. |
| `aria-label` | `string \| null` | `null` | Accessible name forwarded to the amount field. |

### Slots

| Slot | Description |
| --- | --- |
| `symbol` | Replaces the currency symbol drawn next to the amount. |
| `chevron-icon` | Replaces the chevron of the currency picker. |
| `supporting-text` | Rich helper content below the field. `help` and `error-text` are plain-text shortcuts. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `change` | `Event` | The value was committed: the field lost focus or Enter was pressed after an edit, or a picked currency changed the value. |
| `currency-change` | `CustomEvent<MoneyInputCurrencyChangeDetail>` | The user picked another currency. Does not bubble; listen on the element. |
| `input` | `InputEvent` | Re-dispatched from the amount field on every edit; also fired when a picked currency changes the value. |

### Properties (set from script)

No attribute: assign them on the element (`el.renderCell = …`), or bind them as properties in a framework.

| Property | Type | Description |
| --- | --- | --- |
| `fractionDigits` (read-only) | `number` | Digits after the decimal separator in the current currency: 2 for USD, 0 for JPY, 3 for KWD. |
| `amount` | `number` | The value in major units (`10.5` for `value="1050"` in USD), or `NaN` when empty. Setting it rounds to the minor unit. |

### Methods

| Method | Signature | Description |
| --- | --- | --- |
| `select()` | `()` | Selects the amount text. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `chevron-icon` | The box of the currency picker's chevron, placed over the right end of the picker. Hide it with `::part(chevron-icon) { display: none }`, and reset `--c2-money-input__picker--padding` (`0 10px`) to give its room back. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### root
- `--c2-money-input--min-height` = `36px` (pixel)
- `--c2-money-input--border` = `1px solid #bcbcc6` (border) → `--c2-theme--border`
- `--c2-money-input--border-radius` = `6px` (border-radius) → `--c2-theme--radius-md`
- `--c2-money-input--color` = `#18181b` (color) → `--c2-theme--color-on-surface`
- `--c2-money-input--background` = `#ffffff` (color) → `--c2-theme--color-surface`
- `--c2-money-input--font-size` = `14px` (font-size) → `--c2-theme--font-size-md`
- `--c2-money-input--font-family` = `inherit` (font-family)
- `--c2-money-input--line-height` = `20px` (pixel)
*hover*
- `--c2-money-input_
```
### 2026-12-15T16:33:12Z get_component {"tag":"c2-phone-input"}
```
# Phone Input (c2-phone-input)
A phone number field with a searchable country picker, as-you-type grouping and an E.164 value.

`c2-phone-input` is the phone field of the Stripe and Twilio sign-up flows: a country button (flag and calling code) next to the national number. The user types the number the way it is written in their country, `06 12 34 56 78` or `(415) 555-0132`, and the field groups the digits as they type. `value` is always the number in **E.164**, `+33612345678`, the format SMS and voice APIs expect: the trunk prefix (the leading `0` in France, `1` in the US) is dropped and spaces, dashes and brackets never reach it.

Use it to:
- Collect a phone number with a country dial code picker.
- Format a phone number as it is typed for the chosen country.
- Store phone numbers in international E.164 format.
- Search for a country by name when entering a mobile number.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Inputs · Docs: https://code2nguyen.github.io/web-components/components/phone-input
- Register: `import '@c2n/components/phone-input'` · Class: `import { PhoneInput } from '@c2n/components/phone-input'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` | — | The number in E.164 (`+33612345678`), or an empty string. Setting a value with `+` picks its country; a value without `+` is a national number of the current country. Setting the attribute after the user has typed no longer updates it, like a native input. |
| `country` | `string` | — | ISO 3166-1 alpha-2 code of the selected country (`FR`). Without it: the region of `locale`, then `US`. |
| `countries` | `string[]` | `[]` | The countries the picker offers, as ISO codes. Empty offers all of them. As an attribute, separated by semicolons or a JSON array. |
| `preferred-countries` | `string[]` | `[]` | Countries listed first in the picker, in this order. As an attribute, separated by semicolons or a JSON array. |
| `locale` | `string` | `''` | Locale of the country names, and of the default country. Defaults to the browser's language. |
| `placeholder` | `string` | `''` | Text shown while the number is empty. Defaults to an example number of the selected country. |
| `aria-label` | `string \| null` | `null` | Accessible name of the number field. Defaults to "Phone number". |
| `search-label` | `string` | `''` | Placeholder and accessible name of the country search field. Empty, it is the `search` message ("Search countries"). |
| `empty-label` | `string \| undefined` | — | Shown when no country matches the search. Unset, it is the `empty` message ("No country found"); `''` shows nothing. |
| `name` | `string` | `''` | Form field name: the E.164 number is submitted with the form under this name. |
| `required` | `boolean` | `false` | An empty number makes the form invalid. |
| `disabled` | `boolean` | `false` | Disables the number field and the country picker. |
| `readonly` | `boolean` | `false` | The number can be selected and submitted but not edited; the country picker is disabled. |

### Slots

| Slot | Description |
| --- | --- |
| `chevron-icon` | Replaces the chevron of the country button. |
| `search-icon` | Replaces the magnifier of the country search field. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `country-change` | `CustomEvent<PhoneInputCountryChangeDetail>` | The selected country changed, from the picker or from a typed or pasted `+` prefix. Does not bubble; listen on the element. |
| `input` | `Event` | Re-dispatched from the number field on every keystroke; also fired when a country is picked and the value changes. |
| `change` | `Event` | Re-dispatched from the number field when the number is committed; also fired when a country is picked and the value changes. |

### Properties (set from script)

No attribute: assign them on the element (`el.renderCell = …`), or bind them as properties in a framework.

| Property | Type | Description |
| --- | --- | --- |
| `dialCode` (read-only) | `string` | The calling code of the selected country, without the plus (`33`). |
| `nationalNumber` (read-only) | `string` | The national significant number: the digits after the calling code, without the trunk prefix. |
| `valid` (read-only) | `boolean` | Whether the number is empty or has a length the selected country's numbering plan allows. |

### Methods

| Method | Signature | Description |
| --- | --- | --- |
| `select()` | `()` | Selects the whole number. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `chevron-icon` | The box of the country button's chevron. Hide it with `::part(chevron-icon) { display: none }`. |
| `search-icon` | The box of the magnifier before the country search field. Hide it with `::part(search-icon) { display: none }`. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### root
- `--c2-phone-input--min-height` = `36px` (pixel)
- `--c2-phone-input--color` = `#18181b` (color) → `--c2-theme--color-on-surface`
- `--c2-phone-input--background` = `#ffffff` (color) → `--c2-theme--color-surface`
- `--c2-phone-input--border` = `1px solid #bcbcc6` (border) → `--c2-theme--border`
- `--c2-phone-input--border-radius` = `6px` (border-radius) → `--c2-theme--radius-md`
- `--c2-phone-input--font-size` = `14px` (font-size) → `--c2-theme--font-size-md`
- `--c2-phone-input--font-family` (font-family)
*hover*
- `--c2-phone-input__hover--border` = `1px solid #a1a1aa` (border) → `--c2-theme--color-outline-strong`
*focus*
- `--c2-phone-input__focus--border` = `1px solid rgb(2, 101, 220)` (border) → `--c2-theme--color-primary`
- `--c2-phone-input__focus--background` (color)
- `--c2-phone-input__focus
```
### 2026-12-15T16:33:12Z get_component {"tag":"c2-choice-matrix"}
```
# Choice Matrix (c2-choice-matrix)
Rows × columns of checkboxes or radio buttons in one form control: permissions, notification settings, agreement scales.

`c2-choice-matrix` is the grid of choices behind a permissions page (resources × read, write, admin, as in GitHub and Okta), notification settings (events × email, push, SMS) or a survey's agreement scale. With checkboxes a row takes any number of columns; with radio buttons exactly one. Tri-state toggles check or clear a whole row, a whole column, or a column within a group of rows.

Use it to:
- Set permissions per resource and access level in one grid.
- Configure notification channels per event type.
- Ask a survey question with an agreement scale per statement.
- Collect a choice for each row across shared column options.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Inputs · Docs: https://code2nguyen.github.io/web-components/components/choice-matrix
- Register: `import '@c2n/components/choice-matrix'` · Class: `import { ChoiceMatrix } from '@c2n/components/choice-matrix'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `ChoiceMatrixValue` | `{}` | The choices, by row value. As an attribute, JSON: `{"issues":["read","write"]}`, or `{"q1":"agree"}` for radio rows. |
| `type` | `'checkbox' \| 'radio'` | `'checkbox'` | Any number of columns per row, or exactly one. |
| `toggles` | `'none' \| 'rows' \| 'columns' \| 'both'` | `'none'` | Tri-state checkboxes that check or clear a whole row, a whole column (and a column within each group), or both. Checkbox matrices only. |
| `use-all` | `boolean` | `false` | A "Use all" button under each column title that chooses that column in every row. Radio matrices only. |
| `required` | `boolean` | `false` | Asks for at least one choice, or for every row to be answered with `type="radio"`. |
| `cells` | `ChoiceMatrixCells \| undefined` | — | Text shown in each cell beside its control, by row then column. As an attribute, JSON: `{"email":{"a":"ada@example.com"}}`. |
| `rows` | `ChoiceMatrixRow[]` | `[]` | The rows. As an attribute, a JSON array of `{ value, label, description, group, disabled }`. |
| `columns` | `ChoiceMatrixColumn[]` | `[]` | The columns. As an attribute, a JSON array of `{ value, label, disabled }`. |
| `name` | `string` | `''` | Form field name: the form receives one entry per row and column that holds a value. |
| `disabled` | `boolean` | `false` | Turns every cell off; the value is kept and, as for a disabled form control, not submitted. |
| `row-header` | `string` | `''` | The title above the row labels. |
| `label` | `string` | `''` | The accessible name of the matrix. Inside a `c2-form-field`, the field's label names it. |

### Slots

| Slot | Description |
| --- | --- |
| `detail-<row>` | Content under the row whose value follows `detail-`, across the matrix: a comment, a note (a `c2-textarea`), a photo. Wins over `renderRowDetail`. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `input` | `Event` | Fired when the user changes a choice, before `change`. Read `value`. |
| `change` | `CustomEvent<{ value: ChoiceMatrixValue }>` | Fired after the user changes a choice. `detail.value` is the new `value`. Not fired for programmatic changes. |

### Properties (set from script)

No attribute: assign them on the element (`el.renderCell = …`), or bind them as properties in a framework.

| Property | Type | Description |
| --- | --- | --- |
| `renderCell` | `ChoiceMatrixCellRenderer \| undefined` | Draws each cell's content beside its control; wins over `cells`. |
| `renderRowDetail` | `ChoiceMatrixRowDetailRenderer \| undefined` | Draws a line under a row, across the matrix: a comment field or a note. A row's `detail-<row>` slot wins. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `table` | The native `<table>` holding the rows and columns. |
| `column-header` | A column's title cell. |
| `row-header` | A row's title cell, holding its label and description. |
| `description` | A row's description. |
| `group-header` | The header row of a group. |
| `cell` | The cell of one choice. |
| `control` | A checkbox or radio button, the toggles included. |
| `cell-content` | The content of a cell beside its control (`cells`, `renderCell`); the control and it form one label. |
| `column-action` | The "Use all" button under a column title of a radio matrix (`use-all`). |
| `row-detail` | Cell under a row, across the matrix, containing the row's `detail-<row>` slot (fallback: what `renderRowDetail` draws); a row with neither has no such cell. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### cell
- `--c2-choice-matrix__cell--padding` = `10px 12px` (padding)
*selected*
- `--c2-choice-matrix__cell__selected--background-color` = `rgba(71, 110, 249, 0.08)` (color) — A cell with content whose control is chosen.
#### row
- `--c2-choice-matrix__row--border-bottom` = `1px solid #e4e4e7` (border) → `--c2-theme--color-outline-variant`
*hover*
- `--c2-choice-matrix__row__hover--background-color` = `#fafafa` (color) → `--c2-theme--color-surface-container-low`
#### root
- `--c2-choice-matrix--background-color` = `#ffffff` (color) → `--c2-theme--color-surface` — Behind the table, and behind the first column while it is held during a sideways scroll.
#### column-header
- `--c2-choice-matrix__column-header--color` = `#71717a` (color) → `--c2-theme--color-on-surface-variant`
- `--c2-choice-matrix__column-header--font-size` = `12px` (font-size) → `--c2-theme--font-size-sm`
- `--c2-choice-matrix__column-header--font-weight` = `500` (font-weight) → `--c2-theme--font-weight-medium`
#### row-header
-
```
### 2026-12-15T16:33:13Z get_component {"tag":"c2-document-checklist"}
```
# Document checklist (c2-document-checklist)
A list of expected documents, each with a status, a due or expiry date and its own upload target: KYC, mortgage, vendor and HR onboarding portals.

`c2-document-checklist` is a `c2-upload` whose queue is a list of the documents an application expects: proof of identity, three bank statements, a signed contract. Each row shows its status, its due or expiry date and a rejection reason, and is its own upload target, with an upload button and a drop area. A summary counts the required documents provided.

Use it to:
- Collect a list of required documents, each with its own upload.
- Track the status of each document in an onboarding process.
- Show due or expiry dates for documents a customer must provide.
- Let applicants see which documents are missing, approved or rejected.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Inputs · Docs: https://code2nguyen.github.io/web-components/components/document-checklist
- Register: `import '@c2n/components/upload/document-checklist'` · Class: `import { DocumentChecklist } from '@c2n/components/upload/document-checklist'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `requirements` | `DocumentRequirement[]` | `[]` | The expected documents, in order: a JSON array as an attribute, or an array as a property. Assign a new array when a status changes (after review, say); files already in a row's queue stay with that row. |
| `today` | `string` | `''` | The date due and expiry dates are compared with, `YYYY-MM-DD`. Defaults to the current local date. |
| `multiple` | `boolean` | `false` | Accept several files in one browse or drop operation. |
| `variant` | `UploadVariant` | `'dropzone'` | Dropzone provides drag-and-drop; compact renders only an upload button. |
| `accept` | `string` | `''` | Comma-separated MIME types or file extensions, using the native file-input syntax. |
| `max-files` | `number` | `0` | Maximum number of queued files. Zero means unlimited. |
| `max-size` | `number` | `0` | Maximum size of each file in bytes. Zero means unlimited. |
| `auto-upload` | `boolean` | `true` | Run `uploadHandler` immediately after files are accepted. |
| `paste` | `boolean` | `false` | Also takes files pasted (Ctrl+V, ⌘V) while the drop zone has focus, a keyboard path for a screenshot or a file copied in the file manager; on `c2-image-uploader`, while its add tile has focus. Files are checked as dropped ones are, and the number added is announced. Safari fires no `paste` on a focused region that is not editable, so there the shortcut reads the clipboard instead (Safari asks the visitor to allow it); that covers copied images and screenshots, while a file copied in Finder still goes through the picker. `c2-document-checklist` ignores it. |
| `disabled` | `boolean` | `false` | Disables browsing, dropping and attachment actions. |
| `required` | `boolean` | `false` | Requires at least one selected file for native form validation. |
| `name` | `string` | `''` | Form field name. Each queued file is appended with this name. |
| `aria-label` | `string \| null` | `null` | Accessible name for the drop zone. |

### Slots

| Slot | Description |
| --- | --- |
| `header` | Replaces the summary at the top. |
| `actions` | Action zone beside the summary, such as a "Submit for review" button. Hidden when empty. |
| `empty` | Shown while there are no requirements. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `input` | `Event` | Fired whenever the file value changes, for form and framework bindings. |
| `change` | `Event` | Fired whenever files are added or removed, for form and framework bindings. |
| `files-selected` | `CustomEvent<UploadFilesEventDetail>` | Fired after valid files enter the queue through browse, drop or `addFiles()`. |
| `file-reject` | `CustomEvent<{ rejections: UploadRejection[] }>` | Fired when type, size, count or single-file rules reject files. |
| `upload-start` | `CustomEvent<{ item: UploadItem }>` | Fired when an item begins uploading. |
| `upload-progress` | `CustomEvent<UploadProgressEventDetail>` | Fired when the upload handler reports progress. |
| `upload-success` | `CustomEvent<UploadResultEventDetail>` | Fired after an upload handler resolves; `item.result` contains its result. |
| `upload-error` | `CustomEvent<UploadResultEventDetail>` | Fired after an upload handler rejects; `item.error` contains the error. |
| `upload-remove` | `CustomEvent<{ item: UploadItem }>` | Fired after an item is removed or an active upload is cancelled. |

### Properties (set from script)

No attribute: assign them on the element (`el.renderCell = …`), or bind them as properties in a framework.

| Property | Type | Description |
| --- | --- | --- |
| `renderActions` | `DocumentChecklistActionsRenderer \| undefined` | Draws a row's own actions beside its upload button. |
| `uploadHandler` | `UploadHandler \| undefined` | Application-provided transport. Report percentages through `onProgress`; respect `signal` to support cancel. |
| `items` (read-only) | `readonly UploadItem[]` | Current queue, including ready, uploading, complete and failed items. |
| `value` | `File[]` | Selected files. Assign a new array to replace the queue. |

### Methods

| Method | Signature | Description |
| --- | --- | --- |
| `itemsFor()` | `(id: string) => UploadItem[]` | The files in a row's queue. |
| `statusOf()` | `(id: string) => DocumentStatus` | A row's status as shown: the application's status, or what the queue and the dates say. |
| `browseFor()` | `(id: string) => Promise<void>` | Opens the file browser for one row. |
| `browse()` | `() => void` | Opens the file browser; the files go to the first documents still needed. |
| `addFiles()` | `(files: Iterable<File>, id?: string) => UploadItem[]` | Adds files to a row, or, without `id`, eac
```
### 2026-12-15T16:33:13Z get_component {"tag":"c2-autocomplete"}
```
# Autocomplete (c2-autocomplete)
Searchable combobox for local or remote items with customizable list rows.

`c2-autocomplete` filters a local `suggestions` array or asks an asynchronous `dataSource` for matches. Its overlay composes an optional header, a real `c2-list` of `c2-list-item` rows, and an optional footer. Like `c2-virtual-list`, the default renderer reads only `labelField` and optional `descriptionField`. Arbitrary objects use field mappings and `renderItem`; no group, icon, meta or type fields receive special treatment. The component keeps selection and keyboard accessibility around custom content, cancels stale server requests and returns the original selected item.

Use it to:
- Suggest matching options while the user types in a field.
- Search a large or remote list of items and pick one from the matches.
- Let users find a record by typing part of its name.
- Show custom rows with details for each suggestion while typing.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Inputs · Docs: https://code2nguyen.github.io/web-components/components/autocomplete
- Register: `import '@c2n/components/autocomplete'` · Class: `import { Autocomplete } from '@c2n/components/autocomplete'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` | `''` | Current input text and form value. A selection replaces it only when `selectionBehavior` is `replace`. |
| `name` | `string` | `''` | Input name used for form submission. |
| `placeholder` | `string` | `''` | Text shown while the input is empty. |
| `aria-label` | `string \| null` | `null` | Accessible name forwarded to the combobox input and composed list. |
| `suggestions` | `unknown[]` | `[]` | Local items to search. An array in the property, JSON in the attribute; items may have any structure. |
| `item-key` | `string` | `''` | Field used as a result's stable value. An empty value falls back to a primitive item, then to the row's label. |
| `label-field` | `string` | `''` | Field used as primary row text. Defaults to `label`, `name`, `title` or `value`. |
| `description-field` | `string` | `''` | Field used for the optional secondary row line. |
| `disabled-field` | `string` | `''` | Field whose truthy value makes a row unavailable. |
| `search-fields` | `string[]` | `[]` | Fields used by local matching; a `;`-separated attribute or string array property. Defaults to every scalar field. |
| `selection-behavior` | `AutocompleteSelectionBehavior` | `'replace'` | Whether selection preserves the typed query or replaces it with the selected item's key. |
| `debounce` | `number` | `200` | Delay before calling `dataSource`, in milliseconds. |
| `min-query-length` | `number` | `1` | Query length required before results are shown or requested. |
| `max-results` | `number` | `20` | Maximum number of results shown after filtering or loading. |
| `show-empty` | `boolean` | `false` | Keep the result panel open to show an empty state when nothing matches. |
| `readonly` | `boolean` | `false` | Shows the value without allowing edits or opening suggestions. |
| `disabled` | `boolean` | `false` | Disables the control and excludes it from form submission. |
| `required` | `boolean` | `false` | Marks the control required for native form validation. |
| `open` | `boolean` | `false` | Whether the suggestion panel is open. May also be controlled programmatically. |
| `multiple` | `boolean` | `false` | Keeps every choice instead of one: the picks are `selectedItems`, shown as chips, and the form value is one entry per pick. The input only holds the query, which a choice clears unless `selectionBehavior` is `preserve`, so a two-way binding of `value` (`v-model`, an Angular form control) sees the query: read `selectedItems` on `change`. |
| `selected-items` | `unknown[]` | `[]` | The picks of a `multiple` autocomplete. An array in the property, JSON in the attribute; a form reset restores the initial picks. |
| `creatable` | `boolean` | `false` | Adds a "Create “query”" row when no suggestion's label equals the query; choosing it fires `create-request`. |
| `recent-items` | `unknown[]` | `[]` | Items offered under a "Recent" heading while the input is focused and the query is shorter than `minQueryLength`. An array in the property, JSON in the attribute. The app keeps the list (for example from `suggestion-select`); the component stores nothing. |

### Slots

| Slot | Description |
| --- | --- |
| `prefix-icon` | Icon or adornment shown before the text input. |
| `suffix-icon` | Icon or adornment shown after the clear button. |
| `clear-icon` | Replaces the default cross in the clear button. |
| `header` | Content above the suggestion list, such as filter chips or a result summary. |
| `footer` | Content below the suggestion list, such as an “all results” action. |
| `loading` | Replaces the loading message inside the list. |
| `empty` | Replaces the empty-result message inside the list. |
| `error` | Replaces the remote-source error message inside the list. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `input` | `InputEvent` | Re-dispatched from the inner input on every edit; also fired after a suggestion replaces the value. |
| `change` | `Event` | Fired after the typed value is committed or a suggestion replaces it. |
| `suggestion-select` | `CustomEvent<AutocompleteSelectEventDetail>` | Fired after a row is chosen. The detail contains the selected key (the label when there is no `itemKey`), original item and visible index. |
| `create-request` | `CustomEvent<AutocompleteCreateRequestEventDetail>` | The "create" row of a `creatable` autocomplete was chosen. Create the record, then call `pick(record)`. |
| `item-remove` | `CustomEvent<AutocompleteItemRemoveEventDetail>` | A pick of a `multiple` autocomplete was removed with its chip or Backspace; `inp
```
### 2026-12-15T16:33:13Z get_component {"tag":"c2-number-input"}
```
# Number Input (c2-number-input)
Form-associated numeric input with native validation, step controls, adornments and helper states.

`c2-number-input` keeps native number parsing, constraints and Arrow Up/Down behavior, then replaces browser-specific spinners with consistent step controls. Use `min`, `max` and `step` for the range, add currency or units through the `prefix` and `suffix` slots, or set `hide-steppers` for a plain numeric field. For a quantity whose unit the user picks and converts (each, dozen, case; kg and lb), use `c2-unit-input`, which has an entry of its own (`@c2n/components/number-input/unit-input`).

Use it to:
- Enter a number with plus and minus step buttons.
- Restrict a field to numbers within a minimum and maximum.
- Show a unit or symbol next to a numeric value.
- Validate numeric input natively inside a form.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Inputs · Docs: https://code2nguyen.github.io/web-components/components/number-input
- Register: `import '@c2n/components/number-input'` · Class: `import { NumberInput } from '@c2n/components/number-input'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` | `''` | Current numeric text, or an empty string. Use `valueAsNumber` for a parsed value. |
| `min` | `number \| undefined` | — | Minimum valid value. |
| `max` | `number \| undefined` | — | Maximum valid value. |
| `step` | `string` | `'1'` | Increment used by Arrow keys and the step controls, or `any` to disable step controls. |
| `name` | `string` | `''` | Form field name. |
| `autocomplete` | `string` | `''` | Browser autocomplete hint. |
| `placeholder` | `string` | `''` | Text shown while the field is empty. |
| `required` | `boolean` | `false` | Requires a number before the form can be submitted. |
| `readonly` | `boolean` | `false` | Prevents editing while keeping the value in form submission. |
| `disabled` | `boolean` | `false` | Prevents interaction and excludes the value from form submission. |
| `hide-steppers` | `boolean` | `false` | Hides the decrement and increment controls. |
| `error` | `boolean` | `false` | Applies the visual error state and sets `aria-invalid`. |
| `help` | `string` | `''` | Helper text shown below the field. |
| `error-text` | `string` | `''` | Message shown below the field while `error` is set. |
| `aria-label` | `string \| null` | `null` | Accessible name forwarded to the native number input. |

### Slots

| Slot | Description |
| --- | --- |
| `prefix` | Currency symbol or other adornment before the value. |
| `suffix` | Unit or other adornment after the value. |
| `decrement-icon` | Replaces the minus icon in the decrement control. |
| `increment-icon` | Replaces the plus icon in the increment control. |
| `supporting-text` | Rich helper content below the field. `help` and `error-text` are plain-text shortcuts. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `input` | `InputEvent` | Re-dispatched when typing or stepping changes the value. |
| `change` | `Event` | Re-dispatched when a typed value is committed or a step control changes the value. |

### Properties (set from script)

No attribute: assign them on the element (`el.renderCell = …`), or bind them as properties in a framework.

| Property | Type | Description |
| --- | --- | --- |
| `valueAsNumber` (read-only) | `number` | Parsed value, or `NaN` when empty. |

### Methods

| Method | Signature | Description |
| --- | --- | --- |
| `select()` | `()` | Selects the numeric text. |
| `stepUp()` | `(amount)` | Increases the value by `step` a given number of times. |
| `stepDown()` | `(amount)` | Decreases the value by `step` a given number of times. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### root
- `--c2-number-input--min-height` = `36px` (pixel)
- `--c2-number-input--border` = `1px solid #bcbcc6` (border) → `--c2-theme--border`
- `--c2-number-input--border-radius` = `6px` (border-radius) → `--c2-theme--radius-md`
- `--c2-number-input--color` = `#18181b` (color) → `--c2-theme--color-on-surface`
- `--c2-number-input--background` = `#ffffff` (color) → `--c2-theme--color-surface`
- `--c2-number-input--font-size` = `14px` (font-size) → `--c2-theme--font-size-md`
- `--c2-number-input--font-family` = `inherit` (font-family)
- `--c2-number-input--line-height` = `20px` (pixel)
*hover*
- `--c2-number-input__hover--border` = `1px solid #a1a1aa` (border) → `--c2-theme--color-outline-strong`
*focus*
- `--c2-number-input__focus--border` = `1px solid #0265dc` (border) → `--c2-theme--color-primary`
- `--c2-number-input__focus--outline` = `none` (outline)
- `--c2-number-input__focus--outline-offset` = `0px` (pixel)
*error*
- `--c2-number-input__error--border` = `1px solid #dc2626` (border) → `--c2-theme--color-error`
*error/focus*
- `--c2-number-input__error__focus--outline` = `none` (outline)
*read-only*
- `--c2-number-input__read-only--background` = `#fafafa` (color) → `--c2-theme--color-surface-container-low`
*disabled*
- `--c2-number-input__disabled--opacity` = `0.38` (opacity) → `--c2-theme--disabled-opacity`
#### value
- `--c2-number-input__value--padding` = `6px 10px 6px 12px` (padding)
- `--c2-number-input__value--gap` = `8px` (pixel)
#### placeholder
- `--c2-number-input__placeholder--color` = `#71717a` (color) → `--c2-theme--color-on-surface-variant`
#### stepper
- `--c2-number-input__stepper--width` = `28px` (pixel)
- `--c2-number-input__stepper--border-left` = `1px solid #e4e4e7` (border) → `--c2-theme--color-outline-variant`
- `--c2-number-input__stepper--color` = `#71717a` (color) → `--c2-theme--color-on-surface-variant`
*hover*
- `--c2-number-input__stepper__hover--color` = `#18181b` (color) → `--c2-theme--color-on-sur
```
### 2026-12-15T16:33:13Z get_component {"tag":"c2-search-field"}
```
# Search Field (c2-search-field)
A search box with a debounced search event, a clear button, a keyboard shortcut hint and recent searches.

`c2-search-field` is the query box of GitHub, Linear and Carbon. Typing fires a `search` event once the user pauses (`debounce`, 300 ms by default), **Enter** fires it at once, and the clear button or **Escape** empties the field and fires it with an empty query. In a find bar, where Escape should close the bar and keep the query, set `escape="none"`: the field then leaves the key to its container. `detail.value` is the query and `detail.trigger` says what started it: `input`, `submit`, `recent` or `clear`. The `search` event does not bubble, so listen on the element. `input` and `change` are re-dispatched from the inner input like any text field, and the element is form-associated: `name` submits the query with its form.

Use it to:
- Let users type a query and search after they pause typing.
- Provide a search input with a clear button and shortcut hint.
- Show recent searches when the search box is focused.
- Filter a list as the user types a search term.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Inputs · Docs: https://code2nguyen.github.io/web-components/components/search-field
- Register: `import '@c2n/components/search-field'` · Class: `import { SearchField } from '@c2n/components/search-field'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` | `''` | The query. Setting the attribute after the user has typed no longer updates it, like a native input. |
| `placeholder` | `string` | `''` | Text shown while the field is empty. |
| `aria-label` | `string \| null` | `null` | Accessible name of the field. Defaults to the placeholder, then to "Search". |
| `name` | `string` | `''` | Form field name: the query is submitted with the form under this name. |
| `disabled` | `boolean` | `false` | Disables the field, its shortcut and the recent searches. |
| `loading` | `boolean` | `false` | Shows a spinner in place of the search icon while results are being fetched. |
| `debounce` | `number` | `300` | Milliseconds of typing pause before `search` fires. `0` fires on every keystroke. |
| `shortcut` | `string` | `''` | Keyboard shortcut that focuses the field from anywhere on the page, e.g. `mod+k` or `/` (alternatives separated by commas). Shown as a hint while the field is empty and unfocused. |
| `recent` | `string[]` | `[]` | Recent searches, most recent first. As an attribute, separated by semicolons or a JSON array. |
| `history-key` | `string` | `''` | When set, the field records committed searches into `recent` itself and keeps them in `localStorage` under this key. |
| `recent-limit` | `number` | `5` | Most recent searches shown, and kept under `history-key`. |
| `escape` | `'clear' \| 'none'` | `'clear'` | What Escape does once the recent-searches panel is closed: `clear` empties the field, `none` keeps the query and lets the key bubble on to a container that closes on Escape, such as a find bar. The browser's own clearing of a search input is cancelled either way, so the container sees `defaultPrevented`. |
| `recent-label` | `string` | `''` | Heading of the recent-searches panel. Defaults to "Recent searches" in the nearest `lang` (English, or a language the app adds). |

### Slots

| Slot | Description |
| --- | --- |
| `search-icon` | Replaces the magnifier at the start of the field. |
| `clear-icon` | Replaces the cross of the clear button. |
| `suffix-icon` | Icon or control at the end of the field, after the clear button and the shortcut hint (a filter toggle, for instance). |
| `recent-icon` | Replaces the clock shown before each recent search. Drawn as a copy in each row (a page-level SVG symbol it uses comes along): style it with inline styles, attributes or inherited custom properties; page class rules, listeners and properties set on the slotted element do not reach the copies. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `clear` | `Event` | Fired when the clear button or Escape emptied the field, before `input`, `change` and `search`. |
| `input` | `Event` | Re-dispatched from the inner input on every keystroke; also fired when the clear button or a recent search changes the value. |
| `change` | `Event` | Re-dispatched from the inner input when the value is committed; also fired when the clear button or a recent search changes the value. |
| `recent-change` | `CustomEvent<SearchFieldRecentChangeDetail>` | Fired when the field changed `recent` itself: a search recorded under `history-key`, or the Clear button. Does not bubble. |
| `search` | `CustomEvent<SearchFieldSearchDetail>` | The query to run: after the debounce while typing, at once on Enter, on a recent search, and with an empty value when cleared. Does not bubble; listen on the element. |

### Methods

| Method | Signature | Description |
| --- | --- | --- |
| `select()` | `()` | Selects the whole query. |
| `clear()` | `()` | Empties the field as the clear button does: fires `clear`, `input`, `change` and `search`. |
| `clearRecent()` | `()` | Empties the recent searches (and the stored history under `history-key`), firing `recent-change`. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `search-icon` | The wrapper of the `search-icon` slot at the start of the field. Hide it with `::part(search-icon) { display: none }`. |
| `spinner` | The spinner that takes the search icon's place while `loading`. Hide it with `::part(spinner) { display: none }`. |
| `clear-button` | The clear button, shown while the field has a value. Hide it with `::part(clear-button) { display: none }`; Escape still clears. |
| `recent-icon` | The icon before each recent search (the clock, or the copy
```
### 2026-12-15T16:33:13Z get_component {"tag":"c2-chip"}
```
# Chip (c2-chip)
A compact pill for a filter, a choice or an entered value: selectable as a toggle, removable with a button or the keyboard.

`c2-chip` is the chip of Material, Mantine and antd: a small pill for a filter ("Status: Active"), a choice among a few options, or a value someone entered. On its own it is a read-only label. `selectable` makes it a toggle button: a click, **Enter** or **Space** flips `selected`, fires `change` and shows a check mark (the `selected-icon` slot replaces it, `--c2-chip__selected-icon--display: none` hides it). `removable` adds a remove button named "Remove" plus the chip's text (`remove-label` changes the first word); it fires `remove`, and so do **Backspace** and **Delete** on a focused selectable chip. `detail.value` is the chip's `value`, or its text when no value is set.

Use it to:
- Show active filters as small removable pills.
- Let users toggle a few options on and off as compact pills.
- Display entered values like email recipients that can be removed.
- Label items with small categories the user can select.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Inputs · Docs: https://code2nguyen.github.io/web-components/components/chip
- Register: `import '@c2n/components/chip'` · Class: `import { Chip } from '@c2n/components/chip'`

## c2-chip

Compact pill for a filter, a choice or an entered value: the chip of Material, Mantine and antd. A plain chip is a
read-only label. `selectable` turns it into a toggle button (`aria-pressed`) that flips `selected` on click, Enter
or Space and fires `change`, with a check mark while selected. `removable` adds a remove button that fires
`remove`; Backspace or Delete on a selectable chip does the same. The chip never removes itself: the application
drops it from its own list in the `remove` handler, so framework-rendered lists stay in sync. `c2-badge` stays the
non-interactive status label; use a chip when people pick or dismiss it.

A chip can also read as a sentence made of `c2-chip-part` children (`Status | is any of | Active`), each of which can
be its own button: that is the filter chip of Linear and Airtable. Left and Right arrows then move between the
interactive parts and the remove button, and Backspace or Delete on a part fires `remove`. Importing the chip
registers `c2-chip-part` too. A chip with parts is never a toggle, even with `selectable`.

```html
<c2-chip removable>
  <c2-chip-part name="field">Status</c2-chip-part>
  <c2-chip-part name="operator" interactive>is any of</c2-chip-part>
  <c2-chip-part name="value" interactive>Active, Paused</c2-chip-part>
</c2-chip>
```

### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `selectable` | `boolean` | `false` | Makes the chip a toggle button that flips `selected` and fires `change`. |
| `selected` | `boolean` | `false` | Selected state of a selectable chip. Ignored by a plain chip. |
| `removable` | `boolean` | `false` | Adds a remove button. Its click, or Backspace/Delete on a selectable chip, fires `remove`. |
| `disabled` | `boolean` | `false` | Disables toggling and removal, and dims the chip. |
| `value` | `string` | `''` | Stable identity of the chip, handed back in the `remove` event. Defaults to the chip's text. |
| `remove-label` | `string` | `''` | Accessible name of the remove button, followed by the chip's text: `Remove Design`. Defaults to "Remove" in the nearest `lang` (English, or a language the app adds). |

### Slots

| Slot | Description |
| --- | --- |
| `(default)` | Chip label, or two or more `c2-chip-part` segments. |
| `prefix` | Icon or avatar shown before the label. |
| `selected-icon` | Mark shown before the label while a selectable chip is selected. Defaults to a check mark. |
| `remove-icon` | Icon of the remove button. Defaults to a cross. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `remove` | `CustomEvent` | The remove button, Backspace or Delete was used. `detail.value` is the chip's `value` (or its text). Remove the chip in the handler. |
| `change` | `Event` | A selectable chip was toggled by the user. Read `selected` on the target. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `chip` | The visible pill around the label and the remove button. |
| `action` | The toggle `<button>` of a selectable chip, or the label wrapper of a plain one. It contains the default slot (the label) along with the prefix and the selected mark. |
| `remove-button` | The remove `<button>`. It wraps the remove-icon slot, whose cross fallback is replaced by any assigned icon. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### container
- `--c2-chip__container--height` = `28px` (pixel)
- `--c2-chip__container--padding-left` = `10px` (padding)
- `--c2-chip__container--padding-right` = `10px` (padding)
- `--c2-chip__container--gap` = `6px` (pixel) — Space between the icon, the label and the remove button.
- `--c2-chip__container--border-radius` = `999px` (border-radius) → `--c2-theme--radius-full`
- `--c2-chip__container--border` = `1px solid #bcbcc6` (border) → `--c2-theme--border`
- `--c2-chip__container--background-color` = `#ffffff` (color) → `--c2-theme--color-surface`
- `--c2-chip__container--color` = `#18181b` (color) → `--c2-theme--color-on-surface`
- `--c2-chip__container--font-family` = `inherit` (font-family)
- `--c2-chip__container--font-size` = `14px` (pixel) → `--c2-theme--font-size-md`
- `--c2-chip__container--font-weight` = `500` (font-weight) → `--c2-theme--font-weight-medium`
*hover*
- `--c2-chip__container__hover--border` = `1px solid #a1a1aa` (border) → `--c2-theme--color-outline-strong` — Hover border of a selectable chip.
- `-
```
### 2026-12-15T16:33:14Z get_component {"tag":"c2-split-panel"}
```
# Split Panel (c2-split-panel)
Two panels separated by a divider the user drags, or moves with the keyboard, to resize them.

`c2-split-panel` puts two panels side by side — an editor beside its preview, a list beside the record it opens, a sidebar the reader can widen — with a divider between them. The divider and its grip stay hidden until the pointer reaches them — or while dragged or keyboard-focused, when the line takes the accent colour instead of drawing a focus ring — and are always shown on touch screens; `--c2-split-panel__divider--opacity: 1` keeps them visible. Drag the divider with a mouse, touch or pen, or focus it and use the Arrow keys (1%, Shift for 10%), Home/End and Enter, which collapses the start panel and restores it. `position` is the start panel's share in percent, bounded by `min` and `max`; `orientation="vertical"` stacks the panels; `snap` lists positions a drag sticks to; and `primary` names the panel that keeps its pixel size when the host is resized. Content goes in the `start` and `end` slots, the `reposition` event reports every move, and a second split panel in a slot makes a three-way layout.

Use it to:
- Let users resize two panels by dragging the divider between them.
- Show a list beside a detail view with an adjustable width.
- Split an editor and preview side by side with keyboard resizing.
- Create a resizable horizontal or vertical two-pane layout.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Layout · Docs: https://code2nguyen.github.io/web-components/components/split-panel
- Register: `import '@c2n/components/split-panel'` · Class: `import { SplitPanel } from '@c2n/components/split-panel'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `position` | `number` | `50` | Size of the start panel in percent of the space the two panels share, clamped to `min`/`max`. |
| `min` | `number` | `0` | Smallest `position`, in percent. |
| `max` | `number` | `100` | Largest `position`, in percent. |
| `orientation` | `SplitPanelOrientation` | `'horizontal'` | `horizontal` puts the panels side by side; `vertical` stacks them. |
| `primary` | `SplitPanelPrimary \| undefined` | `undefined` | Panel that keeps its pixel size when the host is resized. Without it both panels scale with the host. |
| `snap` | `string` | `''` | Space-separated positions in percent (`"25 50 75"`) the divider snaps to while dragging within `snap-threshold`. |
| `snap-threshold` | `number` | `12` | Distance in pixels within which a drag snaps to a `snap` position. |
| `disabled` | `boolean` | `false` | Locks the divider: no dragging, no keyboard, not focusable. |
| `label` | `string` | `''` | Accessible name of the divider. Defaults to "Resize panels" in the nearest `lang` (English, or a language the app adds). |

### Slots

| Slot | Description |
| --- | --- |
| `start` | Content of the first panel (left, or top when vertical; right in a right-to-left context). |
| `end` | Content of the second panel. |
| `handle` | Replaces the default grip drawn in the middle of the divider. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `reposition` | `CustomEvent<{ position: number }>` | Fired when the user moves the divider (drag, keyboard). Not fired for `position` changes made by script or by `primary` on resize. Does not bubble. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `start` | Panel wrapping the `start` slot; sized by `position` and scrolls its assigned content. |
| `end` | Panel wrapping the `end` slot; takes the remaining space and scrolls its assigned content. |
| `divider` | The draggable separator between the panels. |
| `handle` | Grip box in the middle of the divider, wrapping the `handle` slot; shows the default dot grip as fallback until content is assigned. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### divider
- `--c2-split-panel__divider--size` = `1px` (pixel) — Thickness of the visible divider line; it takes that much room between the panels.
- `--c2-split-panel__divider--hit-area` = `12px` (pixel) — Thickness of the invisible grab area centred on the divider.
- `--c2-split-panel__divider--opacity` = `0` (opacity) — Resting opacity of the divider line and its grip; hidden until hovered, dragged or keyboard-focused (always shown on devices without hover). Set `1` to keep it visible.
- `--c2-split-panel__divider--background` = `#e4e4e7` (color) → `--c2-theme--color-outline-variant`
*hover*
- `--c2-split-panel__divider__hover--opacity` = `1` (opacity) — Opacity while hovered, dragged or keyboard-focused.
- `--c2-split-panel__divider__hover--background` = `#a1a1aa` (color) → `--c2-theme--color-outline-strong`
*active*
- `--c2-split-panel__divider__active--background` = `rgb(2, 101, 220)` (color) → `--c2-theme--color-primary` — While dragging.
*focus*
- `--c2-split-panel__divider__focus--background` = `rgb(2, 101, 220)` (color) → `--c2-theme--color-primary` — While keyboard-focused; the divider draws no outline.
*disabled*
- `--c2-split-panel__divider__disabled--opacity` = `0.38` (opacity) → `--c2-theme--disabled-opacity` — Multiplied by `--c2-split-panel__divider--opacity`, so a hidden divider stays hidden when disabled.
#### handle
- `--c2-split-panel__handle--display` = `flex` (display) — `none` hides the grip, leaving a bare line.
- `--c2-split-panel__handle--width` = `12px` (pixel) — Across the divider.
- `--c2-split-panel__handle--height` = `24px` (pixel) — Along the divider.
- `--c2-split-panel__handle--background` = `#ffffff` (background) → `--c2-theme--color-surface`
- `--c2-split-panel__handle--border` = `1px solid #e4e4e7` (border) → `--c2-the
```
### 2026-12-15T16:33:14Z get_component {"tag":"c2-bottom-nav"}
```
# Bottom Nav (c2-bottom-nav)
The mobile tab bar: three to five destinations along the bottom of the screen, each an icon over a short label with a count or dot badge.

`c2-bottom-nav` is the tab bar of a mobile app: three to five `c2-bottom-nav-item` destinations, each an icon (`icon` slot) over a short label, with an optional `count` or `dot` badge. It is a navigation landmark of plain links (items with an `href`) or buttons, named "Main" unless you give the host an `aria-label`. The current item is announced with `aria-current="page"` and marked by more than colour: an indicator behind the icon, and the `current-icon` slot when you give a filled variant. A badge is read as part of the item's name ("Payments, 3 new").

Use it to:
- Switch between three to five main sections of a mobile app.
- Put primary navigation at the bottom of the screen for thumbs.
- Show a badge count on a navigation destination like inbox.
- Give a phone layout icon-and-label navigation along the bottom.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Navigation · Docs: https://code2nguyen.github.io/web-components/components/bottom-nav
- Register: `import '@c2n/components/bottom-nav'` · Class: `import { BottomNav } from '@c2n/components/bottom-nav'`
- Children: put `c2-bottom-nav-item` inside it (see the Composition section and get_examples).

## c2-bottom-nav

The mobile tab bar: three to five `c2-bottom-nav-item` destinations along the bottom of the screen, each an icon
over a short label with an optional count or dot badge. It is a navigation landmark (named "Main" unless the host
has an `aria-label`) of plain links or buttons, the current one announced with `aria-current="page"`; not a tab
list, so every item is a normal tab stop.

Set `value` to the value of the item being shown, or mark that item `current`. Activating another item fires a
cancelable `item-select` (cancelling it also stops the link, for an unsaved-changes guard), then updates `value`
and fires `change`. Activating the current item again fires `reselect`, the place to scroll back to the top.

The host is `position: sticky` to the bottom by default, so as the last element of the page it stays on screen
without covering the end of the content, and the bar is padded by `env(safe-area-inset-bottom)` for the home
indicator. With `hide-on-scroll` it slides away while the page scrolls down and returns on scroll up, at the top
or when focus moves into it. Every look (Material indicator, translucent glass, floating dock, top line) is a set
of CSS variables.

### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` | `''` | Value of the current item. Left empty, the item marked `current` when the bar first renders provides it, and so does an item that gets the `current` attribute later. Set it to `''` for a page that is none of the items. |
| `label-visibility` | `BottomNavLabelVisibility` | `'labeled'` | Which labels show: all (`labeled`), all up to three items and the current one from four (`auto`), the current one (`selected`) or none (`unlabeled`). |
| `hide-on-scroll` | `boolean` | `false` | Slides the bar away while the page scrolls down and brings it back on scroll up, at the top or on focus. |
| `scroll-target` | `string` | `''` | Id of the element whose scrolling `hide-on-scroll` follows, looked up in the bar's document or shadow root when the attribute is set or the bar connects, so that element must exist by then. Empty: the window. |

### Slots

| Slot | Description |
| --- | --- |
| `default` | The `c2-bottom-nav-item` elements, three to five of them. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `item-select` | `CustomEvent<BottomNavItemSelectEventDetail>` | An item other than the current one was activated. Cancelable: cancelling keeps `value` and stops a link from navigating. |
| `change` | `Event` | `value` changed because an item was activated. |
| `reselect` | `CustomEvent<BottomNavReselectEventDetail>` | The current item was activated again. |

### Properties (set from script)

No attribute: assign them on the element (`el.renderCell = …`), or bind them as properties in a framework.

| Property | Type | Description |
| --- | --- | --- |
| `scrolledAway` (read-only) | `boolean` | Whether `hide-on-scroll` has currently moved the bar out of view. Also exposed as `:state(scrolled-away)`. |
| `items` (read-only) | `BottomNavItem[]` | The bar's `c2-bottom-nav-item` elements, in order. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `bar` | The visible bar: background, border, radius, safe-area padding. It slides away with `hide-on-scroll`. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### root
- `--c2-bottom-nav--position` = `sticky` (position) — `fixed` pins it to the viewport wherever it sits in the page.
- `--c2-bottom-nav--z-index` = `10` (number)
- `--c2-bottom-nav--background` = `#ffffff` (background) → `--c2-theme--color-surface` — A translucent colour with `backdrop-filter` gives the glass look.
- `--c2-bottom-nav--border-top` = `1px solid #e4e4e7` (border) → `--c2-theme--color-outline-variant`
- `--c2-bottom-nav--border-radius` = `0px` (border-radius)
- `--c2-bottom-nav--box-shadow` = `none` (box-shadow)
- `--c2-bottom-nav--backdrop-filter` = `none` (backdrop-filter) — Such as `blur(18px) saturate(1.6)` over a translucent background.
- `--c2-bottom-nav--margin` = `0px` (margin) — Lifts the bar off the screen edges for a floating dock.
- `--c2-bottom-nav--max-width` = `none` (pixel)
- `--c2-bottom-nav--min-height` = `64px` (pixel)
- `--c2-bottom-nav--padding-top` = `0px` (padding)
- `--c2-bottom-nav--padding-right` = `0px` (padd
```
### 2026-12-15T16:33:14Z get_component {"tag":"c2-page-header"}
```
# Page Header (c2-page-header)
The top of a page: breadcrumb or parent link, your heading with status badges, description, metadata, page actions that fold into a menu, tabs and a toolbar.

`c2-page-header` is the top of a page. Write your heading in the default slot (usually an `<h1>`: the header styles it and never chooses its level), then fill what the page needs: `breadcrumb` (a `c2-breadcrumb`), a `leading` visual, `title-suffix` badges, a `description`, `meta` facts, page `actions`, `navigation` tabs and a `toolbar` for search and filters.

Use it to:
- Show the page title with breadcrumb, status and description.
- Place primary page actions beside the heading that fold into a menu.
- Add tabs and a toolbar under the title of a detail page.
- Display metadata like owner and date under a record's title.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Layout · Docs: https://code2nguyen.github.io/web-components/components/page-header
- Register: `import '@c2n/components/page-header'` · Class: `import { PageHeader } from '@c2n/components/page-header'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `sticky` | `boolean` | `false` | Keep a condensed bar with the title and the primary action once the title has scrolled out of view. |
| `large-title` | `boolean` | `false` | Draw the title large. With `sticky`, it collapses into the condensed bar as it scrolls under it, the bar's title is centred, and the fade follows the scroll position where scroll-driven animations are supported. |
| `parent-href` | `string` | `''` | Overrides the target of the parent link derived from the breadcrumb. |
| `parent-label` | `string` | `''` | Overrides the text of the parent link derived from the breadcrumb. |
| `more-actions-label` | `string` | `''` | Accessible name of the "More actions" button. Empty: "More actions" in the page language. |

### Slots

| Slot | Description |
| --- | --- |
| `breadcrumb` | Where the page sits: usually a `c2-breadcrumb`. Hidden below 600px. |
| `parent` | A link to the parent page, shown below 600px instead of the breadcrumb. Without it, the link is derived from the breadcrumb. |
| `leading` | A visual before the title: an icon, an avatar, a logo. Hidden below 600px. |
| `(default)` | The page title: your heading element, usually an `<h1>`. |
| `title-suffix` | Status after the title, such as `c2-badge`s. |
| `description` | A sentence under the title. |
| `meta` | Facts about the page: a `c2-description-list`, dates, owners. |
| `actions` | Page actions and tools, such as a `c2-search-field`. Mark the main one `primary`; set `overflow-priority` on the others to choose which fold first. |
| `navigation` | Tabs below the title, usually links with `aria-current="page"` on the current one. |
| `toolbar` | A row of search and filters at the bottom of the header. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `condensed-change` | `CustomEvent<CondensedChangeEventDetail>` | A sticky page header's title scrolled out of view or back in. Does not bubble. |
| `overflow-change` | `CustomEvent<OverflowChangeEventDetail>` | The set of actions folded into "More actions" changed. Does not bubble. |

### Properties (set from script)

No attribute: assign them on the element (`el.renderCell = …`), or bind them as properties in a framework.

| Property | Type | Description |
| --- | --- | --- |
| `condensed` (read-only) | `boolean` | Whether the condensed bar is showing. |
| `foldedActions` (read-only) | `Element[]` | The actions currently folded into "More actions". |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `base` | The `<header>` element containing every region. |
| `context` | Container wrapping the `breadcrumb` slot; hidden below 600px. |
| `parent` | Container wrapping the `parent` slot, whose fallback is the link derived from the breadcrumb; shown below 600px. |
| `parent-link` | The link to the parent page derived from the breadcrumb, shown below 600px. |
| `parent-icon` | The back chevron of the derived parent link. Hide it with `::part(parent-icon) { display: none }`. |
| `title-row` | The row containing the title area and the actions. |
| `leading` | Box wrapping the `leading` slot; it sizes the slotted visual. |
| `actions` | Container wrapping the `actions` slot, the More actions button and the primary action. |
| `more-actions` | The "More actions" button. |
| `navigation` | Container wrapping the `navigation` slot. |
| `toolbar` | Container wrapping the `toolbar` slot. |
| `condensed` | The condensed bar of a sticky page header. |
| `condensed-parent-link` | The back link of the condensed bar, which holds only the chevron. Hide it with `::part(condensed-parent-link) { display: none }`: the condensed bar then has no way back to the parent page. |
| `condensed-parent-icon` | The back chevron inside the condensed bar's back link. It is the link's only content: hide `condensed-parent-link` instead, or the link stays as an empty box. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### root
- `--c2-page-header--padding-top` = `20px` (padding)
- `--c2-page-header--padding-right` = `24px` (padding)
- `--c2-page-header--padding-bottom` = `16px` (padding)
- `--c2-page-header--padding-left` = `24px` (padding)
- `--c2-page-header--gap` = `12px` (pixel) — Space between the rows.
- `--c2-page-header--background-color` = `transparent` (color)
- `--c2-page-header--color` (color)
- `--c2-page-header--border-bottom` = `none` (border)
- `--c2-page-header--sticky-top` = `var(--c2-app-shell--sticky-offset, 0px)` (pixel) — Where a sticky page header's condensed bar stays. Inside a `c2-app-shell` it follows the
```
### 2026-12-15T16:33:15Z get_component {"tag":"c2-breadcrumb"}
```
# Breadcrumb (c2-breadcrumb)
Navigation trail of link buttons with separators, a current page and optional collapsing.

`c2-breadcrumb` shows where the user is in a hierarchy. Every child is one item: use `c2-link-button` with an `href` for the ancestors and either a link button or a plain element for the current page. The last item is marked as the current page automatically (`aria-current="page"`) and styled as text, and a separator is drawn between items, a chevron by default or the content of the `separator` slot. The trail always stays on one row: when it does not fit, items collapse behind an ellipsis in priority order (the current page always, then the first item, then the items closest to the current page), and `max-items` caps the visible count even when there is room. Clicking the ellipsis reveals every item. The whole trail sits in a `nav` landmark labelled "Breadcrumb" (override with `aria-label`).

Use it to:
- Show where the current page sits in the site hierarchy.
- Let users jump back to a parent folder or section.
- Collapse a long navigation path behind an ellipsis that expands it.
- Display the folder path above a file or page title.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Navigation · Docs: https://code2nguyen.github.io/web-components/components/breadcrumb
- Register: `import '@c2n/components/breadcrumb'` · Class: `import { Breadcrumb } from '@c2n/components/breadcrumb'`
- Children: put `c2-link-button` inside it (see the Composition section and get_examples).


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `max-items` | `number` | `0` | Upper bound on visible items (the first, then the last ones behind an ellipsis). `0` lets the width decide alone. |
| `aria-label` | `string` | — | Accessible name of the navigation landmark. Unset, it is the `label` message ("Breadcrumb"). |

### Slots

| Slot | Description |
| --- | --- |
| `(default)` | The items, in order. Use `c2-link-button` for links; any element works for the current page. |
| `separator` | Custom separator, cloned between every pair of items (text such as `/`, or an icon). |

### Properties (set from script)

No attribute: assign them on the element (`el.renderCell = …`), or bind them as properties in a framework.

| Property | Type | Description |
| --- | --- | --- |
| `items` (read-only) | `HTMLElement[]` | The item elements, in order (everything except the separator content). |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `separator` | Component-owned region containing the `separator` slot or its fallback between breadcrumb items. |
| `item` | A list item containing one breadcrumb and its following separator. |
| `ellipsis` | The control that reveals breadcrumb items hidden by overflow or `max-items`. |
| `list` | The ordered list containing the complete breadcrumb trail. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### root
- `--c2-breadcrumb--gap` = `4px` (pixel) — Space between an item and its separator.
#### separator
- `--c2-breadcrumb__separator--size` = `14px` (pixel) — Icon size and font size of the separator.
- `--c2-breadcrumb__separator--color` = `#a1a1aa` (color) → `--c2-theme--color-on-surface-variant`
#### item
- `--c2-breadcrumb__item--color` = `#71717a` (color) → `--c2-theme--color-on-surface-variant`
- `--c2-breadcrumb__item--font-size` = `14px` (font-size) → `--c2-theme--font-size-md`
- `--c2-breadcrumb__item--font-weight` = `500` (font-weight) → `--c2-theme--font-weight-medium`
- `--c2-breadcrumb__item--padding-top` = `2px` (padding)
- `--c2-breadcrumb__item--padding-right` = `4px` (padding)
- `--c2-breadcrumb__item--padding-bottom` = `2px` (padding)
- `--c2-breadcrumb__item--padding-left` = `4px` (padding)
- `--c2-breadcrumb__item--border-radius` = `4px` (border-radius) → `--c2-theme--radius-sm`
- `--c2-breadcrumb__item--background-color` (color)
*hover*
- `--c2-breadcrumb__item__hover--color` = `#18181b` (color) → `--c2-theme--color-on-surface`
- `--c2-breadcrumb__item__hover--background-color` (color)
- `--c2-breadcrumb__item__hover--text-decoration` = `none` (text-decoration)
#### item/current
- `--c2-breadcrumb__item__current--color` = `#18181b` (color) → `--c2-theme--color-on-surface`
- `--c2-breadcrumb__item__current--font-weight` = `500` (font-weight) → `--c2-theme--font-weight-medium`
- `--c2-breadcrumb__item__current--background-color` (color)

## Composition

- Renders internally: `c2-link-button` (their variables can be set on this element)
- Expects slotted: `c2-link-button`

## Presets

- **Quiet** — Adjusts color and font weight. (3 variables)
- **Pills** — Adjusts gap, padding top, padding right, and padding bottom. (9 variables)
- **Large** — Adjusts font size, size, and gap. (3 variables)

Use `get_presets` for the values, `generate_variant` with `preset` to turn one into code.

Examples: `get_examples` with `tag: "c2-breadcrumb"` (17 available, including gallery variants).

```
### 2026-12-15T16:33:15Z get_component {"tag":"c2-header"}
```
# Header (c2-header)
Arranges brand, navigation, actions and a mobile trigger in a reusable site shell.

`c2-header` owns site-shell layout without owning navigation state. Put a `c2-navigation-menu` in the default slot, use a real `c2-link-button` for navigation actions, and add as many end controls as needed to the `actions` slot. The action area handles spacing and alignment; `sticky` pins the shell and `blurred` adds its translucent backdrop treatment.

Use it to:
- Lay out the logo, main navigation and account actions across the top of a site.
- Provide a responsive page shell with a menu button on small screens.
- Keep the site's top bar pinned while the page scrolls.
- Reuse one consistent top-of-page layout across every page of an app.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Layout · Docs: https://code2nguyen.github.io/web-components/components/header
- Register: `import '@c2n/components/header'` · Class: `import { Header } from '@c2n/components/header'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `sticky` | `boolean` | `false` | Pins the header to the configured top offset. |
| `hide-on-scroll` | `boolean` | `false` | Slides a `sticky` header out of view while the reader scrolls down, and back in on the way up. |
| `blurred` | `boolean` | `false` | Uses a translucent background and backdrop filter. |
| `navigation-label` | `string` | `''` | Accessible name for the primary navigation landmark. Empty, it is the `navigation` message ("Primary"). |

### Slots

| Slot | Description |
| --- | --- |
| `brand` | Logo, product name or home link. |
| `(default)` | Primary navigation, such as a `c2-navigation-menu` of `c2-navigation-menu-item`s and `c2-navigation-menu-link`s. |
| `actions` | Account and application actions aligned to the end. |
| `mobile-trigger` | Responsive navigation trigger, placed after the actions. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `stuck-change` | `CustomEvent<{ stuck: boolean }>` | Fired when a `sticky` header becomes stuck to the top or leaves it. |
| `retract-change` | `CustomEvent<{ retracted: boolean }>` | Fired when `hide-on-scroll` slides the header out of view or back in. |

### Properties (set from script)

No attribute: assign them on the element (`el.renderCell = …`), or bind them as properties in a framework.

| Property | Type | Description |
| --- | --- | --- |
| `stuck` (read-only) | `boolean` | Whether a `sticky` header is currently pinned to the top with page content scrolling beneath it. |
| `retracted` (read-only) | `boolean` | Whether `hide-on-scroll` has currently slid the header out of view. |

### Methods

| Method | Signature | Description |
| --- | --- | --- |
| `reveal()` | `() => void` | Brings a retracted header back into view. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `header` | The outer page-header landmark. |
| `content` | Inner layout container wrapping and aligning the assigned default slot. |
| `brand` | Container for the `brand` slot. |
| `navigation` | Primary navigation landmark containing the default slot. |
| `actions` | Container for the trailing `actions` slot. |
| `mobile-trigger` | Container for the responsive `mobile-trigger` slot. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### root
- `--c2-header--min-height` = `64px` (pixel)
- `--c2-header--padding` = `8px 24px` (padding)
- `--c2-header--gap` = `24px` (pixel)
- `--c2-header--background` = `#ffffff` (color) → `--c2-theme--color-surface`
- `--c2-header--color` = `#18181b` (color) → `--c2-theme--color-on-surface`
- `--c2-header--border-bottom` = `1px solid #e4e4e7` (border) → `--c2-theme--color-outline-variant`
- `--c2-header--box-shadow` = `none` (box-shadow)
- `--c2-header--transition-duration` = `200ms` (time) → `--c2-theme--motion-scale` — Duration of the stuck and `hide-on-scroll` transitions.
- `--c2-header--sticky-top` = `0px` (pixel) — Distance from the top of the viewport at which a sticky header stays.
- `--c2-header--backdrop-filter` = `blur(16px)` (backdrop-filter)
#### stuck
- `--c2-header__stuck--box-shadow` = `none` (box-shadow) — Shadow of a `sticky` header while content scrolls beneath it; falls back to `--c2-header--box-shadow`.
#### blurred
- `--c2-header__blurred--background` = `rgba(255, 255, 255, 0.82)` (color) → `--c2-theme--color-surface`
#### content
- `--c2-header__content--max-width` = `none` (max-width) — Constrains the inner content while the header surface remains full-width.
#### brand
- `--c2-header__brand--gap` = `8px` (pixel)
#### actions
- `--c2-header__actions--gap` = `8px` (pixel)

Examples: `get_examples` with `tag: "c2-header"` (9 available, including gallery variants).

```
### 2026-12-15T16:33:15Z get_component {"tag":"c2-side-nav"}
```
# Side Nav (c2-side-nav)
Responsive navigation drawer beside the page: pushes the content on large screens, slides over it with a backdrop on small ones.

`c2-side-nav` is an app-shell layout: the drawer goes in the `side-nav-content` slot, the page in the default slot, and both stretch to the host's height. It has two display modes. In **side** mode the drawer is part of the layout: it collapses to `--c2-side-nav__close--width` (0 by default, or a rail) and pushes the content. In **over** mode it leaves the flow, slides over the content with a backdrop, locks page scrolling, behaves as a dialog for assistive technology and closes on Escape or a click outside. Phones (under 600px) always use over mode; `tablet-mode` (600 to 959px, `over` by default) and `desktop-mode` (960px and up, `side` by default) choose the mode for the larger breakpoints. When the viewport crosses a breakpoint the drawer closes or reopens by itself and remembers your choice; on phones the initial `opened` is ignored so the overlay never covers the page on load.

Use it to:
- Show app navigation in a sidebar that collapses on mobile.
- Slide navigation over the content on small screens.
- Keep a persistent navigation panel beside the main content on desktop.
- Open a hamburger-triggered navigation with a backdrop on phones.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Navigation · Docs: https://code2nguyen.github.io/web-components/components/side-nav
- Register: `import '@c2n/components/side-nav'` · Class: `import { SideNav } from '@c2n/components/side-nav'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `opened` | `boolean` | `false` | Whether the drawer is open. On phones (and on tablets unless `tablet-mode` is set explicitly) the initial value is ignored and the drawer starts closed. |
| `desktop-mode` | `DisplayMode` | `'side'` | How the drawer behaves at 960px and up: `side` pushes the content, `over` slides above it. |
| `tablet-mode` | `DisplayMode` | `'over'` | How the drawer behaves between 600px and 959px. |
| `responsive-tablet` | `boolean` | `false` | Also collapse the drawer on tablets in `side` mode when the viewport shrinks to that size. |
| `position` | `SideNavPosition` | `'start'` | Which edge the drawer is on: `start` (left in LTR) or `end`. |

### Slots

| Slot | Description |
| --- | --- |
| `side-nav-content` | The drawer content: a `c2-list` of `c2-list-item` links, a logo, anything. |
| `default` | The page content beside the drawer. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `opened-change` | `CustomEvent<OpenedChangeEventDetail>` | Fired when the user or a breakpoint change opens or closes the drawer (not when `opened` is set from code). `detail.opened` is the new state. |

### Properties (set from script)

No attribute: assign them on the element (`el.renderCell = …`), or bind them as properties in a framework.

| Property | Type | Description |
| --- | --- | --- |
| `mode` (read-only) | `DisplayMode` | The mode in effect for the current viewport: `over` on phones, otherwise `tablet-mode` / `desktop-mode`. |

### Methods

| Method | Signature | Description |
| --- | --- | --- |
| `toggle()` | `(opened)` | Opens or closes the drawer as a user action would (fires `opened-change`). |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### root
*open*
- `--c2-side-nav__open--width` = `240px` (pixel)
- `--c2-side-nav--transition-duration` = `250ms` (time) → `--c2-theme--motion-scale`
- `--c2-side-nav--background-color` = `#fafafa` (color) → `--c2-theme--color-surface-container-low`
- `--c2-side-nav--color` (color)
- `--c2-side-nav--border-top-left-radius` (border-radius)
- `--c2-side-nav--border-top-right-radius` (border-radius)
- `--c2-side-nav--border-bottom-left-radius` (border-radius)
- `--c2-side-nav--border-bottom-right-radius` (border-radius)
- `--c2-side-nav--padding-top` = `16px` (padding)
- `--c2-side-nav--padding-right` = `16px` (padding)
- `--c2-side-nav--padding-bottom` = `16px` (padding)
- `--c2-side-nav--padding-left` = `16px` (padding)
- `--c2-side-nav--border-top` (border)
- `--c2-side-nav--border-right` (border)
- `--c2-side-nav--border-bottom` (border)
- `--c2-side-nav--border-left` (border)
*over*
- `--c2-side-nav__over--position` = `fixed` (position) — `absolute` keeps the overlay inside a positioned parent.
- `--c2-side-nav__over--top` = `0px` (pixel)
- `--c2-side-nav__over--height` = `100dvh` (pixel)
- `--c2-side-nav__over--width` (pixel) — Defaults to the open width.
- `--c2-side-nav__over--background-color` (color) — Defaults to the drawer background.
- `--c2-side-nav__over--box-shadow` = `0 12px 40px rgba(0, 0, 0, 0.18)` (box-shadow) → `--c2-theme--shadow-lg`
- `--c2-side-nav__over--border-top-left-radius` (border-radius)
- `--c2-side-nav__over--border-top-right-radius` (border-radius)
- `--c2-side-nav__over--border-bottom-left-radius` (border-radius)
- `--c2-side-nav__over--border-bottom-right-radius` (border-radius)
- `--c2-side-nav__over--padding-top` (padding)
- `--c2-side-nav__over--padding-right` (padding)
- `--c2-side-nav__over--padding-bottom` (padding)
- `--c2-side-nav__over--padding-left` (padding)
#### close
- `--c2-side-nav__close--width` = `0px` (pixel) — Width of the collapsed drawer; a non-zero value gives a rail.
#### divider
- `--c2-side-nav__divider--width` = `1px` (pixel) — Line between the drawer and the content, on whichever side the drawer is.
- `--c2-side-nav__divider--color` = `#e4e4e7` (color) → `--c2-theme--color-outline-variant`
#### scrollbar
- `--c2-side-nav__scrollbar--color` = `rgba(0, 0, 0, 0.2)` (color)
#### backdrop
- `--c2-side-nav__backdrop--background-color` = `rgba(0, 0, 0, 0.32)` (color) → `--c2-theme--color-scrim`
- `--c2
```
### 2026-12-15T16:33:15Z get_component {"tag":"c2-action-bar"}
```
# Action Bar (c2-action-bar)
A floating bar for the current selection: the count, the bulk actions and a button that clears it; or, open, a floating toolbar.

`c2-action-bar` appears once the user selects something in a table, a list or a grid of cards, and offers what can be done to the whole selection: "3 selected", then Archive, Delete, Export. Place it after the collection, in the same scroll container: it sticks to the bottom of that container and floats over the content, taking no room in the layout. The app owns the selection. Set `count` from it (the bar shows while it is above zero) and empty the selection on `clear`, which the clear button and Escape fire. The count line is a live region, so the selection is announced as it changes.

Use it to:
- Offer bulk actions once the user selects several rows or cards.
- Show how many items are selected with a way to clear the selection.
- Float a bar of commands over the page for the current selection.
- Let users delete, move or export many selected records at once.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Layout · Docs: https://code2nguyen.github.io/web-components/components/action-bar
- Register: `import '@c2n/components/action-bar'` · Class: `import { ActionBar } from '@c2n/components/action-bar'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `count` | `number` | `0` | How many items are selected. The bar shows while it is above zero. |
| `open` | `boolean` | `false` | Shows the bar even when nothing is selected: a floating toolbar of the actions alone, with no count line, divider or clear button. While `count` is above zero it shows the selection layout as usual. |
| `hide-on-scroll` | `boolean` | `false` | Hides the bar while its scroll container or the page scrolls, and shows it again once the scroll ends. A bar that holds focus stays. |

### Slots

| Slot | Description |
| --- | --- |
| `default` | The actions: `c2-button`, `c2-icon-button`, a `c2-button-group`, a `c2-select`. |
| `label` | Replaces the "N selected" text, for example to name what is selected ("3 orders selected"). |
| `clear-icon` | Replaces the clear button's × icon. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `clear` | `Event` | The clear button was activated or Escape was pressed in the bar. Empty the selection in response; the bar does not change `count` itself. Does not bubble. |

### Methods

| Method | Signature | Description |
| --- | --- | --- |
| `clear()` | `() => void` | Fires `clear`, as the clear button and Escape do. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `divider` | The rule between the count and the actions. Hide it with `::part(divider) { display: none }`, which also takes its gap away (`--c2-action-bar__divider--border-left: none` leaves the gap of an empty item). |
| `clear-button` | The built-in clear button. Hide it with `::part(clear-button) { display: none }`; Escape still fires `clear` while the focus is in the bar; offer your own way to clear the selection for pointer users. The container's end padding is `--c2-action-bar__container--padding`. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### root
- `--c2-action-bar--position` = `sticky` (string) — `sticky` follows the bottom of the scroll container; `fixed` pins the bar to the viewport.
- `--c2-action-bar--inset-bottom` = `16px` (pixel) — Distance from the bottom edge.
- `--c2-action-bar--z-index` = `10` (number)
#### container
- `--c2-action-bar__container--background` = `#ffffff` (color) → `--c2-theme--color-surface`
- `--c2-action-bar__container--color` = `#18181b` (color) → `--c2-theme--color-on-surface`
- `--c2-action-bar__container--border` = `1px solid #e4e4e7` (border) → `--c2-theme--color-outline-variant`
- `--c2-action-bar__container--border-radius` = `8px` (border-radius) → `--c2-theme--radius-lg`
- `--c2-action-bar__container--box-shadow` = `0 8px 24px rgba(24, 24, 27, 0.08)` (box-shadow) → `--c2-theme--shadow-md`
- `--c2-action-bar__container--padding` = `6px 6px 6px 16px` (padding)
- `--c2-action-bar__container--gap` = `12px` (pixel) — Space between the count, the divider, the actions and the clear button.
- `--c2-action-bar__container--max-width` = `calc(100% - 32px)` (pixel) — Past this width the actions scroll sideways (or wrap, with `--c2-action-bar__actions--flex-wrap: wrap`).
- `--c2-action-bar__container--offset` = `8px` (pixel) — How far the bar slides as it shows and hides.
- `--c2-action-bar__container--transition-duration` = `150ms` (time) → `--c2-theme--motion-scale`
#### container/toolbar
- `--c2-action-bar__container__toolbar--padding` = `6px` (padding) — The padding of an `open` bar with nothing selected, which shows the actions alone.
#### label
- `--c2-action-bar__label--font-size` = `14px` (font-size) → `--c2-theme--font-size-md`
- `--c2-action-bar__label--font-weight` = `500` (font-weight) → `--c2-theme--font-weight-medium`
- `--c2-action-bar__label--color` = `#18181b` (color) → `--c2-theme--color-on-surface`
#### divider
- `--c2-action-bar__divider--border-left` = `1px solid #e4e4e7` (border) → `--c2-theme--color-outline-variant` — The rule between the count and the actions; `none` removes it.
- `--c2-action-bar__divider--height` = `20px` (pixel)
#### actions
- `--c2-action-bar__actions--gap` = `8px` (pixel)
- `--c2-action-bar__actions--flex-wrap` = `nowrap` (string) — `nowrap` keeps the actions on one line, scrolling sideways when the bar is narrower than they are; `wrap` stacks them onto further lines instead.
#### actions/fade
- `--c2-action-bar__actions__fade--size` = `24px` (pixel) — How far the fade reaches 
```
### 2026-12-15T16:33:16Z get_component {"tag":"c2-timeline"}
```
# Timeline (c2-timeline)
A vertical sequence of dated events on a connected rail: order history, activity feeds, changelogs.

`c2-timeline` lists `c2-timeline-item` entries in order, each a marker on a rail with a label, a timestamp and any content below them. Set `label` and `timestamp` for plain text, or fill the `label`, `timestamp` and `marker` slots when an entry needs a link, a relative time or an icon; `datetime` makes the timestamp a machine-readable `<time>`. `tone` colours an entry's marker, and `layout="split"` moves the timestamps into a column of their own before the rail. The connector stops at the last entry by itself, including for entries added later.

Use it to:
- Show the history of events on an order or ticket in date order.
- Display an activity feed with dates on a vertical rail.
- Present a changelog or release history chronologically.
- Show milestones of a process as connected dated entries.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Data display · Docs: https://code2nguyen.github.io/web-components/components/timeline
- Register: `import '@c2n/components/timeline'` · Class: `import { Timeline } from '@c2n/components/timeline'`
- Children: put `c2-timeline-item` inside it (see the Composition section and get_examples).

## c2-timeline

A vertical sequence of events: an order's history, a changelog, an activity feed, a project's milestones. Each
`c2-timeline-item` is a marker on a rail, a label, a timestamp and whatever content sits below them, and the rail
connects each entry to the next.

`layout="stacked"` (the default) puts the timestamp under the label. `layout="split"` moves it into a column of
its own on the other side of the rail, which reads better when the dates are what the reader scans for.

The timeline tells every entry which one is last, so the connector stops there — entries added or removed later
are picked up as they arrive. Entries need not be direct children: a wrapper element (or an Astro island) between
the timeline and its entries is looked through.

Tone the marker with `tone` on an entry (`primary`, `success`, `warning`, `danger`), or put an icon in its
`marker` slot. Colour alone does not say what an entry means, so say it in the label too.

### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `layout` | `TimelineLayout` | `'stacked'` | Where each entry's timestamp goes: under its label, or in a column of its own before the rail. |
| `aria-label` | `string \| null` | `null` | Accessible name for the list. |

### Slots

| Slot | Description |
| --- | --- |
| `(default)` | The `c2-timeline-item` entries, in order. |

## c2-timeline-item

One entry of a `c2-timeline`: a marker on the rail, a label, a timestamp and any content below them. The
connector running down to the next entry is drawn by the entry itself and stops at the last one.

Text can come from attributes for the common case (`label`, `timestamp`) or be replaced by slots when it needs
markup — a link in the label, a relative time element in the timestamp. The default slot is the entry's
content: a sentence, a card, a code block, anything.

`datetime` gives the timestamp a machine-readable value, so it renders as a `<time datetime>` element.

The host exposes what its timeline told it as custom states, never as attributes: `c2-timeline-item:state(last)`
on the last entry and `:state(split)` in a `layout="split"` timeline.

### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | `''` | Plain-text label. Use the `label` slot for markup. |
| `timestamp` | `string` | `''` | Plain-text timestamp, shown as written. Use the `timestamp` slot for markup. |
| `datetime` | `string \| undefined` | — | Machine-readable date or time of the entry, e.g. `2026-09-29T14:30`. Rendered as the timestamp's `datetime`. |
| `tone` | `TimelineItemTone` | `'neutral'` | What the entry means, drawn as the colour of its marker. |

### Slots

| Slot | Description |
| --- | --- |
| `(default)` | The entry's content, below the label and timestamp: text, or a `c2-details` or `c2-accordion` that folds longer notes. |
| `label` | Replaces the `label` text. |
| `timestamp` | Replaces the `timestamp` text. |
| `marker` | An icon drawn inside the marker. Grow `--c2-timeline-item__marker--size` to make room for it. |

### Properties (set from script)

No attribute: assign them on the element (`el.renderCell = …`), or bind them as properties in a framework.

| Property | Type | Description |
| --- | --- | --- |
| `last` | `boolean` | Whether this is the last entry, so the connector stops here. Written by `c2-timeline`. |
| `layout` | `TimelineLayout` | The layout of the timeline this entry belongs to. Written by `c2-timeline`. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `marker` | The marker box on the rail, wrapping the assigned `marker` slot icon; empty, it draws a plain dot. |
| `connector` | The line from this entry's marker down to the next entry. |
| `label` | Container of the label text or `label` slot. |
| `timestamp` | Container of the timestamp text or `timestamp` slot. |
| `content` | Container of the default slot. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### root
- `--c2-timeline-item--gap` = `12px` (pixel) — Space between the rail and the text, and between the timestamp column and the rail in the split layout.
- `--c2-timeline-item--padding-bottom` = `24px` (pixel) — Space below an entry before the next one. The connector runs through it; the last entry drops it.
#### marker
- `--c2-timeline-item__marker--size` = `12px` (pixel) — Width and height of the marker.
- `--c2-timeline-it
```
### 2026-12-15T16:33:16Z get_component {"tag":"c2-time-range-picker"}
```
# Time Range Picker (c2-time-range-picker)
Dashboard time range control: searchable quick ranges, an absolute range typed or picked on a calendar, time zone, shift and zoom, and auto-refresh.

`c2-time-range-picker` is the time range control of an observability or analytics dashboard, after Grafana and Datadog. The trigger shows the active range; its popup offers searchable quick ranges ("Last 15 minutes", "Yesterday"), an absolute range typed into From and To or picked as two days on a calendar, the ranges used recently and the time zone. `nav` adds buttons that move the range one span earlier or later and zoom out to twice its span, and `refresh-intervals` adds a refresh button with an auto-refresh interval.

Use it to:
- Let users choose a time window like last 15 minutes on a dashboard.
- Pick an absolute start and end date-time with a calendar.
- Shift or zoom the selected time range and set auto-refresh.
- Select a time zone and quick relative range for monitoring data.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Inputs · Docs: https://code2nguyen.github.io/web-components/components/time-range-picker
- Register: `import '@c2n/components/time-range-picker'` · Class: `import { TimeRangePicker } from '@c2n/components/time-range-picker'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `from` | `string` | `'now-1h'` | Start of the range: `now-1h`, `now/d`, `2026-10-20` or `2026-10-20T09:00`. |
| `to` | `string` | `'now'` | End of the range, read as the end of its unit or day when rounded (`now/d`) or a bare date. |
| `presets` | `TimeRangePreset[] \| undefined` | `undefined` | Quick ranges offered in the popup, as `{ from, to, label? }` objects (JSON in the attribute). Unset, a standard list from 5 minutes to 30 days plus today, yesterday, this and the previous week and this month. |
| `time-zone` | `string` | `''` | IANA time zone wall clocks and calendar rounding are read in, such as `UTC`. Empty means the browser's own zone. |
| `time-zones` | `string` | `''` | IANA zones the popup offers to choose from, separated by spaces or commas. With fewer than two, the zone is only shown. |
| `week-start` | `WeekStart` | `'monday'` | First day of the week, for `/w` and the calendar. |
| `nav` | `boolean` | `false` | Shows the buttons that move the range one span earlier or later and zoom out to twice its span. |
| `refresh-intervals` | `string` | `''` | Auto-refresh intervals offered next to the refresh button, such as `10s 30s 1m 5m`. Empty hides the refresh control. |
| `refresh-interval` | `string` | `''` | Active auto-refresh interval, one of `refresh-intervals`, such as `30s`. Empty means off. |
| `disabled` | `boolean` | `false` | Prevents interaction. |
| `aria-label` | `string \| null` | `null` | Accessible name of the control, read before the active range. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `refresh` | `CustomEvent<TimeRangeRefreshDetail>` | Fired by the refresh button and on each auto-refresh tick, with the instants the range covers then. |
| `change` | `CustomEvent<TimeRangeChangeDetail>` | Fired when a range is applied: a quick range, the absolute range, a shift, a zoom or a time-zone change. `detail` holds `from`, `to` and `timeZone`. |
| `refresh-interval-change` | `CustomEvent<{ value: string }>` | Fired when the auto-refresh interval is chosen in the control; `detail.value` is the interval, empty when off. |

### Properties (set from script)

No attribute: assign them on the element (`el.renderCell = …`), or bind them as properties in a framework.

| Property | Type | Description |
| --- | --- | --- |
| `fromDate` (read-only) | `Date \| null` | The start of the range as an instant now, or `null` when it cannot be read. |
| `toDate` (read-only) | `Date \| null` | The end of the range as an instant now (the end of its unit when rounded), or `null` when it cannot be read. |

### Methods

| Method | Signature | Description |
| --- | --- | --- |
| `resolve()` | `(now) => { from: Date; to: Date } \| null` | The instants the range covers at `now` (default: the current time), or `null` when it cannot be read or is empty. |
| `showPicker()` | `()` | Opens the popup. |
| `hidePicker()` | `()` | Closes the popup. |
| `refresh()` | `()` | Fires `refresh` with the range as it stands now, as the refresh button does. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `trigger-icon` | The clock (a relative range) or calendar (an absolute one) at the start of the trigger. Hide it with `::part(trigger-icon) { display: none }`. |
| `chevron` | The chevron at the end of the trigger. Hide it with `::part(chevron) { display: none }`. |
| `shift-back-button` | The `nav` button that moves the range one span earlier. Hide it with `::part(shift-back-button) { display: none }`. |
| `shift-forward-button` | The `nav` button that moves the range one span later. Hide it with `::part(shift-forward-button) { display: none }`. |
| `zoom-out-button` | The `nav` button that doubles the span. Hide it with `::part(zoom-out-button) { display: none }`. |
| `refresh-button` | The refresh button before the auto-refresh interval. Hide it with `::part(refresh-button) { display: none }`. |
| `interval-chevron` | The chevron of the auto-refresh interval. Hide it with `::part(interval-chevron) { display: none }`, and set `--c2-time-range-picker__interval-chevron--space` to `0` to give back the space it sits in. |
| `search-icon` | The magnifier before the quick-range search in the popup. Hide it with `::part(search-icon) { display: none }`. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### root
- `--c2-time-range-picker--gap` = 
```
### 2026-12-15T16:33:16Z get_component {"tag":"c2-date-selector"}
```
# Date Selector (c2-date-selector)
Accessible one- or two-month calendar for choosing a date range, one date or several dates.

`c2-date-selector` chooses a start and end date without a time-zone conversion. The first activation starts a range, the second completes it, and the third starts over. Use `min` and `max` for availability, `months="1"` for compact layouts, and `locale` or `week-start` to match the audience. Arrow keys move between days; Page Up and Page Down move between months. The calendar keeps a usable seven-column minimum width; on mobile, a two-month selector stacks the months vertically.

Use it to:
- Pick a start and end date on a calendar.
- Select several individual dates from a month view.
- Show two months side by side for choosing a booking range.
- Choose dates on an always-visible calendar rather than a text field.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Inputs · Docs: https://code2nguyen.github.io/web-components/components/date-selector
- Register: `import '@c2n/components/date-selector'` · Class: `import { DateSelector } from '@c2n/components/date-selector'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `from` | `string` | `''` | Start of the selected range as `YYYY-MM-DD`. |
| `to` | `string` | `''` | End of the selected range as `YYYY-MM-DD`; empty while the range is incomplete. |
| `min` | `string` | `''` | Earliest selectable date as `YYYY-MM-DD`. |
| `max` | `string` | `''` | Latest selectable date as `YYYY-MM-DD`. |
| `locale` | `string` | `''` | Locale used for month, weekday and accessible date labels, and the language of the built-in text. Defaults to the document language for dates and to the nearest `lang` for the text. |
| `week-start` | `DateSelectorWeekStart` | `'monday'` | First day of each calendar week. |
| `mode` | `DateSelectorMode` | `'range'` | What a click picks: a `range` (`from`/`to`), one date (`single`) or any number of dates (`multiple`) in `value`. |
| `value` | `string` | `''` | The selection outside `range` mode: one `YYYY-MM-DD` date in `single` mode, the dates in ascending order separated by commas in `multiple` mode. Unused in `range` mode, which keeps `from` and `to`. |
| `marked` | `string[]` | `[]` | Dates drawn with a dot (events, availability), as `YYYY-MM-DD`: an array, or `;`-separated / JSON in the attribute. |
| `disabled-dates` | `(DateSelectorDisabledDate \| string)[]` | `[]` | Single days that cannot be picked: `YYYY-MM-DD` strings, or `{ date, label }` objects whose label says why and is read with the day. As an attribute, a `;`-separated list of days, or a JSON array of either form. |
| `compare-from` | `string` | `''` | Start of the comparison range as `YYYY-MM-DD`, drawn as a band under its days in `range` mode. Derived from the range while `compare` is `previous-period` or `previous-year`, which then wins over a value set here. |
| `compare-to` | `string` | `''` | End of the comparison range as `YYYY-MM-DD`; empty while it is incomplete. Neither end is reflected: a preset derives them as the element upgrades, which would write attributes a server render never had. |
| `compare` | `DateSelectorCompare` | `''` | Derives the comparison range from the range: `previous-period` (as many days, ending the day before `from`) or `previous-year` (the same dates a year earlier). `custom`, or no value, leaves `compare-from`/`compare-to` as set; picking a comparison range on the grid switches a preset to `custom`. |
| `editing` | `DateSelectorEditing` | `'range'` | Which pair a click sets in `range` mode: the range, or the comparison range with `compare`. |
| `months` | `number` | `2` | Number of consecutive months shown; clamped to one or two. |
| `name` | `string` | `''` | Form field name for the start date. |
| `end-name` | `string` | `''` | Form field name for the end date. Defaults to `${name}-end`. |
| `required` | `boolean` | `false` | Requires both endpoints when the selector participates in a form. |
| `disabled` | `boolean` | `false` | Prevents navigation and selection and excludes the control from form submission. |
| `aria-label` | `string \| null` | `defaultLabel` | Accessible name for the complete calendar. |

### Slots

| Slot | Description |
| --- | --- |
| `footer` | Row under the months for the app's controls: a "Compare to" `c2-select` of `c2-list-item` options, presets, Apply. Hidden when empty, and inert while the selector is disabled. A control's own `input`/`change` stop at the footer, so the selector's events stay its own: listen on the control itself. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `input` | `Event` | Fired after either endpoint changes, with `from` and `to` already updated. |
| `change` | `CustomEvent<DateRangeChangeDetail>` | Fired with `input`; `detail` contains the ISO `from` and `to` values. |

### Properties (set from script)

No attribute: assign them on the element (`el.renderCell = …`), or bind them as properties in a framework.

| Property | Type | Description |
| --- | --- | --- |
| `isDateDisabled` | `(date: string) => boolean \| undefined` | Closes the days it returns `true` for, as a rule. Given a `YYYY-MM-DD` day; read it at local noon, so every time zone gets the same weekday: `` (date) => new Date(`${date}T12:00:00`).getDay() === 0 `` closes every Sunday. |
| `renderDay` | `DateSelectorDayRenderer \| undefined` | Adds content under each day's number. The day button, its label and its selection stay the component's. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `marker` | The dot under a `marked` day. |
| `day-content` | The wrapper of what `renderDay` returns for a day. |
| `footer` | The footer row under the months, wrapping the `footer` slot. |

### CSS variables

Set them
```
### 2026-12-15T16:33:17Z get_component {"tag":"c2-stat"}
```
# Stat (c2-stat)
Displays a KPI with an optional icon, trend and supporting description.

`c2-stat` packages the recurring dashboard metric pattern into one flexible element. Use `value` and `label` for simple text, or replace them with slots for formatted values. The semantic `tone` changes only the icon treatment; trend meaning remains explicit in the slotted content.

Use it to:
- Show a key metric with its trend versus the previous period.
- Display a big number with label and change percentage on a dashboard.
- Highlight KPIs like revenue or active users at the top of a page.
- Show a figure with an icon and short supporting description.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Data display · Docs: https://code2nguyen.github.io/web-components/components/stat
- Register: `import '@c2n/components/stat'` · Class: `import { Stat } from '@c2n/components/stat'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string \| null \| undefined` | — | Plain-text metric. Use the `value` slot for formatted markup. Shows `--` while `null` or `undefined`. |
| `label` | `string` | `''` | Plain-text label. Use the `label` slot for formatted markup. |
| `tone` | `StatTone` | `'neutral'` | Semantic colour applied to the icon container. |

### Slots

| Slot | Description |
| --- | --- |
| `value` | Replaces the `value` text. |
| `label` | Replaces the `label` text. |
| `icon` | Icon shown in the tinted leading container. |
| `trend` | Badge or short trend text shown beside the value. |
| `description` | Supporting context below the label. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `container` | The outer statistic layout container. |
| `icon` | Container wrapping the assigned leading `icon` slot. |
| `value` | Container wrapping the assigned primary `value` slot. |
| `trend` | Container wrapping the assigned `trend` slot badge or text. |
| `label` | Container wrapping the assigned statistic `label` slot. |
| `description` | Container wrapping the assigned supporting `description` slot. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### root
- `--c2-stat--padding` = `16px` (padding)
- `--c2-stat--gap` = `12px` (pixel)
- `--c2-stat--background` = `#ffffff` (color) → `--c2-theme--color-surface`
- `--c2-stat--color` = `#18181b` (color) → `--c2-theme--color-on-surface`
- `--c2-stat--border` = `1px solid #e4e4e7` (border) → `--c2-theme--color-outline-variant`
- `--c2-stat--border-radius` = `8px` (border-radius) → `--c2-theme--radius-lg`
- `--c2-stat--box-shadow` = `none` (box-shadow)
#### icon
- `--c2-stat__icon--size` = `40px` (pixel) — Width and height of the icon.
- `--c2-stat__icon--background` = `#f4f4f5` (color) → `--c2-theme--color-surface-container`
- `--c2-stat__icon--color` = `#71717a` (color) → `--c2-theme--color-on-surface-variant`
- `--c2-stat__icon--border-radius` = `8px` (border-radius) → `--c2-theme--radius-lg`
#### icon/positive
- `--c2-stat__icon__positive--background` = `#dcfce7` (color)
- `--c2-stat__icon__positive--color` = `#15803d` (color)
#### icon/negative
- `--c2-stat__icon__negative--background` = `#fee2e2` (color)
- `--c2-stat__icon__negative--color` = `#b91c1c` (color)
#### icon/warning
- `--c2-stat__icon__warning--background` = `#fef3c7` (color)
- `--c2-stat__icon__warning--color` = `#a16207` (color)
#### value
- `--c2-stat__value--font-size` = `24px` (font-size)
- `--c2-stat__value--font-weight` = `600` (font-weight) → `--c2-theme--font-weight-semibold`
- `--c2-stat__value--line-height` = `32px` (pixel)
#### placeholder
- `--c2-stat__placeholder--opacity` = `0.4` (number) — Opacity of the `--` shown while `value` is missing.
#### label
- `--c2-stat__label--font-size` = `14px` (font-size) → `--c2-theme--font-size-md`
- `--c2-stat__label--color` = `#71717a` (color) → `--c2-theme--color-on-surface-variant`
#### description
- `--c2-stat__description--font-size` = `12px` (font-size) → `--c2-theme--font-size-sm`
- `--c2-stat__description--color` = `#71717a` (color) → `--c2-theme--color-on-surface-variant`

Examples: `get_examples` with `tag: "c2-stat"` (10 available, including gallery variants).

```
### 2026-12-15T16:33:17Z get_component {"tag":"c2-delta"}
```
# Delta (c2-delta)
A change formatted for its locale, the delta chip of a dashboard: an up or down arrow, the good or bad colour, and what it is compared with.

`c2-delta` is `c2-format-number` read as a change: "+12.4% vs last month". It draws an arrow up or down and colours the number with `--c2-delta__good--color` or `__bad--color` by its sign. `better="lower"` inverts the colours for a cost, a latency or a churn rate, where a fall is good. The arrow's accessible name says both ("Increase, better", "Decrease, worse"), so the colour is never the only sign of it. A change that shows as zero once rounded ("0.0%") is flat: no arrow, `--c2-delta__flat--color`. The sign shows by default (`sign-display="exceptZero"`), and every other attribute of `c2-format-number` works here: `type`, `currency`, `unit`, `notation`, the digit attributes and `locale`. The `comparison` slot says what the change is measured against, after the number in a quieter colour, and the `increase-icon` and `decrease-icon` slots replace the arrows.

Use it to:
- Show how much a metric went up or down compared to a period.
- Colour a change green or red depending on whether it is good.
- Display a percentage change with an arrow next to a KPI.
- Indicate the comparison baseline like vs last month.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Data display · Docs: https://code2nguyen.github.io/web-components/components/delta
- Register: `import '@c2n/components/format-number/delta'` · Class: `import { Delta } from '@c2n/components/format-number/delta'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `better` | `DeltaBetter` | `'higher'` | Which direction is good: `higher` (the default: revenue, sign-ups) or `lower` (cost, latency, churn). |
| `sign-display` | `FormatNumberSignDisplay` | `'exceptZero'` | When to show the sign: `exceptZero` (the default here: "+12.4%", "-3.1%", "0%"), `always`, `auto`, `negative` or `never`. |
| `value` | `number \| string \| undefined` | `undefined` | The number to format: a number from script, or a numeric string such as `1234.5` in markup. |
| `type` | `FormatNumberType` | `'decimal'` | `decimal`, `currency` (with `currency`), `percent` (0.25 reads "25%"), `unit` (with `unit`) or `bytes` (1536 reads "1.5 kB"). |
| `notation` | `FormatNumberNotation` | `'standard'` | `standard`, `compact` ("1.2K"), `scientific` ("1.2E3") or `engineering`. |
| `compact-display` | `FormatNumberCompactDisplay` | `'short'` | Length of the compact suffix: `short` ("1.2K") or `long` ("1.2 thousand"). |
| `currency` | `string` | `'USD'` | ISO 4217 currency code for `type="currency"`, such as `EUR` or `JPY`; its own decimals are used. |
| `currency-display` | `FormatNumberCurrencyDisplay` | `'symbol'` | How the currency is named: `symbol` ("$"), `narrowSymbol`, `code` ("USD") or `name` ("US dollars"). |
| `currency-sign` | `FormatNumberCurrencySign` | `'standard'` | `accounting` writes a negative amount in parentheses where the locale does. |
| `unit` | `string` | `''` | For `type="unit"`, a unit `Intl.NumberFormat` knows (`kilometer-per-hour`, `celsius`, `liter`); for `type="bytes"`, `byte` (default) or `bit`. |
| `unit-display` | `FormatNumberUnitDisplay` | `'short'` | How the unit is named: `short` ("5 km/h"), `narrow` ("5km/h") or `long` ("5 kilometers per hour"). |
| `no-grouping` | `boolean` | `false` | Drop the thousands separators, for years, IDs and codes. |
| `binary` | `boolean` | `false` | For `type="bytes"`, steps of 1024 instead of 1000, still labelled kB, MB… as Windows does. |
| `minimum-integer-digits` | `number \| undefined` | `undefined` | Pad the integer part with leading zeros to this many digits (1–21). |
| `minimum-fraction-digits` | `number \| undefined` | `undefined` | Fewest decimals to show (0–100); pads with zeros. |
| `maximum-fraction-digits` | `number \| undefined` | `undefined` | Most decimals to show (0–100); rounds the rest. |
| `minimum-significant-digits` | `number \| undefined` | `undefined` | Fewest significant digits (1–21); takes precedence over the fraction digits. |
| `maximum-significant-digits` | `number \| undefined` | `undefined` | Most significant digits (1–21); takes precedence over the fraction digits. |
| `locale` | `string` | `''` | BCP 47 locale of the number. Empty uses the nearest `lang` attribute, then the browser's language. |

### Slots

| Slot | Description |
| --- | --- |
| `(default)` | Fallback content shown while `value` is unset or not a number. |
| `comparison` | What the change is measured against, after the number: "vs last month". |
| `increase-icon` | The arrow before a value above zero; an up arrow by default. |
| `decrease-icon` | The arrow before a value below zero; a down arrow by default. |

### Properties (set from script)

No attribute: assign them on the element (`el.renderCell = …`), or bind them as properties in a framework.

| Property | Type | Description |
| --- | --- | --- |
| `formatOptions` (read-only) | `FormatNumberOptions` | The options this element's attributes describe, for formatNumber. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `number` | The `<data>` element holding the formatted change and its arrow, with the raw value as its `value`. |
| `unit` | Each currency symbol, unit name, percent sign or compact suffix inside the number. |
| `arrow` | The visible arrow, wrapping the `increase-icon` or `decrease-icon` slot. Its accessible name ("Increase, better") sits on a box around it, so hiding the part (or `--c2-delta__arrow--display: none`) keeps the name. |
| `comparison` | The wrapper of the `comparison` slot, placed after the number: the label text it projects inherits its colour and size. |

### CSS variables

Set them on the element, a class
```
### 2026-12-15T16:33:18Z get_component {"tag":"c2-save-bar"}
```
# Save Bar (c2-save-bar)
A floating bar that appears while a form has unsaved changes, with Discard and Save.

`c2-save-bar` appears once a settings page or a form differs from what was saved: "Unsaved changes", then Discard and Save. Place it after the form, in the same scroll container: it sticks to the bottom of that container and floats over the content, taking no room in the layout. The app owns the changes. Set `open` while there are some, and save or restore them on the `save` and `discard` events. Set `saving` while the save runs, and `invalid` while the changes cannot be saved. The message is a live region, so the bar is announced as it shows.

Use it to:
- Show Save and Discard while a form has unsaved edits.
- Warn users they have pending changes before they leave the page.
- Show a floating bar that appears only when settings were modified.
- Let users commit or revert all their edits from one bar.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Layout · Docs: https://code2nguyen.github.io/web-components/components/save-bar
- Register: `import '@c2n/components/save-bar'` · Class: `import { SaveBar } from '@c2n/components/save-bar'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `open` | `boolean` | `false` | Shows the bar. Set it while there are unsaved changes and clear it once they are saved or discarded. |
| `saving` | `boolean` | `false` | The changes are being saved: Save shows a spinner, both buttons stop responding and the message reads "Saving…". |
| `invalid` | `boolean` | `false` | The changes cannot be saved as they are: Save is disabled and the indicator turns to the error colour. |
| `shortcut` | `boolean` | `false` | Ctrl+S (⌘S on a Mac) fires `save` while the bar is open, instead of the browser's "Save page". |
| `warn-on-leave` | `boolean` | `false` | Asks before the page is closed or reloaded while the bar is open. |
| `save-label` | `string` | `''` | The Save button's text. Empty uses the built-in "Save" in the page's language. |
| `discard-label` | `string` | `''` | The Discard button's text. Empty uses the built-in "Discard" in the page's language. |

### Slots

| Slot | Description |
| --- | --- |
| `default` | Further actions, shown before Discard: `c2-button`s, a `c2-link-button`. |
| `message` | Replaces the "Unsaved changes" text, for example to say what changed or what to fix; it is announced when slotted. "Saving…" still shows while `saving`. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `save` | `Event` | The Save button was activated, or Ctrl+S / ⌘S was pressed with `shortcut`. Save the changes, then clear `open`. Does not bubble. |
| `discard` | `Event` | The Discard button was activated. Restore the saved values, then clear `open`. Does not bubble. |

### Methods

| Method | Signature | Description |
| --- | --- | --- |
| `save()` | `() => void` | Fires `save`, as the Save button does, unless the bar is closed, saving or invalid. |
| `discard()` | `() => void` | Fires `discard`, as the Discard button does, unless the bar is closed or saving. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### root
- `--c2-save-bar--position` = `sticky` (string) — `sticky` follows the bottom of the scroll container; `fixed` pins the bar to the viewport.
- `--c2-save-bar--inset-bottom` = `16px` (pixel) — Distance from the bottom edge.
- `--c2-save-bar--z-index` = `10` (number)
#### container
- `--c2-save-bar__container--background` = `#ffffff` (color) → `--c2-theme--color-surface`
- `--c2-save-bar__container--color` = `#18181b` (color) → `--c2-theme--color-on-surface`
- `--c2-save-bar__container--border` = `1px solid #e4e4e7` (border) → `--c2-theme--color-outline-variant`
- `--c2-save-bar__container--border-radius` = `8px` (border-radius) → `--c2-theme--radius-lg`
- `--c2-save-bar__container--box-shadow` = `0 8px 24px rgba(24, 24, 27, 0.08)` (box-shadow) → `--c2-theme--shadow-md`
- `--c2-save-bar__container--padding` = `6px 6px 6px 14px` (padding)
- `--c2-save-bar__container--gap` = `12px` (pixel) — Space between the indicator, the message and the actions.
- `--c2-save-bar__container--width` = `max-content` (width) — `100%` (with a `0` radius and inset) makes a full-width bar.
- `--c2-save-bar__container--max-width` = `calc(100% - 32px)` (pixel)
- `--c2-save-bar__container--justify-content` = `flex-start` (justify-content) — `space-between` pushes the actions to the far edge of a wide bar.
- `--c2-save-bar__container--offset` = `8px` (pixel) — How far the bar slides as it shows and hides.
- `--c2-save-bar__container--transition-duration` = `150ms` (time) → `--c2-theme--motion-scale`
#### indicator
- `--c2-save-bar__indicator--size` = `8px` (pixel) — The dot before the message; `0` hides it.
- `--c2-save-bar__indicator--background` = `#d97706` (color)
- `--c2-save-bar__indicator--box-shadow` = `0 0 0 3px rgba(217, 119, 6, 0.18)` (box-shadow)
*invalid*
- `--c2-save-bar__indicator__invalid--background` = `#dc2626` (color) → `--c2-theme--color-error`
- `--c2-save-bar__indicator__invalid--box-shadow` = `0 0 0 3px rgba(220, 38, 38, 0.18)` (box-shadow)
#### message
- `--c2-save-bar__message--font-size` = `14px` (font-size) → `--c2-theme--font-size-md`
- `--c2-save-bar__message--font-weight` = `500` (font-weight) → `--c2-theme--font-weight-medium`
- `--c2-save-bar__message--color` = `#18181b` (color) → `--c2-theme--color-on-surface`
#### actions
- `--c2-save-bar__actions--gap` = `8px` (pixel)
#### button
- `--c2-save-bar__button--height` = `32px` (pixel) — Height of the Discard and Save buttons.
- `--c2-save-bar__button--border-radius` = `6px` (border-radius) → `--c2-theme--radius-md`
#### discard
- `--c2-save-bar__discard--background-color
```
### 2026-12-15T16:33:18Z get_component {"tag":"c2-status-panel"}
```
# Status Panel (c2-status-panel)
Communicate empty states, operation outcomes and recoverable errors with clear next steps.

`c2-status-panel` presents a meaningful application state without assuming that the state is empty or the result of an operation. Choose a `status` for the built-in media treatment, provide concise copy through attributes or slots, and add actions or supporting content only when they help the user move forward.

Use it to:
- Tell users there is nothing here yet and how to start.
- Show a friendly message when a search returns no results.
- Display a success or error outcome with next-step actions.
- Show a recoverable error page with a retry button.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Feedback · Docs: https://code2nguyen.github.io/web-components/components/status-panel
- Register: `import '@c2n/components/status-panel'` · Class: `import { StatusPanel } from '@c2n/components/status-panel'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `status` | `StatusPanelStatus` | `'neutral'` | Visual tone and default media icon. |
| `align` | `StatusPanelAlign` | `'center'` | Centers the composition or aligns it to the inline start. |
| `media` | `StatusPanelMedia` | `'icon'` | How the media region is presented. `icon` is a tinted status disc holding the default or slotted icon; `illustration` drops the disc and shows the slotted artwork at `--c2-status-panel__illustration--size`; `none` renders no media region. |
| `heading` | `string` | `''` | Plain-text title fallback. Use the `title` slot for rich content. |
| `description` | `string` | `''` | Plain-text description fallback. Use the `description` slot for rich content. |
| `heading-level` | `number` | `2` | Accessible heading level used by the title region. |

### Slots

| Slot | Description |
| --- | --- |
| `media` | Illustration, icon, avatar or other visual. A status icon is shown by default. Set `media="illustration"` for artwork such as a `c2-symbol-*`, or `media="none"` to render no media region at all. |
| `title` | Short heading. Falls back to the `heading` attribute. |
| `description` | Supporting explanation. Falls back to the `description` attribute. |
| `actions` | Primary and secondary actions. |
| `content` | Additional details, lists or controls below the actions. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `media` | Container for the `media` slot and its status-icon fallback; not rendered when `media="none"`. |
| `title` | Heading region for the `title` slot or `heading` fallback; hidden when both are empty. |
| `description` | Supporting-copy region for the `description` slot or attribute fallback; hidden when both are empty. |
| `content` | Additional-details region around the `content` slot; hidden while the slot is empty. |
| `actions` | Action row around the `actions` slot; hidden while the slot is empty. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### container
- `--c2-status-panel__container--width` = `100%` (length) — Panel width.
- `--c2-status-panel__container--max-width` = `720px` (length) — Maximum panel width.
- `--c2-status-panel__container--min-height` = `240px` (length) — Minimum panel height.
- `--c2-status-panel__container--padding` = `40px 24px` (padding) — Panel padding.
- `--c2-status-panel__container--gap` = `24px` (length) — Space between the message, actions and content.
- `--c2-status-panel__container--border` = `1px solid transparent` (border) — Panel border.
- `--c2-status-panel__container--border-radius` = `14px` (border-radius) → `--c2-theme--radius-xl` — Panel corner radius.
- `--c2-status-panel__container--background-color` = `transparent` (color) — Panel background.
#### media
- `--c2-status-panel__media--size` = `64px` (length) — Media container width and height.
- `--c2-status-panel__media--border-radius` = `999px` (border-radius) → `--c2-theme--radius-full` — Media container corner radius.
- `--c2-status-panel__media--background-color` = `#f4f4f5` (color) → `--c2-theme--color-surface-container` — Neutral media background.
- `--c2-status-panel__media--color` = `#71717a` (color) → `--c2-theme--color-on-surface-variant` — Neutral media colour.
*error*
- `--c2-status-panel__media__error--background-color` = `#fef2f2` (color) — Error media background.
- `--c2-status-panel__media__error--color` = `#b91c1c` (color) — Error media colour.
#### media-icon
- `--c2-status-panel__media-icon--size` = `32px` (length) — Default and slotted icon size.
#### illustration
- `--c2-status-panel__illustration--size` = `128px` (length) — Width and height of the media region and its slotted artwork when `media="illustration"`.
#### media/info
- `--c2-status-panel__media__info--background-color` = `#edf1fe` (color) → `--c2-theme--color-primary-container` — Information media background.
- `--c2-status-panel__media__info--color` = `rgb(2, 101, 220)` (color) → `--c2-theme--color-primary` — Information media colour.
#### media/success
- `--c2-status-panel__media__success--background-color` = `#ecfdf3` (color) — Success media background.
- `--c2-status-panel__media__success--color` = `#15803d` (color) — Success media colour.
#### media/warning
- `--c2-status-panel__media__warning--background-color` = `#fffbeb` (color) — Warning media background.
- `--c2-status-panel__media__warning--color` = `#b45309` (color) — Warning media colour.
#### header
- `--c2-status-panel__header--gap` = `6px` (length) — Space between title and description.
#### title
- `--c2-status-panel__title--color` = `#18181b` (color) → `--c2-theme--color-on-surface` — Title colour.
- `--c2-status-p
```
### 2026-12-15T16:33:18Z get_component {"tag":"c2-skeleton"}
```
# Skeleton (c2-skeleton)
Placeholder block standing in for content that has not arrived, in three shapes and three animations.

`c2-skeleton` holds the shape of content while it loads. Three `variant`s cover almost everything: `rect` (the default) for images, cards and buttons, `text` for copy — `lines` repeats it with a shorter last line, the way a paragraph ends — and `circle` for avatars. The `animation` is a `pulse` by default, `wave` for a highlight sweeping across the block, or `none` for a still one; reduced motion stops all three. A skeleton is decoration, so it stays out of the accessibility tree unless you give it a `label`.

Use it to:
- Show placeholder shapes while content is still loading.
- Reduce layout shift by reserving space before data arrives.
- Display a shimmering outline of a card before it loads.
- Indicate loading of text lines and avatars without a spinner.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Feedback · Docs: https://code2nguyen.github.io/web-components/components/skeleton
- Register: `import '@c2n/components/skeleton'` · Class: `import { Skeleton } from '@c2n/components/skeleton'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `SkeletonVariant` | `'rect'` | Shape of the placeholder. |
| `animation` | `SkeletonAnimation` | `'pulse'` | How the block animates while it waits. |
| `lines` | `number` | `1` | Number of lines drawn by the `text` variant; the last one is shortened. Ignored by the other variants. |
| `label` | `string` | `''` | Announce the wait on this skeleton. Leave empty on the rest of a group so the message is not repeated. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `block` | Each animated placeholder block. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### root
- `--c2-skeleton--width` = `100%` (pixel) — Width of the block. Ignored by `circle`, which sizes itself.
- `--c2-skeleton--height` = `16px` (pixel) — Height of the block, or of one line of a `text` skeleton.
- `--c2-skeleton--border-radius` = `4px` (border-radius) → `--c2-theme--radius-sm` — Rounding; `circle` overrides it with a full round.
- `--c2-skeleton--background-color` = `#e4e4e7` (color) → `--c2-theme--color-outline-variant` — Colour of the block.
- `--c2-skeleton--animation-duration` = `1.6s` (time) → `--c2-theme--motion-scale` — Length of one pulse or wave cycle.
- `--c2-skeleton--gap` = `8px` (pixel) — Space between the lines of a `text` skeleton.
#### sheen
- `--c2-skeleton__sheen--color` = `rgba(255, 255, 255, 0.55)` (color) — Highlight swept across a `wave` skeleton.
#### pulse
- `--c2-skeleton__pulse--opacity` = `0.45` (opacity) — Faintest point of the `pulse` animation.
#### last-line
- `--c2-skeleton__last-line--width` = `60%` (pixel) — Width of the final line when `lines` is more than one.
#### circle
- `--c2-skeleton__circle--size` = `40px` (pixel) — Diameter of a `circle` skeleton; it sets both axes so it cannot go oval.

## Presets

- **Media** — Adjusts height and border radius. (2 variables)
- **Button** — Adjusts width, height, and border radius. (3 variables)
- **Tight** — Adjusts height, gap, and width. (3 variables)
- **Subtle** — Adjusts background color and opacity. (2 variables)
- **Slow** — Adjusts animation duration. (1 variables)

Use `get_presets` for the values, `generate_variant` with `preset` to turn one into code.

Examples: `get_examples` with `tag: "c2-skeleton"` (16 available, including gallery variants).

```
### 2026-12-15T16:33:19Z get_component {"tag":"c2-toast"}
```
# Toast (c2-toast)
Notification cards and a manager for stacked, queued notifications with independent lifetimes.

`c2-toast` displays a notification. `c2-toast-region` manages multiple notifications: three are visible by default, and additional notifications wait in a FIFO queue. Each toast gets its full duration once it becomes visible, so a burst of messages does not expire before the user can read it.

Use it to:
- Show a brief confirmation message after an action like saved.
- Display temporary notifications that disappear on their own.
- Queue and stack several notifications at a screen corner.
- Notify the user of an error with an undo or retry action.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Feedback · Docs: https://code2nguyen.github.io/web-components/components/toast
- Register: `import '@c2n/components/toast'` · Class: `import { Toast } from '@c2n/components/toast'`

## c2-toast

A notification card. Use c2-toast-region to manage stacking, queueing and timed dismissal.

### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `message` | `string` | `''` | Plain-text message; the default slot can replace it. |
| `heading` | `string` | `''` | Optional title above the message. |
| `variant` | `'neutral' \| 'info' \| 'success' \| 'warning' \| 'error'` | `'neutral'` | Semantic icon variant. |
| `no-icon` | `boolean` | `false` | Hides the leading icon and removes its space from the layout. |
| `show-progress` | `boolean` | `false` | Displays a countdown bar. Managed toasts receive progress from their region. |
| `progress` | `number` | `1` | Remaining fraction from 0 to 1. Standalone cards display this value without starting a timer. |
| `dismissible` | `boolean` | `false` | Shows a keyboard-accessible dismiss button. |
| `action-label` | `string` | `''` | Label for the optional action button. |
| `action-placement` | `'below' \| 'end'` | `'below'` | Where the action sits: `below` the message (default), or at the `end` of the message's line, before the dismiss button, for a short action such as Undo that belongs with the message. |
| `close-label` | `string` | `''` | Accessible name of the dismiss button. Defaults to "Dismiss notification" in the nearest `lang` (English, or a language the app adds). |
| `managed` | `boolean` | `false` | Set by a region to prevent duplicate announcements. |

### Slots

| Slot | Description |
| --- | --- |
| `default` | Message content, replacing message. |
| `icon` | Leading icon, with a variant-specific SVG default. |
| `action` | Custom action content, replacing the action-label button. |
| `close-icon` | Replaces the dismiss button icon. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `toast-close` | `CustomEvent` | Dismiss requested by the close button or Escape; detail contains reason. |
| `toast-action` | `CustomEvent` | The action-label button was activated. |

### Methods

| Method | Signature | Description |
| --- | --- | --- |
| `dismiss()` | `()` | Requests dismissal. Standalone toasts are hidden; a region removes managed toasts. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `container` | The notification card surface. |
| `icon` | Container wrapping the assigned leading `icon` slot. |
| `heading` | The optional notification heading. |
| `message` | Container for the notification message. |
| `action` | Button region containing the optional assigned `action` slot. |
| `action-end` | With `action-placement="end"`, the region at the end of the message's line that holds the action. |
| `close` | The dismiss button. |
| `progress` | The countdown track shown while progress is enabled. |
| `progress-bar` | The remaining-time fill inside the countdown track. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### container
- `--c2-toast__container--background` = `#ffffff` (color) → `--c2-theme--color-surface`
- `--c2-toast__container--color` = `#18181b` (color) → `--c2-theme--color-on-surface`
- `--c2-toast__container--border` = `1px solid #e4e4e7` (border) → `--c2-theme--color-outline-variant`
- `--c2-toast__container--border-radius` = `10px` (border-radius)
- `--c2-toast__container--padding` = `14px 16px` (padding)
- `--c2-toast__container--gap` = `12px` (pixel)
- `--c2-toast__container--box-shadow` = `0 4px 16px rgba(0, 0, 0, 0.1)` (box-shadow)
- `--c2-toast__container--font-family` = `inherit` (font-family)
- `--c2-toast__container--font-size` = `14px` (font-size) → `--c2-theme--font-size-md`
- `--c2-toast__container--line-height` = `1.5` (line-height)
#### heading
- `--c2-toast__heading--font-weight` = `600` (font-weight) → `--c2-theme--font-weight-semibold`
#### icon
- `--c2-toast__icon--align-self` = `center` (align-self)
- `--c2-toast__icon--size` = `20px` (pixel) — Width and height of the icon, also given to a slotted c2 icon.
- `--c2-toast__icon--color` = `#71717a` (color) → `--c2-theme--color-on-surface-variant`
*error*
- `--c2-toast__icon__error--color` = `#dc2626` (color) → `--c2-theme--color-error`
#### progress
- `--c2-toast__progress--height` = `3px` (pixel)
- `--c2-toast__progress--color` = `#2563eb` (color)
- `--c2-toast__progress--background` = `rgba(37, 99, 235, 0.15)` (color)
#### icon/info
- `--c2-toast__icon__info--color` = `#2563eb` (color)
#### icon/success
- `--c2-toast__icon__success--color` = `#15803d` (color)
#### icon/warning
- `--c2-toast__icon__warning--color` = `#a16207` (color)
#### action
- `--c2-toast__action--color` = `#2563eb` (color)
- `--c2-toast__action--font-weight` = `inherit` (font-weight) — Weight of the action label.
- `--c2-toast__action--text-decoration` = `underline` (text-decoration) — Underline of the act
```
### 2026-12-15T16:33:19Z get_component {"tag":"c2-banner"}
```
# Banner (c2-banner)
A persistent, full-width message in the page flow for system notices, outages and account status.

`c2-banner` shows a message that stays on the page until the user acts on it or the condition goes away, unlike a toast, which floats and expires. `variant` picks the colours and the default icon, and also the announcement: `warning` and `error` are exposed as alerts, the others as status messages. Put the text in `message` or the default slot, add buttons or links to the `actions` slot, and set `dismissible` for a close button.

Use it to:
- Show a persistent message across the page until the user dismisses it.
- Warn users about an outage, maintenance window or degraded service.
- Tell users about their account or subscription status at the top of the page.
- Display an important notice that stays in the page flow, not a popup.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Feedback · Docs: https://code2nguyen.github.io/web-components/components/banner
- Register: `import '@c2n/components/banner'` · Class: `import { Banner } from '@c2n/components/banner'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `message` | `string` | `''` | Plain-text message; the default slot can replace it. |
| `heading` | `string` | `''` | Optional title before the message. |
| `variant` | `BannerVariant` | `'neutral'` | Semantic variant: tints the banner with the matching icon colour. `warning` and `error` are announced as alerts, the others as status messages (a callout is never announced). |
| `position` | `BannerPosition` | `'inline'` | `inline` stays in the page flow; `top` sticks to the top edge while scrolling; `bottom` is fixed to the bottom of the viewport. |
| `callout` | `boolean` | `false` | Presents the banner as a callout: an admonition that is part of the content (a note, a tip, a warning in a doc or a form) rather than a notice about the page. It is laid out as a block, with the heading above the body and the actions under it, and exposed as a `note` instead of a status or alert live region, so it is read in place and never announced. Use `variant` for the tone (`info` for a note, `success` for a tip, `warning`, `error` for danger) and name it in `heading`: the colour and the icon do not reach a screen reader. |
| `no-icon` | `boolean` | `false` | Hides the leading icon and removes its space from the layout. |
| `dismissible` | `boolean` | `false` | Shows a keyboard-accessible dismiss button. |
| `close-label` | `string` | `''` | Accessible name of the dismiss button. Defaults to "Dismiss" in the nearest `lang` (English, or a language the app adds). |

### Slots

| Slot | Description |
| --- | --- |
| `default` | Message content, replacing message. |
| `icon` | Leading icon, with a variant-specific SVG default. |
| `actions` | Buttons or links shown after the message. |
| `close-icon` | Replaces the dismiss button icon. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `banner-close` | `CustomEvent` | The dismiss button was activated. Cancelable; unless prevented the banner hides itself. |

### Methods

| Method | Signature | Description |
| --- | --- | --- |
| `dismiss()` | `() => boolean` | Requests dismissal. Fires `banner-close`; unless it is prevented the banner is hidden. Returns whether it was hidden. |
| `show()` | `()` | Shows a banner hidden by dismiss(). |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `container` | The banner surface. |
| `icon` | Container wrapping the `icon` slot: the variant SVG by default, or the assigned icon. |
| `content` | Container for the heading and message. |
| `heading` | The optional heading. |
| `message` | Container for the message. |
| `actions` | Container for the assigned actions slot. |
| `close` | The dismiss button. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### root
- `--c2-banner--offset` = `0px` (pixel) — Distance from the pinned edge when `position` is `top` or `bottom`.
- `--c2-banner--z-index` = `10` (number) — Stacking order when `position` is `top` or `bottom`.
#### container
- `--c2-banner__container--background` = `#fafafa` (color) → `--c2-theme--color-surface-container-low`
- `--c2-banner__container--color` = `#18181b` (color) → `--c2-theme--color-on-surface`
- `--c2-banner__container--border` = `1px solid #e4e4e7` (border) → `--c2-theme--color-outline-variant`
- `--c2-banner__container--border-radius` = `8px` (border-radius) → `--c2-theme--radius-lg`
- `--c2-banner__container--padding` = `12px 16px` (padding)
- `--c2-banner__container--gap` = `12px` (pixel)
- `--c2-banner__container--box-shadow` = `0 1px 2px rgba(24, 24, 27, 0.05)` (box-shadow)
- `--c2-banner__container--font-family` = `inherit` (font-family)
- `--c2-banner__container--font-size` = `14px` (font-size) → `--c2-theme--font-size-md`
- `--c2-banner__container--line-height` = `1.5` (line-height)
#### container/variant
- `--c2-banner__container__variant--background-mix` = `8%` (percentage) — Share of the variant colour mixed into the background.
- `--c2-banner__container__variant--border-mix` = `32%` (percentage) — Share of the variant colour in the border colour.
#### heading
- `--c2-banner__heading--font-weight` = `600` (font-weight) → `--c2-theme--font-weight-semibold`
#### heading/callout
- `--c2-banner__heading__callout--margin-block-end` = `2px` (pixel) — Space between a callout's heading and its body.
#### icon
- `--c2-banner__icon--size` = `20px` (pixel) — Width and height of the icon, also given to a slotted c2 icon.
- `--c2-banner__icon--color` = `#71717a` (color) → `--c2-theme--color-on-surface-variant`
- `--c2-banner__icon--padding` = `
```
### 2026-12-15T16:33:19Z get_component {"tag":"c2-confirm-dialog"}
```
# Confirm Dialog (c2-confirm-dialog)
Asks the user to confirm an action: await show() or confirm() for a true/false answer, with a destructive variant and an async confirm action.

`c2-confirm-dialog` puts a question between the user and an action. `await dialog.show()` resolves `true` when they confirm and `false` when they cancel, press Escape or the dialog is closed by code, so the calling code reads top to bottom. Set the text with `heading`, `message`, `confirm-label` and `cancel-label`, or fill the `heading`, default and `icon` slots. `destructive` paints the confirm button in the error colour and puts the initial focus on Cancel, so a reflexive Enter never deletes anything. Hand it a `confirmAction` to run the work from the dialog: the confirm button spins until the promise settles, and a rejection keeps the dialog open (firing `confirm-error`) for a retry. It is a `c2-modal` announced as an `alertdialog`: a backdrop click does not dismiss it, and the frame takes the `--c2-modal…` variables.

Use it to:
- Ask the user to confirm before deleting or performing an irreversible action.
- Get a yes or no answer from code before continuing.
- Warn about a destructive action with a red confirm button.
- Keep the dialog open while the confirmed action runs asynchronously.
- Make sure the user really wants to cancel, discard or leave before it happens.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Feedback · Docs: https://code2nguyen.github.io/web-components/components/confirm-dialog
- Register: `import '@c2n/components/confirm-dialog'` · Class: `import { ConfirmDialog } from '@c2n/components/confirm-dialog'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `open` | `boolean` | `false` | Open state. Setting it shows the dialog; clearing it closes the dialog as a cancel. |
| `heading` | `string` | `''` | Heading text, when the `heading` slot is empty. |
| `message` | `string` | `''` | Message text, when the default slot is empty. |
| `confirm-label` | `string` | `''` | Label of the button that confirms. Defaults to "Confirm" in the nearest `lang` (English, or a language the app adds). |
| `cancel-label` | `string` | `''` | Label of the button that cancels. Defaults to "Cancel" in the nearest `lang`. |
| `destructive` | `boolean` | `false` | The action cannot be undone: error-coloured confirm button, and the initial focus goes to Cancel. |
| `confirm-text` | `string` | `''` | Phrase the user must type before the confirm button enables, such as the name of what is deleted. Adds a field under the message, which takes the initial focus. The comparison is exact, ignoring spaces at either end. |
| `input-label` | `string` | `''` | Name and visible label of the control in the `input` slot, or of the built-in prompt field. Defaults to the heading. |

### Slots

| Slot | Description |
| --- | --- |
| `(default)` | Message; replaces the `message` attribute. The dialog is described by it. |
| `heading` | Heading; replaces the `heading` attribute. The dialog is labelled by it. |
| `icon` | Icon shown before the heading, coloured by `--c2-confirm-dialog__icon--color`. |
| `input` | A form control whose value `prompt()` resolves with, in place of the built-in text field (a `c2-select` of `c2-list-item` options, a `c2-number-input`). The dialog names it with `input-label`, or the heading, and checks its validity on confirm. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `cancel` | `Event` | Fired when the dialog is dismissed without confirming: Cancel, Escape or `close(false)`. |
| `close` | `CustomEvent<{ confirmed: boolean }>` | Fired after the dialog has closed; `detail.confirmed` is the answer `show()` resolves with. |
| `confirm` | `Event` | Cancelable: fired when the user confirms, after the input is validated and before the action runs and the dialog closes; `preventDefault()` keeps it open. |
| `confirm-error` | `CustomEvent<{ error: unknown }>` | Fired when `confirmAction` or a prompt's `validate` throws or rejects; the dialog stays open. |
| `open` | `Event` | Fired after the dialog has been shown. |

### Properties (set from script)

No attribute: assign them on the element (`el.renderCell = …`), or bind them as properties in a framework.

| Property | Type | Description |
| --- | --- | --- |
| `confirmAction` | `ConfirmAction \| undefined` | Work to run when the user confirms. While its promise is pending the confirm button spins and the dialog cannot be dismissed; it closes as confirmed when the promise resolves and stays open (firing `confirm-error`) when it rejects. |
| `running` (read-only) | `boolean` | Whether `confirmAction` is running. |

### Methods

| Method | Signature | Description |
| --- | --- | --- |
| `show()` | `() => Promise<boolean>` | Opens the dialog and resolves with the answer: `true` when confirmed, `false` otherwise. |
| `prompt()` | `(options: PromptOptions<T>) => Promise<T \| null>` | Opens the dialog as a prompt and resolves with its input's value when the user confirms, `null` otherwise. The input is the control in the `input` slot, else a built-in text field set up by `options`.  ```ts const name = await dialog.prompt({ label: 'File name', value: file.name, required: true }) ``` |
| `close()` | `(confirmed)` | Closes the dialog with the given answer (`false` by default). |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `modal` | The inner `c2-modal`. |
| `heading` | Row wrapping the `icon` slot and the `heading` slot (or its `heading` attribute fallback). |
| `message` | Region wrapping the default slot (or its `message` attribute fallback). |
| `confirm-text` | Region of the typed confirmation: its instruction and its field. |
| `phrase` | The phrase to type, inside the typed co
```
### 2026-12-15T16:33:20Z get_component {"tag":"c2-tooltip"}
```
# Tooltip (c2-tooltip)
Contextual hint shown when its target is hovered or focused, rendered in the top layer.

`c2-tooltip` describes the element it sits in: drop it inside a button and the button is the target, or point it at another element with `for="<id>"`. It shows after `delay` milliseconds on hover or focus and hides on leave, blur, press or Escape. The text is the slotted content, or the target's `data-tooltip` attribute when the slot is empty. It renders as a `popover` in the top layer, so it is never clipped by `overflow: hidden` or scrolling ancestors, and floating-ui flips the preferred `placement` when there is no room (the side in use is reflected as `current-placement`). The tooltip has `role="tooltip"` and the target gets `aria-describedby`, so screen readers announce it. `c2-icon-button` uses it for its `tooltip` attribute.

Use it to:
- Show a short hint when hovering or focusing an icon button.
- Explain what a control does without cluttering the interface.
- Display a label for an icon-only action on hover.
- Show supplementary info over other layers like dialogs.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Feedback · Docs: https://code2nguyen.github.io/web-components/components/tooltip
- Register: `import '@c2n/components/tooltip'` · Class: `import { Tooltip } from '@c2n/components/tooltip'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `placement` | `Placement` | `'top'` | Preferred side; flips when there is no room. |
| `position` | `string \| undefined` | `undefined` | Legacy: comma-separated list of allowed placements (`"top,bottom"`). When set, the best of those is chosen automatically instead of `placement`. |
| `delay` | `number` | `300` | Delay before showing, in milliseconds. |
| `hide-delay` | `number` | `120` | Grace period before hiding, in milliseconds, once the pointer has left both the target and the bubble (and the target lost focus). It is what lets the pointer cross the gap onto the bubble. |
| `hide-arrow` | `boolean` | `false` | Hides the arrow that points towards the target. |
| `target-strategy` | `'parent' \| 'previousElement'` | `'parent'` | `parent` (default) or `previousElement`; ignored when `for` is set. |
| `for` | `string \| undefined` | `undefined` | Id of the target element (same document or shadow root). |
| `open` | `boolean` | `false` | Visible state. Set it to show or hide the tooltip programmatically. |

### Slots

| Slot | Description |
| --- | --- |
| `(default)` | Tooltip content. Falls back to the target's `data-tooltip`. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `show` | `Event` | Fired when the tooltip becomes visible. |
| `hide` | `Event` | Fired when it starts hiding. |

### Properties (set from script)

No attribute: assign them on the element (`el.renderCell = …`), or bind them as properties in a framework.

| Property | Type | Description |
| --- | --- | --- |
| `showing` (read-only) | `boolean` | Whether the tooltip is shown: the same as `open`. |
| `target` | `HTMLElement \| null` | The element the tooltip describes. Assignable. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### root
- `--c2-tooltip--background-color` = `#18181b` (background-color) → `--c2-theme--color-inverse-surface`
- `--c2-tooltip--color` = `#fafafa` (color) → `--c2-theme--color-on-inverse-surface`
- `--c2-tooltip--border-radius` = `6px` (border-radius) → `--c2-theme--radius-md`
- `--c2-tooltip--box-shadow` = `0 4px 12px rgba(0, 0, 0, 0.15)` (box-shadow) → `--c2-theme--shadow-md`
- `--c2-tooltip--border` (border)
- `--c2-tooltip--font-size` = `12px` (font-size) → `--c2-theme--font-size-sm`
- `--c2-tooltip--font-weight` = `500` (font-weight) → `--c2-theme--font-weight-medium`
- `--c2-tooltip--font-style` (font-style)
- `--c2-tooltip--font-family` (font-family)
- `--c2-tooltip--line-height` = `1.4` (line-height)
- `--c2-tooltip--padding-top` = `5px` (padding)
- `--c2-tooltip--padding-right` = `8px` (padding)
- `--c2-tooltip--padding-bottom` = `5px` (padding)
- `--c2-tooltip--padding-left` = `8px` (padding)
- `--c2-tooltip--max-width` = `240px` (pixel)
- `--c2-tooltip--offset` = `8px` (pixel) — Distance between the target and the tooltip (arrow included).
- `--c2-tooltip--transition-duration` = `120ms` (time) → `--c2-theme--motion-scale`
- `--c2-tooltip--enter-transform` = `scale(0.92)` (transform) — Start of the enter animation.
#### arrow
- `--c2-tooltip__arrow--size` = `8px` (pixel) — Side of the arrow square; `0px` hides it like `hide-arrow`.

## Presets

- **Light** — White bubble with a hairline and soft shadow. (4 variables)
- **Brand pill** — Adjusts background color, color, border radius, and padding left. (6 variables)
- **Compact** — Adjusts font size, padding top, padding bottom, and padding left. (8 variables)
- **Spacious** — Adjusts font size, font weight, padding top, and padding bottom. (9 variables)
- **Warning** — Adjusts background color, color, border, and box shadow. (4 variables)

Use `get_presets` for the values, `generate_variant` with `preset` to turn one into code.

Examples: `get_examples` with `tag: "c2-tooltip"` (15 available, including gallery variants).

```
### 2026-12-15T16:33:20Z get_component {"tag":"c2-toggletip"}
```
# Toggletip (c2-toggletip)
A small ⓘ button that opens a help bubble on click or tap; the bubble can hold links and is announced to screen readers.

`c2-toggletip` puts an explanation one press away: the help behind a field label, a setting or a column header. The ⓘ button opens a bubble on click, tap or Enter, and the bubble can hold links and buttons, which a `c2-tooltip` cannot. It is help for everyone, so unlike `c2-hover-card` it opens on a press, works on touch, and its content is a live region that a screen reader announces when it opens, without moving focus. Tab from the button continues into any link in the bubble.

Use it to:
- Explain a field with an info button that opens on click.
- Show help text with links that touch users can open.
- Provide accessible extra information announced to screen readers.
- Add an inline help icon next to a confusing label.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Feedback · Docs: https://code2nguyen.github.io/web-components/components/toggletip
- Register: `import '@c2n/components/toggletip'` · Class: `import { Toggletip } from '@c2n/components/toggletip'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | `''` | Accessible name of the button. Defaults to the translatable "More information", unless the `icon` slot holds words, which then name the button themselves. |
| `placement` | `Placement` | `'top'` | Preferred side of the button; flips when there is no room. |
| `open` | `boolean` | `false` | Visible state. Set it to open or close the bubble from code; that fires `show` / `hide` too. |

### Slots

| Slot | Description |
| --- | --- |
| `(default)` | The help content: text, links, a short list. |
| `icon` | Replaces the ⓘ inside the button: another icon, or a few words such as "What's this?". |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `show` | `Event` | The bubble opened. |
| `hide` | `Event` | The bubble closed. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `button` | The button that opens and closes the bubble. |
| `icon` | The region wrapping the `icon` slot inside the button: the ⓘ by default. |
| `panel` | The popover bubble holding the content. |
| `arrow` | The arrow pointing at the button. |
| `content` | The live region wrapping the default slot inside the bubble. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### button
- `--c2-toggletip__button--size` = `24px` (pixel) — Width and height of the button.
- `--c2-toggletip__button--border-radius` = `999px` (border-radius) → `--c2-theme--radius-full`
- `--c2-toggletip__button--color` = `#71717a` (color) → `--c2-theme--color-on-surface-variant` — Colour of the ⓘ (or of slotted text).
- `--c2-toggletip__button--background-color` = `transparent` (color)
*hover*
- `--c2-toggletip__button__hover--color` = `#18181b` (color) → `--c2-theme--color-on-surface`
- `--c2-toggletip__button__hover--background-color` = `#f4f4f5` (color) → `--c2-theme--color-surface-container`
*expanded*
- `--c2-toggletip__button__expanded--color` = `#0265dc` (color) → `--c2-theme--color-primary` — Colour while the bubble is open.
*focus*
- `--c2-toggletip__button__focus--outline` = `2px solid rgba(2, 101, 220, 0.4)` (outline) → `--c2-theme--focus-ring`
- `--c2-toggletip__button__focus--outline-offset` = `2px` (pixel)
#### icon
- `--c2-toggletip__icon--size` = `16px` (pixel) — Width and height of the icon.
#### root
- `--c2-toggletip--background-color` = `#ffffff` (color) → `--c2-theme--color-surface` — Surface of the bubble.
- `--c2-toggletip--color` = `#18181b` (color) → `--c2-theme--color-on-surface` — Text colour in the bubble.
- `--c2-toggletip--border` = `1px solid #e4e4e7` (border) → `--c2-theme--color-outline-variant`
- `--c2-toggletip--border-radius` = `8px` (border-radius) → `--c2-theme--radius-lg`
- `--c2-toggletip--box-shadow` = `0 8px 24px rgba(24, 24, 27, 0.08)` (box-shadow) → `--c2-theme--shadow-md`
- `--c2-toggletip--font-size` = `14px` (font-size) → `--c2-theme--font-size-md`
- `--c2-toggletip--font-family` (font-family)
- `--c2-toggletip--line-height` = `1.5` (line-height)
- `--c2-toggletip--padding-top` = `12px` (padding)
- `--c2-toggletip--padding-right` = `14px` (padding)
- `--c2-toggletip--padding-bottom` = `12px` (padding)
- `--c2-toggletip--padding-left` = `14px` (padding)
- `--c2-toggletip--max-width` = `280px` (pixel)
- `--c2-toggletip--offset` = `6px` (pixel) — Distance between the button and the tip of the arrow.
- `--c2-toggletip--transition-duration` = `120ms` (time) → `--c2-theme--motion-scale`
- `--c2-toggletip--enter-transform` = `scale(0.96)` (transform) — Start of the enter animation.
#### arrow
- `--c2-toggletip__arrow--size` = `10px` (pixel) — Side of the arrow square; `0px` hides it.

Examples: `get_examples` with `tag: "c2-toggletip"` (10 available, including gallery variants).

```
### 2026-12-15T16:33:20Z get_component {"tag":"c2-truncate"}
```
# Truncate (c2-truncate)
Clamps text to a number of lines, with an optional Show more button.

`c2-truncate` clamps its text to a number of lines and ends it with an ellipsis. The line count is the CSS variable `--c2-truncate__content--line-clamp` (3 by default, `1` for a single line), so it can change per breakpoint. The element measures whether the text really overflows, and only then does `expandable` add a Show more / Show less button (`more-label` and `less-label` rename it, `expanded` opens it from code). Text that fits is left alone. The full text always stays in the accessibility tree. Whether the text is clamped is the read-only `truncated` property, the `truncation-change` event and the `:state(truncated)` custom state.

Use it to:
- Limit long text to a few lines with a show more button.
- Clamp a description to two lines with an ellipsis.
- Let users expand a truncated paragraph to read it all.
- Keep cards uniform by cutting text after a number of lines.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Data display · Docs: https://code2nguyen.github.io/web-components/components/truncate
- Register: `import '@c2n/components/truncate'` · Class: `import { Truncate } from '@c2n/components/truncate'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `expandable` | `boolean` | `false` | Adds a "Show more" / "Show less" button when the text overflows its clamp. |
| `expanded` | `boolean` | `false` | Shows the whole text. The button sets it; set it yourself to open or close the text programmatically. |
| `more-label` | `string` | `''` | Label of the button while collapsed. Empty uses the translated "Show more" message. |
| `less-label` | `string` | `''` | Label of the button while expanded. Empty uses the translated "Show less" message. |

### Slots

| Slot | Description |
| --- | --- |
| `(default)` | Text to truncate. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `truncation-change` | `CustomEvent<boolean>` | Fired when the text starts or stops overflowing its clamp; `detail` is the new `truncated` value. |
| `toggle` | `ToggleEvent` | Fired after `expanded` changes from the button (`newState` is `open` or `closed`). |

### Properties (set from script)

No attribute: assign them on the element (`el.renderCell = …`), or bind them as properties in a framework.

| Property | Type | Description |
| --- | --- | --- |
| `truncated` (read-only) | `boolean` | Whether the text overflows its clamp, i.e. there is more to show than the collapsed lines. Read-only. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `content` | The clamped text container wrapping the default slot; the clamp applies to the text assigned to it. |
| `toggle` | The "Show more" / "Show less" button, rendered when `expandable` is set and the text overflows. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### content
- `--c2-truncate__content--line-clamp` = `3` (number) — Number of visible lines while collapsed.
- `--c2-truncate__content--color` = `inherit` (color)
- `--c2-truncate__content--font-size` = `inherit` (pixel)
- `--c2-truncate__content--line-height` = `inherit` (line-height)
#### toggle
- `--c2-truncate__toggle--margin-top` = `4px` (pixel)
- `--c2-truncate__toggle--padding` = `0` (padding)
- `--c2-truncate__toggle--color` = `rgb(2, 101, 220)` (color) → `--c2-theme--color-primary`
- `--c2-truncate__toggle--background-color` = `transparent` (color)
- `--c2-truncate__toggle--font-size` = `14px` (pixel) → `--c2-theme--font-size-md`
- `--c2-truncate__toggle--font-weight` = `500` (font-weight) → `--c2-theme--font-weight-medium`
- `--c2-truncate__toggle--border-radius` = `4px` (border-radius) → `--c2-theme--radius-sm`
- `--c2-truncate__toggle--text-decoration` = `none` (text-decoration)
*hover*
- `--c2-truncate__toggle__hover--color` (color)
- `--c2-truncate__toggle__hover--text-decoration` = `underline` (text-decoration)
*focus*
- `--c2-truncate__toggle__focus--outline` = `2px solid rgba(2, 101, 220, 0.4)` (outline) → `--c2-theme--focus-ring`
- `--c2-truncate__toggle__focus--outline-offset` = `2px` (pixel)

## Presets

- **Excerpt** — Two quiet lines and an underlined Read more (5 variables)
- **Single line** — One line, for a table cell or a list row (1 variables)
- **Pill button** — Four lines and a tinted pill toggle (7 variables)

Use `get_presets` for the values, `generate_variant` with `preset` to turn one into code.

Examples: `get_examples` with `tag: "c2-truncate"` (9 available, including gallery variants).

```
### 2026-12-15T16:33:21Z get_component {"tag":"c2-badge"}
```
# Badge (c2-badge)
Tinted pill for status text, counts and dots, optionally pinned to a corner of another element.

`c2-badge` labels a state in a small tinted pill. Six `tone`s carry meaning (neutral, primary, success, warning, danger, info) and each is a background/text variable pair, so a design system recolours them without touching markup. Give it a `count` to show a number clamped at `max` (`99+`), or `dot` for a presence indicator that can `pulse`. Put an element in the `anchor` slot and the badge pins itself to one of its corners chosen with `placement`, the classic notification count on an icon button. `--c2-badge--background` and `--c2-badge--color` override whichever tone is active.

Use it to:
- Label an item's status with a small coloured pill.
- Show an unread count pinned to the corner of an icon.
- Mark items as new, beta, failed or approved with a tinted label.
- Display a small notification dot on another element.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Data display · Docs: https://code2nguyen.github.io/web-components/components/badge
- Register: `import '@c2n/components/badge'` · Class: `import { Badge } from '@c2n/components/badge'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `tone` | `BadgeTone` | `'neutral'` | Colour role of the badge. |
| `count` | `number \| undefined` | `undefined` | Number to display instead of the slotted text. Hidden when it is `0` unless `show-zero` is set. |
| `max` | `number` | `99` | Upper bound for `count`; larger values render as `<max>+`. |
| `show-zero` | `boolean` | `false` | Keeps a `count` of `0` visible. |
| `dot` | `boolean` | `false` | Renders a small dot without text. |
| `pulse` | `boolean` | `false` | Animates a fading ring around a `dot` badge to draw attention. |
| `placement` | `BadgePlacement` | `'top-right'` | Corner of the `anchor` element the badge is pinned to. |
| `overlap` | `BadgeOverlap` | `'rectangular'` | Shape of the anchor: `circular` pulls the badge onto the edge of a round anchor instead of its bounding-box corner. |

### Slots

| Slot | Description |
| --- | --- |
| `(default)` | Label text. Ignored while `count` or `dot` is set. |
| `prefix-icon` | Icon shown before the text, sized by `--c2-badge__icon--size`. |
| `anchor` | Element the badge is pinned to. When filled the badge becomes an overlay at the `placement` corner. |

### Properties (set from script)

No attribute: assign them on the element (`el.renderCell = …`), or bind them as properties in a framework.

| Property | Type | Description |
| --- | --- | --- |
| `displayCount` (read-only) | `string` | Text shown for `count`, clamped at `max`. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `badge` | The visible badge pill or dot, including its anchored overlay positioning. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### root
- `--c2-badge--height` = `20px` (pixel)
- `--c2-badge--min-width` = `20px` (pixel) — Keeps single digits round.
- `--c2-badge--padding-left` = `6px` (padding)
- `--c2-badge--padding-right` = `6px` (padding)
- `--c2-badge--gap` = `4px` (pixel) — Space between the icon and the text.
- `--c2-badge--border-radius` = `999px` (border-radius) → `--c2-theme--radius-full`
- `--c2-badge--border` = `none` (border) — Set a border for an outlined look, together with a transparent background.
- `--c2-badge--box-shadow` (box-shadow)
- `--c2-badge--background` (background) — Overrides the tone background.
- `--c2-badge--color` (color) — Overrides the tone text colour.
- `--c2-badge--font-family` = `inherit` (font-family)
- `--c2-badge--font-size` = `12px` (font-size) → `--c2-theme--font-size-sm`
- `--c2-badge--font-weight` = `500` (font-weight) → `--c2-theme--font-weight-medium`
- `--c2-badge--line-height` = `1` (line-height)
- `--c2-badge--letter-spacing` (pixel)
- `--c2-badge--text-transform` = `none` (text-transform)
#### icon
- `--c2-badge__icon--size` = `12px` (pixel) — Width and height of the icon.
#### neutral
- `--c2-badge__neutral--background` = `#f4f4f5` (background) → `--c2-theme--color-surface-container`
- `--c2-badge__neutral--color` = `#52525b` (color) → `--c2-theme--color-on-surface-variant-strong`
#### primary
- `--c2-badge__primary--background` = `#edf1fe` (background) → `--c2-theme--color-primary-container`
- `--c2-badge__primary--color` = `#0265dc` (color) → `--c2-theme--color-primary`
#### success
- `--c2-badge__success--background` = `#dcfce7` (background)
- `--c2-badge__success--color` = `#166534` (color)
#### warning
- `--c2-badge__warning--background` = `#fef3c7` (background)
- `--c2-badge__warning--color` = `#92400e` (color)
#### danger
- `--c2-badge__danger--background` = `#fee2e2` (background) → `--c2-theme--color-error`
- `--c2-badge__danger--color` = `#dc2626` (color) → `--c2-theme--color-error`
#### info
- `--c2-badge__info--background` = `#e0f2fe` (background)
- `--c2-badge__info--color` = `#075985` (color)
#### dot
- `--c2-badge__dot--size` = `8px` (pixel) — Diameter of the `dot` badge; its colour is the tone text colour.
#### pulse
- `--c2-badge__pulse--animation-duration` = `1.5s` (time) → `--c2-theme--motion-scale` — Length of one `pulse` cycle; respects reduced motion.
#### anchor
- `--c2-badge__anchor--border` = `2px solid #ffffff` (border) → `--c2-theme--color-surface` — Ring around an anchored badge, in the page background colour. Drawn outside a `dot`.
- `--c2-badge__anchor--offset-x` = `0px` (pixel) — Moves an anchored badge inwards horizontally (`14.6%` with `overlap="circular"`).
- `--c2-badge__anchor--offset-y` = `0px` (pixel) — Moves an anchored badge inwards vertically (`14.6%` wit
```
### 2026-12-15T16:33:21Z get_component {"tag":"c2-relative-time"}
```
# Relative Time (c2-relative-time)
Time relative to now, such as "3 minutes ago" or "in 2 days", that keeps itself current and shows the full date on hover.

`c2-relative-time` phrases a moment relative to now with `Intl.RelativeTimeFormat`: the largest unit that fits ("42 seconds ago", "in 3 hours", "yesterday", "2 weeks ago"), rounded to the nearest unit. It redraws exactly when the rounded value changes, so a feed full of timestamps stays current without polling; `no-update` draws it once. `date` takes an ISO 8601 string or a millisecond timestamp in markup and a `Date` from script. `format` sets the length (`long`, `short`, `narrow`), `numeric="always"` keeps a number where `auto` says "yesterday" or "now", `min-unit` sets the smallest unit counted (`min-unit="minute"` reads "now" for anything under a minute away instead of counting seconds, and redraws at most once a minute), and `locale` picks the language, falling back to the nearest `lang` attribute and then the browser's. The phrase sits in a `<time>` element whose `datetime` is the exact instant and whose hover title is the full date and time. Until `date` holds a valid date, the default slot shows instead, for a fallback such as "Never".

Use it to:
- Show when something happened as a phrase like five minutes ago.
- Display timestamps that update themselves as time passes.
- Show a relative date with the exact date available on hover.
- Display how long until a deadline, such as in two days.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Data display · Docs: https://code2nguyen.github.io/web-components/components/relative-time
- Register: `import '@c2n/components/relative-time'` · Class: `import { RelativeTime } from '@c2n/components/relative-time'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `date` | `Date \| string \| number \| undefined` | `undefined` | The moment to describe: an ISO 8601 string or a millisecond timestamp in markup, or a `Date` from script. |
| `format` | `RelativeTimeFormat` | `'long'` | Length of the phrase: `long` ("3 minutes ago"), `short` ("3 min. ago") or `narrow` ("3m ago" in some locales). |
| `numeric` | `RelativeTimeNumeric` | `'auto'` | `auto` uses words such as "yesterday", "tomorrow" and "now"; `always` keeps a number ("1 day ago"). |
| `locale` | `string` | `''` | BCP 47 locale of the phrase and the full date. Empty uses the nearest `lang` attribute, then the browser's language. |
| `min-unit` | `RelativeTimeUnit` | `'second'` | Smallest unit counted: `second`, `minute`, `hour`, `day`, `week`, `month` or `year`. With `minute`, a date less than a minute away reads as "now" and the phrase never counts seconds, so it redraws at most once a minute. |
| `no-update` | `boolean` | `false` | Draw the phrase once and stop updating it as time passes. |

### Slots

| Slot | Description |
| --- | --- |
| `(default)` | Fallback content shown while `date` is unset or not a valid date. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `time` | The `<time>` element holding the phrase, with the machine-readable `datetime` and the full date as its title. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### root
- `--c2-relative-time--color` = `inherit` (color) — Colour of the phrase; inherits the surrounding text colour.
- `--c2-relative-time--font-size` = `inherit` (font-size) — Size of the phrase.
- `--c2-relative-time--font-weight` = `inherit` (font-weight) — Weight of the phrase.
- `--c2-relative-time--font-variant-numeric` = `tabular-nums` (string) — Digit style; tabular digits keep a ticking value from shifting the text after it.
- `--c2-relative-time--white-space` = `nowrap` (string) — Whether the phrase may wrap between its words.

## Presets

- **Caption** — Small secondary text for feed and card metadata (2 variables)
- **Emphasis** — Bold phrase that stands out in a sentence (1 variables)
- **Compact** — Narrow format for tight table cells (1 variables)

Use `get_presets` for the values, `generate_variant` with `preset` to turn one into code.

Examples: `get_examples` with `tag: "c2-relative-time"` (12 available, including gallery variants).

```
### 2026-12-15T16:33:21Z get_component {"tag":"c2-format-date"}
```
# Format Date (c2-format-date)
A date and time formatted for the reader's language and, optionally, a fixed time zone.

`c2-format-date` shows a moment with `Intl.DateTimeFormat`, so the same markup reads "October 14, 2026" in English, "14 octobre 2026" in French and "2026年10月14日" in Japanese. Pick a preset length with `date-style` and `time-style` (`full`, `long`, `medium`, `short`), or name the fields to show (`weekday`, `year`, `month`, `day`, `hour`, `minute`, `second`, `time-zone-name`, `era`); the presets win when both are given, because `Intl` cannot mix them, and with neither the date shows in the `medium` style. `time-zone` takes an IANA name such as `UTC` or `Asia/Ho_Chi_Minh`, otherwise the reader's own zone is used; set it when the page is rendered on a server so the text does not change on hydration. `hour-format` forces a `12` or `24`-hour clock, and `locale` picks the language, falling back to the nearest `lang` attribute and then the browser's. `date` takes an ISO 8601 string or a millisecond timestamp in markup and a `Date` from script; the text sits in a `<time>` element whose `datetime` is the exact instant. Until `date` holds a valid date, the default slot shows instead, for a fallback such as "No date". For "3 minutes ago", use `c2-relative-time`.

Use it to:
- Show a timestamp in the reader's own language and date conventions.
- Display when something happened in a specific time zone.
- Render dates consistently without writing formatting code in the app.
- Pick a short, medium or long date and time style per locale.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Data display · Docs: https://code2nguyen.github.io/web-components/components/format-date
- Register: `import '@c2n/components/format-date'` · Class: `import { FormatDate } from '@c2n/components/format-date'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `date` | `Date \| string \| number \| undefined` | `undefined` | The moment to show: an ISO 8601 string or a millisecond timestamp in markup, or a `Date` from script. |
| `date-style` | `FormatDateStyle \| ''` | `''` | Preset length of the date: `full` ("Wednesday, October 14, 2026"), `long`, `medium` or `short` ("10/14/26"). |
| `time-style` | `FormatDateStyle \| ''` | `''` | Preset length of the time: `full`, `long`, `medium` ("3:05:09 PM") or `short` ("3:05 PM"). Empty shows no time unless a time field is set. |
| `weekday` | `FormatDateTextWidth \| ''` | `''` | Day of the week: `long` ("Wednesday"), `short` ("Wed") or `narrow` ("W"). Ignored when a style is set. |
| `era` | `FormatDateTextWidth \| ''` | `''` | Era: `long` ("Anno Domini"), `short` ("AD") or `narrow` ("A"). Ignored when a style is set. |
| `year` | `FormatDateNumeric \| ''` | `''` | Year: `numeric` ("2026") or `2-digit` ("26"). Ignored when a style is set. |
| `month` | `FormatDateMonth \| ''` | `''` | Month: `numeric`, `2-digit`, `long` ("October"), `short` ("Oct") or `narrow` ("O"). Ignored when a style is set. |
| `day` | `FormatDateNumeric \| ''` | `''` | Day of the month: `numeric` or `2-digit`. Ignored when a style is set. |
| `hour` | `FormatDateNumeric \| ''` | `''` | Hour: `numeric` or `2-digit`. Ignored when a style is set. |
| `minute` | `FormatDateNumeric \| ''` | `''` | Minute: `numeric` or `2-digit`. Ignored when a style is set. |
| `second` | `FormatDateNumeric \| ''` | `''` | Second: `numeric` or `2-digit`. Ignored when a style is set. |
| `time-zone-name` | `FormatDateTimeZoneName \| ''` | `''` | Time zone name: `short` ("PST"), `long`, `shortOffset` ("GMT-8"), `longOffset`, `shortGeneric` or `longGeneric`. Ignored when a style is set. |
| `time-zone` | `string` | `''` | IANA time zone the date is shown in, such as `UTC` or `Europe/Paris`. Empty uses the reader's time zone. |
| `hour-format` | `FormatDateHourFormat` | `'auto'` | Clock: `auto` follows the locale, `12` shows AM/PM, `24` a 24-hour clock. |
| `locale` | `string` | `''` | BCP 47 locale of the text. Empty uses the nearest `lang` attribute, then the browser's language. |

### Slots

| Slot | Description |
| --- | --- |
| `(default)` | Fallback content shown while `date` is unset or not a valid date. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `time` | The `<time>` element holding the formatted date, with the machine-readable `datetime`. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### root
- `--c2-format-date--color` = `inherit` (color) — Colour of the text; inherits the surrounding text colour.
- `--c2-format-date--font-size` = `inherit` (font-size) — Size of the text.
- `--c2-format-date--font-weight` = `inherit` (font-weight) — Weight of the text.
- `--c2-format-date--font-variant-numeric` = `tabular-nums` (string) — Digit style; tabular digits line dates up in a column.
- `--c2-format-date--white-space` = `nowrap` (string) — Whether the text may wrap between its words.

## Presets

- **Caption** — Small secondary text for bylines and card metadata (2 variables)
- **Headline** — Large bold date for an event or a due date (2 variables)
- **Timestamp** — Short date and time with tabular digits for table cells (2 variables)

Use `get_presets` for the values, `generate_variant` with `preset` to turn one into code.

Examples: `get_examples` with `tag: "c2-format-date"` (12 available, including gallery variants).

```
### 2026-12-15T16:33:21Z get_component {"tag":"c2-format-number"}
```
# Format Number (c2-format-number)
A number formatted for its locale: currency, percent, units, compact counts and byte sizes, from Intl.NumberFormat.

`c2-format-number` writes a number the way its reader expects it, with `Intl.NumberFormat`: grouping and decimals of the locale ("1,234.5" in English, "1 234,5" in French), and `type` for what it counts: `currency` (with `currency`, `currency-display` and `currency-sign="accounting"` for parentheses on losses), `percent` (0.25 reads "25%"), `unit` (any unit `Intl` knows, such as `kilometer-per-hour` or `celsius`) and `bytes`, scaled to the largest unit that fits ("1.5 MB"; `binary` steps by 1024). `notation="compact"` shortens large counts to "1.2K" or "1.2 thousand", the digit attributes (`minimum-fraction-digits`, `maximum-significant-digits`…) and `sign-display` work as in `Intl`, and `no-grouping` drops the separators for years and IDs. `locale` picks the language, falling back to the nearest `lang` attribute and then the browser's. The digits sit in a `<data>` element whose `value` is the raw number, and a shortened display carries the full figure as its hover title. The currency symbol, unit and compact suffix are the `unit` part, so `--c2-format-number__unit--*` can set them smaller or lighter than the digits, and `--c2-format-number__negative--color` / `__positive--color` colour losses and gains. To show a change, with an arrow and the good or bad colour, use its companion `c2-delta`. Until `value` holds a number, the default slot shows instead, for a fallback such as "—".

Use it to:
- Show a price with the correct currency symbol for the locale.
- Display large counts compactly, like 1.2K followers or 3M views.
- Show file sizes in readable bytes, kilobytes or megabytes.
- Format percentages and measurement units for the reader's language.
- Write an amount of money inside a sentence, formatted for the locale.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Data display · Docs: https://code2nguyen.github.io/web-components/components/format-number
- Register: `import '@c2n/components/format-number'` · Class: `import { FormatNumber } from '@c2n/components/format-number'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `number \| string \| undefined` | `undefined` | The number to format: a number from script, or a numeric string such as `1234.5` in markup. |
| `type` | `FormatNumberType` | `'decimal'` | `decimal`, `currency` (with `currency`), `percent` (0.25 reads "25%"), `unit` (with `unit`) or `bytes` (1536 reads "1.5 kB"). |
| `notation` | `FormatNumberNotation` | `'standard'` | `standard`, `compact` ("1.2K"), `scientific` ("1.2E3") or `engineering`. |
| `compact-display` | `FormatNumberCompactDisplay` | `'short'` | Length of the compact suffix: `short` ("1.2K") or `long` ("1.2 thousand"). |
| `currency` | `string` | `'USD'` | ISO 4217 currency code for `type="currency"`, such as `EUR` or `JPY`; its own decimals are used. |
| `currency-display` | `FormatNumberCurrencyDisplay` | `'symbol'` | How the currency is named: `symbol` ("$"), `narrowSymbol`, `code` ("USD") or `name` ("US dollars"). |
| `currency-sign` | `FormatNumberCurrencySign` | `'standard'` | `accounting` writes a negative amount in parentheses where the locale does. |
| `unit` | `string` | `''` | For `type="unit"`, a unit `Intl.NumberFormat` knows (`kilometer-per-hour`, `celsius`, `liter`); for `type="bytes"`, `byte` (default) or `bit`. |
| `unit-display` | `FormatNumberUnitDisplay` | `'short'` | How the unit is named: `short` ("5 km/h"), `narrow` ("5km/h") or `long` ("5 kilometers per hour"). |
| `sign-display` | `FormatNumberSignDisplay` | `'auto'` | When to show the sign: `auto`, `always`, `exceptZero` (a "+" on gains, none on zero), `negative` or `never`. |
| `no-grouping` | `boolean` | `false` | Drop the thousands separators, for years, IDs and codes. |
| `binary` | `boolean` | `false` | For `type="bytes"`, steps of 1024 instead of 1000, still labelled kB, MB… as Windows does. |
| `minimum-integer-digits` | `number \| undefined` | `undefined` | Pad the integer part with leading zeros to this many digits (1–21). |
| `minimum-fraction-digits` | `number \| undefined` | `undefined` | Fewest decimals to show (0–100); pads with zeros. |
| `maximum-fraction-digits` | `number \| undefined` | `undefined` | Most decimals to show (0–100); rounds the rest. |
| `minimum-significant-digits` | `number \| undefined` | `undefined` | Fewest significant digits (1–21); takes precedence over the fraction digits. |
| `maximum-significant-digits` | `number \| undefined` | `undefined` | Most significant digits (1–21); takes precedence over the fraction digits. |
| `locale` | `string` | `''` | BCP 47 locale of the number. Empty uses the nearest `lang` attribute, then the browser's language. |

### Slots

| Slot | Description |
| --- | --- |
| `(default)` | Fallback content shown while `value` is unset or not a number. |

### Properties (set from script)

No attribute: assign them on the element (`el.renderCell = …`), or bind them as properties in a framework.

| Property | Type | Description |
| --- | --- | --- |
| `formatOptions` (read-only) | `FormatNumberOptions` | The options this element's attributes describe, for formatNumber. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `number` | The `<data>` element holding the formatted number, with the raw value as its `value`. |
| `unit` | Each currency symbol, unit name, percent sign or compact suffix ("K", "million") inside the number. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### root
- `--c2-format-number--color` = `inherit` (color) — Colour
```
### 2026-12-15T16:33:22Z get_component {"tag":"c2-copy-button"}
```
# Copy Button (c2-copy-button)
Button that copies text to the clipboard — the element it sits in, another element by id, or a literal string.

`c2-copy-button` puts text on the clipboard. Drop it inside the element you want to copy and that is all the configuration it needs: it copies its parent, and leaves its own label out of the result. Point it at something else with `for` (the `id` of the source), or hand it the exact string with `value`. It reads each source the way that source stores its text — the code of a `c2-code-viewer`, the `value` of an input or `c2-text-field`, the rendered text of anything else — so copying a highlighted snippet gives you the code, not a wall of token spans. By default the button stays out of the way until you hover its source, and `pin` parks it in a corner where it stays put even while the source scrolls.

Use it to:
- Let users copy text, a code snippet or a link with one click.
- Copy an API key or ID to the clipboard and confirm it was copied.
- Copy the content of the surrounding element.
- Add a copy action next to a value users need to paste elsewhere.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Buttons · Docs: https://code2nguyen.github.io/web-components/components/copy-button
- Register: `import '@c2n/components/copy-button'` · Class: `import { CopyButton } from '@c2n/components/copy-button'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string \| undefined` | `undefined` | Literal text to copy. Takes precedence over `for` and over the parent element. |
| `for` | `string \| undefined` | `undefined` | `id` of the element to copy, looked up in the containing document or shadow root. Overrides the parent element. |
| `disabled` | `boolean` | `false` | Disables the button: no pointer events, no focus, reduced opacity. |
| `copied` | `boolean` | `false` | True for `copied-duration` after a successful copy. Reflected, so `c2-copy-button[copied]` is styleable. |
| `copied-duration` | `number` | `2000` | How long the `copied` state lasts, in ms. |
| `label` | `string` | `''` | Accessible name of the button while idle. Defaults to "Copy" in the nearest `lang` (English, or a language the app adds). |
| `copied-label` | `string` | `''` | Accessible name (and `copied-label` fallback) after a successful copy. Defaults to "Copied" in the nearest `lang`. |
| `reveal` | `'hover' \| 'always'` | `'hover'` | `hover` (default) keeps the button transparent until the pointer is over its source, or keyboard focus lands inside it. `always` shows it permanently. A hover-only button still appears on keyboard focus and on devices with no hover at all.  The `copied` confirmation deliberately does *not* hold it on screen: once the pointer leaves, the button fades out with the check still on it and resets off-screen, so the icon never flips back to `copy` on a button the user has already walked away from. |
| `pin` | `CopyButtonPin \| '' \| undefined` | `undefined` | Pins the button to a corner of its containing block, staying put while the source scrolls under it.  The bare attribute means `top-right`. The containing block must be positioned (`position: relative` on the element the button sits in), as with any absolutely positioned child. |

### Slots

| Slot | Description |
| --- | --- |
| `(default)` | Optional label beside the icon. Empty by default, which gives an icon-only button. |
| `copy-icon` | Replaces the default copy icon. |
| `copied-icon` | Replaces the default check icon shown after a copy. |
| `copied-label` | Replaces the default slot's text while in the `copied` state. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `copy-error` | `CustomEvent<{ error: unknown }>` | Fired when the clipboard write failed (denied permission, or no clipboard at all). |
| `copied` | `CustomEvent<{ text: string }>` | Fired after the text reached the clipboard. `detail.text` is what was copied. |

### Properties (set from script)

No attribute: assign them on the element (`el.renderCell = …`), or bind them as properties in a framework.

| Property | Type | Description |
| --- | --- | --- |
| `sourceElement` (read-only) | `HTMLElement \| null` | The element the text is read from: `for` by id, else the light-DOM parent.  `parentElement` is deliberate — a button slotted into another custom element should copy the element it was authored inside, not whatever shadow-DOM node it happens to be rendered in. |
| `text` (read-only) | `string` | The text that would be copied right now. |

### Methods

| Method | Signature | Description |
| --- | --- | --- |
| `copy()` | `() => Promise<boolean>` | Copies `text` to the clipboard and enters the `copied` state. Returns false when the write failed. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `button` | The native button that performs the copy action. |
| `icon` | Wrapper that switches between the copy and copied icons. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### container
- `--c2-copy-button__container--background-color` (color)
- `--c2-copy-button__container--color` = `rgb(34, 34, 34)` (color) → `--c2-theme--color-on-surface`
- `--c2-copy-button__container--border` = `none` (border)
- `--c2-copy-button__container--border-radius` = `6px` (border-radius) → `--c2-theme--radius-md`
- `--c2-copy-button__container--height` = `28px` (pixel)
- `--c2-copy-button__container--min-width` = `28px` (pixel)
- `--c2-copy-button__container--padding-left` = `6px` (padding)
- `--c2-copy-button__container--padding-right` = `6px` (padding)
- `--c2-copy-button__container--gap` = `6px` (pixel)
- `--c2-copy-button__container--font-size` = `12px` (f
```
### 2026-12-15T16:33:22Z get_component {"tag":"c2-password-field"}
```
# Password Field (c2-password-field)
A password input with a show/hide toggle, a strength meter, a requirements checklist, a Caps Lock warning and a password generator.

`c2-password-field` is the password input of sign-in and sign-up forms. The eye button at the end of the field shows the password in clear text and hides it again, returning focus to the field; it is a toggle button (`aria-pressed`) named by `toggle-label`, the element's `revealed` property follows it and `reveal-change` reports it. `hide-toggle` removes the button. While Caps Lock is on and the password is hidden, a warning shows under the field (`caps-lock-text` replaces it, empty turns it off).

Use it to:
- Let users show or hide the password they type.
- Check a new password against requirements as it is typed.
- Indicate password strength during sign-up.
- Warn when Caps Lock is on and offer a generated password.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Inputs · Docs: https://code2nguyen.github.io/web-components/components/password-field
- Register: `import '@c2n/components/password-field'` · Class: `import { PasswordField } from '@c2n/components/password-field'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` | `''` | The password. Setting the attribute after the user has typed no longer updates it, like a native input. |
| `name` | `string` | `''` | Form field name: the password is submitted with the form under this name. |
| `placeholder` | `string` | `''` | Text shown while the field is empty. |
| `aria-label` | `string \| null` | `null` | Accessible name of the field. Defaults to the placeholder, then to "Password". |
| `autocomplete` | `string` | `'current-password'` | Autofill hint: `current-password` for a sign-in form, `new-password` for sign-up and reset forms. |
| `required` | `boolean` | `false` | The field must not be empty. |
| `minlength` | `number` | `-1` | Minimum length in characters. Also the length the built-in `length` requirement asks for (8 when unset). |
| `maxlength` | `number` | `-1` | Maximum length in characters. |
| `disabled` | `boolean` | `false` | Disables the field and its toggle. |
| `revealed` | `boolean` | `false` | Shows the password in clear text. The toggle flips it and fires `reveal-change`. |
| `hide-toggle` | `boolean` | `false` | Removes the show/hide toggle. |
| `meter` | `boolean` | `false` | Shows the strength meter under the field. |
| `requirements` | `(string \| PasswordRequirement)[]` | `[]` | Checklist shown under the field and checked as the user types: built-in ids (`length`, `lowercase`, `uppercase`, `number`, `symbol`), separated by semicolons as an attribute, or PasswordRequirement objects from script. |
| `strength-labels` | `string[]` | `[]` | Labels of the five strength scores, 0 to 4, separated by semicolons, or a JSON array. A missing or empty entry falls back to its message (`strength0` to `strength4`: "Too weak", "Weak", "Fair", "Good", "Strong"). |
| `generator` | `boolean` | `false` | Adds the generate button, which opens the password generator (loaded on first use). |
| `generator-options` | `PasswordGeneratorOptions \| undefined` | — | Where the generator starts: a PasswordGeneratorOptions object, as JSON for the attribute. |
| `error` | `boolean` | `false` | Marks the field invalid and shows `error-text` in place of `help`. |
| `error-text` | `string` | `''` | Message shown while `error` is set. |
| `help` | `string` | `''` | Helper text under the field. |
| `toggle-label` | `string` | `''` | Accessible name of the show/hide toggle. Its pressed state says whether the password is shown. Defaults to the `toggle` message ("Show password"). |
| `caps-lock-text` | `string` | — | Warning shown while Caps Lock is on. Reads as the `capsLock` message ("Caps Lock is on", in the page's language) until set; empty turns the warning off, and removing the attribute goes back to the message. |
| `requirements-message` | `string` | — | Message of the validity error while a requirement is unmet. Reads as the `requirementsUnmet` message until set; empty leaves the field valid (the checklist then only guides), and removing the attribute goes back to the message. |

### Slots

| Slot | Description |
| --- | --- |
| `prefix-icon` | Icon at the start of the field, e.g. a lock. |
| `show-icon` | Replaces the eye shown while the password is hidden. |
| `hide-icon` | Replaces the crossed-out eye shown while the password is revealed. |
| `supporting-text` | Rich helper content below the field. `help` and `error-text` are the plain-text shortcuts. |
| `generate-icon` | Replaces the wand of the generate button (`generator`). |
| `generator-actions` | Buttons of your own in the generator popover, before Use password: save to a vault, for example. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `reveal-change` | `CustomEvent<PasswordFieldRevealChangeDetail>` | The toggle showed or hid the password. Does not bubble. |
| `strength-change` | `CustomEvent<PasswordFieldStrengthChangeDetail>` | The strength score changed while typing. Does not bubble. |
| `input` | `InputEvent` | Re-dispatched from the inner input on every keystroke; `value` is already updated. |
| `change` | `Event` | Re-dispatched from the inner input when the value is committed (blur or Enter). |

### Properties (set from script)

No attribute: assign them on the element (`el.renderCell = …`), or bind them as properties in a framework.

| Property | Type | Description |
| --- | --- | --- |
| `scorer` | `(value: string) => number \| undefined` | Replaces scorePassword as the strength estimate. Returns 0 to 4. |
| `strength` (read-only) | `PasswordStrength` | The current strength, 0 to 4. |
| `requirementStates` (read-only) | `PasswordRequirementState[]` | Each requirement with whether the current
```
### 2026-12-15T16:33:22Z get_component {"tag":"c2-navigation-progress"}
```
# Navigation Progress (c2-navigation-progress)
The thin loading bar across the top of the page during a route change or a request: start() trickles it forward, done() fills it and fades it out.

`c2-navigation-progress` is the bar that runs across the top of a single-page application while the next route loads. `start()` shows it and trickles it forward in smaller and smaller steps, so it keeps moving without ever reaching the end; `done()` fills it and fades it out. Calling `start()` again while it fades begins a new run. For a framework that binds a "navigating" flag rather than calling methods, the `active` property is the same run: `true` starts it, `false` finishes it.

Use it to:
- Show a thin bar at the top of the page while a new route loads.
- Indicate that a background request is in progress without blocking.
- Trickle a loading line forward and finish it when navigation completes.
- Give feedback during client-side page transitions.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Feedback · Docs: https://code2nguyen.github.io/web-components/components/navigation-progress
- Register: `import '@c2n/components/progress/navigation-progress'` · Class: `import { NavigationProgress } from '@c2n/components/progress/navigation-progress'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `active` | `boolean` | `false` | Whether a run is under way: `true` shows the bar and trickles it forward, `false` fills it and fades it out. `start()` and `done()` set it. |
| `contained` | `boolean` | `false` | Draws the bar at the top of the nearest positioned ancestor instead of across the top of the viewport in the top layer. |
| `label` | `string` | `''` | Accessible name of the bar. Defaults to "Loading page" in the nearest `lang` (English, or a language the app adds). |

### Methods

| Method | Signature | Description |
| --- | --- | --- |
| `start()` | `() => void` | Shows the bar and starts trickling it forward. Does nothing while a run is under way. |
| `done()` | `() => void` | Fills the bar and fades it out. Does nothing when no run is under way. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `track` | The strip across the top that holds the bar, as wide as the viewport (or the container). |
| `indicator` | The bar itself, growing from the start edge of the track. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### root
- `--c2-navigation-progress--height` = `3px` (pixel) — Thickness of the bar.
- `--c2-navigation-progress--animation-duration` = `200ms` (time) → `--c2-theme--motion-scale` — How long the bar takes to fade in, to move to its next step, and to fill on `done()`.
- `--c2-navigation-progress--fade-duration` = `400ms` (time) — How long the full bar takes to fade out after `done()`.
#### indicator
- `--c2-navigation-progress__indicator--background-color` = `#0265dc` (color) → `--c2-theme--color-primary` — Colour of the bar.
- `--c2-navigation-progress__indicator--box-shadow` = `none` (shadow) — Glow under the bar, such as `0 0 8px #0265dc`.
- `--c2-navigation-progress__indicator--border-radius` = `0` (border-radius) — Rounds the ends of the bar.

Examples: `get_examples` with `tag: "c2-navigation-progress"` (11 available, including gallery variants).

```
### 2026-12-15T16:33:23Z get_component {"tag":"c2-description-list"}
```
# Description List (c2-description-list)
Read-only label and value pairs for a detail page, in columns that wrap with the available width.

Use it to:
- Show read-only labels and values on a detail page.
- Display a record's properties like status, owner and dates.
- Lay out field-value pairs in columns that wrap responsively.
- Summarise an order or customer's details at the top of a page.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Data display · Docs: https://code2nguyen.github.io/web-components/components/description-list
- Register: `import '@c2n/components/description-list'` · Class: `import { DescriptionList } from '@c2n/components/description-list'`
- Children: put `c2-description-group`, `c2-description-item`, `c2-description-value` inside it (see the Composition section and get_examples).

## c2-description-list

Read-only key/value pairs for a detail page: the Descriptions of antd and the DescriptionList of Polaris. Each
`c2-description-item` child is one pair. The items flow into as many columns as fit, up to
`--c2-description-list__grid--columns`, each at least `--c2-description-list__grid--min-column-width` wide, so the
same markup is three columns on a wide page and one on a phone without a media query. An item spans the full row
with `--c2-description-item--grid-column: 1 / -1`.

Whether a label sits above its value or beside it is CSS too: `--c2-description-item__label--width` set to a
length puts the label beside the value, and the value still wraps under it when the item is narrower than the
label plus `--c2-description-item__value--min-width`. Set the item variables on the list and every item inherits them.

Items with several values (`c2-description-value` children) line up in columns; `value-labels` names those
columns in a header row and `label-heading` heads the label column. Style the row through `--c2-description-list__value-header--*`
(or the `value-header` part), or hide it with `--c2-description-list__value-header--display: none`. The header hides itself when the values stack,
and each value then shows its column name. A list with value columns lays its items out in a single column.

Items with several values also compare them, for a comparison matrix or the two versions of a record:
`highlight="max"` or `"min"` marks the best value of each item (an item's own `highlight` overrides the list's, so
a price can be `min` in a list of `max`), `highlight="different"` marks every value that differs from the first
column, and `differences-only` hides the items whose values are all equal. Each item whose values differ carries
the custom state `different` (`c2-description-item:state(different)`), and each highlighted value the state
`highlighted`. `selected-column` marks one value column, and `column-selectable` turns the column names into
toggle buttons that select it and fire `selection-change`.

`c2-description-group` children (imported from `@c2n/components/description-list/description-group`) are titled
sections of items, collapsible if wanted: a record's properties by topic, or the steps of a calculation closed by
`kind="subtotal"` items and a `kind="total"`. With an `editor` on its
items the list is a property inspector, each value editable in place (see `c2-description-item`); put an "Add
property" button in the `actions` slot.

The list is exposed as a `list` and every item as a `listitem` holding a `term` and its `definition`.

```html
<c2-description-list aria-label="Customer">
  <c2-description-item label="Name">Ada Lovelace</c2-description-item>
  <c2-description-item label="Email">ada@example.com</c2-description-item>
  <c2-description-item label="Plan">Business</c2-description-item>
</c2-description-list>
```

### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `value-labels` | `string[]` | `[]` | Names of the value columns, for items with `c2-description-value` children. Separate them with `;` in the attribute. |
| `label-heading` | `string` | `''` | Heading of the label column, shown before the `value-labels`. |
| `highlight` | `DescriptionHighlight` | `''` | Marks values of the items with several: `max` or `min` the best numeric value of each item, `different` every value that differs from the first column. An item's own `highlight` overrides it. The number compared is the first one in each value's `value` attribute, else in its text (`1,240.50` reads as 1240.5); set `value` when the text holds several numbers, a unit to convert or a decimal comma. A highlighted value in the selected column shows the highlight. |
| `differences-only` | `boolean` | `false` | Hides the items whose `c2-description-value`s are all equal. Items with a single value always show. |
| `selected-column` | `number \| null` | `null` | Index of the selected value column, whose values carry the `selected` state; `null` when none is. While the values stack the column names hide, so a narrow layout selects through this property rather than the buttons. |
| `column-selectable` | `boolean` | `false` | Turns the column names of `value-labels` into toggle buttons that set `selected-column`. |

### Slots

| Slot | Description |
| --- | --- |
| `(default)` | The `c2-description-item` pairs. |
| `heading` | Title shown above the pairs, such as `<h3>Billing details</h3>`. |
| `actions` | Controls shown at the end of the header row, such as an Edit button. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `selection-change` | `CustomEvent` | A column name was pressed with `column-selectable` set. `detail.column` is the new `selected-column`, or `null` once it is pressed again. Does not bubble. |

### CSS parts

3 parts for `::part()`: `header`, `grid`, `value-header`.

### CSS variables

29 variables, by part: grid (4), container (5), header (7), value-header (7), value-header/cell (6).

## c2-description-item
```
### 2026-12-15T16:33:23Z get_component {"tag":"c2-tabs"}
```
# Tabs (c2-tabs)
Tab strip that shows one content panel at a time.

`c2-tabs` pairs a row of `c2-tab` headers with content panels. Every `<c2-tab for="…">` child becomes a tab; every other child is a panel and is shown when its `id` matches the tab's `for`. Set the initial tab with `selected-tab`, or leave it out to start on the first enabled tab. The strip is a proper `tablist`: Left/Right arrows, Home and End move between tabs (disabled tabs are skipped), Enter and Space activate. Tab labels are slotted content, so an icon component (`c2-feather-*`, `c2-mat-icon`) or an inline SVG can sit next to, or instead of, the text; give icon-only tabs an `aria-label`. It fires `change` (`detail.value`) after a user picks a tab; listen for the cancelable `tab-change` from a `c2-tab` and call `preventDefault()` to veto a switch.

Use it to:
- Switch between several content panels within the same page.
- Organize settings into sections where one panel shows at a time.
- Group related views without navigating to a new URL.
- Move between panel headers with the arrow keys accessibly.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Navigation · Docs: https://code2nguyen.github.io/web-components/components/tabs
- Register: `import '@c2n/components/tabs'` · Class: `import { Tabs } from '@c2n/components/tabs'`
- Children: put `c2-tab` inside it (see the Composition section and get_examples).

## c2-tabs

Tab strip that shows one content panel at a time.

Light-DOM children are split in two groups: every `<c2-tab for="…">` becomes a tab in the header,
every other child is a panel whose `id` matches a tab's `for`. Only the panel of the selected tab is
shown. The header is a `tablist`: Arrow keys, Home and End move between tabs, Enter and Space
activate the focused one.

The strip assigns its children to its slots itself (manual slot assignment), so neither the tabs nor the
panels need a `slot` attribute and none is written on them; a `slot="tab"` already in the markup is
harmless. Each panel sits in a wrapper of the shadow root; the shown one carries `role="tabpanel"` and is
labelled by its tab, and the others are `hidden="until-found"`: the browser's find-in-page (and a
text-fragment link) still finds the text of every enabled tab and selects that tab, firing
`selection-change` as a click does. Where `until-found` is unsupported the other panels are simply hidden.
A panel that carries its own `role` keeps it and the wrapper adds none. Without element reflection
(`ariaLabelledByElements`), the selected panel gets `role="tabpanel"` and `aria-labelledby` itself (and the
tab an `id` for it), unless the author wrote them.

A strip with more tabs than room (six tabs on a phone) sets `overflow="scroll"`: the tab list scrolls sideways, the
selected tab is scrolled into view whenever it changes, the arrow keys reach every tab, and an edge fades out on a
side where tabs are hidden (`--c2-tabs__fade--width`), as in `c2-tab-nav`. The scrollbar is hidden unless `--c2-tabs--scrollbar-width`
says otherwise.

`overflow="menu"` folds instead: the tabs that do not fit, from the end, go into a "More" menu after the strip, and
the selected tab never folds. Picking a tab from the menu selects it (through the same cancelable `tab-change` as a
click) and brings it back into the strip in place of another; the arrow keys, Home and End move onto folded tabs the
same way. Tabs keep their natural width in this mode (`--c2-tabs__tab--flex` does not stretch them). Style the
trigger through `--c2-tabs__more--*` or its `more` part. If `c2-menu` cannot be loaded, the strip scrolls instead. A server-rendered strip, which cannot
move its tabs between slots, scrolls instead.

Strips that share a `sync-key` move together: picking a tab in one selects the tab with the same label in every
other strip of the page with that key (a package manager, a language), and the choice is remembered in
`localStorage` and restored when the page loads again. That is how a set of code blocks keeps one switcher.

When the shadow root was server-rendered (declarative shadow DOM, which has no manual mode) the strip falls
back to writing `slot` on the tabs and the selected panel, and only that panel is rendered. The selected tab
matches `c2-tab:state(selected)`.

### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `aria-label` | `string \| null` | `null` | Accessible name for the tab list. |
| `selected-tab` | `string` | `''` | `for` value of the selected tab (and `id` of the visible panel). Falls back to the first enabled tab. |
| `sync-key` | `string` | `''` | Name of a group of strips that switch together. Picking a tab selects the tab with the same label (its `label`, else its `aria-label`, else its text) in every strip of the page with this key, and the label is remembered in `localStorage` under `c2n-tabs:<sync-key>`, so the strip opens on it on the next visit. A strip that has no tab with that label keeps its own. A remembered choice is applied once the tabs are slotted, in place of `selected-tab`. |
| `overflow` | `TabsOverflow` | `'visible'` | What happens when the tabs are wider than the strip. `visible` (default): they run past its edge. `scroll`: the tab list scrolls sideways, keeps the selected tab in view and fades the edges where tabs are hidden. `menu`: the tabs that do not fit fold into a "More" menu after the strip; the selected tab stays. |

### Slots

| Slot | Description |
| --- | --- |
| `tab` | The `<c2-tab>` children (assigned by the strip; no `slot` attribute needed). |
| `tab-content` | The panel of the selected tab, in a server-rendered shadow root only (assigned from the child whose `id` matches `selected-tab`). Otherwise each panel is assigned to a wrapper of its own; no `slot` attribute is needed either way. |

### Events

| Event | Type | Description |
| --- | --- | -
```
### 2026-12-15T16:33:24Z get_component {"tag":"c2-fieldset"}
```
# Fieldset (c2-fieldset)
Groups related controls under a legend, with a description, a group-level error and a disabled state that reaches every control inside.

`c2-fieldset` is the native `<fieldset>` and `<legend>` pair as a component: it groups related controls (a set of checkboxes, an address, the parts of a date) under a legend that assistive technology announces as the group's name. A `description` and an `error-text` describe the group, `required` marks the legend, and a `legend-action` slot holds a link or button at the end of the legend row. The group is a real `fieldset` in the shadow root, so the slotted controls sit inside it in the accessibility tree.

Use it to:
- Group related form controls under a shared legend.
- Disable a whole section of a form at once.
- Show one error message for a group of inputs.
- Describe a set of options with a heading screen readers announce.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Inputs · Docs: https://code2nguyen.github.io/web-components/components/fieldset
- Register: `import '@c2n/components/fieldset'` · Class: `import { Fieldset } from '@c2n/components/fieldset'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `legend` | `string` | `''` | Plain-text legend, the group's accessible name. The `legend` slot wins. |
| `description` | `string` | `''` | Plain-text description shown under the legend. The `description` slot wins. |
| `error-text` | `string` | `''` | An error for the group as a whole, e.g. "Choose at least one topic." The `error` slot wins. |
| `required` | `boolean` | `false` | Marks the legend with an asterisk (and "required" for screen readers). State `required` on the controls too. |
| `disabled` | `boolean` | `false` | Disables every control inside the group. |

### Slots

| Slot | Description |
| --- | --- |
| `(default)` | The grouped controls: `c2-checkbox`, `c2-switch` or `c2-radio` options, or `c2-form-field`s around `c2-text-field`s and other controls. |
| `legend` | Rich legend content; replaces `legend`. |
| `legend-action` | A link or button at the end of the legend row, e.g. "Same as billing". |
| `description` | Rich description content shown under the legend; replaces `description`. |
| `error` | Rich error content; replaces `error-text`. Shown while it holds content. |

### Properties (set from script)

No attribute: assign them on the element (`el.renderCell = …`), or bind them as properties in a framework.

| Property | Type | Description |
| --- | --- | --- |
| `elements` (read-only) | `HTMLElement[]` | The controls inside the group, in document order; nested controls' own children are not included. |
| `invalid` (read-only) | `boolean` | True while an error is shown. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `fieldset` | The group box. |
| `header` | The legend, description and error. |
| `legend` | The legend text. |
| `description` | The description line. |
| `error` | The error line. |
| `required-indicator` | The asterisk after the legend of a required group. Hide it with `::part(required-indicator) { display: none }`. |
| `error-icon` | The round icon before the error message. Hide it with `::part(error-icon) { display: none }`. |
| `content` | The wrapper around the grouped controls. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### root
- `--c2-fieldset--grid-column` = `1 / -1` (grid-column) — The group spans every column of a `c2-form` grid by default.
- `--c2-fieldset--border` = `1px solid #e4e4e7` (border) → `--c2-theme--color-outline-variant`
- `--c2-fieldset--border-radius` = `8px` (pixel) → `--c2-theme--radius-lg`
- `--c2-fieldset--padding` = `16px` (pixel)
- `--c2-fieldset--background-color` = `transparent` (color)
*invalid*
- `--c2-fieldset__invalid--border` = `1px solid #dc2626` (border) → `--c2-theme--color-error` — The box border while an error is shown.
*error*
- `--c2-fieldset__error--color` = `#dc2626` (color) → `--c2-theme--color-error`
- `--c2-fieldset__error--font-size` = `12px` (font-size) → `--c2-theme--font-size-sm`
#### header
- `--c2-fieldset__header--gap` = `2px` (pixel) — Space between the legend, the description and the error.
- `--c2-fieldset__header--margin-bottom` = `12px` (pixel) — Space between the header and the controls.
*disabled*
- `--c2-fieldset__header__disabled--opacity` = `0.38` (opacity) → `--c2-theme--disabled-opacity` — The legend and description while the group is disabled.
#### legend
- `--c2-fieldset__legend--color` = `#18181b` (color) → `--c2-theme--color-on-surface`
- `--c2-fieldset__legend--font-size` = `14px` (font-size) → `--c2-theme--font-size-md`
- `--c2-fieldset__legend--font-weight` = `600` (font-weight) → `--c2-theme--font-weight-semibold`
- `--c2-fieldset__legend--line-height` = `20px` (line-height)
#### required-indicator
- `--c2-fieldset__required-indicator--color` = `#dc2626` (color) → `--c2-theme--color-error`
#### legend-action
- `--c2-fieldset__legend-action--color` = `#0265dc` (color) → `--c2-theme--color-primary`
- `--c2-fieldset__legend-action--font-size` = `12px` (font-size) → `--c2-theme--font-size-sm`
#### description
- `--c2-fieldset__description--color` = `#71717a` (color) → `--c2-theme--color-on-surface-variant`
- `--c2-fieldset__description--font-size` = `12px` (font-size) → `--c2-theme--font-size-sm`
- `--c2-fieldset__description--line-height` = `16px` (line-height)
#### icon
- `--c2-fieldset__icon--size` = `14px` (pixel) — The error icon.
#### icon-glyph
- `--c2-fieldset__icon-glyph--color` = `#ffffff` (color) — The exclamation mark inside the icon.
#### content
- `--c2-fieldset__content--direction` = `column` (fle
```
### 2026-12-15T16:33:24Z get_component {"tag":"c2-text-field"}
```
# Text Field (c2-text-field)
Single-line input with icon slots, clear button, helper and error text, and a character counter.

Use it to:
- Collect a single line of text like a name or email.
- Show a form input with helper text and an error message.
- Add an icon and clear button to a text input.
- Limit input length and show a character counter.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Inputs · Docs: https://code2nguyen.github.io/web-components/components/text-field
- Register: `import '@c2n/components/text-field'` · Class: `import { TextField } from '@c2n/components/text-field'`

## c2-text-field

A single-line input wrapped in a themeable field. The native `<input>` keeps its behaviour (`type`, `name`,
`autocomplete`, `maxlength`, `pattern`, `input`/`change` events); the field adds `prefix-icon` / `suffix-icon` slots
sized by `--c2-text-field__icon--size`, an optional clear button (`clearable`), helper text (`help`), an error
message (`error` + `error-text`), a character counter when `maxlength` is set, and a `help-icon` slot beside the
field. Pair it with `c2-label` for a caption. Give the host a `width`: the field fills it.

The host exposes its state as custom states, never as classes: `c2-text-field:state(focus-within)`,
`:state(error)`, `:state(read-only)` and `:state(disabled)` (also set while a disabled fieldset disables it).

### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `readonly` | `boolean` | `false` | Shows the value but refuses edits. Rendered on a light grey background. |
| `disabled` | `boolean` | `false` | Disables the input and dims the field. |
| `error` | `boolean` | `false` | Marks the field invalid: red border and, when set, `error-text` replaces the helper text. |
| `maxlength` | `number` | `-1` | Maximum number of characters. Forwarded to the input and shown as a `n / max` counter under the field. |
| `minlength` | `number` | `-1` | Minimum number of characters, forwarded to the input. |
| `pattern` | `string` | `''` | Regular expression the value must match, forwarded to the input. |
| `required` | `boolean` | `false` | Marks the input required (native validation). Pair with a `required` `c2-label` to show the indicator. |
| `type` | `TextFieldType` | `'text'` | Input type: `text`, `email`, `password`, `search`, `tel`, `url` or `number`. |
| `name` | `string` | `''` | Form field name forwarded to the input. |
| `autocomplete` | `string` | `''` | `autocomplete` hint forwarded to the input, e.g. `email` or `current-password`. |
| `placeholder` | `string` | `''` | Text shown while the field is empty. |
| `aria-label` | `string \| null` | `null` | Accessible name forwarded to the native input. |
| `value` | `string` | `''` | The current text. Setting the attribute after the user has typed no longer updates it, like a native input. |
| `error-text` | `string` | `''` | Message shown under the field while `error` is set. |
| `help` | `string` | `''` | Helper text shown under the field. |
| `clearable` | `boolean` | `false` | Shows a clear button at the end of the field while it has a value. |

### Slots

| Slot | Description |
| --- | --- |
| `prefix-icon` | Icon (or short adornment text) at the start of the field: an inline SVG, a `c2-feather-*` icon or a `c2-mat-icon`. Icons are sized by `--c2-text-field__icon--size`; an adornment keeps its own width. |
| `suffix-icon` | Icon or adornment at the end of the field, after the clear button. |
| `clear-icon` | Replaces the default cross of the clear button. |
| `help-icon` | Icon shown beside the field, outside the border, e.g. a tooltip trigger. |
| `supporting-text` | Rich helper content below the field. `help` and `error-text` are the plain-text shortcuts. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `input` | `InputEvent` | Re-dispatched from the inner input on every keystroke; `value` is already updated. |
| `change` | `Event` | Re-dispatched from the inner input when the value is committed (blur or Enter). |
| `clear` | `Event` | Fired after the clear button emptied the field (an `input` and a `change` event follow). |

### Methods

| Method | Signature | Description |
| --- | --- | --- |
| `reset()` | `()` | Restores the initial value (the `value` attribute) and clears the dirty and error flags. |
| `isDirty()` | `()` | True once the user has typed in the field. |
| `select()` | `() => void` | Selects the whole text. |

### CSS parts

1 parts for `::part()`: `clear-button`.

### CSS variables

68 variables, by part: (root) (50), placeholder (4), icon (2), clear-icon (4), help-icon (3), supporting-text (5).

## c2-text-field-clear

A `c2-text-field` that always shows a clear button while it has a value. Prefer `c2-text-field` with the
`clearable` attribute; this element remains for markup that cannot toggle attributes. Inherits every attribute,
slot, event and CSS variable of `c2-text-field`: the button is the same one, so it is there for a value set in
markup or from script, hidden while the field is disabled or read-only, and fires `clear`, `input` and `change`.

### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `readonly` | `boolean` | `false` | Shows the value but refuses edits. Rendered on a light grey background. |
| `disabled` | `boolean` | `false` | Disables the input and dims the field. |
| `error` | `boolean` | `false` | Marks the field invalid: red border and, when set, `error-text` replaces the helper text. |
| `maxlength` | `number` | `-1` | Maximum number of characters. Forwarded to the input and shown as a `n / max` counter under the field. |
| `minlength` | `number` | `-1` | Minimum number of characters, forwarded to the input. |
| `pattern` | `string` | `''` | Regular expression the value must match, forwarded to the input. |
| `required` | `boolean` | `false` | Marks
```
### 2026-12-15T16:33:24Z get_component {"tag":"c2-select"}
```
# Select (c2-select)
Dropdown that pairs a themeable trigger with an anchored list of c2-list-item options.

`c2-select` is a trigger button plus a popover. The options are plain `c2-list-item` children, so everything you know about list items applies here: `value` identifies an option, `label` gives the trigger a short text when the row content is rich, `disabled` greys a row out, and the `prefix-icon` / `suffix-icon` slots decorate it. Inside the popover the rows live in a `c2-list` that owns the selection, keeps the dropdown open in `multiple` mode and lists every selected label in the trigger. The dropdown is a native popover on the top layer, positioned by `c2-overlay`, so it flips above the trigger near the bottom of the viewport and is never clipped by an `overflow: hidden` parent.

Use it to:
- Let users pick one option from a long list in a dropdown.
- Choose several values from a compact dropdown in a form.
- Offer a fully themeable option list that opens from a compact trigger.
- Pick a country or category from a collapsed list to save space.
- Choose how a list is sorted, for example by price or by name.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Inputs · Docs: https://code2nguyen.github.io/web-components/components/select
- Register: `import '@c2n/components/select'` · Class: `import { Select } from '@c2n/components/select'`
- Children: put `c2-list-item` inside it (see the Composition section and get_examples).


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `open` | `boolean` | `false` | Whether the dropdown is showing. Reflects the popover state; set it to open or close programmatically. |
| `readonly` | `boolean` | `false` | Shows the current value but never opens the dropdown. |
| `disabled` | `boolean` | `false` | Dims the trigger and ignores interaction. |
| `focused` | `boolean` | `false` | True while the trigger has keyboard focus. |
| `fit-size` | `boolean` | `false` | Make the dropdown exactly as wide as the trigger instead of at least as wide. |
| `placeholder` | `string` | `''` | Text shown in the trigger while nothing is selected. |
| `searchable` | `boolean` | `false` | Show a search field above the options that hides the options not matching it. See the class description. |
| `search-placeholder` | `string` | `''` | Placeholder of the search field. Empty: the translated "Search…". |
| `creatable` | `boolean` | `false` | With `searchable`, offer a "Create" row for search text no option equals; choosing it fires `create-option`. |
| `loading` | `boolean` | `false` | Show the loading message (the `loading` slot) above the options, while the app fetches them. |
| `aria-label` | `string \| null` | `null` | Accessible name of the trigger and option list. |
| `aria-labelledby` | `string \| null` | `null` | Mirrors the host's `aria-labelledby` so the trigger re-renders when a label claims the element — a `c2-label[for]` sets it after both have upgraded. |
| `multiple` | `boolean` | `false` | Allow several options to be selected; the dropdown stays open after a pick and the trigger lists every label. |
| `required` | `boolean` | `false` | Keep at least one option selected: picking the only selected option again does not clear it. |
| `name` | `string` | `''` | Name used when the select participates in a form. |
| `value` | `string[]` | `[]` | Selected values. Written as `value="a;b"` in markup, read as `['a', 'b']` from the property. |

### Slots

| Slot | Description |
| --- | --- |
| `default` | The options: `c2-list-item` elements, each with a `value`. |
| `button-prefix-icon` | Icon shown at the start of the trigger: an inline SVG, a `c2-feather-*` icon or a `c2-mat-icon`. |
| `button-suffix-icon` | Icon shown at the end of the trigger. Defaults to a chevron that flips while open. |
| `button-content` | Replaces the trigger text entirely (selected labels or placeholder) with custom markup. |
| `footer` | Below the options, inside the dropdown: the panel's actions (a Clear and an Apply `c2-button`, a "Manage" link). Hidden when empty. |
| `empty` | Replaces the "No matching options" message shown, with `searchable`, while no option matches. |
| `loading` | Replaces the "Loading…" message shown while `loading` is set. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `input` | `Event` | Fired with `selection-change`, after `value` is updated. Carries no detail: it exists so the select behaves like the other form controls, which is what `v-model`, `ngModel` and any generic form binding listen for. |
| `change` | `Event` | Fired with `input`. A select commits on every pick, so the two always fire together. |
| `create-option` | `CustomEvent<SelectCreateOptionEventDetail>` | Fired when the "Create" row of a `creatable` select is chosen. `detail.label` is the trimmed search text; add the option and set `value`. Does not bubble. |
| `selection-change` | `CustomEvent<SelectionChangeEventDetail>` | Fired after the user picks an option. `detail.value` is the array of selected values (one entry unless `multiple`), `detail.data` the `data` of each selected row. Does not bubble: several components fire `selection-change`, so a listener belongs on the element itself rather than on an ancestor. |
| `search-change` | `CustomEvent<SelectSearchChangeEventDetail>` | Fired, with `searchable`, when the search text changes (and with an empty `detail.query` when closing clears it). Cancel it to filter the options yourself: the select then shows every option it holds. Does not bubble. |

### Properties (set from script)

No attribute: assign them on the element (`el.renderCell = …`), or bind them as properties in a framework.

| Property | Type | Description |
| --- | --- | --- |
| `selectedValue` | `string` | Scalar convenience API for a single-select. Setting it replaces the current selec
```
### 2026-12-15T16:33:25Z get_component {"tag":"c2-textarea"}
```
# Textarea (c2-textarea)
Multiline text input with resizing, helper and error text, and a character counter.

`c2-textarea` wraps a native textarea. It supports keyboard editing, text selection, length constraints, and native resizing, and participates automatically in `FormData`, form reset, disabled fieldsets and native constraint validation. Set `rows` for the initial height and `resize` to `vertical` (the default), `horizontal`, `both`, or `none`. Set a CSS width on the host to fit your layout.

Use it to:
- Let users write a longer message or description.
- Collect multi-line feedback with a character limit and counter.
- Provide a resizable box for notes or comments.
- Show helper and error text under a multi-line field.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Inputs · Docs: https://code2nguyen.github.io/web-components/components/textarea
- Register: `import '@c2n/components/textarea'` · Class: `import { Textarea } from '@c2n/components/textarea'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` | `''` | Current text. Set this property to update the value programmatically. |
| `name` | `string` | `''` | Name forwarded to the native control. |
| `label` | `string` | `''` | Accessible name for the native textarea. |
| `aria-label` | `string \| null` | `null` | Accessible name forwarded from the host. |
| `placeholder` | `string` | `''` | Hint shown when empty. |
| `rows` | `number` | `3` | Visible number of text lines. |
| `cols` | `number` | `20` | Native width hint, used when no CSS width is set. |
| `resize` | `'none' \| 'vertical' \| 'horizontal' \| 'both'` | `'vertical'` | Allowed user resize directions. |
| `wrap` | `'soft' \| 'hard' \| 'off'` | `'soft'` | Native line wrapping mode. |
| `autocomplete` | `string` | `''` | Browser autocomplete hint. |
| `disabled` | `boolean` | `false` | Prevents editing and removes the control from keyboard navigation. |
| `readonly` | `boolean` | `false` | Prevents editing while allowing selection. |
| `required` | `boolean` | `false` | Requires a nonempty value for native validation. |
| `maxlength` | `number` | `-1` | Maximum character count; -1 means unlimited. |
| `minlength` | `number` | `-1` | Minimum character count; -1 means no minimum. |
| `error` | `boolean` | `false` | Displays the error border and error text. |
| `error-text` | `string` | `''` | Message displayed when error is true. |
| `help` | `string` | `''` | Helper text below the control. |

### Slots

| Slot | Description |
| --- | --- |
| `supporting-text` | Rich helper content below the field; error-text takes precedence when invalid. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `input` | `InputEvent` | Fired on each edit, after value is updated. |
| `change` | `Event` | Fired when an edit is committed. |
| `select` | `Event` | Fired when text is selected. |

### Methods

| Method | Signature | Description |
| --- | --- | --- |
| `select()` | `()` | Selects all text. |
| `setSelectionRange()` | `(start: number, end: number, direction?: 'forward' \| 'backward' \| 'none')` | Selects a range of text using native UTF-16 character offsets. |
| `isDirty()` | `()` | Whether the user has edited the value since the last reset. |
| `reset()` | `()` | Restores the value attribute and clears the error state. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `textarea` | The native textarea control. |
| `supporting-text` | Container wrapping the `supporting-text` slot or generated help and validation fallback. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### container
- `--c2-textarea__container--min-height` = `80px` (pixel)
- `--c2-textarea__container--padding` = `10px 12px` (padding)
- `--c2-textarea__container--border` = `1px solid #bcbcc6` (border) → `--c2-theme--border`
- `--c2-textarea__container--border-radius` = `6px` (border-radius) → `--c2-theme--radius-md`
- `--c2-textarea__container--background` = `#ffffff` (color) → `--c2-theme--color-surface`
- `--c2-textarea__container--color` = `#18181b` (color) → `--c2-theme--color-on-surface`
- `--c2-textarea__container--font-family` = `inherit` (font-family)
- `--c2-textarea__container--font-size` = `14px` (font-size) → `--c2-theme--font-size-md`
- `--c2-textarea__container--line-height` = `20px` (pixel)
*hover*
- `--c2-textarea__container__hover--border` = `1px solid #a1a1aa` (border) → `--c2-theme--color-outline-strong`
*focus*
- `--c2-textarea__container__focus--border` = `1px solid #476ef9` (border) → `--c2-theme--color-primary`
- `--c2-textarea__container__focus--outline` = `none` (outline)
*error*
- `--c2-textarea__container__error--border` = `1px solid #dc2626` (border) → `--c2-theme--color-error`
*error/focus*
- `--c2-textarea__container__error__focus--outline` = `none` (outline)
*read-only*
- `--c2-textarea__container__read-only--background` = `#fafafa` (color) → `--c2-theme--color-surface-container-low`
*disabled*
- `--c2-textarea__container__disabled--opacity` = `0.38` (opacity) → `--c2-theme--disabled-opacity`
#### placeholder
- `--c2-textarea__placeholder--color` = `#71717a` (color) → `--c2-theme--color-on-surface-variant`
#### supporting-text
- `--c2-textarea__supporting-text--gap` = `4px` (pixel)
- `--c2-textarea__supporting-text--font-size` = `12px` (font-size) → `--c2-theme--font-size-sm`
- `--c2-textarea__supporting-text--line-height` = `16px` (pixel)
- `--c2-textarea__supporting-text--color` = `#71717a` (color) → `--c2-theme--color-on-surface-variant`
*error*
- `--c2-textarea__supporting-text__error--color` = `#dc2626` (color) → `--c2-theme--color-error`

Examples: `get_examples` wit
```
### 2026-12-15T16:33:25Z get_component {"tag":"c2-icon-button"}
```
# Icon Button (c2-icon-button)
Round, hoverable button wrapping a slotted SVG icon.

`c2-icon-button` is a 48px circular state layer around a 24px icon. Drop any icon into the default slot: an inline `<svg>`, a `c2-feather-*` element or a `c2-mat-icon` ligature. Add `tooltip` to label it for the pointer, and theme size, shape and colours through `--c2-icon-button__*` custom properties.

Use it to:
- Trigger an action with a compact button that shows only an icon.
- Add close, edit or delete actions to a toolbar without text labels.
- Provide an accessible labelled button for a single symbol.
- Place small round actions in a card header or table row.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Buttons · Docs: https://code2nguyen.github.io/web-components/components/icon-button
- Register: `import '@c2n/components/icon-button'` · Class: `import { IconButton } from '@c2n/components/icon-button'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `tooltip` | `string \| undefined` | `undefined` | Tooltip text shown after a short delay; also used as the accessible name when `aria-label` is not set. |
| `disabled` | `boolean` | `false` | Disables the button: no pointer events, no focus, reduced opacity. |
| `aria-label` | `string \| null` | `null` | Accessible name forwarded to the inner `<button>`. |
| `selected` | `boolean` | `false` | Pressed state of a toggle button (`aria-pressed="true"`); styled with the `__selected--*` variables. |
| `toggle` | `boolean` | `false` | Declares a toggle button: `aria-pressed` is announced as `false` while not selected. Set by `c2-button-group` in multiple selection, and in single selection when an item cannot be a radio. |
| `value` | `string` | `''` | Stable identity of the button inside a `c2-button-group`, whose `value` lists the selected buttons by it. Without one, the group names the button by its position. |

### Slots

| Slot | Description |
| --- | --- |
| `(default)` | The icon (an inline `<svg>`, a `c2-feather-*` or a `c2-mat-icon` element). |

### Properties (set from script)

No attribute: assign them on the element (`el.renderCell = …`), or bind them as properties in a framework.

| Property | Type | Description |
| --- | --- | --- |
| `radio` | `boolean` | Declares the item a radio button of a single-selection `c2-button-group`: the `radio` role with `aria-checked` (from `selected`) in place of `aria-pressed`, so a screen reader announces "radio button, 2 of 3" and the arrow keys the group answers to. Set by the group. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `button` | The native button that provides the icon-only interactive surface. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### root
- `--c2-icon-button--background-color` (color)
- `--c2-icon-button--border-radius` = `999px` (border-radius) → `--c2-theme--radius-full`
- `--c2-icon-button--border` = `none` (border)
*hover*
- `--c2-icon-button__hover--background-color` = `rgb(230, 230, 230)` (color) → `--c2-theme--color-surface-container`
*focus*
- `--c2-icon-button__focus--outline` = `2px solid rgba(2, 101, 220, 0.4)` (outline) → `--c2-theme--focus-ring`
- `--c2-icon-button__focus--outline-offset` = `2px` (pixel)
*disabled*
- `--c2-icon-button__disabled--opacity` = `0.38` (opacity) → `--c2-theme--disabled-opacity`
*selected*
- `--c2-icon-button__selected--background-color` = `rgb(230, 230, 230)` (color) → `--c2-theme--color-surface-container` — Pressed state of a toggle button (see `selected`).
#### icon
- `--c2-icon-button__icon--width` = `24px` (pixel)
- `--c2-icon-button__icon--height` = `24px` (pixel)
- `--c2-icon-button__icon--color` (color)
*hover*
- `--c2-icon-button__icon__hover--color` (color)
*selected*
- `--c2-icon-button__icon__selected--color` (color)
#### state-layer
- `--c2-icon-button__state-layer--size` = `48px` (pixel) — Width and height of the state layer.

## Composition

- Used by: `c2-button-group`, `c2-fx-converter`

## Presets

- **Filled** — Solid background with white icon. (7 variables)
- **Soft tint** — Adjusts background color, color, and border radius. (4 variables)
- **Compact** — Adjusts size, width, and height. (3 variables)

Use `get_presets` for the values, `generate_variant` with `preset` to turn one into code.

Examples: `get_examples` with `tag: "c2-icon-button"` (27 available, including gallery variants).

```
### 2026-12-15T16:33:25Z get_component {"tag":"c2-button"}
```
# Button (c2-button)
Themeable button with slots for text, prefix, suffix and running icons.

`c2-button` is a filled button whose label, prefix icon, suffix icon and running indicator are all slots. Set `running` while an action is in flight: clicks are ignored and the `running-icon` slot (a spinner by default) takes the place of the prefix icon.

Use it to:
- Let the user trigger an action or submit a form with a click.
- Show a spinner and block repeat clicks while an action is running.
- Add a labelled action with a leading or trailing icon.
- Provide a prominent call to action on a page.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Buttons · Docs: https://code2nguyen.github.io/web-components/components/button
- Register: `import '@c2n/components/button'` · Class: `import { Button } from '@c2n/components/button'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `disabled` | `boolean` | `false` | Disables the button: it no longer receives clicks and is rendered dimmed. |
| `running` | `boolean` | `false` | Marks the button as busy: clicks are ignored and the `running-icon` slot replaces the prefix icon. |
| `selected` | `boolean` | `false` | Pressed state of a toggle button (`aria-pressed="true"`); styled with the `container__selected--*` variables. |
| `toggle` | `boolean` | `false` | Declares a toggle button: `aria-pressed` is announced as `false` while not selected. Set by `c2-button-group` in multiple selection, and in single selection when an item cannot be a radio. |
| `type` | `'button' \| 'submit' \| 'reset'` | `'button'` | Native button behavior. `submit` submits the nearest form and `reset` restores it. |
| `value` | `string` | `''` | Stable identity used by `c2-button-group` and included in submitted form data when `name` is set. |
| `name` | `string` | `''` | Form field name used with `value` when the button is the control that submits the form. |
| `aria-label` | `string \| null` | `null` | Accessible name forwarded to the inner `<button>`. Set it on an icon-only button or one whose visible text is not its name. |
| `commandfor` | `string` | `''` | Id of the element this button sends its `command` to, as on a native `<button>` (invoker commands). Looked up in the button's own document or shadow root when the button is pressed. A `submit` or `reset` button of a form does not invoke. |
| `command` | `string` | `''` | Command sent to the `commandfor` element: a built-in one (`show-modal`, `close`, `toggle-popover`, …) or a custom `--name`, which reaches the target as a `command` event whose `source` is this button. |
| `aria-expanded` | `string \| null` | `null` | Expanded state of the content this button shows or hides (`"true"`/`"false"`), forwarded to the inner `<button>`. |
| `aria-haspopup` | `string \| null` | `null` | Kind of popup this button opens (`"dialog"`, `"menu"`, `"listbox"`, …), forwarded to the inner `<button>`. |
| `aria-controls` | `string \| null` | `null` | Ids (space-separated) of the elements this button controls, looked up in the button's own document or shadow root and handed to the inner `<button>` as element references, since an id does not cross the shadow boundary. They are looked up again when the attribute changes and when the button gets focus or is pressed. |

### Slots

| Slot | Description |
| --- | --- |
| `default` | Button label text. |
| `prefix-icon` | Icon shown before the label. Replaced by `running-icon` while the button is running. |
| `suffix-icon` | Icon shown after the label. |
| `running-icon` | Icon shown in place of the prefix icon while `running` is set. Defaults to a spinner; the slot wrapper rotates, so slotted content spins too. |

### Properties (set from script)

No attribute: assign them on the element (`el.renderCell = …`), or bind them as properties in a framework.

| Property | Type | Description |
| --- | --- | --- |
| `radio` | `boolean` | Declares the item a radio button of a single-selection `c2-button-group`: the `radio` role with `aria-checked` (from `selected`) in place of `aria-pressed`, so a screen reader announces "radio button, 2 of 3" and the arrow keys the group answers to. Set by the group. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `button` | The native button that provides the interactive surface. |
| `running-icon` | Wrapper containing the `running-icon` slot or spinner fallback while `running` is set. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### container
- `--c2-button__container--height` = `36px` (pixel)
- `--c2-button__container--width` = `auto` (width) — Width of the host. `100%` makes a full-width button.
- `--c2-button__container--justify-content` = `center` (justify-content) — How the label and its icons sit in the button. `flex-start` for a row-shaped button (a list entry, a group header), `space-between` to push a trailing hint to the far edge.
- `--c2-button__container--padding-left` = `16px` (padding)
- `--c2-button__container--padding-right` = `16px` (padding)
- `--c2-button__container--gap` = `8px` (pixel)
- `--c2-button__container--border-radius` = `6px` (border-radius) → `--c2-theme--radius-md`
- `--c2-button__container--border` = `1px solid transparent` (border)
- `--c2-button__container--box-shadow` = `none` (box-shadow)
- `--c2-button__container--background-color` = `rgb(2, 101, 220)` (color) → `--c2-theme--color-primary`
- `--c2-button__container--color` = `#ffffff` (color) → `--c2-theme--color-on-primary`
- `--c2-button__container--font-size` = `14px` (pixel) → `--c2-theme--font-size-md`
- `--c2-button__container--font-weight` = `500` (font-weight) → `--c2-theme--font-weight-medium`
*hov
```
### 2026-12-15T16:33:26Z get_component {"tag":"c2-avatar"}
```
# Avatar (c2-avatar)
Image, initials or icon for a person, with status dot and badge.

`c2-avatar` shows a person or entity. It resolves its content in order: the `src` image (a broken image fires `error` and falls back to the initials), then slotted content such as an icon or emoji, then the initials computed from `name`. `initial-count="2"` picks the first and last word of a longer name, and `initials` overrides the computation. `auto-color` derives a stable background hue from the name, `status` adds a presence dot, and the `badge` slot replaces the dot with your own element. One `--c2-avatar--size` token drives the width, height and font size. The same package also exports `c2-avatar-group`, which stacks avatars responsively and replaces those that no longer fit with an automatic count.

Use it to:
- Represent a person with a photo, initials or icon.
- Show who is online with a status dot on their picture.
- Display a group of participants as overlapping profile pictures.
- Fall back to initials when a user's photo is missing or fails.
- Show each team member as a round photo or a circle with their initials.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Data display · Docs: https://code2nguyen.github.io/web-components/components/avatar
- Register: `import '@c2n/components/avatar'` · Class: `import { Avatar } from '@c2n/components/avatar'`
- Children: put `c2-avatar` inside it (see the Composition section and get_examples).

## c2-avatar

Shows a person or entity as an image, initials or any slotted content, with an optional status dot or badge.

Resolution order: the `src` image (falling back to initials if it fails to load), then slotted content, then the
initials computed from `name`. Set `auto-color` to derive a stable background hue from the name.

### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `name` | `string` | `''` | Full name: source of the initials, the accessible label and the `auto-color` hue. |
| `initial-count` | `number` | `1` | Number of initials to show. With 2 and a name of three or more words, the first and last word are used. |
| `initials` | `string \| undefined` | `undefined` | Explicit initials; overrides the ones computed from `name`. |
| `src` | `string \| undefined` | `undefined` | Image URL. Falls back to the initials when the image fails to load. |
| `alt` | `string \| undefined` | `undefined` | Image alt text; defaults to `name`. |
| `auto-color` | `boolean` | `false` | Derive a stable background hue from `name` (same name, same color). |
| `status` | `AvatarStatus \| undefined` | `undefined` | Presence dot in the bottom-right corner. |
| `editable` | `boolean` | `false` | Allows the avatar to open an image picker and exposes a remove action for the current image. |
| `disabled` | `boolean` | `false` | Disables editable avatar actions. |
| `accept` | `string` | `'image/*'` | Accepted image MIME types or file extensions, using native file-input syntax. |
| `max-size` | `number` | `0` | Maximum accepted image size in bytes. Zero means unlimited. |

### Slots

| Slot | Description |
| --- | --- |
| `(default)` | Custom content shown instead of the initials (an icon, an emoji, an `<img>`). |
| `badge` | Small element pinned to the bottom-right corner (a count, an icon). Replaces the `status` dot. |
| `edit-icon` | Icon shown over an editable avatar. Defaults to a camera. |
| `remove-icon` | Icon shown in the remove action. Defaults to a close mark. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `avatar-remove` | `CustomEvent<AvatarRemoveDetail>` | Fired after the current local preview or `src` image is removed. |
| `error` | `Event` | Fired when the `src` image fails to load; the initials are shown instead. |
| `file-reject` | `CustomEvent<AvatarFileRejection>` | Fired when an editable avatar rejects a file by type or size. |
| `avatar-change` | `CustomEvent<AvatarChangeDetail>` | Fired after an editable avatar accepts a local image. Upload `detail.file` and use `detail.previewUrl` for the immediate preview. |

### Properties (set from script)

No attribute: assign them on the element (`el.renderCell = …`), or bind them as properties in a framework.

| Property | Type | Description |
| --- | --- | --- |
| `initial` (read-only) | `string` | Initials shown when there is no image or slotted content. |
| `hue` (read-only) | `number` | Hue (0–359) derived from the name, used by `auto-color`. |
| `groupHidden` | `boolean` | Whether a parent `c2-avatar-group` hid this avatar because it does not fit. Written by the group on every measure; read it in CSS as `c2-avatar:state(group-hidden)`. |
| `file` (read-only) | `File \| undefined` | Locally selected image file, if the avatar was changed through its picker. |

### Methods

| Method | Signature | Description |
| --- | --- | --- |
| `browse()` | `() => void` | Opens the avatar image picker. |
| `removeImage()` | `() => void` | Clears the selected preview and the current `src` image. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `edit-overlay` | The scrim with the edit icon shown over an editable avatar on hover and focus. Hide it with `::part(edit-overlay) { display: none }`. |
| `remove-button` | The built-in remove button at the corner of an editable avatar that has an image. Hide it with `::part(remove-button) { display: none }`: it is the only built-in way to clear the image. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### root
- `--c2-avatar--size` = `32px` (pixel) — Width and height of the avatar; the initials scale with it.
- `--c2-avatar--width` (pixel) — Falls back to `--c2-avatar--size`.
- `--c2-avatar--height` (pix
```
### 2026-12-15T16:33:26Z get_component {"tag":"c2-menu"}
```
# Menu (c2-menu)
Commands, links, checkboxes and submenus in a popover anchored to a trigger.

Use it to:
- Show a list of commands when a button is clicked.
- Offer row actions like edit, duplicate and delete behind a button.
- Group related commands with submenus and checkable options.
- Open a short list of links anchored to a trigger.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Navigation · Docs: https://code2nguyen.github.io/web-components/components/menu
- Register: `import '@c2n/components/menu'` · Class: `import { Menu } from '@c2n/components/menu'`
- Children: put `c2-menu-item`, `c2-menu-row` inside it (see the Composition section and get_examples).

## c2-menu

A menu of commands anchored to a trigger. The trigger is slotted into `trigger` (a `c2-button`, a `c2-icon-button`,
a plain `<button>`, …) or named by `anchor`; the rows are `c2-menu-item` children, with `<hr>` separators and
`<h1>`–`<h6>` group headings between them. The surface is a native popover on the top layer positioned by
`c2-overlay`, so it flips near the viewport edge, light-dismisses on Escape and outside clicks, and is never clipped
by an `overflow: hidden` parent.

Keyboard: the trigger opens the menu with Enter, Space or ArrowDown (ArrowUp opens it on the last row). Inside,
Arrow Up/Down move between enabled rows, Home/End jump to the first/last, typing letters jumps to a matching row,
Enter and Space activate, ArrowRight opens a submenu, ArrowLeft returns to its parent row, and Escape or Tab closes
the menu and returns focus to the trigger. In a right-to-left page (`dir="rtl"`) the two horizontal arrows swap and
submenus open on the left.

Activating a row fires `menu-select` and closes the menu; `keep-open` on the menu (or on a single row) leaves it
open, which is what a list of `checkbox` rows wants.

The surface is as wide as its rows, never narrower than `--c2-menu--min-width` and, when the menu owns its trigger,
never narrower than that trigger either. `fit-anchor` pins it to exactly the trigger's width instead.

The host never writes its own attributes: while something is slotted into `trigger` it matches
`c2-menu:state(has-trigger)` (and takes space in the flow as an inline box); without one it is `display: contents`.

### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `open` | `boolean` | `false` | Whether the menu is showing. Set it to open or close the menu from code. |
| `placement` | `'top' \| 'top-start' \| 'top-end' \| 'right' \| 'right-start' \| 'right-end' \| 'bottom' \| 'bottom-start' \| 'bottom-end' \| 'left' \| 'left-start' \| 'left-end'` | `'bottom-start'` | Preferred placement of the surface (floating-ui names). Submenus default to `right-start` (`left-start` right to left). |
| `offset` | `number \| undefined` | `undefined` | Distance in pixels from the trigger along the placement direction. Defaults to the overlay's 8px gap. |
| `cross-offset` | `number \| undefined` | `undefined` | Shift in pixels perpendicular to the placement direction. Positive values move towards the aligned end. |
| `anchor` | `string \| HTMLElement \| undefined` | `undefined` | Anchor element, or (attribute) the id of an element in the same tree. Defaults to the slotted trigger. |
| `fit-anchor` | `boolean` | `false` | Make the surface exactly as wide as the anchor instead of as wide as its content. |
| `keep-open` | `boolean` | `false` | Keep the menu open after a row is activated. Also available per row as `keep-open`. |
| `disabled` | `boolean` | `false` | Ignores the trigger and never opens. |
| `aria-label` | `string \| null` | `null` | Accessible name of the surface. |

### Slots

| Slot | Description |
| --- | --- |
| `default` | The rows: `c2-menu-item` elements, plus `<hr>` separators, `<h1>`–`<h6>` group headings and `c2-menu-row` lines of small choices. |
| `trigger` | The element that opens the menu. Omit it and point `anchor` at an element elsewhere on the page. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `menu-select` | `CustomEvent<MenuSelectEventDetail>` | Bubbles from the activated row: `detail.value`, `detail.checked` and `detail.data` of that row. |
| `toggle` | `ToggleEvent` | Fired after the menu opens or closes; `newState` is `open` or `closed`. |

### Properties (set from script)

No attribute: assign them on the element (`el.renderCell = …`), or bind them as properties in a framework.

| Property | Type | Description |
| --- | --- | --- |
| `items` (read-only) | `MenuItem[]` | Slotted rows, in DOM order (separators and headings excluded), with the choices of each `c2-menu-row`. |
| `triggerElement` (read-only) | `HTMLElement \| null` | The element that opens this menu: the slotted trigger, or the resolved `anchor`. |
| `ownerItem` (read-only) | `MenuItem \| null` | The row this menu is a submenu of, when it is slotted into a `c2-menu-item`. |

### Methods

| Method | Signature | Description |
| --- | --- | --- |
| `show()` | `(focus: 'first' \| 'last' \| 'none') => void` | Opens the menu. Pass `'last'` to start on the last row, `'none'` to leave focus where it is. |
| `hide()` | `() => void` | Closes the menu. |
| `toggle()` | `(force?: boolean) => void` | Opens the menu when closed and closes it when open; pass `true` or `false` to force one. Never opens while `disabled`. |
| `focusFirstItem()` | `() => void` | Moves focus to the first enabled row. |
| `focusLastItem()` | `() => void` | Moves focus to the last enabled row. |

### CSS variables

28 variables, by part: (root) (17), separator (2), heading (9).

## c2-menu-item

A row of a `c2-menu`: a command, a link (`href`), a checkbox or a radio (`type`), or the parent of a nested menu
slotted into `submenu`. Activating a row fires `menu-select` and closes the menu unless the row is marked
`keep-open`. The default slot is the label, `des
```
### 2026-12-15T16:33:26Z get_component {"tag":"c2-indicator"}
```
# Indicator (c2-indicator)
Solid dot or count pinned to an edge or corner of any element, with an accessible name for the count.

`c2-indicator` wraps any element and pins a solid marker to it: an unread count on an inbox button, a presence dot on an avatar, a "new" flag on a tab. Without a `count` and with nothing in the `label` slot it is a dot; a `count` is clamped at `max` (`99+`) and a count of `0` hides it unless `show-zero` is set. `position` picks one of eight spots in logical terms, so `top-end` follows the writing direction, and `invisible` scales the marker out once its notifications are read. Six `tone`s carry meaning, each a background/text variable pair.

Use it to:
- Show an unread count on the corner of an icon or button.
- Mark a user as online with a small dot on their avatar.
- Flag a tab or menu item as new.
- Cap a large notification count at a maximum like 99+.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Data display · Docs: https://code2nguyen.github.io/web-components/components/indicator
- Register: `import '@c2n/components/indicator'` · Class: `import { Indicator } from '@c2n/components/indicator'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `tone` | `IndicatorTone` | `'danger'` | Colour role of the indicator. |
| `position` | `IndicatorPosition` | `'top-end'` | Edge or corner of the wrapped element the indicator is pinned to, in logical terms (`end` follows the writing direction). |
| `count` | `number \| undefined` | `undefined` | Number to display. Without it, and with nothing in the `label` slot, the indicator is a dot. |
| `max` | `number` | `99` | Upper bound for `count`; larger values render as `<max>+`. |
| `show-zero` | `boolean` | `false` | Keeps a `count` of `0` visible. |
| `invisible` | `boolean` | `false` | Hides the indicator, for example once its notifications have been read. |
| `pulse` | `boolean` | `false` | Animates a fading ring around the indicator to draw attention, such as a live or processing state. |
| `accessible-label` | `string` | `''` | Text announced in place of the visible indicator, such as `{count} unread messages`; `{count}` is replaced by the displayed count. Without it the visible text, if any, is exposed as is and a dot is not announced. |

### Slots

| Slot | Description |
| --- | --- |
| `(default)` | The element the indicator is pinned to. |
| `label` | Custom indicator content, such as an icon or a short word. Ignored while `count` is set. |

### Properties (set from script)

No attribute: assign them on the element (`el.renderCell = …`), or bind them as properties in a framework.

| Property | Type | Description |
| --- | --- | --- |
| `displayCount` (read-only) | `string` | Text shown for `count`, clamped at `max`. Empty without a valid count. |
| `shown` (read-only) | `boolean` | Whether the indicator is currently shown. A negative or non-numeric `count` hides it, as `0` does without `show-zero`. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `indicator` | The dot or count drawn over the wrapped element. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### root
- `--c2-indicator--height` = `18px` (pixel) — Height of a count or label indicator.
- `--c2-indicator--min-width` = `18px` (pixel) — Keeps single digits round.
- `--c2-indicator--padding-left` = `5px` (padding)
- `--c2-indicator--padding-right` = `5px` (padding)
- `--c2-indicator--border-radius` = `999px` (border-radius) → `--c2-theme--radius-full`
- `--c2-indicator--border` = `2px solid #ffffff` (border) → `--c2-theme--color-surface` — Ring separating the indicator from the wrapped element, in the page background colour. Drawn outside a dot.
- `--c2-indicator--box-shadow` (box-shadow)
- `--c2-indicator--background` (background) — Overrides the tone background.
- `--c2-indicator--color` (color) — Overrides the tone text colour.
- `--c2-indicator--z-index` = `1` (number) — Stacking order of the indicator over the wrapped element.
- `--c2-indicator--font-family` = `inherit` (font-family)
- `--c2-indicator--font-size` = `12px` (font-size) → `--c2-theme--font-size-sm`
- `--c2-indicator--font-weight` = `600` (font-weight) → `--c2-theme--font-weight-semibold`
- `--c2-indicator--line-height` = `1` (line-height)
- `--c2-indicator--offset-x` = `0px` (pixel) — Moves the indicator inwards from the inline edge it is pinned to. `14.6%` puts it on the edge of a round target.
- `--c2-indicator--offset-y` = `0px` (pixel) — Moves the indicator inwards from the block edge it is pinned to. `14.6%` puts it on the edge of a round target.
- `--c2-indicator--transition-duration` = `150ms` (time) → `--c2-theme--motion-scale` — Scale-in and scale-out when the indicator appears or hides; respects reduced motion.
#### neutral
- `--c2-indicator__neutral--background` = `#71717a` (background)
- `--c2-indicator__neutral--color` = `#ffffff` (color)
#### primary
- `--c2-indicator__primary--background` = `#0265dc` (background) → `--c2-theme--color-primary`
- `--c2-indicator__primary--color` = `#ffffff` (color) → `--c2-theme--color-on-primary`
#### success
- `--c2-indicator__success--background` = `#16a34a` (background)
- `--c2-indicator__success--color` = `#ffffff` (color) → `--c2-theme--color-on-fill`
#### warning
- `--c2-indicator__warning--background` = `#f59e0b` (background)
- `--c2-indicator__warning--color` = `#18181b` (color)
#### danger
- `--c2-indicator__danger--background` = `#dc2626` (background)
- `--c2-indicator__danger--color` = `#ffffff` (color) → `--c2-theme--color-on-fill`
#### info
- `--c2-indicator__info--background` = `#0284c7` (background)
- `--c2-indicator__info--color` =
```
### 2026-12-15T16:33:27Z get_component {"tag":"c2-card"}
```
# Card (c2-card)
Groups related content and actions on a single bordered surface.

`c2-card` is a surface with four optional sections: `media` (an image or any block that bleeds to the edges and is clipped to the card radius), `header`, the default slot for the body, and `footer` (a flex row for actions). A section is rendered only when its slot has content, so a bare `<c2-card>text</c2-card>` is just a padded box. Set `href` to make the whole card a link, or `interactive` to give it button semantics (focusable, Enter and Space click it). `disabled` dims the card and blocks interaction. Hover, focus and disabled looks are all tokens; `--c2-card__hover--transform` with a hover shadow gives the classic lift.

Use it to:
- Group related content and actions on one bordered surface.
- Show an item with an image, title, body text and footer buttons.
- Present items as tiles in a grid of summaries.
- Wrap a section of a page in a visually distinct container.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Layout · Docs: https://code2nguyen.github.io/web-components/components/card
- Register: `import '@c2n/components/card'` · Class: `import { Card } from '@c2n/components/card'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `disabled` | `boolean` | `false` | Dims the card and ignores pointer and keyboard interaction. A link card renders without its anchor. |
| `interactive` | `boolean` | `false` | Button-like card: focusable, `role="button"`, Enter and Space dispatch `click`, pointer cursor. Implied by `href`. |
| `href` | `string \| undefined` | `undefined` | Makes the whole card a link. |
| `target` | `string \| undefined` | `undefined` | Browsing context used when `href` is set, such as `_blank`. |
| `rel` | `string \| undefined` | `undefined` | Link relationship forwarded to the anchor when `href` is set. |

### Slots

| Slot | Description |
| --- | --- |
| `(default)` | Card body. |
| `media` | Full-bleed image, video or any block shown above the body; it is clipped to the card radius. |
| `header` | Title area above the body. |
| `footer` | Actions row below the body (a flex row, see the `footer--*` tokens). |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `media` | Wrapper around the `media` slot; present when media content is assigned and clipped by the card surface. |
| `header` | Wrapper around the `header` slot; present when header content is assigned. |
| `body` | Wrapper around the default slot; present when body content is assigned. |
| `footer` | Wrapper around the `footer` slot; present when footer content is assigned. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### root
- `--c2-card--padding-top` = `12px` (padding)
- `--c2-card--padding-right` = `16px` (padding)
- `--c2-card--padding-bottom` = `12px` (padding)
- `--c2-card--padding-left` = `16px` (padding)
- `--c2-card--border-top-left-radius` = `8px` (border-radius) → `--c2-theme--radius-lg`
- `--c2-card--border-top-right-radius` = `8px` (border-radius) → `--c2-theme--radius-lg`
- `--c2-card--border-bottom-left-radius` = `8px` (border-radius) → `--c2-theme--radius-lg`
- `--c2-card--border-bottom-right-radius` = `8px` (border-radius) → `--c2-theme--radius-lg`
- `--c2-card--border` = `1px solid rgb(213, 213, 213)` (border) → `--c2-theme--border` — All four sides at once (a highlighted "Most popular" card). A per-side variable wins over it for its side.
- `--c2-card--border-top` (border) — Top side; falls back to `--c2-card--border`.
- `--c2-card--border-bottom` (border) — Bottom side; falls back to `--c2-card--border`.
- `--c2-card--border-right` (border) — Right side; falls back to `--c2-card--border`.
- `--c2-card--border-left` (border) — Left side; falls back to `--c2-card--border`.
- `--c2-card--background` = `rgb(255, 255, 255)` (background) → `--c2-theme--color-surface`
- `--c2-card--color` (color) — Text color of the card; inherits by default.
- `--c2-card--box-shadow` = `none` (box-shadow)
- `--c2-card--transform` (transform)
*hover*
- `--c2-card__hover--border` (border) — All four sides on hover; a per-side hover variable wins over it for its side.
- `--c2-card__hover--border-top` (border)
- `--c2-card__hover--border-bottom` (border)
- `--c2-card__hover--border-right` (border)
- `--c2-card__hover--border-left` (border)
- `--c2-card__hover--background` (background)
- `--c2-card__hover--box-shadow` (box-shadow)
- `--c2-card__hover--transform` (transform) — e.g. `translateY(-2px)` for a lift.
*focus*
- `--c2-card__focus--outline` = `2px solid rgba(2, 101, 220, 0.4)` (outline) → `--c2-theme--focus-ring`
- `--c2-card__focus--outline-offset` = `2px` (pixel)
*disabled*
- `--c2-card__disabled--box-shadow` (box-shadow)
- `--c2-card__disabled--opacity` = `0.38` (opacity) → `--c2-theme--disabled-opacity`
#### header
- `--c2-card__header--padding-top` (padding) — Falls back to `--c2-card--padding-top`.
- `--c2-card__header--padding-right` (padding) — Falls back to `--c2-card--padding-right`.
- `--c2-card__header--padding-bottom` = `0px` (padding)
- `--c2-card__header--padding-left` (padding) — Falls back to `--c2-card--padding-left`.
- `--c2-card__header--border-bottom` (border) — Divider under the header; raise `header--padding-bottom` with it.
#### footer
- `--c2-card__footer--padding-top` = `0px` (padding)
- `--c2-card__footer--padding-right` (padding) — Falls back to `--c2-card--padding-right`.
- `--c2-card__footer--padding-bottom` (padding) — Falls back to `--c2-card--padding-bottom`.
- `--c2-card__footer--padding-left` (padding) — Falls back to `--c2-card--padding-left`.
- `--c2-card__footer--border-top` (border) — Div
```
### 2026-12-15T16:33:27Z get_component {"tag":"c2-dashboard"}
```
# Dashboard (c2-dashboard)
Grid of resizable panes, dragged by the edges they share.

Use it to:
- Arrange panels in a grid the user can resize by dragging edges.
- Build a dashboard of cards with adjustable sizes.
- Let users rebalance space between neighbouring panes.
- Lay out widgets of an analytics page in rows and columns.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Layout · Docs: https://code2nguyen.github.io/web-components/components/dashboard
- Register: `import '@c2n/components/dashboard'` · Class: `import { Dashboard } from '@c2n/components/dashboard'`
- Children: put `c2-dash-card` inside it (see the Composition section and get_examples).

## c2-dashboard

Grid of resizable panes. The children are `c2-dash-card` elements, placed by their `col`/`row` attributes; each
one draws drag handles on the edges it shares with a neighbour, and dragging one resizes the whole track, so the
cards on either side stay aligned. `columns` and `rows` take a track count (`columns="3"` is three equal columns)
or an explicit track list (`columns="320px 1fr"`); a track is switched to pixels the first time it is dragged, and
the `fr` tracks around it give up the space in proportion to their weight, down to the minimums. With a
`storage-key` the sizes survive a reload.

`layouts` makes the grid responsive without a remount: each entry names a media query and the tracks and card
placements to use while it matches, the first match wins, and every entry keeps its own stored sizes under
`<storage-key>@<media>`. Stored payloads are versioned and include stable card order; `serializeLayout` and
`deserializeLayout` can add application metadata or migrate an older payload of the application's own.

Named whole-panel sizes: `sizes` declares them (`{ "small": { "colSpan": 1 }, "wide": { "colSpan": 2 } }`), a
card picks one with its `size` attribute, and `setPanelSize(cardId, name)` changes it at runtime. A runtime choice
is stored with the layout and reported in `layout-change`; on restore a choice naming an unknown size or a card
that is no longer there is ignored, so that card falls back to its authored `size`, and `reset()` forgets every
choice along with the tracks.

Placement is the application's: the grid never re-places cards on its own. A pane removed or hidden at runtime
leaves its cells empty and its neighbours where they were, and a pane added at runtime lands exactly where its
`col`/`row` say, on top of whatever is already there if that cell is taken. To close a gap, or to make room, set
the cards' `col`/`row`/`col-span`/`row-span` or hand the grid a `layout` record — both are applied in place.

The grid is the sizing authority: a card never sets its own width. Give the element a height (or place it in a
flex/grid parent that does) whenever the rows use `fr`, since the row tracks divide the host's height. A
`min-height` also works: `fr` rows share it, and a `layouts` entry whose rows are all fixed lengths then sizes the
host from its own tracks.

### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `columns` | `number \| string \| string[]` | `2` | Column count (`3`) or an explicit track list (`'320px 1fr'`). Each entry must be one simple size. |
| `rows` | `number \| string \| string[]` | `1` | Row count (`2`) or an explicit track list (`'auto 1fr'`). |
| `min-column-width` | `number` | `50` | Floor for every column, in pixels. A card's own `min-width` raises it for the tracks that card covers. |
| `min-row-height` | `number` | `50` | Floor for every row, in pixels. A card's own `min-height` raises it for the tracks that card covers. |
| `storage-key` | `string \| undefined` | `undefined` | `localStorage` key the track sizes and stable card order are stored under. Without it the grid starts from the authored layout. |
| `layouts` | `DashboardResponsiveLayout[] \| undefined` | `undefined` | Responsive variants, in priority order: the first entry whose `media` matches supplies the tracks and the card placements, and the grid switches as the viewport crosses a breakpoint. Nothing is stored across entries — each one keeps its own sizes under `<storage-key>@<media>`. Settable as a JSON attribute, so a responsive grid can be written in plain markup or a server render. |
| `sizes` | `Record<string, DashboardPanelSize> \| undefined` | `undefined` | Named whole-panel sizes, each a column and/or row span: `{ small: { colSpan: 1 }, wide: { colSpan: 2 } }`. A card chooses one with `size`; spans past the grid's last track are clamped like any other. Settable as a JSON attribute. |

### Slots

| Slot | Description |
| --- | --- |
| `(default)` | The `c2-dash-card` panes. Anything else becomes an ordinary grid item, placed by your own CSS. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `layout-change` | `CustomEvent<DashboardLayoutChangeDetail>` | The tracks, the stable card order or a named panel size changed: a gesture ended, `setPanelOrder()`/`setPanelSize()`/`reset()` was called, or another entry of `layouts` took over. Includes the active breakpoint and the named sizes. Does not bubble: listen on the element. |

### Properties (set from script)

No attribute: assign them on the element (`el.renderCell = …`), or bind them as properties in a framework.

| Property | Type | Description |
| --- | --- | --- |
| `layout` | `Record<string, DashCardPlacement> \| undefined` | Placement overrides keyed by the cards' `card-id`, for a layout that is chosen at runtime rather than authored in the markup. Each entry wins over the card's own `col`/`row`/`col-span`/`row-span`/visibility. This is also how an app re-flows the remaining panes after one was removed: the grid does not do that by itself. |
| `serializeLayout` | `((layout: DashboardStoredLayout) => unknown) \| undefined` | Optional storage encoder. Use it to add application
```
### 2026-12-15T16:33:28Z get_component {"tag":"c2-checkbox"}
```
# Checkbox (c2-checkbox)
Native checkbox behaviour in a quiet, themeable box with an opt-in hover layer.

`c2-checkbox` wraps a native `<input type="checkbox">`, so `checked`, `indeterminate`, `disabled`, `name`, `value`, `required` and the `change` event behave like the built-in control. It contributes its value to `FormData` only while checked and follows form reset, disabled fieldsets and native required validation. The visible box sits centred in a square touch target whose size is `--c2-checkbox__state-layer--size`; that same square is the hover layer, transparent by default. Set a `state-layer__hover__*--color` to tint it, or shrink it to the box size for a compact inline checkbox. Keyboard focus draws a ring around the box. The three marks are slots that take an inline SVG, a `c2-feather-*` icon or a `c2-mat-icon` ligature. Text in the default slot becomes the label beside the box (clicking it toggles the checkbox, and it names it for assistive technology), with an optional `description` slot underneath; a checkbox without text stays the bare box. To collect several checkboxes into one value array, put them in a `c2-checkbox-group`.

Use it to:
- Let users turn a single option on or off in a form.
- Ask users to accept terms before continuing.
- Show a partially selected state for a parent of several items.
- Select rows or items one by one in a list.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Inputs · Docs: https://code2nguyen.github.io/web-components/components/checkbox
- Register: `import '@c2n/components/checkbox'` · Class: `import { Checkbox } from '@c2n/components/checkbox'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `checked` | `boolean` | `false` | Whether the checkbox is checked. |
| `indeterminate` | `boolean` | `false` | Shows the mixed state (neither checked nor unchecked), e.g. for a parent of a partially selected group. |
| `disabled` | `boolean` | `false` | Disables the control: it no longer toggles and is rendered dimmed. |
| `name` | `string` | `''` | Form field name forwarded to the inner input. |
| `value` | `string` | `'on'` | Value submitted while checked. |
| `required` | `boolean` | `false` | Requires the checkbox to be checked for the form to be valid. |
| `aria-label` | `string` | — | Accessible name used when no visible label names the checkbox. |
| `aria-labelledby` | `undefined \| string` | — | Id of the element that labels the checkbox. |
| `aria-describedby` | `undefined \| string` | — | Id of the element that describes the checkbox. |

### Slots

| Slot | Description |
| --- | --- |
| `(default)` | Label text beside the box. Clicking it toggles the checkbox, and it names the checkbox for assistive technology. |
| `description` | Supporting text shown under the label. |
| `trailing` | Content at the end of the row, such as an option's price (`+$1.50`) or a count. Part of the clickable label, so it is read with the checkbox's name. Give the checkbox the full width (`--c2-checkbox-group--align-items: stretch` in a group) to push it to the far edge. |
| `checkmark` | Icon shown when checked: an inline SVG, a `c2-feather-*` icon or a `c2-mat-icon`. Defaults to a check. |
| `mixedmark` | Icon shown when indeterminate. Defaults to a dash. |
| `uncheckmark` | Icon shown when unchecked. Empty by default. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `change` | `Event` | Re-dispatched from the inner input when the checked state changes. |

### Properties (set from script)

No attribute: assign them on the element (`el.renderCell = …`), or bind them as properties in a framework.

| Property | Type | Description |
| --- | --- | --- |
| `groupDisabled` | `boolean` | Set by a containing `c2-checkbox-group` while it disables this option: the whole group is disabled, or its `max` is reached and this option is unchecked. The checkbox's own `disabled` is kept. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `checkmark` | Wrapper containing the `checkmark` slot or fallback mark while checked. |
| `mixedmark` | Wrapper containing the `mixedmark` slot or fallback mark while indeterminate. |
| `uncheckmark` | Wrapper containing the optional `uncheckmark` slot while unchecked. |
| `field` | The whole row (box, label, description, trailing): the clickable `<label>`, for a card-style option. |
| `label` | Region containing the default slot (the label text). |
| `description` | Region containing the `description` slot below the label. |
| `trailing` | Region at the end of the row containing the `trailing` slot, hidden while that slot is empty. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### container
- `--c2-checkbox__container--height` = `18px` (pixel)
- `--c2-checkbox__container--width` = `18px` (pixel)
- `--c2-checkbox__container--border-top-left-radius` = `4px` (border-radius) → `--c2-theme--radius-sm`
- `--c2-checkbox__container--border-top-right-radius` = `4px` (border-radius) → `--c2-theme--radius-sm`
- `--c2-checkbox__container--border-bottom-left-radius` = `4px` (border-radius) → `--c2-theme--radius-sm`
- `--c2-checkbox__container--border-bottom-right-radius` = `4px` (border-radius) → `--c2-theme--radius-sm`
- `--c2-checkbox__container--border-top` = `1px solid #bcbcc6` (border) → `--c2-theme--border`
- `--c2-checkbox__container--border-right` = `1px solid #bcbcc6` (border) → `--c2-theme--border`
- `--c2-checkbox__container--border-bottom` = `1px solid #bcbcc6` (border) → `--c2-theme--border`
- `--c2-checkbox__container--border-left` = `1px solid #bcbcc6` (border) → `--c2-theme--border`
- `--c2-checkbox__container--background-color` = `transparent` (c
```
### 2026-12-15T16:33:28Z get_component {"tag":"c2-modal"}
```
# Modal (c2-modal)
Dialog built on the native dialog element: focus trap, backdrop, Escape, title, body and footer.

`c2-modal` wraps a native `<dialog>` opened with `showModal()`, so focus is trapped and restored, the page behind is inert and covered by a backdrop, and Escape closes. Open it with the `open` attribute or `show()`; close it with `close(returnValue)`, the built-in × button, a backdrop click or Escape, each of which `hide-close`, `no-backdrop-close` and `no-escape` can turn off. Put the heading in the `title` slot (it labels the dialog; use `label` when there is none), the content in the default slot (it scrolls past `--c2-modal--max-height`) and the actions in `footer`. `close` fires with `detail.returnValue`, `open` after showing. The page stops scrolling while a modal is open unless `no-scroll-lock` is set. `alert` announces the dialog as an `alertdialog` described by its body; for a yes/no question, `c2-confirm-dialog` wraps that up with a promise-based `show()`.

Use it to:
- Show a focused window that blocks the page until the user responds.
- Collect a short form in a window over the page.
- Trap keyboard focus inside a popup and close it with Escape.
- Display a title, content and footer buttons in a centred window.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Feedback · Docs: https://code2nguyen.github.io/web-components/components/modal
- Register: `import '@c2n/components/modal'` · Class: `import { Modal } from '@c2n/components/modal'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `open` | `boolean` | `false` | Open state. Setting it shows or closes the dialog. |
| `label` | `string \| undefined` | `undefined` | Accessible name when there is no `title` slot. |
| `no-backdrop-close` | `boolean` | `false` | Keep the dialog open when the backdrop is clicked. |
| `no-escape` | `boolean` | `false` | Keeps the dialog open when Escape is pressed. |
| `hide-close` | `boolean` | `false` | Hide the built-in × button. |
| `alert` | `boolean` | `false` | Announce the dialog as an `alertdialog` described by its body: for a short message that interrupts the user and needs an answer, such as a confirmation. |
| `no-scroll-lock` | `boolean` | `false` | Leave the page scrollable while the dialog is open. |

### Slots

| Slot | Description |
| --- | --- |
| `(default)` | Body content. |
| `title` | Heading shown in the header; the dialog is labelled by it. |
| `footer` | Actions row (a flex row, see the `footer--*` tokens). |
| `close-icon` | Replaces the default × icon of the close button. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `open` | `Event` | Fired after the dialog has been shown. |
| `close` | `CustomEvent<{ returnValue: string }>` | Fired after the dialog has closed; `detail.returnValue` is what `close()` received (`''` for Escape / backdrop / the × button). |
| `cancel` | `Event` | Native, cancelable: fired on Escape before closing. |

### Properties (set from script)

No attribute: assign them on the element (`el.renderCell = …`), or bind them as properties in a framework.

| Property | Type | Description |
| --- | --- | --- |
| `returnValue` | `string` | Value passed to the last `close()` call, mirrors `HTMLDialogElement.returnValue`. |

### Methods

| Method | Signature | Description |
| --- | --- | --- |
| `show()` | `()` | Opens the dialog (modal). |
| `close()` | `(returnValue)` | Closes the dialog with an optional `returnValue`. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `panel` | Dialog panel containing the header, body, and conditional footer regions. |
| `header` | Header region containing the title slot and close button. |
| `title` | Component-owned title region wrapping the `title` slot. |
| `close-button` | Close button containing the `close-icon` slot or its fallback icon. |
| `body` | Component-owned body region wrapping the default slot. |
| `footer` | Conditional footer region wrapping the `footer` slot. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### root
- `--c2-modal--width` = `min(480px, calc(100vw - 32px))` (pixel)
- `--c2-modal--max-height` = `calc(100vh - 64px)` (pixel)
- `--c2-modal--margin-top` = `auto` (margin) — `auto` centres vertically; a length pins the dialog to the top.
- `--c2-modal--margin-bottom` = `auto` (margin)
- `--c2-modal--background` = `#ffffff` (background) → `--c2-theme--color-surface`
- `--c2-modal--color` = `#18181b` (color) → `--c2-theme--color-on-surface`
- `--c2-modal--border` = `none` (border)
- `--c2-modal--border-top-left-radius` = `14px` (border-radius) → `--c2-theme--radius-xl`
- `--c2-modal--border-top-right-radius` = `14px` (border-radius) → `--c2-theme--radius-xl`
- `--c2-modal--border-bottom-left-radius` = `14px` (border-radius) → `--c2-theme--radius-xl`
- `--c2-modal--border-bottom-right-radius` = `14px` (border-radius) → `--c2-theme--radius-xl`
- `--c2-modal--box-shadow` = `0 24px 60px rgba(0, 0, 0, 0.25)` (box-shadow) → `--c2-theme--shadow-lg`
- `--c2-modal--transition-duration` = `200ms` (time) → `--c2-theme--motion-scale` — Open/close animation; `0ms` disables it.
- `--c2-modal--enter-transform` = `translateY(12px) scale(0.98)` (transform) — Where the dialog animates from and to.
#### header
- `--c2-modal__header--padding-top` = `20px` (padding)
- `--c2-modal__header--padding-right` = `20px` (padding)
- `--c2-modal__header--padding-bottom` = `0px` (padding)
- `--c2-modal__header--padding-left` = `24px` (padding)
- `--c2-modal__header--font-size` = `17px` (font-size)
- `--c2-modal__header--font-weight` = `600` (font-weight) → `--c2-theme--font-weight-semibold`
- `--c2-modal__header-
```
### 2026-12-15T16:33:28Z get_component {"tag":"c2-list"}
```
# List (c2-list)
Vertical list container with single or multiple selection.

`c2-list` stacks `c2-list-item` rows and owns their selection: it compares each row's `value` with its own `value` and marks the matching rows selected. A click updates `value` and fires `selection-change` with the values and each row's `data`. `multiple` allows several rows, `required` keeps at least one, `disabled` freezes the whole list. The list is a `listbox` with a roving `tabindex`: Arrow Up/Down, Home and End move between rows, Enter and Space select, and typing a few letters jumps to the matching row. `<hr>` dividers and `<h1>`–`<h6>` headings can sit between rows to group them. Set `--c2-list--max-height` to make a long list scroll. It is also the dropdown inside `c2-select`. A row may sit inside a wrapper, such as a `c2-swipe-action` that slides it sideways to reveal actions (Archive, Delete) with a keyboard shortcut for each. Swiping is opt-in: set `swipeable` on the list, without which wrapped rows stay still and their actions stay hidden.

Use it to:
- Let users select one or several rows from a vertical list.
- Show a sidebar of choices with the current one highlighted.
- Build a checklist where multiple rows can be selected.
- Report which rows are selected whenever the selection changes.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Data display · Docs: https://code2nguyen.github.io/web-components/components/list
- Register: `import '@c2n/components/list'` · Class: `import { List } from '@c2n/components/list'`
- Children: put `c2-list-item` inside it (see the Composition section and get_examples).


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string[]` | `[]` | Selected values. Written as `value="a;b"` in markup, read as `['a', 'b']` from the property. |
| `disabled` | `boolean` | `false` | Dims the whole list and ignores clicks and keyboard. |
| `multiple` | `boolean` | `false` | Allow several rows to be selected; clicking a selected row deselects it. |
| `required` | `boolean` | `false` | Keep at least one row selected: clicking the only selected row does nothing. |
| `swipeable` | `boolean` | `false` | Lets rows wrapped in a `c2-swipe-action` swipe to reveal their actions, and run them by their shortcut keys. Off by default: a wrapped row then stays still, and its actions are hidden and out of the Tab order. |

### Slots

| Slot | Description |
| --- | --- |
| `default` | The rows: `c2-list-item` elements, or wrappers around one (a framework island, a `c2-swipe-action` for swipe actions), plus `<hr>` dividers and heading elements. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `selection-change` | `CustomEvent<SelectionChangeEventDetail>` | Fired after the user changes the selection. `detail.value` is the array of selected values, `detail.data` the matching `data` of each row. Does not bubble: several components fire `selection-change`, so a listener belongs on the element itself rather than on an ancestor. |

### Properties (set from script)

No attribute: assign them on the element (`el.renderCell = …`), or bind them as properties in a framework.

| Property | Type | Description |
| --- | --- | --- |
| `data` | `unknown[]` | The `data` of every selected row, in `value` order. Not an attribute. |
| `items` (read-only) | `ListItem[]` | Slotted rows, in DOM order (dividers and headings excluded). |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### root
- `--c2-list--background` = `#ffffff` (color) → `--c2-theme--color-surface`
- `--c2-list--gap` (pixel)
- `--c2-list--border-top-left-radius` (border-radius)
- `--c2-list--border-top-right-radius` (border-radius)
- `--c2-list--border-bottom-left-radius` (border-radius)
- `--c2-list--border-bottom-right-radius` (border-radius)
- `--c2-list--border-top` (border)
- `--c2-list--border-bottom` (border)
- `--c2-list--border-right` (border)
- `--c2-list--border-left` (border)
- `--c2-list--box-shadow` (box-shadow)
- `--c2-list--padding-top` = `4px` (padding)
- `--c2-list--padding-bottom` = `4px` (padding)
- `--c2-list--padding-right` = `4px` (padding)
- `--c2-list--padding-left` = `4px` (padding)
- `--c2-list--max-height` (pixel) — Scrolls when the rows are taller than this.
#### divider
- `--c2-list__divider--color` = `#e4e4e7` (color) → `--c2-theme--color-outline-variant`
- `--c2-list__divider--margin` = `4px 0` (margin)
#### heading
- `--c2-list__heading--color` = `#71717a` (color) → `--c2-theme--color-on-surface-variant`
- `--c2-list__heading--font-size` = `11px` (font-size)
- `--c2-list__heading--font-weight` = `600` (font-weight) → `--c2-theme--font-weight-semibold`
- `--c2-list__heading--letter-spacing` = `0.06em` (letter-spacing)
- `--c2-list__heading--text-transform` = `uppercase` (text-transform)
- `--c2-list__heading--padding-top` = `10px` (padding)
- `--c2-list__heading--padding-right` = `10px` (padding)
- `--c2-list__heading--padding-bottom` = `4px` (padding)
- `--c2-list__heading--padding-left` = `10px` (padding)

## Composition

- Expects slotted: `c2-list-item`
- Used by: `c2-autocomplete`, `c2-select`

## Presets

- **Bordered menu** — Adjusts border top, border right, border bottom, and border left. (9 variables)
- **Sidebar** — Tinted rail, white selected row, medium weight. (16 variables)
- **Flush card** — No padding: rows fill the frame edge to edge. (23 variables)
- **Spaced pills** — Rounded rows on a transparent list. (17 variables)

Use `get_presets` for the values, `generate_variant` with `preset` to turn one into code.

Examples: `get_examples` with `tag: "c2-list"` (16 available, including gallery variants).

```
### 2026-12-15T16:33:28Z get_component {"tag":"c2-accordion"}
```
# Accordion (c2-accordion)
Connected, animated panels with shared borders and single or multiple expansion.

`c2-accordion` combines `c2-details` panels into one disclosure surface: a shared frame, single-line dividers and rounded outside corners. Panels animate open and closed together, and their chevrons rotate with the same timing. Opening a panel closes its siblings by default; add `multiple` to keep several open. All panels can be closed in either mode. Each panel provides its own label, content, disabled state and header slots through `c2-details`.

Use it to:
- Show several collapsible sections in one bordered block with shared dividers.
- Let users open one section at a time while the others close.
- Group frequently asked questions so only the answer they pick is shown.
- Condense long settings or content into expandable headed sections.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Layout · Docs: https://code2nguyen.github.io/web-components/components/accordion
- Register: `import '@c2n/components/accordion'` · Class: `import { Accordion } from '@c2n/components/accordion'`
- Children: put `c2-details` inside it (see the Composition section and get_examples).


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `multiple` | `boolean` | `false` | Allows several panels to remain expanded. All panels may be closed in either mode. |

### Slots

| Slot | Description |
| --- | --- |
| `(default)` | Direct `c2-details` children to coordinate. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### root
- `--c2-accordion--gap` = `0px` (pixel) — Space between panels. Zero joins their borders and corners; a positive gap separates them into cards.
- `--c2-accordion--border-width` = `1px` (pixel) — Width of the outer frame and shared panel dividers.
- `--c2-accordion--border-color` = `#d5d5d5` (color) → `--c2-theme--color-outline` — Color of the outer frame and shared panel dividers.
- `--c2-accordion--border-radius` = `8px` (border-radius) → `--c2-theme--radius-lg` — Outside corner radius. With a positive gap, applies to every panel.
- `--c2-accordion--transition-duration` = `300ms` (time) → `--c2-theme--motion-scale` — Panel and chevron animation duration. Set to 0ms for instant toggling; respects reduced motion.

## Composition

- Expects slotted: `c2-details`

## Presets

- **Connected** — Adjusts gap and border radius. (2 variables)
- **Cards** — Adjusts gap. (1 variables)
- **Spacious** — Adjusts gap. (1 variables)
- **Multiple** — Adjusts gap and multiple. (1 variables)

Use `get_presets` for the values, `generate_variant` with `preset` to turn one into code.

Examples: `get_examples` with `tag: "c2-accordion"` (15 available, including gallery variants).

```
### 2026-12-15T16:33:29Z get_component {"tag":"c2-table"}
```
# Table (c2-table)
Virtualized data grid with declarative columns, sorting, selection, pinning and resizing.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Table · Docs: https://code2nguyen.github.io/web-components/components/table
- Register: `import '@c2n/components/table'` · Class: `import { Table } from '@c2n/components/table'`
- Children: put `c2-pagination`, `c2-table-column` inside it (see the Composition section and get_examples).

## c2-table

A data grid: a scrolling, virtualized table built from a `rows` array (or an async `dataSource`) and a set of `c2-table-column` definitions given as light-DOM children. Sorting, row selection, column pinning, column resizing and keyboard navigation are built in; every cell can be rendered by a function, so a cell body can be any markup — including other c2 components.

### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `aria-label` | `string \| null` | `null` | The host's `aria-label`, observed so the grid inside the shadow root is named after it: the host is not the grid, so a name set on it would otherwise name nothing. |
| `aria-labelledby` | `string \| null` | `null` | The host's `aria-labelledby`. |
| `rows` | `TableRow[]` | `[]` | The rows to display. |
| `columns` | `TableColumnConfig[] \| undefined` | — | Column definitions, as an alternative to `c2-table-column` children. |
| `row-key` | `string` | `''` | Field holding the identity of a row — its key — used for selection, DOM reuse, animated updates and cell slots; may be a dotted path. |
| `selection` | `TableSelectionMode` | `'none'` | `single` selects one row at a time, `multiple` supports ⌘/ctrl-click and shift-click ranges. |
| `checkbox-selection` | `boolean` | `false` | Adds a leading checkbox column, pinned to the start. |
| `value` | `string[]` | `[]` | Keys of the selected rows (see `row-key`): an array in the property, `;`-separated in the attribute. |
| `sort` | `SortModel[]` | `[]` | The sort, in priority order: `SortModel[]` in the property, `field:asc;other:desc` in the `sort` attribute. |
| `multi-sort` | `boolean` | `false` | Lets shift-click add a column to the sort instead of replacing it. |
| `sortable` | `boolean` | `false` | Makes every column sortable; a column's own `sortable` still wins. |
| `resizable` | `boolean` | `true` | Columns are resizable by default; `resizable="false"` turns it off. |
| `stripe` | `boolean` | `false` | Tints odd rows with `--c2-table__row__odd--background`. |
| `animate-updates` | `boolean` | `false` | Smoothly interpolates changed finite numbers when `rows` is replaced. |
| `update-duration` | `number` | `400` | Duration of an animated rows update in milliseconds. |
| `highlight-updates` | `boolean` | `false` | Pulses changed row backgrounds: green for additions/increases, red for removals/decreases, blue otherwise. |
| `update-highlight-field` | `string` | `''` | Numeric field that determines whether a modified row highlights as increased or decreased. |
| `virtual` | `TableVirtualMode` | `'auto'` | `auto` virtualizes past `virtual-threshold` rows; `always` and `never` force it. |
| `wrap` | `boolean` | `false` | Wraps body cell text onto several lines: rows grow to their content (at least `--c2-table__row--height`) and cells are top-aligned and no longer clipped. |
| `row-height` | `number` | `36` | Row height in pixels used before the first row has been measured. |
| `overscan` | `number` | `6` | Rows rendered above and below the viewport while virtualizing. |
| `virtual-threshold` | `number` | `100` | Row count past which `virtual="auto"` starts windowing. |
| `block-size` | `number` | `100` | Number of rows the table asks a `dataSource` for at a time. |
| `loading` | `boolean` | `false` | Shows the loading state; implied while a `dataSource` resolves its first block. |
| `error` | `string` | `''` | Shows the error state with this message. |
| `empty-message` | `string \| undefined` | — | Message shown when there are no rows. |
| `page` | `number` | `1` | The page on show, 1-based. |
| `page-size` | `number` | `0` | Rows per page. |
| `summary-values` | `Record<string, unknown> \| undefined` | — | Values of the summary row keyed by column `id` (its `field` unless set), such as totals computed by a server. |
| `summary-scope` | `TableSummaryScope` | `'all'` | Rows the summary aggregates cover: `all` rows, or only the `page` on show. |
| `detail-height` | `number` | `0` | Height in pixels of a row's detail panel, and the switch of the feature: above 0, every row gets a chevron that opens a panel of this height under it. |
| `expanded-details` | `string[] \| undefined` | — | Keys of the rows whose detail panel is open, `;`-separated in the attribute. |
| `detail-label` | `string` | `''` | Accessible name of the chevron that opens a row's detail panel. |
| `bulk-select` | `boolean` | `false` | Adds a caret beside the header checkbox (`selection="multiple"` with `checkbox-selection`) that opens a menu: select this page, select all N rows, or clear the selection. |
| `selection-scope` | `TableSelectionScope` | `'rows'` | How the current selection was made: `rows` one by one, `page` the page on show, `all` every row. |
| `filterable` | `boolean` | `false` | Adds a filter of its values to every column's header; a column's own `filterable` still wins. |
| `filters` | `TableFilters` | `{}` | The column filters, keyed by column id: `{ "status": { "include": ["Paid"] } }`. |
| `baseline` | `TableRow[] \| undefined` | — | The rows to compare with, such as the last payroll run: matched by `row-key` (or `getRowKey`, one is needed), they give each column with `compare` or `variance-threshold` its previous value. |
| `editable` | `boolean` | `false` | Lets the user edit the cells of the columns that have an `editor` (or a `renderEditor`): Enter, F2, a double cl
```
### 2026-12-15T16:33:29Z get_component {"tag":"c2-switch"}
```
# Switch (c2-switch)
On/off toggle on a native switch input, with label, description and thumb icons.

`c2-switch` toggles a setting on or off. It wraps a native `<input type="checkbox" role="switch">`, so Space toggles it, the form receives `name` and `value` while on, and assistive technology announces a switch. The thumb can be clicked or dragged: it follows the pointer and settles on the side it is released. The whole row is the label: text in the default slot and an optional `description` sit beside the track and clicking them toggles it too. Small icons can ride inside the thumb for either state, and every part of the track, thumb and text is a variable. Use it for settings that apply immediately; use `c2-checkbox` for choices that are submitted later.

Use it to:
- Let users turn a setting on or off with immediate effect.
- Enable or disable a feature from a settings list.
- Show a labelled on/off control with a description.
- Toggle notifications or dark mode with one control.
- Filter a list with one on/off option, such as showing in-stock items only.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Inputs · Docs: https://code2nguyen.github.io/web-components/components/switch
- Register: `import '@c2n/components/switch'` · Class: `import { Switch } from '@c2n/components/switch'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `checked` | `boolean` | `false` | Whether the switch is on. |
| `disabled` | `boolean` | `false` | Disables the control: it no longer toggles and is rendered dimmed. |
| `name` | `string` | `''` | Form field name forwarded to the inner input. |
| `value` | `string` | `'on'` | Form value submitted while on. Defaults to `on`, like a native checkbox. |
| `required` | `boolean` | `false` | Requires the switch to be on for the form to be valid. |
| `label` | `string` | `''` | Label text when the default slot is empty. |
| `aria-label` | `string` | — | Accessible name used when no visible label names the switch. |
| `aria-labelledby` | `undefined \| string` | — | Id of the element that labels the switch. |
| `aria-describedby` | `undefined \| string` | — | Id of the element that describes the switch. |

### Slots

| Slot | Description |
| --- | --- |
| `(default)` | Label text. Falls back to the `label` attribute. |
| `description` | Supporting text shown under the label. |
| `checked-icon` | Small icon shown inside the thumb while on (an inline SVG, a `c2-feather-*` icon or a `c2-mat-icon`). |
| `unchecked-icon` | Small icon shown inside the thumb while off. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `change` | `Event` | Re-dispatched from the inner input when the state changes. |

### Methods

| Method | Signature | Description |
| --- | --- | --- |
| `toggle()` | `(force?: boolean)` | Flips the state (or forces it) and fires `change`, as a click would. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `control` | The switch control, excluding its label and description. |
| `track` | The switch track. |
| `thumb` | The movable switch thumb. |
| `unchecked-icon` | Icon region containing the `unchecked-icon` slot inside the thumb while off. |
| `checked-icon` | Icon region containing the `checked-icon` slot inside the thumb while on. |
| `label` | The switch label. |
| `description` | Supporting-text region containing the `description` slot below the label. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### container
- `--c2-switch__container--gap` = `8px` (pixel) — Space between the track and the text.
- `--c2-switch__container--flex-direction` = `row` (flex-direction-row) — `row-reverse` puts the text before the track.
- `--c2-switch__container--justify-content` = `flex-start` (justify-content) — `space-between` with a fixed width pushes the track to the far edge.
*disabled*
- `--c2-switch__container__disabled--opacity` = `0.38` (opacity) → `--c2-theme--disabled-opacity`
#### track
- `--c2-switch__track--width` = `36px` (pixel)
- `--c2-switch__track--height` = `20px` (pixel)
- `--c2-switch__track--border-radius` = `999px` (border-radius) → `--c2-theme--radius-full`
- `--c2-switch__track--border` = `1px solid transparent` (border) — Set a colour for an outlined switch.
- `--c2-switch__track--color` = `#e4e4e7` (color) → `--c2-theme--color-outline-variant` — Track fill while off.
*hover*
- `--c2-switch__track__hover--color` = `#d4d4d8` (color) → `--c2-theme--color-outline`
*checked*
- `--c2-switch__track__checked--color` = `#0265dc` (color) → `--c2-theme--color-primary` — Track fill while on.
- `--c2-switch__track__checked--border` (border)
*checked/hover*
- `--c2-switch__track__checked__hover--color` = `#0154b8` (color) → `--c2-theme--color-primary`
*focus*
- `--c2-switch__track__focus--outline` = `2px solid rgba(2, 101, 220, 0.4)` (outline) → `--c2-theme--focus-ring`
- `--c2-switch__track__focus--outline-offset` = `2px` (pixel)
#### thumb
- `--c2-switch__thumb--size` = `calc(var(--c2-switch__track--height,20px)-2*var(--c2-switch__thumb--offset,2px))` (pixel) — Defaults to the track height minus the offset on both edges.
- `--c2-switch__thumb--offset` = `2px` (pixel) — Gap between the thumb and the track edge.
- `--c2-switch__thumb--border-radius` = `999px` (border-radius) → `--c2-theme--radius-full`
- `--c2-switch__thumb--color` = `#ffffff` (color) → `--c2-theme--color-surface`
- `--c2-switch__thumb--box-shadow` = `0 1px 2px rgba(0, 0, 0, 0.2)` (box-shadow)
*checked*
- `--c2-switch__thumb__checked--color` (color) — Thumb fill while on; falls back to the off colour.
*active*
- `--c2-switch__thumb__active--stretch` = `4px` (pixel) — Extra t
```
### 2026-12-15T16:33:29Z get_component {"tag":"c2-loading-overlay"}
```
# Loading Overlay (c2-loading-overlay)
Covers a region while it loads: the content stays in place, dimmed and blocked, with a spinner and an announced label.

`c2-loading-overlay` covers a region while it refreshes, saves or recalculates: a card fetching new numbers, a table loading its next page, a form being submitted. The content stays where it is under a scrim with a spinner, so the layout does not jump, and it cannot be clicked, typed into or tabbed to until `loading` is removed. Use `c2-skeleton` when there is no content to show yet.

Use it to:
- Dim and block a section while its data reloads.
- Show a spinner over a form while it is submitting.
- Keep content in place but prevent interaction during loading.
- Announce to screen readers that a region is busy.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Feedback · Docs: https://code2nguyen.github.io/web-components/components/loading-overlay
- Register: `import '@c2n/components/loading-overlay'` · Class: `import { LoadingOverlay } from '@c2n/components/loading-overlay'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `loading` | `boolean` | `false` | Covers the content and blocks it. |
| `label` | `string` | `''` | What is announced when loading starts. Defaults to the `label` slot's text, then the translatable "Loading". |

### Slots

| Slot | Description |
| --- | --- |
| `(default)` | The region to cover, such as a form of `c2-text-field`s or a `c2-table`. |
| `indicator` | Replaces the spinner. |
| `label` | Text under the spinner, e.g. "Saving changes…". Also what is announced. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `scrim` | The layer covering the content. |
| `indicator` | Container of the spinner (or the `indicator` slot) and the label. |
| `label` | Container of the `label` slot; hidden while it is empty. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### scrim
- `--c2-loading-overlay__scrim--background-color` = `#ffffff` (color) → `--c2-theme--color-surface` — Colour of the scrim; follows the surface in dark mode.
- `--c2-loading-overlay__scrim--opacity` = `0.72` (opacity) — How much of the content the scrim hides.
- `--c2-loading-overlay__scrim--blur` = `1px` (pixel) — Blur of the content under the scrim; `0px` for none.
#### root
- `--c2-loading-overlay--border-radius` = `inherit` (border-radius) — Rounds the scrim to match the region; it follows the host's own radius by default.
- `--c2-loading-overlay--z-index` = `10` (number) — Stacking of the overlay above the content.
- `--c2-loading-overlay--delay` = `0ms` (time) — Wait before the overlay shows and is announced, e.g. `300ms` so quick loads go unnoticed.
- `--c2-loading-overlay--transition-duration` = `150ms` (time) → `--c2-theme--motion-scale` — Fade in and out.
#### spinner
- `--c2-loading-overlay__spinner--size` = `32px` (pixel) — Width and height of the spinner.
- `--c2-loading-overlay__spinner--color` = `#0265dc` (color) → `--c2-theme--color-primary`
#### indicator
- `--c2-loading-overlay__indicator--gap` = `12px` (pixel) — Space between the spinner and the label.
#### label
- `--c2-loading-overlay__label--color` = `#18181b` (color) → `--c2-theme--color-on-surface`
- `--c2-loading-overlay__label--font-size` = `14px` (font-size) → `--c2-theme--font-size-md`
- `--c2-loading-overlay__label--font-weight` = `500` (font-weight) → `--c2-theme--font-weight-medium`

Examples: `get_examples` with `tag: "c2-loading-overlay"` (11 available, including gallery variants).

```
### 2026-12-15T16:33:29Z get_component {"tag":"c2-spinner"}
```
# Spinner (c2-spinner)
Circular progress indicator, indeterminate or showing a value, with optional text.

`c2-spinner` is a ring that spins while something is in flight. Give it a `value` (out of `max`, 100 by default) and it turns into a determinate ring that fills clockwise and animates between values. Text in the default slot sits beside the ring and doubles as its accessible name; without text, `label` (or "Loading") names it. It is a `progressbar` for assistive technology, with `aria-valuenow` when determinate. Size, stroke, colours and speed are variables, and the reduced-motion setting replaces the pulsing arc with a slow, steady turn.

Use it to:
- Show that something is loading while waiting for a response.
- Display a circular indicator with a percentage of completion.
- Indicate a busy state inside a button or panel.
- Show an indeterminate loading animation with optional text.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Feedback · Docs: https://code2nguyen.github.io/web-components/components/spinner
- Register: `import '@c2n/components/spinner'` · Class: `import { Spinner } from '@c2n/components/spinner'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `number \| undefined` | `undefined` | Progress between `0` and `max`. Leave unset for an indeterminate spinner. |
| `max` | `number` | `100` | Value that fills the whole ring. |
| `label` | `string` | `''` | Accessible name when nothing is slotted. Defaults to "Loading" in the nearest `lang` (English, or a language the app adds). |

### Slots

| Slot | Description |
| --- | --- |
| `(default)` | Optional text shown next to the ring (e.g. "Loading…"). Also used as the accessible name. |

### Properties (set from script)

No attribute: assign them on the element (`el.renderCell = …`), or bind them as properties in a framework.

| Property | Type | Description |
| --- | --- | --- |
| `fraction` (read-only) | `number \| undefined` | Completed fraction, `0` to `1`; `undefined` while indeterminate. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `ring` | The SVG containing the spinner track and animated arc. |
| `track` | The stationary background circle. |
| `arc` | The animated foreground circle. |
| `label` | Container for the optional loading text. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### root
- `--c2-spinner--size` = `24px` (pixel) — Diameter of the ring.
- `--c2-spinner--stroke-width` = `4px` (pixel) — Thickness of the ring, in the ring's 48-unit box; it scales with the size.
- `--c2-spinner--stroke-linecap` = `round` (stroke-linecap) — `butt` for square arc ends.
- `--c2-spinner--color` = `#0265dc` (color) → `--c2-theme--color-primary` — Colour of the moving arc.
- `--c2-spinner--animation-duration` = `1.4s` (time) → `--c2-theme--motion-scale` — One indeterminate cycle; also the determinate transition length divided by two.
- `--c2-spinner--gap` = `8px` (pixel) — Space between the ring and the text.
- `--c2-spinner--flex-direction` = `row` (flex-direction) — `column` puts the text under the ring.
#### track
- `--c2-spinner__track--color` = `#e4e4e7` (color) → `--c2-theme--color-outline-variant` — Colour of the full ring behind the arc; `transparent` hides it.
#### label
- `--c2-spinner__label--color` = `#71717a` (color) → `--c2-theme--color-on-surface-variant`
- `--c2-spinner__label--font-size` = `14px` (font-size) → `--c2-theme--font-size-md`
- `--c2-spinner__label--font-weight` (font-weight)

## Composition

- Used by: `c2-order-book`, `c2-virtual-list`

## Presets

- **Large** — Adjusts size and stroke width. (2 variables)
- **Thin** — Adjusts stroke width. (1 variables)
- **No track** — Adjusts color. (1 variables)
- **Success** — Adjusts color. (2 variables)
- **Slow** — Adjusts animation duration. (1 variables)

Use `get_presets` for the values, `generate_variant` with `preset` to turn one into code.

Examples: `get_examples` with `tag: "c2-spinner"` (16 available, including gallery variants).

```
### 2026-12-15T16:33:29Z get_component {"tag":"c2-separator"}
```
# Separator (c2-separator)
Horizontal or vertical rule with an optional label, for dividing content and toolbars.

`c2-separator` draws a thin rule between pieces of content. It fills the width by default and stretches to the height of a flex row with `orientation="vertical"`. Slotted text becomes a label between two line segments, centred unless you shrink the first segment. It is `role="separator"` for assistive technology; add `decorative` for the purely visual dividers of a list or toolbar so screen readers skip them. Thickness, colour and line style are variables, and `spacing` and `inset-*` control the margins across and along the line.

Use it to:
- Visually divide sections of content with a line.
- Separate groups of toolbar buttons with a vertical line.
- Add a divider with text in the middle, like or.
- Split a list or menu into labelled sections.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Layout · Docs: https://code2nguyen.github.io/web-components/components/separator
- Register: `import '@c2n/components/separator'` · Class: `import { Separator } from '@c2n/components/separator'`


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `orientation` | `SeparatorOrientation` | `'horizontal'` | Direction of the line. A vertical separator stretches to its flex row; give it a height elsewhere. |
| `decorative` | `boolean` | `false` | Purely visual: removes the `separator` role so screen readers skip it. |

### Slots

| Slot | Description |
| --- | --- |
| `(default)` | Optional label drawn between two line segments. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `separator` | The outer separator layout container. |
| `line` | Each line segment on either side of the optional label. |
| `label` | Container for the optional default slot. |

### CSS variables

Set them on the element, a class or any ancestor. `token` = the `--c2-theme--*` token the base theme maps the variable to.

#### root
- `--c2-separator--thickness` = `1px` (pixel) — Thickness of the line.
- `--c2-separator--color` = `#e4e4e7` (color) → `--c2-theme--color-outline-variant`
- `--c2-separator--style` = `solid` (border-style) — `dashed` or `dotted` for a broken line.
- `--c2-separator--spacing` = `0px` (pixel) — Margin on both sides across the line (above and below a horizontal rule).
- `--c2-separator--inset-start` = `0px` (pixel) — Margin before the line along its axis, e.g. to align with list text.
- `--c2-separator--inset-end` = `0px` (pixel) — Margin after the line along its axis.
#### line-start
- `--c2-separator__line-start--flex` = `1` (flex) — Growth of the segment before the label; `0 0 16px` pins the label near the start.
#### line-end
- `--c2-separator__line-end--flex` = `1` (flex) — Growth of the segment after the label.
#### label
- `--c2-separator__label--gap` = `12px` (pixel) — Space between the label and the lines.
- `--c2-separator__label--color` = `#71717a` (color) → `--c2-theme--color-on-surface-variant`
- `--c2-separator__label--font-size` = `12px` (font-size) → `--c2-theme--font-size-sm`
- `--c2-separator__label--font-weight` = `500` (font-weight) → `--c2-theme--font-weight-medium`
- `--c2-separator__label--line-height` = `1.4` (line-height)
- `--c2-separator__label--letter-spacing` (pixel)
- `--c2-separator__label--text-transform` = `none` (text-transform)

## Presets

- **Dashed** — Adjusts style and color. (2 variables)
- **Accent** — Adjusts thickness and color. (2 variables)
- **Section heading** — Adjusts flex, gap, color, and font weight. (7 variables)
- **Leading label** — Adjusts flex and font size. (2 variables)

Use `get_presets` for the values, `generate_variant` with `preset` to turn one into code.

Examples: `get_examples` with `tag: "c2-separator"` (15 available, including gallery variants).

```
### 2026-12-15T16:34:30Z get_examples {"tag":"c2-flow","kind":"usage","limit":6}
```
# Flow examples (1–6 of 8)

#### CI pipeline (usage)
```html
<div class="demo">
  <c2-flow data-flow-demo="events" aria-label="CI pipeline" storage-key="c2n-docs:flow:ci" nodes='[{"id":"checkout","label":"Checkout","status":"success","meta":"4s","description":"actions/checkout"},{"id":"install","label":"Install deps","status":"success","meta":"48s","description":"npm ci","details":{"Runner":"ubuntu-24.04","Cache":"hit (412 MB)"}},{"id":"lint","label":"Lint","status":"success","meta":"21s","description":"eslint"},{"id":"types","label":"Type-check","status":"success","meta":"34s","description":"tsc"},{"id":"unit","label":"Unit tests","status":"warning","meta":"1m 52s","description":"playwright","details":{"Tests":"1318 passed, 2 flaky"}},{"id":"build","label":"Build packages","status":"success","meta":"2m 10s","description":"wireit"},{"id":"e2e-chromium","label":"E2E Chromium","status":"success","meta":"3m 02s"},{"id":"e2e-firefox","label":"E2E Firefox","status":"running","meta":"2m 41s","details":{"Progress":"812 of 1320 tests"}},{"id":"e2e-webkit","label":"E2E WebKit","status":"error","meta":"1m 18s","details":{"Failed":"select.spec.ts, closes on outside click"}},{"id":"staging","label":"Deploy staging","status":"pending"},{"id":"approval","label":"Approval","status":"pending","description":"manual gate"},{"id":"prod","label":"Deploy production","status":"pending"}]' edges='[{"source":"checkout","target":"install"},{"source":"install","target":"lint"},{"source":"install","target":"types"},{"source":"install","target":"unit"},{"source":"lint","target":"build"},{"source":"types","target":"build"},{"source":"unit","target":"build"},{"source":"build","target":"e2e-chromium"},{"source":"build","target":"e2e-firefox"},{"source":"build","target":"e2e-webkit"},{"source":"e2e-chromium","target":"staging"},{"source":"e2e-firefox","target":"staging"},{"source":"e2e-webkit","target":"staging"},{"source":"staging","target":"approval"},{"source":"approval","target":"prod"}]'></c2-flow>
  <output class="result"></output>
</div>
```
```css
.demo {
  flex: 1 1 0;
  min-width: 0;
}
.demo c2-flow {
  --c2-flow--height: 380px;
}
.demo .short {
  --c2-flow--height: 300px;
}
.demo .diagram {
  --c2-flow__marker--display: none;
}
.demo .schema {
  --c2-flow--height: 420px;
  --c2-flow__marker--display: none;
  --c2-flow__node--width: 230px;
  --c2-flow__rank--gap: 96px;
  --c2-flow__row--font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  --c2-flow__row--font-size: 12px;
  --c2-flow__edge--color: color-mix(in srgb, var(--c2-theme--color-on-surface, #18181b) 40%, var(--c2-theme--color-surface, #ffffff));
}
.demo .schema-key {
  --c2-feather-icon--color: #b45309;
}
.flow-action {
  --c2-icon-button__state-layer--size: 28px;
  --c2-icon-button--border-radius: 6px;
  --c2-icon-button__icon--width: 16px;
  --c2-icon-button__icon--height: 16px;
  --c2-icon-button__icon--color: color-mix(in srgb, var(--c2-theme--color-on-surface, #18181b) 60%, var(--c2-theme--color-surface, #ffffff));
  --c2-icon-button__icon__hover--color: var(--c2-theme--color-on-surface, #18181b);
  --c2-icon-button__hover--background-color: color-mix(in srgb, var(--c2-theme--color-on-surface, #18181b) 6%, transparent);
  --c2-feather-icon--stroke-width: 1.75;
}
.result {
  display: block;
  min-height: 20px;
  margin-top: 8px;
  color: var(--c2-theme--color-on-surface-variant, #71717a);
  font-size: 12px;
}
```

#### Top to bottom, step edges (usage)
```html
<div class="demo">
  <c2-flow aria-label="Warehouse load" direction="TB" edge-type="step" storage-key="c2n-docs:flow:etl" nodes='[{"id":"orders","label":"Extract orders","status":"success","description":"postgres"},{"id":"customers","label":"Extract customers","status":"success","description":"crm api"},{"id":"validate","label":"Validate","status":"warning","description":"14 rows quarantined"},{"id":"transform","label":"Transform","status":"success","description":"dbt"},{"id":"load","label":"Load warehouse","status":"error","description":"No active warehouse"},{"id":"report","label":"Quality report","status":"skipped"},{"id":"dash","label":"Refresh dashboards","status":"skipped"}]' edges='[{"source":"orders","target":"validate"},{"source":"customers","target":"validate"},{"source":"validate","target":"transform"},{"source":"transform","target":"load"},{"source":"load","target":"report"},{"source":"load","target":"dash"}]'></c2-flow>
</div>
```
```css
.demo {
  flex: 1 1 0;
  min-width: 0;
}
.demo c2-flow {
  --c2-flow--height: 380px;
}
.demo .short {
  --c2-flow--height: 300px;
}
.demo .diagram {
  --c2-flow__marker--display: none;
}
.demo .schema {
  --c2-flow--height: 420px;
  --c2-flow__marker--display: none;
  --c2-flow__node--width: 230px;
  --c2-flow__rank--gap: 96px;
  --c2-flow__row--font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  --c2-flow__row--font-size: 12px;
  --c2-flow__edge--color: color-mix(in srgb, var(--c2-theme--color-on-surface, #18181b) 40%, var(--c2-theme--color-surface, #ffffff));
}
.demo .schema-key {
  --c2-feather-icon--color: #b45309;
}
.flow-action {
  --c2-icon-button__state-layer--size: 28px;
  --c2-icon-button--border-radius: 6px;
  --c2-icon-button__icon--width: 16px;
  --c2-icon-button__icon--height: 16px;
  --c2-icon-button__icon--color: color-mix(in srgb, var(--c2-theme--color-on-surface, #18181b) 60%, var(--c2-theme--color-surface, #ffffff));
  --c2-icon-button__icon__hover--color: var(--c2-theme--color-on-surface, #18181b);
  --c2-icon-button__hover--background-color: color-mix(in srgb, var(--c2-theme--color-on-surface, #18181b) 6%, transparent);
  --c2-feather-icon--stroke-width: 1.75;
}
.result {
  display: block;
  min-height: 20px;
  margin-top: 8px;
  color: var(--c2-theme--color-on-surface-variant, #71717a);
  font-size: 12px;
}
```

#### A cycle (usage)
```html
<div class="demo">
  <c2-flow class="short" aria-label="Batch with retries" nodes='[{"id":"fetch","label":"Fetch","status":"success"},{"id":"process","label":"Proc
```
### 2026-12-15T16:34:33Z get_examples {"tag":"c2-flow","kind":"usage","offset":5,"limit":3}
```
# Flow examples (6–8 of 8)

#### Sides (usage)
```html
<div class="demo">
  <c2-flow class="short diagram" aria-label="Review loop" nodes='[{"id":"write","label":"Write","position":{"x":0,"y":0}},{"id":"review","label":"Review","position":{"x":280,"y":0}},{"id":"fix","label":"Fix","position":{"x":280,"y":130}},{"id":"ship","label":"Ship","position":{"x":560,"y":0}}]' edges='[{"source":"write","target":"review"},{"source":"review","target":"fix","sourceSide":"bottom","targetSide":"top","label":"changes"},{"source":"fix","target":"write","sourceSide":"left","targetSide":"bottom"},{"source":"review","target":"ship","label":"approved"}]'></c2-flow>
</div>
```
```css
.demo {
  flex: 1 1 0;
  min-width: 0;
}
.demo c2-flow {
  --c2-flow--height: 380px;
}
.demo .short {
  --c2-flow--height: 300px;
}
.demo .diagram {
  --c2-flow__marker--display: none;
}
.demo .schema {
  --c2-flow--height: 420px;
  --c2-flow__marker--display: none;
  --c2-flow__node--width: 230px;
  --c2-flow__rank--gap: 96px;
  --c2-flow__row--font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  --c2-flow__row--font-size: 12px;
  --c2-flow__edge--color: color-mix(in srgb, var(--c2-theme--color-on-surface, #18181b) 40%, var(--c2-theme--color-surface, #ffffff));
}
.demo .schema-key {
  --c2-feather-icon--color: #b45309;
}
.flow-action {
  --c2-icon-button__state-layer--size: 28px;
  --c2-icon-button--border-radius: 6px;
  --c2-icon-button__icon--width: 16px;
  --c2-icon-button__icon--height: 16px;
  --c2-icon-button__icon--color: color-mix(in srgb, var(--c2-theme--color-on-surface, #18181b) 60%, var(--c2-theme--color-surface, #ffffff));
  --c2-icon-button__icon__hover--color: var(--c2-theme--color-on-surface, #18181b);
  --c2-icon-button__hover--background-color: color-mix(in srgb, var(--c2-theme--color-on-surface, #18181b) 6%, transparent);
  --c2-feather-icon--stroke-width: 1.75;
}
.result {
  display: block;
  min-height: 20px;
  margin-top: 8px;
  color: var(--c2-theme--color-on-surface-variant, #71717a);
  font-size: 12px;
}
```

#### Editable (usage)
```html
<div class="demo">
  <c2-flow data-flow-demo="editable" editable actions-placement="left" class="short" aria-label="Flow note" nodes='[{"id":"idea","label":"Idea"},{"id":"outline","label":"Outline"},{"id":"draft","label":"First draft"}]' edges='[{"source":"idea","target":"outline","label":"worth it"},{"source":"outline","target":"draft"}]'>
    <c2-icon-button class="flow-action" slot="actions" data-flow-action="add" tooltip="Add node" aria-label="Add node"><c2-feather-plus></c2-feather-plus></c2-icon-button>
    <c2-icon-button class="flow-action" slot="actions" data-flow-action="layout" tooltip="Auto layout" aria-label="Auto layout"><c2-feather-layout></c2-feather-layout></c2-icon-button>
    <c2-icon-button class="flow-action" slot="actions" data-flow-action="fit" tooltip="Fit view" aria-label="Fit view"><c2-feather-maximize></c2-feather-maximize></c2-icon-button>
  </c2-flow>
  <output class="result"></output>
</div>
```
```css
.demo {
  flex: 1 1 0;
  min-width: 0;
}
.demo c2-flow {
  --c2-flow--height: 380px;
}
.demo .short {
  --c2-flow--height: 300px;
}
.demo .diagram {
  --c2-flow__marker--display: none;
}
.demo .schema {
  --c2-flow--height: 420px;
  --c2-flow__marker--display: none;
  --c2-flow__node--width: 230px;
  --c2-flow__rank--gap: 96px;
  --c2-flow__row--font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  --c2-flow__row--font-size: 12px;
  --c2-flow__edge--color: color-mix(in srgb, var(--c2-theme--color-on-surface, #18181b) 40%, var(--c2-theme--color-surface, #ffffff));
}
.demo .schema-key {
  --c2-feather-icon--color: #b45309;
}
.flow-action {
  --c2-icon-button__state-layer--size: 28px;
  --c2-icon-button--border-radius: 6px;
  --c2-icon-button__icon--width: 16px;
  --c2-icon-button__icon--height: 16px;
  --c2-icon-button__icon--color: color-mix(in srgb, var(--c2-theme--color-on-surface, #18181b) 60%, var(--c2-theme--color-surface, #ffffff));
  --c2-icon-button__icon__hover--color: var(--c2-theme--color-on-surface, #18181b);
  --c2-icon-button__hover--background-color: color-mix(in srgb, var(--c2-theme--color-on-surface, #18181b) 6%, transparent);
  --c2-feather-icon--stroke-width: 1.75;
}
.result {
  display: block;
  min-height: 20px;
  margin-top: 8px;
  color: var(--c2-theme--color-on-surface-variant, #71717a);
  font-size: 12px;
}
```

#### Database schema (usage)
```html
<div class="demo">
  <c2-flow data-flow-demo="schema" editable edge-type="step" class="schema" aria-label="Shop schema" row-limit="4" storage-key="c2n-docs:flow:schema" nodes='[{"id":"customers","label":"customers","meta":"public","rows":[{"id":"id","label":"id","meta":"uuid"},{"id":"email","label":"email","meta":"text"},{"id":"name","label":"name","meta":"text"},{"id":"phone","label":"phone","meta":"text"},{"id":"country","label":"country","meta":"char(2)"},{"id":"marketing_opt_in","label":"marketing_opt_in","meta":"bool"},{"id":"created_at","label":"created_at","meta":"timestamptz"},{"id":"updated_at","label":"updated_at","meta":"timestamptz"}]},{"id":"products","label":"products","meta":"public","rows":[{"id":"id","label":"id","meta":"uuid"},{"id":"sku","label":"sku","meta":"text"},{"id":"name","label":"name","meta":"text"},{"id":"price","label":"price","meta":"numeric"},{"id":"currency","label":"currency","meta":"char(3)"},{"id":"stock","label":"stock","meta":"int4"},{"id":"created_at","label":"created_at","meta":"timestamptz"}]},{"id":"orders","label":"orders","meta":"public","rows":[{"id":"id","label":"id","meta":"uuid"},{"id":"customer_id","label":"customer_id","meta":"uuid","details":{"References":"customers.id","On delete":"cascade"}},{"id":"status","label":"status","meta":"order_status"},{"id":"placed_at","label":"placed_at","meta":"timestamptz"},{"id":"total","label":"total","meta":"numeric"},{"id":"currency","label":"currency","meta":"char(3)"}]},{"id":"order_items","label":"order_items","meta":"public","rows":[{"id":"id","label":"id","meta":
```
### 2026-12-15T16:34:41Z get_component {"tag":"c2-json-field"}
```
# JSON Form (c2-json-field)
Places one field of the enclosing `c2-json-form` in your own markup. Put these, with any HTML and CSS around them,
inside the form and they replace its generated layout: the form still owns the value, validation and events, and
each field renders the control (with its label, hint and error) for the data its `scope` names.

`scope="*"` renders every field that no other `c2-json-field` of the form places, so a field added to the schema
still shows up. A scope naming an object renders the object's group.

Part of `@c2n/json-form`: A form generated from a JSON Schema, laid out by the schema, a UI schema or your own markup.

- Package: `@c2n/components` — not installed. `npm install @c2n/components` (it ships in `@c2n/components`, the one published component package)
- Status: stable · Category: Inputs · Docs: https://code2nguyen.github.io/web-components/components/json-form
- Register: `import '@c2n/components/json-form'` · Class: `import { JsonField } from '@c2n/components/json-form'`

## c2-json-field


### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `scope` | `string` | `''` | The data this field edits: `#/properties/billing/properties/zip`, the shorthand `billing.zip`, or `*` for the rest. |
| `label` | `string \| undefined` | `undefined` | Replaces the schema's `title`. |
| `options` | `UiOptions \| undefined` | `undefined` | The control's UI schema options, e.g. `{"widget": "textarea"}`. A JSON string is parsed. |

## c2-json-form

A form generated from a JSON Schema. The schema describes the data and how it is validated; how the form looks is
decided in three layers, each optional:

- **Nothing**: one field per property, in schema order, each control picked from the property's `type`, `format`
  and `enum` (text field, number input, checkbox, select or radio group, date input, tag input…). Objects become
  groups, arrays of objects repeatable groups.
- **`ui-schema`**: a layout tree in the JSON Forms shape. `VerticalLayout`, `HorizontalLayout`, `GridLayout`
  (`options.columns`, default 2; a child takes one column unless it sets `options.span`), `Group` (`options.collapsible`), `Categorization` (tabs, or
  `options.variant: "stepper"`) and `Label` hold `Control`s, each pointing at the data with a `scope`
  (`#/properties/name`). A `rule` shows, hides, enables or disables any element from the data; `options.widget`
  picks another control. `{ "type": "Control", "scope": "*" }` stands for every field not placed elsewhere.
- **Markup**: put `c2-json-field` elements (with any HTML around them) inside the form and they replace the
  generated layout, each rendering the field its `scope` names.

A new kind of control or layout is a renderer: `registerRenderer({ name, tester, render })` for every form, or the
form's `renderers` property for one. The highest tester rank wins.

Validation runs on every change with the built-in validator (or `validator`). A field shows its error once it is
committed (`change`), or for every field after `reportValidity()` or a submit attempt. Errors of fields a rule hides
are ignored. Inside a `<form>`, the element is a form control: it submits its value as JSON under `name`, blocks
submit while invalid and resets with the form.

The value is a plain object. An emptied text field removes its key, so `required` reports it.

### Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `schema` | `JsonSchema` | `{}` | The JSON Schema of the value. A JSON string is parsed. |
| `ui-schema` | `UiElement \| undefined` | `undefined` | The layout: a UI schema element tree. Without it, one field per property in schema order. A JSON string is parsed. |
| `name` | `string` | `''` | Submitted as JSON under this name by an enclosing `<form>`. |
| `disabled` | `boolean` | `false` | Disables every control; the value is not submitted and does not block a form while disabled. |
| `readonly` | `boolean` | `false` | Every control is read-only. |
| `value` | `unknown` | — | The data the form edits. Defaults from the schema are filled in where the value has none. |

### Slots

| Slot | Description |
| --- | --- |
| `(default)` | `c2-json-field` elements and any markup around them. When present, they replace the generated layout. |

### Events

| Event | Type | Description |
| --- | --- | --- |
| `input` | `Event` | Fired on every edit, after `value` is updated. |
| `change` | `Event` | Fired when an edit is committed (a text field loses focus, a checkbox toggles, an item is added). |

### Properties (set from script)

No attribute: assign them on the element (`el.renderCell = …`), or bind them as properties in a framework.

| Property | Type | Description |
| --- | --- | --- |
| `validator` | `JsonFormValidator \| undefined` | Replaces the built-in validator, e.g. Ajv through `fromAjvErrors`. |
| `renderers` | `JsonFormRenderer[]` | Renderers for this form only, on top of the ones registered with `registerRenderer`. |
| `errors` (read-only) | `JsonFormError[]` | Every current validation error, except those of fields a rule hides. |

### Methods

| Method | Signature | Description |
| --- | --- | --- |
| `reset()` | `()` | Puts back the last value the application set and hides every error. |

### CSS parts

Use with `::part(name)` when CSS custom properties do not cover the required change.

| Part | Description |
| --- | --- |
| `field` | Every `c2-form-field`; `field-<key>` names one by its property, e.g. `::part(field-email)`. |
| `group` | An object, a list or a `Group` (`group-<key>` for a property). |
| `group-label` | A group's heading. |
| `group-error` | An error about a whole group or list. |
| `layout` | A vertical, horizontal or grid layout. |
| `label` | A `Label` element. |
| `categorization` | The tabs or the stepper of a `Categorization`. |
| `stepper-actions` | The Back and Next buttons of a stepper. |
| `array-item` | One item of a list. Every element also carries the na
```
### 2026-12-15T16:34:42Z get_examples {"tag":"c2-json-form","kind":"usage","limit":10,"view":"index"}
```
# JSON Form looks (3)

Pick by intent, then fetch one with `get_examples` `{ tag: "c2-json-form", label: "<slug>" }`, or start a variant from it with `generate_variant` `{ tag: "c2-json-form", example: "<slug>" }`. Gallery CSS follows the `--c2-theme--*` tokens where a colour matches one; any literal left is the card's own accent, so swap it for the application's tokens.

## Usage (docs page)
- **Schema only**
- **UI schema: grid, group and a rule**
- **Your own markup**

```
### 2026-12-15T16:46:27Z get_theme {}
```
# @c2n/theme

`npm install @c2n/components` then `import '@c2n/components/theme.css'` once at the app root (or `import '@c2n/components/base.css'` alone and bridge your own tokens).

Dark mode: Dark values apply under [data-theme='dark'] or .c2-dark, and under prefers-color-scheme: dark when no data-theme is set; data-theme='light' / .c2-light opts a subtree out.

## Tokens

| Token | Light | Dark | Used by | Description |
| --- | --- | --- | --- | --- |
| `--c2-theme--color-primary` | `#0265dc` | `#5aa3ff` | 315 | Accent colour: filled buttons, selected states, focused borders, links. |
| `--c2-theme--color-primary-hover` | `#0154b8` | `#7bb6ff` | 16 | Accent colour on hover. |
| `--c2-theme--color-primary-active` | `#01469a` | `#9cc9ff` | 6 | Accent colour while pressed. |
| `--c2-theme--color-on-primary` | `#ffffff` | `#032a5c` | 49 | Text and icons drawn on the accent colour. |
| `--c2-theme--color-primary-container` | `#edf1fe` | `#0f2d5c` | 45 | Soft accent surface, e.g. a selected list item. |
| `--c2-theme--color-primary-glow` | `rgba(2, 101, 220, 0.2)` | `rgba(90, 163, 255, 0.28)` | 2 | Accent tint for luminous borders and decorative glows. |
| `--c2-theme--color-surface` | `#ffffff` | `#18181b` | 223 | Default surface of inputs, lists, cards, dialogs. |
| `--c2-theme--color-surface-container-low` | `#fafafa` | `#1f1f23` | 68 | Slightly raised surface: side navigation, read-only fields, subtle hover. |
| `--c2-theme--color-surface-container` | `#f4f4f5` | `#27272a` | 187 | Hover surface for rows and icon buttons. |
| `--c2-theme--color-on-surface` | `#18181b` | `#f4f4f5` | 365 | Primary text colour. |
| `--c2-theme--color-on-surface-variant` | `#6b6b74` | `#a1a1aa` | 436 | Secondary text, placeholders, icons, supporting text. |
| `--c2-theme--color-on-surface-variant-strong` | `color-mix(in srgb, var(--c2-theme--color-on-surface-variant, #6b6b74) 65%, var(--c2-theme--color-on-surface, #18181b))` | `color-mix(in srgb, var(--c2-theme--color-on-surface-variant, #6b6b74) 65%, var(--c2-theme--color-on-surface, #18181b))` | 39 | Secondary text that must stay readable on container surfaces: neutral badges, unselected segments, text actions. Follows the two text roles. |
| `--c2-theme--color-outline` | `#d4d4d8` | `#3f3f46` | 21 | Resting border colour of inputs, cards and lists. |
| `--c2-theme--color-outline-variant` | `#e4e4e7` | `#27272a` | 281 | Hairline dividers and light borders. |
| `--c2-theme--color-outline-strong` | `#a1a1aa` | `#52525b` | 63 | Border colour on hover. |
| `--c2-theme--color-error` | `#dc2626` | `#f87171` | 170 | Error borders, error text, required indicators. |
| `--c2-theme--color-success` | `#15803d` | `#4ade80` | 0 | Success text and marks: a confirmation line, a paid or done state. AA on the surface in both themes. |
| `--c2-theme--color-warning` | `#a16207` | `#facc15` | 0 | Warning text and marks: a due-soon date, a pending state. AA on the surface in both themes. |
| `--c2-theme--color-scrim` | `rgba(9, 9, 11, 0.45)` | `rgba(0, 0, 0, 0.6)` | 9 | Backdrop behind dialogs and drawers. |
| `--c2-theme--color-inverse-surface` | `#18181b` | `#f4f4f5` | 13 | High-contrast surface, e.g. tooltips. |
| `--c2-theme--color-on-inverse-surface` | `#fafafa` | `#18181b` | 13 | Text drawn on the inverse surface. |
| `--c2-theme--color-dark-surface` | `#18181b` | same | 3 | Surface of a block that is dark in both themes: terminals, dark sidebars, dark bubbles. |
| `--c2-theme--color-dark-surface-container` | `#27272a` | same | 0 | Raised surface inside a dark block: a hovered or selected row, a header strip. |
| `--c2-theme--color-on-dark-surface` | `#fafafa` | same | 2 | Text and icons on the dark surface. |
| `--c2-theme--color-on-dark-surface-variant` | `#a1a1aa` | same | 2 | Secondary text on the dark surface: metadata, timestamps, muted labels. |
| `--c2-theme--color-dark-outline` | `#3f3f46` | same | 0 | Borders and dividers inside a dark block. |
| `--c2-theme--color-on-fill` | `#ffffff` | same | 5 | Text and icons on a saturated colour fill other than the primary: status buttons, coloured events, brand badges. |
| `--c2-theme--font-family` | *unset* | same | 19 | Font family of every component. Unset by default so components inherit the page font. |
| `--c2-theme--font-size-sm` | `12px` | same | 205 | Small text: supporting text, tooltips, descriptions, timestamps. |
| `--c2-theme--font-size-md` | `14px` | same | 202 | Body text: buttons, inputs, list items, dialog content. |
| `--c2-theme--font-weight-medium` | `500` | same | 103 | Medium weight: buttons, headers, tooltips. |
| `--c2-theme--font-weight-semibold` | `600` | same | 129 | Semibold weight: dialog titles, list headings, avatars. |
| `--c2-theme--radius-sm` | `4px` | same | 66 | Small radius: checkboxes, link buttons, inline controls. |
| `--c2-theme--radius-md` | `6px` | same | 145 | Default radius: buttons, inputs, list items, tooltips. |
| `--c2-theme--radius-lg` | `8px` | same | 167 | Large radius: cards, panels, popovers. |
| `--c2-theme--radius-xl` | `14px` | same | 16 | Extra large radius: dialogs. |
| `--c2-theme--radius-full` | `999px` | same | 74 | Pill / circle radius: avatars, icon buttons. |
| `--c2-theme--border-width` | `1px` | same | 0 | Width of every themed border. |
| `--c2-theme--border` | *unset* | same | 108 | Complete resting border shorthand. Unset by default: it falls back to `border-width solid color-outline`. |
| `--c2-theme--focus-ring` | `2px solid rgba(2, 101, 220, 0.4)` | `2px solid rgba(90, 163, 255, 0.5)` | 165 | Focus-visible outline of every component. |
| `--c2-theme--disabled-opacity` | `0.38` | same | 95 | Opacity of disabled components. |
| `--c2-theme--motion-scale` | `1` | same | 67 | Multiplier applied to every transition and animation duration (0 disables motion). |
| `--c2-theme--shadow-sm` | `0 1px 3px rgba(0, 0, 0, 0.18)` | `0 1px 3px rgba(0, 0, 0, 0.5)` | 2 | Shadow of small raised controls, such as an avatar's remove button. |
| `--c2-theme--shadow-md` |
```
### 2026-12-15T16:49:28Z get_examples {"tag":"c2-tabs","kind":"usage","limit":1}
```
# Tabs examples (1–1 of 4)

#### Default (usage)
```html
<c2-tabs selected-tab="tab2">
  <c2-tab label="Tab 1" for="tab1"></c2-tab>
  <c2-tab for="tab2">Tab 2</c2-tab>
  <c2-tab for="tab3" disabled>Tab 3</c2-tab>
  <c2-tab for="tab4">Tab 4</c2-tab>
  <div id="tab1">Tab 1 content</div>
  <div id="tab2">Tab 2 content</div>
  <div id="tab3">Tab 3 content</div>
  <div id="tab4">Tab 4 content</div>
</c2-tabs>
```
```css
.code-tabs {
  display: grid;
  gap: 12px;
  width: 100%;
  max-width: 380px;
}
```

More: call again with `offset: 1`.

```
### 2026-12-15T16:49:29Z get_examples {"tag":"c2-description-list","kind":"usage","limit":1}
```
# Description List examples (1–1 of 5)

#### Columns (usage)
```html
<c2-description-list class="usage-list" aria-label="Customer">
  <c2-description-item label="Name">Ada Lovelace</c2-description-item>
  <c2-description-item label="Email">ada@example.com</c2-description-item>
  <c2-description-item label="Plan"><c2-badge tone="primary">Business</c2-badge></c2-description-item>
  <c2-description-item label="Phone"></c2-description-item>
  <c2-description-item label="Customer since">March 4, 2024</c2-description-item>
  <c2-description-item label="Customer ID">cus_9s6XKzkNRiz8i3</c2-description-item>
</c2-description-list>
```
```css
.side-by-side {
  --c2-description-list__grid--columns: 1;
  --c2-description-list__grid--row-gap: 0px;
  --c2-description-item__label--width: 160px;
  --c2-description-item__value--min-width: 160px;
  --c2-description-item__container--padding: 10px 0;
  --c2-description-item__container--border-bottom: 1px solid var(--c2-theme--color-outline-variant, #e4e4e7);
}
.two-column-side-by-side {
  --c2-description-list__grid--columns: 2;
  --c2-description-list__grid--min-column-width: 260px;
  --c2-description-list__grid--row-gap: 0px;
  --c2-description-list__grid--column-gap: 32px;
  --c2-description-item__label--width: 120px;
  --c2-description-item__value--min-width: 120px;
  --c2-description-item__container--padding: 10px 0;
  --c2-description-item__container--border-bottom: 1px solid var(--c2-theme--color-outline-variant, #e4e4e7);
}
.grouped {
  --c2-description-item__label--width: 120px;
  --c2-description-item__container--padding: 10px 0;
  --c2-description-item__container--border-bottom: 1px solid var(--c2-theme--color-outline-variant, #e4e4e7);
  --c2-description-list__grid--row-gap: 0px;
}
.usage-list {
  width: 100%;
}
```

More: call again with `offset: 1`.

```
### 2026-12-15T16:49:30Z get_examples {"tag":"c2-timeline","kind":"usage","limit":1}
```
# Timeline examples (1–1 of 3)

#### Stacked (usage)
```html
<c2-timeline class="timeline-demo" aria-label="Order history">
  <c2-timeline-item label="Order placed" timestamp="Sep 12, 09:14" datetime="2026-09-12T09:14" tone="success">Paid with a card ending 4242.</c2-timeline-item>
  <c2-timeline-item label="Shipped" timestamp="Sep 13, 16:02" datetime="2026-09-13T16:02" tone="primary">Handed to the carrier, tracking number 1Z 999 AA1.</c2-timeline-item>
  <c2-timeline-item label="Out for delivery" timestamp="Expected Sep 15"></c2-timeline-item>
</c2-timeline>
```
```css
.timeline-demo { width: 340px; }
.timeline-icons {
  width: 340px;
  --c2-timeline-item__marker--size: 24px;
  --c2-timeline-item__marker--border: 1px solid var(--c2-theme--color-outline-variant, #e4e4e7);
}
```

More: call again with `offset: 1`.

```
### 2026-12-15T16:55:54Z get_presets {"tag":"c2-button"}
```
# Button presets

Base markup:
```html
<c2-button><svg slot="prefix-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M12 5l7 7-7 7"></path></svg>Continue</c2-button>
```

## Outline — Transparent background with a neutral border.
```css
--c2-button__container--background-color: transparent;
--c2-button__container--color: #18181b;
--c2-button__container--border: 1px solid #d4d4d8;
--c2-button__container__hover--background-color: #f4f4f5;
--c2-button__container__hover--border: 1px solid #a1a1aa;
--c2-button__container__active--background-color: #e4e4e7;
```

## Danger — Red fill for destructive actions.
```css
--c2-button__container--background-color: #dc2626;
--c2-button__container__hover--background-color: #b91c1c;
--c2-button__container__active--background-color: #991b1b;
--c2-button__container__focus--outline: 2px solid rgba(220, 38, 38, 0.4);
```

## Ghost — No fill until hovered, tinted text.
```css
--c2-button__container--background-color: transparent;
--c2-button__container--color: #2563eb;
--c2-button__container__hover--background-color: rgba(37, 99, 235, 0.08);
--c2-button__container__active--background-color: rgba(37, 99, 235, 0.16);
--c2-button__container--font-weight: 600;
```

```
### 2026-12-15T16:57:42Z get_examples {"tag":"c2-table-of-contents"}
```
# Table Of Contents examples (1–8 of 9)

#### Scroll the article, or pick a section (usage)
```html
<div class="toc-demo">
  <article id="toc-demo-article">
    <h4 id="toc-demo-overview">Overview</h4>
    <p>A table of contents gives a long page a map. Readers skim it to decide whether the page answers their question, then jump straight to the part that does.</p>
    <h4 id="toc-demo-install">Installation</h4>
    <p>Install the package once, then import each element where it is used. Nothing else has to be configured.</p>
    <h5 id="toc-demo-npm">With npm</h5>
    <p>Run the install command at the root of the project, next to its package.json.</p>
    <h5 id="toc-demo-cdn">From a CDN</h5>
    <p>A module script pointing at a CDN works as well for a prototype or a static page.</p>
    <h4 id="toc-demo-theming">Theming</h4>
    <p>Every colour, size and spacing value is a CSS custom property, so the look follows the application theme.</p>
    <h4 id="toc-demo-faq">FAQ</h4>
    <p>Headings without an id are not listed. Give each heading a stable id so links to it keep working.</p>
  </article>
  <c2-table-of-contents for="toc-demo-article" selector="h4, h5" keep-url></c2-table-of-contents>
</div>
```
```css
.toc-demo {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 180px;
  gap: 24px;
  width: 100%;
  max-width: 620px;
}
.toc-demo article {
  height: 280px;
  overflow: auto;
  padding: 0 16px;
  border: 1px solid var(--c2-theme--color-outline-variant, #e4e4e7);
  border-radius: 8px;
  font-size: 14px;
  color: color-mix(in srgb, var(--c2-theme--color-on-surface, #18181b) 74%, var(--c2-theme--color-surface, #ffffff));
}
.toc-demo h4,
.toc-demo h5 {
  margin: 20px 0 8px;
  color: var(--c2-theme--color-on-surface, #18181b);
}
.toc-demo h4 {
  font-size: 16px;
}
.toc-demo h5 {
  font-size: 14px;
}
.toc-demo p {
  margin: 0 0 12px;
  line-height: 1.6;
}
.toc-demo article > :last-child {
  margin-bottom: 160px;
}
```

#### Sections given as items (usage)
```html
<c2-table-of-contents
  label="Contents"
  keep-url
  items='[{"id":"toc-demo-overview","label":"Overview","level":1},{"id":"toc-demo-install","label":"Installation","level":1},{"id":"toc-demo-npm","label":"With npm","level":2},{"id":"toc-demo-cdn","label":"From a CDN","level":2},{"id":"toc-demo-theming","label":"Theming","level":1}]'
></c2-table-of-contents>
```
```css
.toc-demo {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 180px;
  gap: 24px;
  width: 100%;
  max-width: 620px;
}
.toc-demo article {
  height: 280px;
  overflow: auto;
  padding: 0 16px;
  border: 1px solid var(--c2-theme--color-outline-variant, #e4e4e7);
  border-radius: 8px;
  font-size: 14px;
  color: color-mix(in srgb, var(--c2-theme--color-on-surface, #18181b) 74%, var(--c2-theme--color-surface, #ffffff));
}
.toc-demo h4,
.toc-demo h5 {
  margin: 20px 0 8px;
  color: var(--c2-theme--color-on-surface, #18181b);
}
.toc-demo h4 {
  font-size: 16px;
}
.toc-demo h5 {
  font-size: 14px;
}
.toc-demo p {
  margin: 0 0 12px;
  line-height: 1.6;
}
.toc-demo article > :last-child {
  margin-bottom: 160px;
}
```

#### Top-level sections only (usage)
```html
<div class="toc-demo">
  <article id="toc-demo-article">
    <h4 id="toc-demo-overview">Overview</h4>
    <p>A table of contents gives a long page a map. Readers skim it to decide whether the page answers their question, then jump straight to the part that does.</p>
    <h4 id="toc-demo-install">Installation</h4>
    <p>Install the package once, then import each element where it is used. Nothing else has to be configured.</p>
    <h5 id="toc-demo-npm">With npm</h5>
    <p>Run the install command at the root of the project, next to its package.json.</p>
    <h5 id="toc-demo-cdn">From a CDN</h5>
    <p>A module script pointing at a CDN works as well for a prototype or a static page.</p>
    <h4 id="toc-demo-theming">Theming</h4>
    <p>Every colour, size and spacing value is a CSS custom property, so the look follows the application theme.</p>
    <h4 id="toc-demo-faq">FAQ</h4>
    <p>Headings without an id are not listed. Give each heading a stable id so links to it keep working.</p>
  </article>
  <c2-table-of-contents selector="h2" for="toc-demo-article" keep-url></c2-table-of-contents>
</div>
```
```css
.toc-demo {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 180px;
  gap: 24px;
  width: 100%;
  max-width: 620px;
}
.toc-demo article {
  height: 280px;
  overflow: auto;
  padding: 0 16px;
  border: 1px solid var(--c2-theme--color-outline-variant, #e4e4e7);
  border-radius: 8px;
  font-size: 14px;
  color: color-mix(in srgb, var(--c2-theme--color-on-surface, #18181b) 74%, var(--c2-theme--color-surface, #ffffff));
}
.toc-demo h4,
.toc-demo h5 {
  margin: 20px 0 8px;
  color: var(--c2-theme--color-on-surface, #18181b);
}
.toc-demo h4 {
  font-size: 16px;
}
.toc-demo h5 {
  font-size: 14px;
}
.toc-demo p {
  margin: 0 0 12px;
  line-height: 1.6;
}
.toc-demo article > :last-child {
  margin-bottom: 160px;
}
```

#### Default (gallery · Presets · default without component overrides)
Components: `c2-table-of-contents`
Demonstrates: Sets items.
Look: [light](https://code2nguyen.github.io/web-components/gallery-shots/table-of-contents/presets--default.light.png) · [dark](https://code2nguyen.github.io/web-components/gallery-shots/table-of-contents/presets--default.dark.png) · [live](https://code2nguyen.github.io/web-components/components/table-of-contents/gallery)
```html
<c2-table-of-contents
  items='[{"id":"g-default-intro","label":"Introduction","level":1},{"id":"g-default-setup","label":"Setup","level":1},{"id":"g-default-env","label":"Environment variables","level":2},{"id":"g-default-db","label":"Database","level":2},{"id":"g-default-deploy","label":"Deploying","level":1},{"id":"g-default-faq","label":"FAQ","level":1}]'
></c2-table-of-contents>
```

#### Pill (gallery · Presets)
Components: `c2-table-of-contents`
Demonstrates: Restyles track width, indicator width, link padding inline
```
### 2026-12-15T16:59:01Z search_components {"query":"outline of headings in a page editor document that follows scrolling"}
```
10 result(s) for "outline of headings in a page editor document that follows scrolling"

- **Page Editor** `c2-page-editor` (@c2n/page-editor) — A Notion-style editor for long text: Markdown shortcuts while you type, a / menu for blocks, a toolbar over selected text, code blocks with syntax colours and eight named colours.
  use it to: Write long documents with Markdown shortcuts and a slash menu.
  matched: phrase, title, id, tag, description, intents
- **Table Of Contents** `c2-table-of-contents` (@c2n/table-of-contents) — An "On this page" navigation that lists the headings of a document, nests them by level and highlights the section being read.
  use it to: Generate nested navigation from document headings automatically.
  matched: description, intents, intro, attr:for, attr:selector, attr:items
- **Group table** `c2-group-table`, `c2-table-column` (@c2n/table) — c2-table with collapsible groups of rows: aggregates per group, group bands, groups kept under the header and a group checkbox that selects its rows.
  use it to: Keep the current group's heading visible while scrolling a long table.
  matched: intents, intro, attr:expanded-groups, attr:page, attr:page-size, attr:summary-scope
- **Rich Text Editor** `c2-rich-text-editor` (@c2n/rich-text-editor) — A compact formatted-text field for comments, replies and email bodies: bold, links, lists, quotes and code, a one-tab-stop toolbar, and a Markdown value.
  matched: title, id, tag, intro, slot:footer-start
- **Code Editor** `c2-code-editor` (@c2n/code-editor) — Editable, syntax-highlighted source field on CodeMirror 6, themed entirely through CSS variables.
  use it to: Provide an in-browser editor with undo and bracket matching.
  matched: title, id, tag, intents, category, intro
- **Scroll Progress** `c2-scroll-progress` (@c2n/scroll-progress) — How far the reader got: a bar that fills or a ring that closes as the page or a container scrolls.
  use it to: Indicate reading progress on long documentation pages.
  matched: title, id, tag, description, intents, intro
- **Page Header** `c2-page-header` (@c2n/page-header) — The top of a page: breadcrumb or parent link, your heading with status badges, description, metadata, page actions that fold into a menu, tabs and a toolbar.
  use it to: Place primary page actions beside the heading that fold into a menu.
  matched: title, id, tag, description, intents, intro
- **Code Viewer** `c2-code-viewer` (@c2n/code-viewer) — Syntax-highlighted code with line numbers, copy button and dark mode, powered by shiki.
  use it to: Render documentation code samples in light and dark themes.
  matched: intents, category, intro, attr:color-scheme, attr:wrap, example:Follows the page theme
- **Date Fields** `c2-date-fields` (@c2n/date-input) — A memorable date typed as three labelled fields, day, month and year, in one form control, with errors that name the wrong part.
  use it to: Enter a passport or document issue date as separate fields.
  matched: intents, intro, attr:order, example:Year first
- **Table** `c2-table`, `c2-table-column` (@c2n/table) — Virtualized data grid with declarative columns, sorting, selection, pinning and resizing.
  use it to: Show tabular data loaded from a paged server source.
  matched: intents, intro, attr:page, attr:page-size, attr:summary-scope, attr:bulk-select

```
### 2026-12-15T16:59:38Z get_examples {"tag":"c2-reorder-list"}
```
# Reorder List examples (1–8 of 12)

#### Deployment queue (usage)
```html

<c2-reorder-list class="release-queue" editable aria-label="Deployment queue">
  <div class="release-task" data-reorder-key="scope">Confirm scope</div>
  <div class="release-task" data-reorder-key="changelog">Update changelog</div>
  <div class="release-task" data-reorder-key="test">Run tests</div>
  <div class="release-task" data-reorder-key="build">Build packages</div>
  <div class="release-task" data-reorder-key="publish">Publish packages</div>
  <div class="release-task" data-reorder-key="verify">Verify deployment</div>
</c2-reorder-list>
```
```css
.release-queue {
  --c2-reorder-list--container-gap: 6px;
}
.release-task {
  padding: 12px;
  border: 1px solid var(--c2-theme--color-outline, #d4d4d8);
  border-radius: 8px;
  background: var(--c2-theme--color-surface, #ffffff);
  color: var(--c2-theme--color-on-surface, #18181b);
}
.inbox {
  --c2-reorder-list--container-gap: 6px;
  --c2-reorder-list--container-border-radius: 8px;
}
.inbox-row {
  padding: 12px;
  border: 1px solid var(--c2-theme--color-outline, #d4d4d8);
  border-radius: 8px;
  color: var(--c2-theme--color-on-surface, #18181b);
}
.ranking-question {
  --c2-reorder-list--container-gap: 4px;
}
.ranking-choice {
  padding: 8px 12px;
  border: 1px solid var(--c2-theme--color-outline, #d4d4d8);
  border-radius: 8px;
  color: var(--c2-theme--color-on-surface, #18181b);
}
```

#### Swipe actions (usage)
```html
<c2-reorder-list
  class="inbox"
  editable
  swipeable
  aria-label="Inbox"
  swipe-actions='[{"id":"archive","label":"Archive","tone":"warning","key":"e"},{"id":"delete","label":"Delete","tone":"danger","key":"Delete"},{"id":"flag","label":"Flag","side":"start","tone":"accent"}]'
>
  <div class="inbox-row" data-reorder-key="invoice" data-reorder-label="Invoice from ACME">Invoice from ACME</div>
  <div class="inbox-row" data-reorder-key="standup" data-reorder-label="Standup notes">Standup notes</div>
  <div class="inbox-row" data-reorder-key="offsite" data-reorder-label="Offsite plan">Offsite plan</div>
</c2-reorder-list>
```
```css
.release-queue {
  --c2-reorder-list--container-gap: 6px;
}
.release-task {
  padding: 12px;
  border: 1px solid var(--c2-theme--color-outline, #d4d4d8);
  border-radius: 8px;
  background: var(--c2-theme--color-surface, #ffffff);
  color: var(--c2-theme--color-on-surface, #18181b);
}
.inbox {
  --c2-reorder-list--container-gap: 6px;
  --c2-reorder-list--container-border-radius: 8px;
}
.inbox-row {
  padding: 12px;
  border: 1px solid var(--c2-theme--color-outline, #d4d4d8);
  border-radius: 8px;
  color: var(--c2-theme--color-on-surface, #18181b);
}
.ranking-question {
  --c2-reorder-list--container-gap: 4px;
}
.ranking-choice {
  padding: 8px 12px;
  border: 1px solid var(--c2-theme--color-outline, #d4d4d8);
  border-radius: 8px;
  color: var(--c2-theme--color-on-surface, #18181b);
}
```

#### Ranking (usage)
```html
<c2-reorder-list class="ranking-question" name="priorities" editable ranked aria-label="Rank what matters most">
  <div class="ranking-choice" data-reorder-key="speed">Speed</div>
  <div class="ranking-choice" data-reorder-key="price">Price</div>
  <div class="ranking-choice" data-reorder-key="support">Support</div>
</c2-reorder-list>
```
```css
.release-queue {
  --c2-reorder-list--container-gap: 6px;
}
.release-task {
  padding: 12px;
  border: 1px solid var(--c2-theme--color-outline, #d4d4d8);
  border-radius: 8px;
  background: var(--c2-theme--color-surface, #ffffff);
  color: var(--c2-theme--color-on-surface, #18181b);
}
.inbox {
  --c2-reorder-list--container-gap: 6px;
  --c2-reorder-list--container-border-radius: 8px;
}
.inbox-row {
  padding: 12px;
  border: 1px solid var(--c2-theme--color-outline, #d4d4d8);
  border-radius: 8px;
  color: var(--c2-theme--color-on-surface, #18181b);
}
.ranking-question {
  --c2-reorder-list--container-gap: 4px;
}
.ranking-choice {
  padding: 8px 12px;
  border: 1px solid var(--c2-theme--color-outline, #d4d4d8);
  border-radius: 8px;
  color: var(--c2-theme--color-on-surface, #18181b);
}
```

#### Default (gallery · Presets · default without component overrides)
Components: `c2-reorder-list`
Demonstrates: Sets editable.
Look: [light](https://code2nguyen.github.io/web-components/gallery-shots/reorder-list/presets--default.light.png) · [dark](https://code2nguyen.github.io/web-components/gallery-shots/reorder-list/presets--default.dark.png) · [live](https://code2nguyen.github.io/web-components/components/reorder-list/gallery)
```html
<c2-reorder-list editable aria-label="Release queue">
  <div data-reorder-key="verify" data-reorder-label="Verify release">Verify release</div>
  <div data-fixed data-reorder-key="approval" data-reorder-label="Required approval">Required approval · pinned</div>
  <div data-reorder-key="publish" data-reorder-label="Publish package">Publish package</div>
</c2-reorder-list>
```

#### Operations queue (gallery · Presets)
Components: `c2-reorder-list`
Demonstrates: Restyles container gap, container padding, placeholder border color, and dragging item box shadow, plus focus state. Sets editable.
Look: [light](https://code2nguyen.github.io/web-components/gallery-shots/reorder-list/presets--operations-queue.light.png) · [dark](https://code2nguyen.github.io/web-components/gallery-shots/reorder-list/presets--operations-queue.dark.png) · [live](https://code2nguyen.github.io/web-components/components/reorder-list/gallery)
```html
<c2-reorder-list class="operations-queue" editable aria-label="Incident response queue">
  <article class="operation" data-reorder-key="triage" data-reorder-label="Triage incident"><strong>Triage incident</strong><span>Now</span></article>
  <article class="operation" data-fixed data-reorder-key="review" data-reorder-label="Security review">
    <strong>Security review</strong><span>Pinned</span>
  </article>
  <article class="operation" data-reorder-key="notify" data-reorder-label="Notify customers"><strong>N
```
### 2026-12-15T17:01:17Z search_components {"query":"date range picker field with popup calendar for a report period"}
```
10 result(s) for "date range picker field with popup calendar for a report period"

- **Time Range Picker** `c2-time-range-picker` (@c2n/time-range-picker) — Dashboard time range control: searchable quick ranges, an absolute range typed or picked on a calendar, time zone, shift and zoom, and auto-refresh.
  use it to: Pick an absolute start and end date-time with a calendar.
  matched: phrase, title, id, tag, keywords, description
- **Date Time Picker** `c2-date-time-picker` (@c2n/date-time-picker) — Form-associated date-and-time field with a calendar and time popup, min/max/step constraints and an IANA time zone.
  use it to: Pick a date and a time of day in one field.
  matched: title, id, tag, keywords, description, intents
- **Date Selector** `c2-date-selector` (@c2n/date-selector) — Accessible one- or two-month calendar for choosing a date range, one date or several dates.
  use it to: Choose dates on an always-visible calendar rather than a text field.
  matched: title, id, tag, description, intents, intro
- **Date Input** `c2-date-input` (@c2n/date-input) — Form-associated single-date input with native picker, constraints, helper text and error states.
  use it to: Collect a due date or start date with a native picker.
  matched: title, id, tag, keywords, description, intents
- **Time Slot Picker** `c2-time-slot-picker` (@c2n/time-slot-picker) — Pick a free time from someone's calendar: a row of days, then that day's times grouped into morning, afternoon and evening.
  use it to: Let visitors book an available time from someone's calendar.
  matched: title, id, tag, description, intents, intro
- **Month Picker** `c2-month-picker` (@c2n/month-picker) — Pick a month, a quarter, a half-year or a year: billing periods, fiscal reports and card expiry.
  use it to: Filter data by billing period.
  matched: title, id, tag, description, intents, intro
- **Date Fields** `c2-date-fields` (@c2n/date-input) — A memorable date typed as three labelled fields, day, month and year, in one form control, with errors that name the wrong part.
  use it to: Collect a known date without making users scroll a calendar.
  matched: title, id, tag, description, intents, intro
- **Time Input** `c2-time-input` (@c2n/time-input) — Form-associated time-of-day input with a scroll-wheel picker, step and range constraints, helper text and error states.
  use it to: Pick hours and minutes with a scroll wheel popup.
  matched: keywords, description, intents, intro, attr:min, attr:step
- **Heatmap chart** `c2-heatmap-chart`, `c2-chart-legend`, `c2-chart-tooltip` (@c2n/chart) — Rows binned into cells by two keys, aggregated, and coloured by a sequential, diverging or stepped scale: a currency matrix, pair × tenor, hour × weekday, or a calendar of days. Drawn by ECharts, with a colour key that counts, marks and filters.
  use it to: Show daily activity as a calendar of shaded squares.
  matched: keywords, description, intents, attr:y-field, attr:value-field, attr:value-label
- **Scheduler** `c2-scheduler` (@c2n/scheduler) — Resource timeline: people, rooms or machines down the side, time across the top, each booking a bar you can drag.
  matched: keywords, intro, attr:date, attr:editable, attr:hide-header, attr:locale

```
