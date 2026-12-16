// E8 back-forward: grid filters, planner door/week/sheet and day sheet days restored from the URL.
import { test, expect } from '@playwright/test'
import { snap } from './helpers.js'
import { signIn, api, siteDate, settle, weekStart, deepText, writeJson } from './support.js'

test('E8 back and forward', async ({ page }, testInfo) => {
  test.setTimeout(180000)
  const log = {}
  await signIn(page, 'ingrid')
  await page.goto('/bookings?status=confirmed&loadType=frozen'); await settle(page)
  await page.locator('c2-table.grid').getByText(/^BK-\d{6}$/).first().click()
  await page.waitForURL(/\/bookings\/\d+$/)
  await settle(page)
  await page.goBack(); await settle(page)
  log.grid = { url: page.url(), chips: (await page.locator('c2-chip').allTextContents()).map(t => t.trim()).filter(t => /:/.test(t)) }
  expect(page.url()).toMatch(/status=confirmed/)
  expect(page.url()).toMatch(/loadType=frozen/)
  // planner: door 4, next week, open a block's sheet
  const week = weekStart(1)
  await page.goto(`/planner?door=4&week=${weekStart(0)}`); await settle(page)
  await page.goto(`/planner?door=4&week=${week}`); await settle(page, 2000)
  const first = await page.locator('c2-week-planner').evaluate(el => el.shadowRoot.querySelector('[part~=event]')?.getAttribute('data-key'))
  await page.locator('c2-week-planner').evaluate((el, id) => el.shadowRoot.querySelector(`[part~=event][data-key="${id}"]`).click(), first)
  await page.waitForTimeout(1200)
  const sheetUrl = page.url()
  await page.goBack(); await page.waitForTimeout(1000)
  const backUrl = page.url()
  const sheetOpenAfterBack = await page.locator('c2-sheet[open]').count()
  await page.goForward(); await page.waitForTimeout(1200)
  const fwdUrl = page.url()
  await page.reload(); await settle(page, 2000)
  log.planner = { sheetUrl, backUrl, sheetOpenAfterBack, fwdUrl, afterReloadSheet: await page.locator('c2-sheet[open]').count(), focus: await page.evaluate(() => { let el = document.activeElement; while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement; return `${el?.localName}${el?.getAttribute('aria-label') ? `[${el.getAttribute('aria-label')}]` : ''}` }) }
  await snap(page, testInfo, 'E8', 'planner-sheet-after-reload')
  expect(sheetUrl).not.toBe(backUrl)
  expect(sheetOpenAfterBack).toBe(0)
  expect(fwdUrl).toBe(sheetUrl)
  expect(log.planner.afterReloadSheet).toBeGreaterThan(0)
  // day sheet: three days, back twice, forward once
  await page.goto(`/day/${siteDate(0)}`); await settle(page)
  for (const d of [1, 2, 3]) { await page.locator('c2-date-strip').locator(`[data-date="${siteDate(d)}"]`).first().click(); await page.waitForTimeout(900) }
  await page.goBack(); await page.waitForTimeout(800)
  await page.goBack(); await page.waitForTimeout(800)
  const afterBack2 = page.url()
  await page.goForward(); await page.waitForTimeout(1200)
  log.day = { afterBack2, afterFwd: page.url(), heading: (await deepText(page)).match(/No trucks|\d+ trucks?/)?.[0] ?? null }
  await snap(page, testInfo, 'E8', 'day-after-forward')
  await writeJson(`E8-${testInfo.project.name}.json`, log)
  expect(afterBack2).toContain(`/day/${siteDate(1)}`)
  expect(log.day.afterFwd).toContain(`/day/${siteDate(2)}`)
})
