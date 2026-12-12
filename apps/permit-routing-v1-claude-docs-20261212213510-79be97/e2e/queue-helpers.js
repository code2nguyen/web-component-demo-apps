// Readers of the grouped queue (c2-group-table rows and group bands) shared by the queue workflow tests.
export const fold = s => String(s ?? '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
export const table = page => page.getByTestId('queue-table')
export const bodyRows = page => table(page).locator('[part~="row"]')
export const groupBands = page => page.getByTestId('group-label')
export async function rowRefs(page) {
  return (await bodyRows(page).allTextContents()).map(t => (t.match(/BP-\d{4}-\d{5}/) ?? [])[0]).filter(Boolean)
}
export async function groupCounts(page) {
  const out = {}
  for (const band of await groupBands(page).all()) {
    const step = await band.getAttribute('data-step')
    out[step] = { count: Number((await band.getByTestId('group-count').textContent()).trim()), overdue: Number(((await band.getByTestId('group-overdue').textContent()).match(/\d+/) ?? ['0'])[0]) }
  }
  return out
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

