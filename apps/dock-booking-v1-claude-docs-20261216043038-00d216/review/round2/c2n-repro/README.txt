Product Owner minimal reproductions, round 2, against the pinned @c2n/components 1.0.36 from the clean copy
(web/node_modules symlinked, served by that copy's vite on 127.0.0.1:5199, driven by Playwright 1.63 Chromium).

aging.html   c2-aging-table, as-of 2026-12-16, rows [who], data B (2026-12-16, 900) and A (2026-12-01, 10)
             Observed rows: "who Current 1–30 31–60 61–90 Over 90 Total" / "A — 10 — — — 10" / "B 900 — — — — 900".
             No 0–30 bucket is possible (Current is always first, buckets only sets upper bounds) and there is no
             public sort property (custom-elements.json lists none; `sort` is private state). Confirms the fallback.

pager.html   c2-table with 25 rows and <c2-pagination slot="footer" page-size="25" total-items="1500">
             Observed: totalItems 25, attribute "1500", pageCount 1, Previous and Next disabled.

submit.html  <form> with c2-text-field, c2-password-field and <c2-button type="submit">, plus a native control form.
             Enter in c2-text-field: no submit. Enter in c2-password-field: no submit. Enter in native <input>: submit.
             Observed submits: ["g"] (native form only).

a11y.html    axe (wcag2a/aa, best-practice) on a default c2-form-field label="Load type" > c2-select placeholder="Choose",
             and c2-date-strip value=2026-12-16: label-content-name-mismatch on c2-select #button (aria-label "Load type",
             visible "Choose") and every c2-date-strip day (aria-label "Wednesday, December 16, 2026", visible "Wed 16").
             c2-theme-select without aria-label names itself "Theme: System" and passes; with aria-label="Color scheme"
             (as the app sets it) it fails: that one is app-side.

wp.html      c2-week-planner with one event {title "BK-1 · Frozen · Confirmed", date 2026-12-16, 08:00–09:30}:
             event button aria-label "BK-1 · Frozen · Confirmed, Wednesday, December 16 08:00–09:30", visible
             "BK-1 · Frozen · Confirmed 08:00–09:30" -> axe label-content-name-mismatch.

sheet.html   c2-sheet opened: document.getAnimations() 0, sheet shadowRoot.getAnimations() 2 (transform, opacity).
             The sheet does animate; the benchmark perf template only looks at document.getAnimations().

Probe on the running app (planner, open a booking sheet, all animations including shadow roots for 1.2 s):
  c2-sheet > dialog.c2-sheet       CSSTransition transform, opacity
  c2-navigation-progress > div.track      CSSTransition opacity
  c2-navigation-progress > div.indicator  CSSTransition width   <- the layout animation that fails P11
