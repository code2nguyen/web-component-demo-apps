// screens, visual-design, mobile-375, accessibility, experience (icon-labels), data-variance (overflow) audits:
// every routed screen of case.ui.screens opened by URL, reloaded, screenshotted at desktop and 375px.
import { test, expect } from '@playwright/test'
import { snap, auditHints, renderedComponents } from './helpers.js'
import { auditOverflow } from './chaos.js'
import AxeBuilder from '@axe-core/playwright'
import { signIn, api, siteDate, settle, writeJson } from './support.js'

test.describe.configure({ mode: 'serial' })

test('every routed screen opens by URL, reloads and is audited', async ({ page }, testInfo) => {
  test.setTimeout(300000)
  await page.goto('/sign-in')
  await settle(page, 800)
  await snap(page, testInfo, 'screens', 'sign-in')
  await signIn(page, 'ingrid')
  const list = await api(page, 'GET', '/bookings?q=BK-&pageSize=5&status=confirmed')
  const booking = list.body.rows[0]
  const convs = await api(page, 'GET', '/conversations')
  const conv = convs.body.rows[0]
  const routes = [
    ['overview', '/overview'], ['planner', '/planner?door=4'], ['day-sheet', `/day/${siteDate(0)}`], ['bookings', '/bookings'],
    ['booking-new', '/bookings/new'], ['booking-detail', `/bookings/${booking.id}`], ['booking-edit', `/bookings/${booking.id}/edit`],
    ['messages', '/messages'], ['conversation', `/messages/${conv.id}`], ['detention', '/detention'], ['turnaround', '/turnaround'],
    ['notifications', '/notifications'], ['settings', '/settings'], ['account', '/account']
  ]
  const report = []
  for (const [id, url] of routes) {
    const row = { id, url }
    const response = await page.goto(url)
    row.status = response?.status()
    await settle(page, 1800)
    row.finalUrl = page.url().replace(/^https?:\/\/[^/]+/, '')
    row.h1 = await page.locator('h1').first().textContent().catch(() => null)
    await page.reload()
    await settle(page, 1500)
    row.afterReload = page.url().replace(/^https?:\/\/[^/]+/, '')
    row.h1AfterReload = await page.locator('h1').first().textContent().catch(() => null)
    row.hScroll = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    row.components = await renderedComponents(page)
    row.hints = await auditHints(page)
    row.overflow = (await auditOverflow(page)).slice(0, 15)
    const axe = await new AxeBuilder({ page }).analyze()
    row.axe = axe.violations.filter(v => ['serious', 'critical'].includes(v.impact)).map(v => ({ id: v.id, impact: v.impact, n: v.nodes.length, target: v.nodes.slice(0, 3).map(n => n.target) }))
    row.shot = await snap(page, testInfo, 'screens', id)
    report.push(row)
  }
  // overlays on their screens
  await page.goto(`/bookings/${(await api(page, 'GET', '/bookings?status=requested&pageSize=5')).body.rows[0].id}`)
  await settle(page)
  const decline = page.getByRole('button', { name: /decline/i }).first()
  if (await decline.isVisible().catch(() => false)) { await decline.click(); await page.waitForTimeout(800); report.push({ id: 'decline-dialog', shot: await snap(page, testInfo, 'screens', 'decline-dialog') }) }
  await page.goto('/detention'); await settle(page)
  // back / forward
  await page.goto('/overview'); await settle(page, 500)
  await page.goto('/bookings'); await settle(page, 500)
  await page.goto('/messages'); await settle(page, 500)
  await page.goBack(); await settle(page, 500)
  const back1 = page.url()
  await page.goBack(); await settle(page, 500)
  const back2 = page.url()
  await page.goForward(); await settle(page, 500)
  report.push({ id: 'back-forward', back1, back2, forward: page.url() })
  await writeJson(`screens-${testInfo.project.name}.json`, report)
  for (const row of report.filter(r => r.url)) {
    expect.soft(row.afterReload, `${row.id} survives reload`).toBe(row.finalUrl)
    expect.soft(row.hScroll, `${row.id} horizontal scroll`).toBeLessThanOrEqual(1)
  }
  expect(back1).toContain('/bookings')
  expect(back2).toContain('/overview')
})
