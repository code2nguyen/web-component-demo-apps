// E1 stale-response: search results answer in reverse order while typing; only the final text may win.
import { test, expect } from '@playwright/test'
import { snap } from './helpers.js'
import { outOfOrder, watchErrors } from './chaos.js'
import { signIn, api, settle, writeJson } from './support.js'

const rowsOf = page => page.locator('c2-table.grid').evaluate(el => (el.rows ?? []).map(r => ({ ...r })))

test('E1 out-of-order search responses', async ({ page }, testInfo) => {
  test.setTimeout(120000)
  const errors = watchErrors(page)
  await signIn(page, 'ingrid')
  await page.goto('/bookings'); await settle(page)
  const stats = await outOfOrder(page, '**/api/bookings?**', { firstMs: 2500, stepMs: 300 })
  const search = page.locator('c2-search-field input').first()
  await search.click()
  const seen = []
  const watcher = setInterval(async () => { try { seen.push((await rowsOf(page)).map(r => r.carrier).slice(0, 3).join('|')) } catch {} }, 150)
  await page.keyboard.type('chłodnie', { delay: 40 })
  for (let i = 0; i < 3; i++) await page.keyboard.press('Backspace')
  await page.keyboard.type('nia', { delay: 40 })
  await page.waitForTimeout(5000)
  clearInterval(watcher)
  await page.unrouteAll({ behavior: 'ignoreErrors' })
  const final = await rowsOf(page)
  const expected = (await api(page, 'GET', '/bookings?q=' + encodeURIComponent('chłodnia') + '&pageSize=25')).body
  const log = { url: page.url(), requests: stats.requests, cancelled: stats.cancelled, finalCount: final.length, expectedTotal: expected.total, finalRefs: final.map(r => r.ref).slice(0, 5), expectedRefs: expected.rows.map(r => r.ref).slice(0, 5), footer: (await page.locator('.grid-footer span[aria-live], c2-table.grid [slot=footer] span[aria-live]').first().textContent().catch(() => '')).trim(), errors: errors.errors }
  await snap(page, testInfo, 'E1', 'final')
  await writeJson(`E1-${testInfo.project.name}.json`, log)
  expect(decodeURIComponent(page.url())).toMatch(/q=chłodnia/)
  expect(log.finalRefs).toEqual(log.expectedRefs)
  expect(log.footer).toContain(String(expected.total))
  errors.expectNone()
})
