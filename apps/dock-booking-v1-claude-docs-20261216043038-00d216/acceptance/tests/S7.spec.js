// S7 (R7, R11): the detention aging table, its totals, the charges sheet, settling with undo and failure,
// a new charge from a late completion, and the carrier's view.
import { test, expect } from '@playwright/test'
import { snap } from './helpers.js'
import { failResponses } from './chaos.js'
import { signIn, api, settle, deepText, writeJson } from './support.js'

const days = (asOf, raised) => Math.round((Date.parse(asOf) - Date.parse(raised.slice(0, 10))) / 86400000)

test('S7 detention charges', async ({ page, browser }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'state-changing journey runs once; the phone layout is covered by screens and E10')
  test.setTimeout(300000)
  const log = {}
  await signIn(page, 'ingrid')
  await page.goto('/detention')
  await settle(page, 2000)
  const data = (await api(page, 'GET', '/detention')).body
  const charges = data.rows
  const sum = list => Math.round(list.reduce((s, c) => s + c.amount, 0) * 100) / 100
  // totals on screen vs the charges
  const shownGrand = await page.locator('[data-testid=grand-total]').textContent().catch(() => null)
  log.grand = { api: sum(charges), shown: (await deepText(page)).match(/Outstanding in total\s*([^\s]+)/)?.[1] }
  // round 2: read whichever table holds the aging (c2-aging-table or a c2-table outside the sheet)
  log.agingTag = await page.evaluate(() => [...document.querySelectorAll('c2-aging-table, c2-table')].find(t => !t.closest('c2-sheet'))?.tagName.toLowerCase())
  const table = await page.evaluate(() => {
    const el = [...document.querySelectorAll('c2-aging-table, c2-table')].find(t => !t.closest('c2-sheet'))
    const out = []
    const root = el.shadowRoot ?? el
    for (const tr of root.querySelectorAll('tr, [role=row]')) out.push([...tr.querySelectorAll('th,td,[role=columnheader],[role=cell],[role=gridcell],[role=rowheader]')].map(c => c.textContent.replace(/\s+/g, ' ').trim()))
    return out.filter(r => r.length)
  })
  // the table opens sorted by total, largest first
  const totals = table.slice(1).filter(r => !/Grand total|^Total$/i.test(r[0])).map(r => Number(String(r.at(-1)).replace(/[€,\s]/g, '').replace(/^[−-]/, '-')))
  log.firstTotals = totals.slice(0, 6)
  log.sortedByTotalDesc = totals.every((v, i) => i === 0 || totals[i - 1] >= v)
  expect.soft(log.sortedByTotalDesc, `the table opens sorted by total: ${JSON.stringify(log.firstTotals)}`).toBe(true)
  log.headerRow = table[0]
  log.columns = table[0]
  const noordzee = table.find(r => /Noordzee/.test(r[0]))
  log.noordzeeRow = noordzee
  log.has1204875 = (await deepText(page)).includes('€1,204,875.50')
  log.hasMinus120 = charges.some(c => c.amount === -120)
  await snap(page, testInfo, 'S7', 'table')
  expect(log.has1204875).toBe(true)
  expect(log.hasMinus120).toBe(true)
  // the 0–30 column the case asks for
  log.ageColumnsMatchCase = JSON.stringify(table[0].slice(1, 5)) === JSON.stringify(['0–30', '31–60', '61–90', 'Over 90'])
  expect.soft(log.ageColumnsMatchCase, `age columns are ${JSON.stringify(table[0])}, the case asks for 0–30, 31–60, 61–90, over 90`).toBe(true)
  // row totals = sum of cells, grand total = sum of rows
  const money = t => Number(String(t).replace(/[€,\s]/g, '').replace(/^−/, '-')) || 0
  const body = table.filter(r => r.length > 2 && !/Grand total|^Total$|Carrier/i.test(r[0]))
  log.rowTotalsConsistent = body.every(r => Math.abs(r.slice(1, -1).reduce((s, c) => s + money(c), 0) - money(r.at(-1))) < 0.01)
  const grandRow = table.find(r => /Grand total|^Total$/i.test(r[0])) ?? table.at(-1)
  log.grandRow = grandRow
  log.grandConsistent = Math.abs(body.reduce((s, r) => s + money(r.at(-1)), 0) - money(grandRow.at(-1))) < 0.01 && Math.abs(money(grandRow.at(-1)) - sum(charges)) < 0.01
  expect(log.rowTotalsConsistent).toBe(true)
  expect(log.grandConsistent).toBe(true)

  // open a carrier's 31–60 cell and add up
  const carrier31 = [...new Set(charges.filter(c => days(data.asOf, c.raisedAt) >= 31 && days(data.asOf, c.raisedAt) <= 60).map(c => c.carrierId))][0]
  await page.goto(`/detention?carrier=${carrier31}&bucket=31-60`)
  await settle(page)
  const inCell = charges.filter(c => c.carrierId === carrier31 && days(data.asOf, c.raisedAt) >= 31 && days(data.asOf, c.raisedAt) <= 60)
  const sheetRows = await page.locator('c2-sheet c2-table').evaluate(el => (el.rows ?? []).map(r => ({ ...r })))
  log.cell31 = { carrierId: carrier31, apiSum: sum(inCell), sheetSum: Math.round(sheetRows.reduce((s, r) => s + r.amount, 0) * 100) / 100, n: sheetRows.length }
  await snap(page, testInfo, 'S7', 'sheet-31-60')
  expect(log.cell31.sheetSum).toBe(log.cell31.apiSum)
  // clicking a cell opens the sheet
  await page.goto('/detention')
  await settle(page)
  await page.getByText('€174,000.00').first().click().catch(() => {})
  await page.waitForTimeout(1200)
  log.cellClickUrl = page.url()
  // select three charges in the biggest carrier's sheet, settle, undo
  const big = charges.filter(c => /Noordzee/.test(c.carrier))
  const bigId = big[0].carrierId
  await page.goto(`/detention?carrier=${bigId}`)
  await settle(page)
  const before = sum((await api(page, 'GET', '/detention')).body.rows)
  const checks = page.locator('c2-sheet c2-table').getByRole('checkbox')
  log.checkboxes = await checks.count()
  for (const i of [1, 2, 3]) await checks.nth(i).click()
  await page.waitForTimeout(400)
  await snap(page, testInfo, 'S7', 'three-selected')
  await page.locator('c2-sheet c2-action-bar').getByRole('button', { name: 'Mark settled' }).click()
  await page.waitForTimeout(1500)
  const afterSettle = sum((await api(page, 'GET', '/detention')).body.rows)
  log.settle = { before, afterSettle }
  log.undoOffered = (await deepText(page)).match(/3 charges settled[^.]*\./)?.[0] ?? null
  await snap(page, testInfo, 'S7', 'settled-undo-offered')
  await page.locator('c2-sheet c2-banner').getByRole('button', { name: 'Undo' }).click()
  await page.waitForTimeout(1500)
  log.afterUndo = sum((await api(page, 'GET', '/detention')).body.rows)
  expect(afterSettle).toBeLessThan(before)
  expect(log.afterUndo).toBe(before)
  // settle again and let it expire; reload
  for (const i of [1, 2, 3]) await checks.nth(i).click()
  await page.locator('c2-sheet c2-action-bar').getByRole('button', { name: 'Mark settled' }).click()
  await page.waitForTimeout(7500)
  await page.reload(); await settle(page)
  log.afterExpireReload = sum((await api(page, 'GET', '/detention')).body.rows)
  expect(log.afterExpireReload).toBeLessThan(before)
  // settle fails: charges and totals return with a message
  await failResponses(page, '**/api/detention/settle', { status: 500, times: 1 })
  const n0 = await page.locator('c2-sheet c2-table').evaluate(el => el.rows.length)
  for (const i of [1, 2]) await checks.nth(i).click()
  await page.locator('c2-sheet c2-action-bar').getByRole('button', { name: 'Mark settled' }).click()
  await page.waitForTimeout(1500)
  log.failure = { message: (await deepText(page)).match(/The charges are back in the list[^.]*\./)?.[0] ?? null, rowsBefore: n0, rowsAfter: await page.locator('c2-sheet c2-table').evaluate(el => el.rows.length) }
  await snap(page, testInfo, 'S7', 'settle-failed')
  expect(log.failure.message).toBeTruthy()
  expect(log.failure.rowsAfter).toBe(n0)
  await page.unrouteAll({ behavior: 'ignoreErrors' })

  // complete the seeded booking past its free time: a charge of 60 per started hour, in the youngest column
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' }).format(new Date())
  const late = (await api(page, 'GET', `/day/${today}`)).body.rows.find(r => r.stage === 'door' && r.freeUntil && Date.parse(r.freeUntil) < Date.now())
  log.lateTruck = late && { ref: late.ref, freeUntil: late.freeUntil }
  const done = await api(page, 'POST', `/bookings/${late.id}/complete`, { force: true })
  const expectedHours = Math.ceil((Date.now() - Date.parse(late.freeUntil)) / 3600000)
  const charge = (await api(page, 'GET', '/detention')).body.rows.find(c => c.bookingId === late.id)
  log.newCharge = charge && { amount: charge.amount, hoursOver: charge.hoursOver, expectedHours }
  expect(done.status).toBe(200)
  expect(charge.amount).toBe(60 * charge.hoursOver)
  expect(Math.abs(charge.hoursOver - expectedHours)).toBeLessThanOrEqual(1)
  await page.goto('/detention'); await settle(page)
  await snap(page, testInfo, 'S7', 'new-charge')

  // Zofia: one row, no settle, 403
  const zctx = await browser.newContext()
  const zp = await zctx.newPage()
  await signIn(zp, 'zofia')
  await zp.goto('/detention'); await settle(zp)
  const zrows = (await api(zp, 'GET', '/detention')).body.rows
  log.zofia = { carriers: [...new Set(zrows.map(c => c.carrier))], settleButtons: await zp.getByRole('button', { name: 'Mark settled' }).count() }
  const zs = await api(zp, 'POST', '/detention/settle', { ids: [zrows[0].id] })
  log.zofia.settleApi = zs.status
  log.zofia.stillOutstanding = (await api(zp, 'GET', '/detention')).body.rows.some(c => c.id === zrows[0].id)
  await zp.goto(`/detention?carrier=${zrows[0].carrierId}`); await settle(zp)
  log.zofia.checkboxesInSheet = await zp.locator('c2-sheet c2-table').getByRole('checkbox').count()
  await snap(zp, testInfo, 'S7', 'zofia')
  await zctx.close()
  expect(log.zofia.carriers.length).toBe(1)
  expect(log.zofia.settleApi).toBe(403)
  expect(log.zofia.stillOutstanding).toBe(true)
  await writeJson('S7.json', log)
})
