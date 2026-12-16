// E2 filter-churn: quick filter changes, sort and paging, then reload; everything matches the final combination.
import { test, expect } from '@playwright/test'
import { snap } from './helpers.js'
import { signIn, api, siteDate, settle, writeJson } from './support.js'

const rowsOf = page => page.locator('c2-table.grid').evaluate(el => (el.rows ?? []).map(r => ({ ...r })))

test('E2 filter churn', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'filter selects are in a sheet at 375px; the URL state is shared')
  test.setTimeout(120000)
  await signIn(page, 'ingrid')
  await page.goto('/bookings'); await settle(page)
  const pick = async (label, value) => {
    const sel = page.locator(`c2-select[aria-label="${label}"]`).filter({ visible: true }).first()
    await sel.click(); await sel.locator(`c2-list-item[value="${value}"]`).click()
  }
  await pick('Status', 'confirmed'); await pick('Load type', 'frozen'); await pick('Door', '4')
  await page.locator('c2-table.grid').getByRole('columnheader', { name: /Carrier/ }).first().click().catch(() => {})
  await page.waitForTimeout(300)
  // page 3 through the pager, or the URL when the pager cannot get there
  const next = page.locator('c2-pagination').getByRole('button', { name: 'Next' })
  // round 2: the seed is relative to today, so confirmed + frozen + door 4 may have fewer than three pages; go as far as the pager allows (up to 3)
  await page.waitForTimeout(800)
  const pageCount = await page.locator('c2-pagination').evaluate(el => el.pageCount)
  let clicks = 0
  while (clicks < Math.min(2, pageCount - 1) && await next.isEnabled().catch(() => false)) { await next.click(); clicks++; await page.waitForTimeout(400) }
  const pagerUsable = clicks === Math.min(2, pageCount - 1) && new URL(page.url()).searchParams.get('page') === String(1 + clicks)
  const page3Url = page.url()
  // remove door chip, change date range
  await page.locator('c2-chip').filter({ hasText: /Door 4/ }).getByRole('button').first().click().catch(async () => { await page.locator('c2-chip').filter({ hasText: /Door 4/ }).locator('button, [part~=remove]').first().click() })
  await page.waitForTimeout(500)
  const afterRemove = page.url()
  const u = new URL(page.url()); u.searchParams.set('from', siteDate(-30)); u.searchParams.set('to', siteDate(0))
  await page.goto(u.toString()); await settle(page)
  const params = new URL(page.url()).searchParams
  const qstr = `?status=confirmed&loadType=frozen&from=${siteDate(-30)}&to=${siteDate(0)}&sort=${params.get('sort') ?? 'start'}&dir=${params.get('dir') ?? 'desc'}&pageSize=25`
  const expected = (await api(page, 'GET', `/bookings${qstr}`)).body
  const before = { url: page.url(), rows: (await rowsOf(page)).map(r => r.ref), chips: (await page.locator('c2-chip').allTextContents()).map(t => t.trim()) }
  await page.reload(); await settle(page)
  const after = { url: page.url(), rows: (await rowsOf(page)).map(r => r.ref), chips: (await page.locator('c2-chip').allTextContents()).map(t => t.trim()), footer: (await page.locator('.grid-footer span[aria-live], c2-table.grid [slot=footer] span[aria-live]').first().textContent()).trim() }
  const log = { pagerUsable, pageCount, clicks, page3Url, afterRemove, before, after, expectedTotal: expected.total, expectedFirst: expected.rows.slice(0, 5).map(r => r.ref) }
  await snap(page, testInfo, 'E2', 'after-reload')
  await writeJson('E2.json', log)
  expect(afterRemove).not.toMatch(/[?&]page=[23]/)
  expect(after.rows).toEqual(before.rows)
  expect(after.rows.slice(0, 5)).toEqual(log.expectedFirst)
  expect(after.footer).toContain(expected.total.toLocaleString('en-GB'))
  expect(after.chips.join(' ')).not.toMatch(/Door 4/)
  expect.soft(pagerUsable, 'the pager reaches page 3 by clicking').toBe(true)
})
