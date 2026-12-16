// S2 (R2): the bookings grid with server search, filters as chips, sort, paging, columns, density, URL state,
// empty and error states, background refresh while typing, and opening a row.
import { test, expect } from '@playwright/test'
import { snap } from './helpers.js'
import { failResponses, delayResponses, watchErrors } from './chaos.js'
import { signIn, api, siteDate, settle, deepText, writeJson } from './support.js'

const rowsOf = page => page.locator('c2-table.grid').evaluate(el => (el.rows ?? []).map(r => ({ ...r })))
const status = async page => (await page.locator('.grid-footer span[aria-live], c2-table.grid [slot=footer] span[aria-live]').first().textContent().catch(() => '')).trim()

test('S2 browse bookings in the grid', async ({ page, context }, testInfo) => {
  test.setTimeout(240000)
  const log = {}
  const errors = watchErrors(page)
  await signIn(page, 'ingrid')
  // skeleton rows while loading
  await delayResponses(page, '**/api/bookings?**', 1500)
  await page.goto('/bookings')
  await page.waitForTimeout(500)
  log.loadingSkeleton = await page.locator('c2-table.grid').evaluate(el => el.loading === true || el.hasAttribute('loading'))
  await snap(page, testInfo, 'S2', 'loading')
  await page.unrouteAll({ behavior: 'ignoreErrors' })
  await settle(page)
  // search yildiz then clear
  const search = page.getByRole('searchbox', { name: 'Search bookings' }).or(page.locator('c2-search-field input')).first()
  await search.click()
  await page.keyboard.type('yildiz')
  await page.waitForTimeout(1500)
  const yRows = await rowsOf(page)
  log.yildiz = { url: page.url(), count: yRows.length, carriers: [...new Set(yRows.map(r => r.carrier))] }
  await snap(page, testInfo, 'S2', 'search-yildiz')
  expect(yRows.length).toBeGreaterThan(0)
  expect(yRows.every(r => /Yıldız/i.test(r.carrier))).toBe(true)
  await page.locator('c2-search-field').getByRole('button', { name: /clear/i }).click()
  await page.waitForTimeout(1200)
  log.afterClearUrl = page.url()
  expect(page.url()).not.toContain('q=')
  // filters: status confirmed, frozen, door 4, date range next 7 days
  const pick = async (label, value) => {
    const sel = page.locator(`c2-select[aria-label="${label}"]`).filter({ visible: true }).first()
    await sel.click()
    await sel.locator(`c2-list-item[value="${value}"]`).click()
    await page.waitForTimeout(700)
  }
  if (testInfo.project.name === 'desktop') {
    await pick('Status', 'confirmed'); await pick('Load type', 'frozen'); await pick('Door', '4')
    const u = new URL(page.url()); u.searchParams.set('from', siteDate(0)); u.searchParams.set('to', siteDate(7))
    await page.goto(u.toString())
  } else {
    await page.goto(`/bookings?status=confirmed&loadType=frozen&door=4&from=${siteDate(0)}&to=${siteDate(7)}`)
  }
  await settle(page)
  let rows = await rowsOf(page)
  log.filtered = { url: page.url(), count: rows.length, status: await status(page) }
  const chips = await page.locator('c2-chip').allTextContents()
  log.chips = chips.map(c => c.trim())
  await snap(page, testInfo, 'S2', 'filters-chips')
  expect(rows.every(r => r.status === 'confirmed' && String(r.door) === '4')).toBe(true)
  expect(log.chips.join(' ')).toMatch(/Status: Confirmed/)
  expect(log.chips.join(' ')).toMatch(/Door 4/)
  // sort by start descending, page 2, hide PO column, density
  await page.goto('/bookings?sort=start&dir=desc')
  await settle(page)
  const p1 = await rowsOf(page)
  // round 2: the grid's start field is display text, so compare the order with the API's start times
  const apiP1 = (await api(page, 'GET', '/bookings?sort=start&dir=desc&pageSize=25')).body.rows
  const sortedDesc = apiP1.every((r, i) => i === 0 || Date.parse(apiP1[i - 1].startAt) >= Date.parse(r.startAt)) && JSON.stringify(p1.map(r => r.ref)) === JSON.stringify(apiP1.map(r => r.ref))
  log.firstStarts = p1.slice(0, 3).map(r => r.start)
  log.sortedDesc = sortedDesc
  expect(sortedDesc).toBe(true)
  log.pagination = await page.locator('c2-pagination').evaluate(el => ({ totalItemsProperty: el.totalItems, totalItemsAttribute: el.getAttribute('total-items'), buttons: [...el.shadowRoot.querySelectorAll('button')].map(b => `${b.getAttribute('aria-label')}${b.disabled ? ' (disabled)' : ''}`) }))
  log.footer = await status(page)
  const next = page.locator('c2-pagination').getByRole('button', { name: 'Next' })
  log.nextEnabled = await next.isEnabled()
  expect.soft(log.nextEnabled, 'pagination Next is enabled when there are 60 pages').toBe(true)
  if (log.nextEnabled) await next.click()
  else await page.goto('/bookings?sort=start&dir=desc&page=2')
  await page.waitForTimeout(1200)
  log.page2Url = page.url()
  expect(page.url()).toContain('page=2')
  await page.getByRole('button', { name: 'Columns and row density' }).click()
  await page.waitForTimeout(500)
  await snap(page, testInfo, 'S2', 'view-options')
  const poToggle = page.locator('c2-view-options').getByText('Purchase order', { exact: true }).filter({ visible: true }).first()
  if (await poToggle.isVisible().catch(() => false)) await poToggle.click()
  await page.locator('c2-view-options').getByRole('button', { name: 'Compact' }).click().catch(() => {})
  await page.keyboard.press('Escape')
  await page.waitForTimeout(800)
  log.afterColumnsUrl = page.url()
  // copy URL into a new tab
  const tab = await context.newPage()
  await tab.goto(page.url())
  await settle(tab)
  log.newTab = { url: tab.url(), rowsSame: JSON.stringify((await rowsOf(tab)).map(r => r.id)) === JSON.stringify((await rowsOf(page)).map(r => r.id)) }
  await snap(tab, testInfo, 'S2', 'new-tab')
  expect(log.newTab.rowsSame).toBe(true)
  await tab.close()
  // remove the door chip
  await page.goto(`/bookings?status=confirmed&loadType=frozen&door=4`)
  await settle(page)
  const before = await status(page)
  await page.locator('c2-chip').filter({ hasText: 'Door 4' }).getByRole('button').first().click()
  await page.waitForTimeout(1200)
  log.removeChip = { before, after: await status(page), url: page.url() }
  expect(page.url()).not.toContain('door=4')
  // no result
  await page.goto('/bookings?q=zzzz-no-such-thing-qq')
  await settle(page)
  log.emptyText = (await deepText(page)).match(/No bookings match[^.]*\./)?.[0] ?? null
  await snap(page, testInfo, 'S2', 'empty')
  expect(log.emptyText).toBeTruthy()
  // error once, then retry
  await failResponses(page, '**/api/bookings?**', { status: 500, times: 2 })
  await page.goto('/bookings?status=declined')
  await page.waitForTimeout(6000)
  log.errorText = (await deepText(page)).match(/Bookings could not be loaded[^.]*/)?.[0] ?? null
  await snap(page, testInfo, 'S2', 'error')
  await page.getByRole('button', { name: /try again/i }).first().click()
  await page.waitForTimeout(2000)
  log.afterRetryRows = (await rowsOf(page)).length
  expect(log.errorText).toBeTruthy()
  expect(log.afterRetryRows).toBeGreaterThan(0)
  await page.unrouteAll({ behavior: 'ignoreErrors' })
  // typing while the 30-second background refresh brings in a new booking
  await page.goto('/bookings')
  await settle(page)
  const zctx = await context.browser().newContext()
  const zp = await zctx.newPage()
  await signIn(zp, 'zofia')
  const created = await api(zp, 'POST', '/bookings', { direction: 'inbound', loadType: 'frozen', startAt: '2028-03-01T08:00:00.000Z', durationMinutes: 60, pallets: 12, description: 'S2 refresh check', clientKey: `s2-${Date.now()}` })
  await zctx.close()
  await search.click()
  const firstRefBefore = (await rowsOf(page))[0]?.ref
  const typed = 'kowal'
  for (const ch of typed) { await page.keyboard.type(ch); await page.waitForTimeout(150) }
  // keep the caret in the box and wait through the background refresh (30 s)
  const started = Date.now()
  let appeared = false
  while (Date.now() - started < 36000 && !appeared) { await page.waitForTimeout(1000); appeared = (await rowsOf(page)).some(r => r.ref === created.body.ref) }
  log.refresh = { firstRefBefore, appearedWithoutReload: appeared, waitedMs: Date.now() - started }
  await page.keyboard.type('czyk')
  await page.waitForTimeout(1200)
  log.searchValueKept = await page.locator('c2-search-field').evaluate(el => el.value)
  log.focusInSearch = await page.evaluate(() => document.activeElement?.localName)
  rows = await rowsOf(page)
  log.newBookingShown = rows.some(r => r.ref === created.body.ref)
  await snap(page, testInfo, 'S2', 'after-background-refresh')
  expect(log.searchValueKept).toBe('kowalczyk')
  expect(log.refresh.appearedWithoutReload).toBe(true)
  // open a row
  await page.locator('c2-table.grid').getByText(created.body.ref).first().click()
  await page.waitForTimeout(1500)
  log.openedRow = page.url()
  expect(page.url()).toContain(`/bookings/${created.body.id}`)
  log.consoleErrors = errors.errors
  await writeJson(`S2-${testInfo.project.name}.json`, log)
})
