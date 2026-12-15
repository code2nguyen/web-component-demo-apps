# Centerpieces

## c2-flow: routing designer (screen routing-designer, R1, S1)

Spec: `acceptance/tests/S1.spec.js`. It runs on the desktop (1280x720) and mobile-375 (375x740, touch) projects.

The journey:

1. Create a fresh permit type and open the routing editor. The empty canvas shows a status panel and the add action (S1-*-01-empty.png). The icon-only canvas controls have tooltips (S1-*-02-tooltip.png).
2. Mouse:
   - add a "Fire safety review" step and rename it;
   - connect Zoning review to it by dragging from a connector, and it to Decision;
   - label the edge "approved";
   - drag the step from its centre.

   The graph is checked against `GET /api/permit-types/:id` (S1-*-03-mouse-edits.png).
3. Keyboard:
   - N adds a step and F2 renames it;
   - Alt+Arrow moves it, C connects, and E then F2 labels an edge ("Label of the edge from X to Y");
   - E plus Delete removes an edge;
   - Delete on a step opens a confirm dialog ("Delete step"), and the step goes only once it is confirmed (S1-*-04-delete-confirm.png).
4. Undo: the canvas offers no undo. Ctrl+Z after deleting a step does nothing, and no Undo button appears (`acceptance/tests/UNDO.spec.js`, screenshots UNDO-*-01-after-undo.png, observations "flow undo": null). The case asks for undo only for application moves (R7). On the canvas, deletion is guarded by a confirm dialog instead, so this is not a failure.
5. Validate: a disconnected step blocks publishing and names the problem (S1-*-05-validation-blocked.png). Reconnecting it by dragging a connector fixes it, and publishing creates version 1 (S1-*-06-published.png).
6. Reload: the graph (nodes, positions, edges, labels) is identical, read back from the server.
7. A second browser context at 375px shows the same steps. A step dragged by touch pointer events moves, and the move persists (S1-*-07-second-context-375.png).
8. A reviewer sees the routing read-only: no add, no connect, and no node drag persists (S1-*-08-reviewer-readonly.png).

Result: **pass** at desktop and 375px.

UX note: at 375px the canvas toolbar overlays the top row of steps, so the canvas must be panned before connecting a step in that row. This is minor.

## c2-page-editor: handbook (screen handbook, R3, S3)

Spec: `acceptance/tests/S3.spec.js`.

The journey:

1. A permit type with no handbook shows a status panel ("not written yet") with a start action (S3-*-01-empty.png).
2. Markdown shortcuts: "# " makes a heading, "- " a list and "1. " a numbered list. Typing works from the keyboard. The slash menu inserts a divider and a table (S3-*-02-toolbar.png). At 375px the touch format bar (`[part=format-bar]`) is visible and usable.
3. Autosave: the save status shows "Saved". After reload the content comes back from the server unchanged (S3-*-03-after-reload.png).
4. The outline (c2-table-of-contents) lists the headings and jumps to them. At 375px it sits inside the "Outline" details.
5. Publish: the reviewer sees the published version read-only (`readonly` attribute; S3-*-04-published.png, S3-*-05-reviewer-readonly.png). The drawer's Handbook tab shows the section for the application's current step (S3-*-07-drawer-handbook-tab.png).
6. Failure handling: an injected save failure (E7) shows "not saved" and keeps the text (E7-*-02-handbook-not-saved.png).

Result: **pass** at desktop and 375px.

## Overall

**pass**. Both centerpieces are the core of their screens. Both are editable with mouse, keyboard and touch, and both persist through the backend. Neither offers undo on the canvas or editor; the case does not require it, and destructive canvas actions are confirmed instead.
