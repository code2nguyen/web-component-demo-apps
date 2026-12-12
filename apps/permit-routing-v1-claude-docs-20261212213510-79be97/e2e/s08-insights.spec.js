import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { apiAs, signIn, isMobile, noHorizontalScroll, painted } from './helpers.js'
import { watchErrors } from './chaos.js'

const dateSel = page => page.getByTestId('date-selector')

async function pickRange(page, from, to) {
  await page.getByTestId('period-trigger').click()
  await expect(dateSel(page)).toBeVisible()
  for (const day of [from, to]) {
    const cell = dateSel(page).locator(`[data-date="${day}"]`)
    for (let i = 0; i < 30 && !(await cell.isVisible()); i++) {
      const goBack = (await dateSel(page).locator('[data-date]').first().getAttribute('data-date')) > day
      await dateSel(page).getByRole('button', { name: goBack ? 'Previous month' : 'Next month' }).click()
    }
    await cell.click()
  }
  await page.getByTestId('apply-period').click()
  await expect(page).toHaveURL(new RegExp(`from=${from}&to=${to}|to=${to}&from=${from}`))
}

test('S8 reviewer reads insights over a year boundary, filters by permit type, moves between weeks and opens the queue', async ({ page }, testInfo) => {
  test.setTimeout(150000)
  const errors = watchErrors(page)
  const reviewer = await apiAs('reviewer')

  // 1. stats and their change agree with the data
  await signIn(page, 'reviewer', '/insights')
  await expect(page.getByTestId('insights-chart')).toBeVisible()
  const def = new URL(page.url())
  const initial = (await reviewer.get(`/api/insights${def.search}`)).body
  await expect.poll(() => painted(page.getByTestId('stat-received').locator('c2-stat'))).toContain(new Intl.NumberFormat('en-US').format(initial.current.received))
  const change = initial.current.open - initial.previous.open
  const openText = await painted(page.getByTestId('stat-open'))
  expect(openText).toContain(String(initial.current.open))
  if (change) expect(openText).toContain(`${change > 0 ? '+' : '−'}${Math.abs(change)}`)
  await expect(page.getByTestId('stat-open').locator('c2-delta')).toHaveJSProperty('value', change)

  // 2. a 26-week period spanning the new year, one permit type
  await pickRange(page, '2025-11-10', '2026-05-10')
  const types = (await reviewer.get('/api/permit-types')).body.filter(t => t.published_version)
  let chosen = null
  let data = null
  for (const t of types) {
    const d = (await reviewer.get(`/api/insights?from=2025-11-10&to=2026-05-10&type=${t.id}`)).body
    if (d.current.received >= 10) { chosen = t; data = d; break }
  }
  expect(chosen, 'a seeded permit type with applications in the period').not.toBeNull()
  await page.getByTestId('insights-type').click()
  await page.locator('c2-list-item', { hasText: chosen.name }).first().click()
  await expect(page).toHaveURL(new RegExp(`type=${chosen.id}`))
  expect(data.weeks).toHaveLength(26)
  const boundary = data.weeks.filter(w => w.week >= '2025-12-29' && w.week <= '2026-01-04')
  expect(boundary.map(w => w.week)).toEqual(['2025-12-29'])
  expect(data.weeks.reduce((n, w) => n + w.received, 0)).toBe(data.current.received)
  await expect.poll(() => painted(page.getByTestId('stat-received').locator('c2-stat'))).toContain(String(data.current.received))

  // 3. hover a week, then move with the keyboard; the accessible table shows the same numbers, zeros included
  const readout = page.getByTestId('week-readout')
  if (!isMobile(testInfo)) {
    const box = await page.getByTestId('insights-chart').boundingBox()
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.6)
    await expect(readout).toContainText('Week of')
    await page.mouse.move(2, 2)
  }
  await page.getByTestId('chart-keyboard').focus()
  await page.keyboard.press('Home')
  await expect(readout).toContainText('Week of Nov 10, 2025')
  for (let i = 0; i < 7; i++) await page.keyboard.press('ArrowRight')
  await expect(readout).toContainText('Week of Dec 29, 2025')
  const wk = data.weeks[7]
  expect(await painted(readout)).toContain(`${wk.received} received, ${wk.decided} decided`)
  await page.getByTestId('insights-table').locator('[part~="summary"]').click()
  await expect(page.getByTestId('insights-table')).toHaveAttribute('expanded', '')
  const rows = page.getByTestId('insights-table').locator('c2-table [part~="row"]')
  await expect(rows).toHaveCount(26)
  const zero = data.weeks.findIndex(w => w.received === 0 || w.decided === 0)
  for (const i of [0, 7, zero, 25].filter(i => i >= 0)) {
    const w = data.weeks[i]
    const cells = await rows.nth(i).locator('[part~="cell"]').allInnerTexts()
    expect(cells.map(c => c.trim()).slice(1)).toEqual([String(w.received), String(w.decided)])
  }

  // 4. the selected week opens the queue filtered to the applications received that week
  await page.getByTestId('chart-keyboard').focus()
  await page.keyboard.press('Home')
  let target = 0
  while (data.weeks[target].received === 0) { await page.keyboard.press('ArrowRight'); target++ }
  const week = data.weeks[target]
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(new RegExp(`/queue\\?from=${week.week}&to=\\d{4}-\\d{2}-\\d{2}&type=${chosen.id}`))
  await expect(page.getByTestId('row-total')).toHaveText(`${week.received} applications`)
  const to = new URL(page.url()).searchParams.get('to')
  const inQueue = (await reviewer.get(`/api/applications?from=${week.week}&to=${to}&type=${chosen.id}`)).body.rows
  expect(inQueue).toHaveLength(week.received)
  await page.goBack()
  await expect(page).toHaveURL(/\/insights/)

  // a period with no applications explains itself
  await pickRange(page, '2025-06-02', '2025-06-29')
  await expect(page.getByTestId('insights-empty')).toBeVisible()
  await expect(page.getByTestId('insights-empty')).toContainText('No application was received or decided')
  await noHorizontalScroll(page)
  const axe = await new AxeBuilder({ page }).analyze()
  expect(axe.violations.filter(v => v.impact === 'critical'), JSON.stringify(axe.violations.filter(v => v.impact === 'critical').map(v => v.id))).toEqual([])
  errors.expectNone()
  await reviewer.dispose()
})
