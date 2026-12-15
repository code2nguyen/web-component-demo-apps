// E10 resize-overflow: longest values at 375px and resizing with the drawer open.
import { expect, test } from '@playwright/test'
import { snap, expectNoHorizontalScroll } from './helpers.js'
import { auditOverflow, watchErrors } from './chaos.js'
import { signIn, apiJson, flowGraph, note } from './app.js'

const IGN = { ignore: ['.visually-hidden', '[id^="relations-"]'] }
test('E10 longest values at 375px, team combobox, resize with the drawer open', async ({ page, browser }, testInfo) => {
  test.setTimeout(120000)
  const errors = watchErrors(page)
  await page.setViewportSize({ width: 375, height: 740 })
  await signIn(page, 'designer')
  const types = await apiJson(page, '/api/permit-types')
  const longest = types.reduce((a, b) => b.name.length > a.name.length ? b : a)
  // The routing whose steps have the longest names.
  let best = null
  for (const t of types.filter(t => t.published_version > 0).slice(0, 12)) { const g = await flowGraph(page, t.id); const m = Math.max(0, ...g.nodes.map(n => n.label.length)); if (!best || m > best.m) best = { t, m } }
  await page.goto(`/routing/${best.t.id}/edit`)
  await expect(page.locator('c2-flow')).toBeVisible()
  await expectNoHorizontalScroll(page)
  const o1 = await auditOverflow(page, IGN)
  await snap(page, testInfo, 'E10', '01-routing-long-steps-375')
  const g = await flowGraph(page, best.t.id)
  const longNode = g.nodes.reduce((a, b) => b.label.length > a.label.length ? b : a)
  await page.locator('c2-icon-button[aria-label="Fit view"]').click()
  await page.locator(`c2-flow [data-node-id="${longNode.id}"]`).click({ force: true })
  const team = page.locator('c2-autocomplete[name="team"] input')
  await team.scrollIntoViewIfNeeded()
  await team.click()
  await team.pressSequentially('Zoning Review – North', { delay: 10 })
  await expect(page.locator('c2-autocomplete[name="team"] c2-list-item').first()).toBeVisible()
  const o2 = await auditOverflow(page, IGN)
  await page.screenshot({ path: `../review/screenshots/E10-${testInfo.project.name}-02-team-combobox-375.png` })
  const listBox = await page.locator('c2-autocomplete[name="team"] c2-overlay').boundingBox()
  expect(listBox.x).toBeGreaterThanOrEqual(0)
  expect(listBox.x + listBox.width).toBeLessThanOrEqual(376)
  await page.keyboard.press('Escape')

  // The application with the longest applicant, address and description (reviewer).
  const ctx = await browser.newContext({ baseURL: testInfo.project.use.baseURL, viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true })
  const rp = await ctx.newPage()
  await signIn(rp, 'reviewer')
  const rows = (await apiJson(rp, '/api/applications')).rows
  const app = rows.reduce((a, b) => ((b.applicant_name?.length ?? 0) + (b.address_text?.length ?? 0)) > ((a.applicant_name?.length ?? 0) + (a.address_text?.length ?? 0)) ? b : a)
  await rp.goto(`/queue?open=${app.id}`)
  const sheet = rp.locator('#drawer-host c2-sheet')
  await expect(sheet).toBeVisible()
  await rp.waitForTimeout(800)
  const o3 = await auditOverflow(rp, IGN)
  await expectNoHorizontalScroll(rp)
  await snap(rp, testInfo, 'E10', '03-drawer-longest-375')
  await rp.setViewportSize({ width: 1280, height: 800 })
  await rp.waitForTimeout(600)
  await expect(sheet).toBeVisible()
  await snap(rp, testInfo, 'E10', '04-drawer-desktop')
  await rp.setViewportSize({ width: 375, height: 740 })
  await rp.waitForTimeout(600)
  await expect(sheet).toBeVisible()
  const box = await sheet.evaluate(s => { const r = s.getBoundingClientRect(); return { w: r.width, x: r.x } })
  const o4 = await auditOverflow(rp, IGN)
  await expectNoHorizontalScroll(rp)
  await snap(rp, testInfo, 'E10', '05-drawer-back-375')
  await note(testInfo, { step: 'E10 overflow', longestType: longest.name, longNode: longNode.label, routing: o1, combobox: o2, drawer: o3, drawerAfterResize: o4, box })
  const serious = [...o1, ...o2, ...o3, ...o4].filter(p => p.issue !== 'truncated-without-full-text' || true)
  expect.soft(serious, 'no overflow or clipping without full text').toEqual([])
  await ctx.close()
  await errors.expectNone()
})
