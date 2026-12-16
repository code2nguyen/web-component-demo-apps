// S8 (R8): the scheduler overview against the day sheet, door tiles, the turnaround box plot with its table,
// the long outlier, an empty period, selecting a group, and the carrier overview.
import { test, expect } from '@playwright/test'
import { snap } from './helpers.js'
import { signIn, api, siteDate, settle, deepText, writeJson } from './support.js'

test('S8 overview and turnaround', async ({ page, browser }, testInfo) => {
  test.setTimeout(240000)
  const log = {}
  await signIn(page, 'ingrid')
  await page.goto('/overview')
  await settle(page, 2000)
  const ov = (await api(page, 'GET', '/overview')).body
  const day = (await api(page, 'GET', `/day/${siteDate(0)}`)).body.rows
  const stage = s => day.filter(r => r.stage === s).length
  log.counts = { overview: ov.counts, daySheet: { due: stage('due'), yard: stage('yard'), door: stage('door'), late: day.filter(r => r.stage === 'due' && r.minutesLate > 0).length } }
  const figs = await page.locator('section.stats c2-stat').evaluateAll(els => els.map(e => ({ label: e.getAttribute('label'), value: e.querySelector('[slot=value]')?.textContent.trim() })))
  log.figures = figs
  expect(ov.counts.due).toBe(log.counts.daySheet.due)
  expect(ov.counts.yard).toBe(log.counts.daySheet.yard)
  expect(ov.counts.door).toBe(log.counts.daySheet.door)
  // each figure opens the matching list
  log.figureLinks = await page.locator('section.stats a.stat-link').evaluateAll(els => els.map(a => a.getAttribute('href')))
  await page.locator('section.stats a.stat-link').nth(3).click()
  await page.waitForTimeout(1500)
  log.lateLink = { url: page.url(), status: (await deepText(page)).match(/\d+ bookings? match/)?.[0] }
  await page.goBack(); await settle(page)
  // door tiles
  const tiles = await page.locator('a.door-tile').evaluateAll(els => els.map(a => ({ label: a.getAttribute('aria-label'), text: a.textContent.replace(/\s+/g, ' ').trim(), href: a.getAttribute('href') })))
  log.tiles = tiles
  expect(tiles.length).toBe(12)
  expect(tiles.every(t => /Occupied|Next due|Free/.test(t.text))).toBe(true)
  const occupied = tiles.find(t => /Occupied/.test(t.text))
  await page.locator(`a.door-tile[href="${occupied.href}"]`).click()
  await page.waitForTimeout(1500)
  log.occupiedOpens = page.url()
  expect(page.url()).toContain(occupied.href)

  // turnaround: last 30 days, groupings, table, outlier, empty period, select door 4
  await page.goto('/turnaround')
  await settle(page, 2500)
  const groups = {}
  for (const g of ['door', 'carrier', 'weekday']) {
    await page.locator(`c2-button-group[aria-label="Group by"] c2-button[value=${g}]`).click()
    await page.waitForTimeout(1800)
    groups[g] = { url: page.url(), rows: await page.locator('c2-table.turn-table').evaluate(el => el.rows.length) }
    await snap(page, testInfo, 'S8', `turnaround-${g}`)
  }
  log.groups = groups
  expect(groups.carrier.rows).toBeLessThanOrEqual(10)
  expect(groups.weekday.rows).toBeLessThanOrEqual(7)
  await page.locator('c2-button-group[aria-label="Group by"] c2-button[value=door]').click()
  await page.waitForTimeout(1500)
  // the chart is reachable by keyboard and reveals a group's numbers
  await page.locator('c2-boxplot-chart').focus().catch(() => {})
  await page.keyboard.press('Tab').catch(() => {})
  const chartA11y = await page.locator('c2-boxplot-chart').evaluate(el => {
    const root = el.shadowRoot
    const focusables = root ? [...root.querySelectorAll('[tabindex], button, [role]')].map(n => `${n.localName}[${n.getAttribute('role') ?? ''}]{${(n.getAttribute('aria-label') ?? '').slice(0, 80)}}`).slice(0, 8) : []
    return { tabindex: el.getAttribute('tabindex'), focusables }
  })
  log.chartA11y = chartA11y
  const box = await page.locator('c2-boxplot-chart').boundingBox()
  await page.mouse.move(box.x + box.width * 0.45, box.y + 40 + 3 * 40)
  await page.waitForTimeout(800)
  log.tooltipText = (await deepText(page)).match(/(Door 4)[^A-Z]{0,200}/)?.[0]?.slice(0, 200) ?? null
  await snap(page, testInfo, 'S8', 'chart-hover')
  // table view
  await page.locator('c2-button-group[aria-label="View"] c2-button[value=table]').click()
  await page.waitForTimeout(1000)
  const table = await page.locator('c2-table.turn-table').evaluate(el => el.rows.map(r => ({ ...r })))
  log.door4Row = table.find(r => r.label === 'Door 4')
  log.outlierText = (await deepText(page)).match(/Beyond the scale of the chart:[^.]*\)/)?.[0] ?? null
  await snap(page, testInfo, 'S8', 'table-view')
  // the period with the 53,280-minute trailer
  const ta = (await api(page, 'GET', `/turnaround?from=${siteDate(-180)}&to=${siteDate(0)}&group=door`)).body
  const longest = Math.max(...ta.groups.flatMap(g => [g.max, ...g.outliers]))
  log.longest180 = longest
  expect(longest).toBe(53280)
  await page.goto(`/turnaround?from=${siteDate(-180)}&to=${siteDate(0)}&group=door`)
  await settle(page, 2500)
  log.outlier180 = (await deepText(page)).match(/Beyond the scale of the chart:[^.]*\)/)?.[0] ?? null
  await snap(page, testInfo, 'S8', 'outlier-period')
  expect(log.outlier180 ?? log.outlierText).toMatch(/53,280 min/)
  // empty period
  await page.goto('/turnaround?from=2025-01-01&to=2025-01-31&group=door')
  await settle(page, 2000)
  log.empty = (await deepText(page)).match(/No completed bookings in this period[^.]*\./)?.[0] ?? null
  log.emptyActions = await page.locator('c2-status-panel c2-button').allTextContents()
  await snap(page, testInfo, 'S8', 'empty-period')
  expect(log.empty).toBeTruthy()
  // select door 4: bookings filtered to door 4 and the period
  await page.goto('/turnaround?group=door&view=table')
  await settle(page, 2000)
  await page.locator('c2-table.turn-table').getByText('Door 4', { exact: true }).first().click()
  await page.waitForTimeout(1500)
  log.selectDoor4 = page.url()
  expect(page.url()).toMatch(/\/bookings\?.*door=4/)
  expect(page.url()).toMatch(/from=/)

  // Luuk's overview
  const lctx = await browser.newContext(testInfo.project.use)
  const lp = await lctx.newPage()
  await signIn(lp, 'luuk')
  await lp.goto('/overview')
  await settle(lp, 2000)
  const ltext = await deepText(lp)
  log.luuk = { hasSiteCounts: /Due today|In the yard|Doors/.test(ltext), next: /Next bookings/.test(ltext), waiting: /Waiting for an answer/.test(ltext), unread: /Unread conversations/.test(ltext) }
  const lov = (await api(lp, 'GET', '/overview')).body
  log.luukCarriers = [...new Set([...(lov.next ?? []), ...(lov.waiting ?? [])].map(b => b.carrierName))]
  await snap(lp, testInfo, 'S8', 'luuk-overview')
  await lctx.close()
  expect(log.luuk.hasSiteCounts).toBe(false)
  expect(log.luukCarriers).toEqual(['De Graaf Koeltransport B.V.'])
  await writeJson(`S8-${testInfo.project.name}.json`, log)
})
