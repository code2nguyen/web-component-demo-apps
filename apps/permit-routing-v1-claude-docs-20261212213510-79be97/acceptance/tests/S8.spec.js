// S8: insights. Written from case.json.
import { expect, test } from '@playwright/test'
import { snap, expectNoHorizontalScroll, auditHints } from './helpers.js'
import { signIn, apiJson, note, deepText, isMobile, softAxe } from './app.js'

const monday = iso => { const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`); const day = (d.getUTCDay() + 6) % 7; d.setUTCDate(d.getUTCDate() - day); return d.toISOString().slice(0, 10) }

test.describe('S8 insights', () => {
  test('S8 insights chart, stats, table and week drill-down agree with the data', async ({ page }, testInfo) => {
    test.setTimeout(150000)
    await signIn(page, 'reviewer')

    // 1. Stats and their change.
    await page.goto('/insights')
    for (const k of ['open', 'overdue', 'median_days', 'received']) await expect(page.getByTestId(`stat-${k}`)).toBeVisible()
    await expect(page.locator('c2-area-chart')).toBeVisible()
    await expect(page.locator('c2-delta').first()).toBeVisible()
    await snap(page, testInfo, 'S8', '01-default')
    await softAxe(page, testInfo, 'insights')

    // 2. A 26-week range across a year boundary, one permit type.
    const types = await apiJson(page, '/api/permit-types')
    const pt = types.find(t => t.name === 'Building permit – single-family house')
    const from = '2025-10-06', to = '2026-04-05'
    await page.getByTestId('period-trigger').click()
    const sel = page.locator('c2-date-selector')
    await expect(sel).toBeVisible()
    await page.screenshot({ path: `../review/screenshots/S8-${testInfo.project.name}-02-date-selector.png` })
    await sel.evaluate((e, [f, t]) => { e.from = f; e.to = t }, [from, to])
    await page.getByTestId('apply-period').click()
    await expect(page).toHaveURL(new RegExp(`from=${from}.*to=${to}`))
    await page.locator('c2-select[data-testid="insights-type"]').click()
    await page.locator('c2-select[data-testid="insights-type"] c2-list-item', { hasText: pt.name }).first().click()
    await expect(page).toHaveURL(new RegExp(`type=${pt.id}`))

    // Compare the table with weekly buckets computed from the applications themselves.
    const apps = (await apiJson(page, `/api/applications?type=${pt.id}&from=${monday(from)}&to=${to}`)).rows
    const expected = new Map()
    for (const a of apps) { const w = monday(new Date(a.received_at).toISOString()); expected.set(w, (expected.get(w) ?? 0) + 1) }
    const ins = await apiJson(page, `/api/insights?from=${from}&to=${to}&type=${pt.id}`)
    expect(ins.weeks.length).toBeGreaterThanOrEqual(26)
    const weekKeys = ins.weeks.map(w => w.week.slice(0, 10))
    expect(new Set(weekKeys).size, 'no duplicate (split) weeks').toBe(weekKeys.length)
    expect(weekKeys).toContain('2025-12-29')
    for (const w of ins.weeks) expect(w.received, `received in week ${w.week}`).toBe(expected.get(w.week.slice(0, 10)) ?? 0)
    expect(ins.weeks.some(w => w.received === 0), 'empty weeks shown as zero').toBe(true)
    await page.locator('c2-details[data-testid="insights-table"]').click()
    const tableText = (await deepText(page, 'c2-details[data-testid="insights-table"] c2-table')) ?? ''
    await note(testInfo, { step: 'insights table', sample: tableText.slice(0, 400) })
    expect(tableText).toMatch(/Dec(ember)? 29, 2025/)
    await snap(page, testInfo, 'S8', '03-range-table')

    // 3. Hover a week, then move with the keyboard.
    const chart = page.locator('c2-area-chart')
    const cb = await chart.boundingBox()
    await page.mouse.move(cb.x + cb.width * 0.5, cb.y + cb.height * 0.5)
    await page.waitForTimeout(500)
    await page.screenshot({ path: `../review/screenshots/S8-${testInfo.project.name}-04-hover.png` })
    await page.mouse.move(2, 2)
    const kb = page.getByTestId('chart-keyboard')
    await kb.focus()
    await page.keyboard.press('Home')
    await expect(page.getByTestId('week-readout')).toContainText(/Week of/)
    const r1 = await deepText(page, '[data-testid="week-readout"]')
    await page.keyboard.press('ArrowRight')
    const r2 = await deepText(page, '[data-testid="week-readout"]')
    await note(testInfo, { step: 'chart keyboard readout', r1, r2 })
    expect(r1).toMatch(/Oct(ober)? 6, 2025/)
    expect(r2).not.toBe(r1)

    // 4. Select a week to open the queue filtered to that week; an empty range explains itself.
    const busy = ins.weeks.find(w => w.received > 0)
    const idx = ins.weeks.indexOf(busy)
    await page.keyboard.press('Home')
    for (let i = 0; i < idx; i++) await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(new RegExp(`/queue\\?from=${busy.week.slice(0, 10)}`))
    await expect(page.locator('c2-chip').filter({ hasText: /Received/ })).toHaveCount(1)
    await expect.poll(async () => (await page.getByTestId('row-total').innerText())).toBe(`${busy.received} applications`)
    await snap(page, testInfo, 'S8', '05-week-queue')
    await page.goto('/insights?from=1990-01-01&to=1990-03-31')
    await expect(page.getByTestId('insights-empty')).toBeVisible()
    await snap(page, testInfo, 'S8', '06-empty')
    if (isMobile(testInfo)) await expectNoHorizontalScroll(page)
    const hints = await auditHints(page)
    await note(testInfo, { step: 'insights hints', hints })
    expect.soft(hints).toEqual([])
  })
})
