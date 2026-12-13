// Readers of the grouped queue (c2-group-table rows and group bands) shared by the queue workflow tests.
export const fold = s => String(s ?? '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
export const table = page => page.getByTestId('queue-table')
export const bodyRows = page => table(page).locator('[part~="row"]')
export const groupBands = page => page.getByTestId('group-label')
// c2-group-table windows its rows (only the visible range is in the DOM), so the readers scroll its
// viewport from top to bottom, collect what each window shows, and restore the scroll position.
async function sweep(page, collect) {
  const scroll = top => page.evaluate(([t]) => {
    const vp = document.querySelector('[data-testid="queue-table"]').shadowRoot.querySelector('[part~="viewport"]')
    if (t !== null) vp.scrollTop = t
    return { top: vp.scrollTop, height: vp.clientHeight, total: vp.scrollHeight }
  }, [top])
  const start = await scroll(null)
  const seen = new Map()
  let pos = await scroll(0)
  for (let i = 0; i < 400; i++) {
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))))
    for (const [key, value] of await page.evaluate(collect)) if (!seen.has(key)) seen.set(key, value)
    if (pos.top + pos.height >= pos.total - 1) break
    pos = await scroll(pos.top + Math.max(40, Math.floor(pos.height * 0.7)))
  }
  await scroll(start.top)
  // let the table repaint the restored window before the caller looks at it again
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 150)))))
  return [...seen.values()]
}
export function rowRefs(page) {
  return sweep(page, () => [...document.querySelector('[data-testid="queue-table"]').shadowRoot.querySelectorAll('[part~="row"]')]
    .map(row => (row.textContent.match(/BP-\d{4}-\d{5}/) ?? [])[0]).filter(Boolean).map(ref => [ref, ref]))
}
export async function groupCounts(page) {
  const bands = await sweep(page, () => [...document.querySelector('[data-testid="queue-table"]').shadowRoot.querySelectorAll('[data-testid="group-label"]')]
    .map(band => [band.dataset.step, { step: band.dataset.step, count: Number(band.querySelector('[data-testid="group-count"]').textContent.trim()), overdue: Number((band.querySelector('[data-testid="group-overdue"]').textContent.match(/\d+/) ?? ['0'])[0]) }]))
  return Object.fromEntries(bands.map(b => [b.step, { count: b.count, overdue: b.overdue }]))
}
export function expectedCounts(rows) {
  const out = {}
  const now = Date.now()
  for (const r of rows) {
    out[r.step_label] ??= { count: 0, overdue: 0 }
    out[r.step_label].count++
    if (r.due_at && !r.decided_at && new Date(r.due_at).getTime() < now) out[r.step_label].overdue++
  }
  return out
}

