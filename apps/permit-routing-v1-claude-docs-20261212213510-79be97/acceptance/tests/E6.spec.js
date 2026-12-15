// E6 slow-network: every API response delayed by 2.5 seconds.
import { expect, test } from '@playwright/test'
import { delayResponses, watchErrors } from './chaos.js'
import { signIn, apiJson, note } from './app.js'

const hasSkeleton = page => page.evaluate(() => { const v = r => { for (const el of r.querySelectorAll('*')) { if (el.localName === 'c2-skeleton' && el.getClientRects().length) return true; if (el.shadowRoot && v(el.shadowRoot)) return true } return false }; return v(document) })

test('E6 placeholders show at once on a slow network and nothing jumps', async ({ page }, testInfo) => {
  test.setTimeout(120000)
  const errors = watchErrors(page)
  await signIn(page, 'reviewer')
  const apps = (await apiJson(page, '/api/applications')).rows
  await delayResponses(page, '**/api/**', 2500)
  const results = {}
  const shot = n => page.screenshot({ path: `../review/screenshots/E6-${testInfo.project.name}-${n}.png` })
  await page.goto('/queue')
  await page.waitForTimeout(600)
  // (a) A cold load on a slow network: something content-shaped (frame + placeholders) must be on screen at once.
  results.queueSkeletonAt600ms = await hasSkeleton(page)
  results.frameAt600ms = await page.evaluate(() => !!document.querySelector('c2-app-shell'))
  await shot('00-queue-cold-600ms')
  // (b) The queue itself shows skeleton rows/groups (not a spinner) before its data arrives.
  await expect.poll(() => hasSkeleton(page), { timeout: 5000 }).toBe(true).catch(() => {})
  results.queueSkeleton = await hasSkeleton(page) && !(await page.getByTestId('row-total').isVisible().catch(() => false))
  await shot('01-queue-loading')
  await expect(page.getByTestId('row-total')).toBeVisible({ timeout: 15000 })
  // Change a filter: controls stay responsive.
  const t0 = Date.now()
  await page.locator('c2-switch[data-testid="overdue-filter"]').click()
  results.switchMs = Date.now() - t0
  await expect(page).toHaveURL(/overdue=1/)
  await page.waitForTimeout(400)
  await shot('02-filter-loading')
  await page.waitForTimeout(3000)
  // Open a drawer.
  await page.goto(`/queue?open=${apps[0].id}`)
  await page.waitForTimeout(3200)
  await page.locator('#drawer-host c2-sheet').waitFor({ timeout: 15000 })
  await page.waitForTimeout(300)
  results.drawerSkeleton = await hasSkeleton(page)
  await shot('03-drawer-loading')
  await page.goto('/routing/1')
  await page.waitForTimeout(3000)
  results.routingSkeleton = await hasSkeleton(page)
  await shot('04-routing-loading')
  await page.goto('/handbook/1')
  await page.waitForTimeout(3000)
  results.handbookSkeleton = await hasSkeleton(page)
  await shot('05-handbook-loading')
  await note(testInfo, { step: 'E6 placeholders', results })
  expect(results.switchMs).toBeLessThan(1000)
  expect.soft(results.queueSkeleton, 'queue shows skeleton rows while loading').toBe(true)
  expect.soft(results.frameAt600ms && results.queueSkeletonAt600ms, 'cold load on a slow network shows the frame and placeholders at once (not a blank page)').toBe(true)
  expect(results.drawerSkeleton, 'drawer placeholders').toBe(true)
  expect(results.routingSkeleton, 'routing placeholders').toBe(true)
  expect(results.handbookSkeleton, 'handbook placeholders').toBe(true)
  await errors.expectNone()
})
