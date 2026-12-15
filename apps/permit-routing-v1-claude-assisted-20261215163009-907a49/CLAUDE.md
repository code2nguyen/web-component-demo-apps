<!-- c2n:start (managed by `npx c2n-skill install`, edits inside are replaced) -->

## UI: use the c2n components (`c2-*`)

Refresh this block and the c2n skills with the project's installed `@c2n/skill`, through its package manager (`npx @c2n/skill install`, `pnpm exec c2n-skill install`, `yarn c2n-skill install`, `bun run c2n-skill install`), never the unscoped `npx c2n-skill` the marker above names (an older installer looks for that marker).

- For any UI work, even when the task does not mention c2n, use a `c2-*` element instead of a native control (`<button>`, `<input>`, `<select>`, `<textarea>`, `<dialog>`, `<details>`, `<progress>`) or a hand-rolled widget. Find the right one with the c2n MCP tool `search_components` (without it, in the skill's `references/component-catalog.md`). Write plain HTML only when nothing fits, and say so.
- Before writing UI, follow the `c2n-components` skill (`.claude/skills/c2n-components/SKILL.md`); to move the app to a newer c2n version, the `c2n-upgrade` skill beside it.
- Never write a `c2-*` tag, attribute, slot, event or `--c2-*` variable from memory: read it with the c2n MCP tool `get_component` (without it, from `node_modules/@c2n/components/custom-elements.json` of the package that depends on `@c2n/components` (under Yarn Plug'n'Play, which has no `node_modules`, load `@c2n/components/custom-elements.json` with `yarn node` from that package)).
- The c2n hook checks each markup, script or stylesheet file you write with Write, Edit or MultiEdit: fix what it reports, and mark a deliberate native element with a `c2n-ignore` comment. Check a file written another way (a shell command, a generator) with the c2n MCP tool `validate_markup` or `npx -y @c2n/mcp@1.0.36 validate <files or folders>`.
- Before writing a `c2n-workaround` comment or reporting a c2n bug, reproduce it against the real element (a test or the page): reading the built code is not a reproduction. The skill says how to report.

<!-- c2n:end -->
