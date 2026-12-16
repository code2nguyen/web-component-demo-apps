// E6 slow-network: every API response 2.5 s late; skeletons, responsive controls, a message shown as sending.
import { test, expect } from '@playwright/test'
import { snap } from './helpers.js'
import { delayResponses } from './chaos.js'
import { signIn, api, settle, weekStart, writeJson } from './support.js'

test('E6 slow network', async ({ page }, testInfo) => {
  test.setTimeout(180000)
  const log = {}
  await signIn(page, 'ingrid')
  const conv = (await api(page, 'GET', '/conversations?limit=5')).body.rows[0]
  await delayResponses(page, /\/api\/(?!stream)/, 2500)
  await page.goto('/bookings')
  await page.waitForTimeout(1200)
  log.bookingsSkeleton = await page.locator('c2-skeleton, c2-table.grid[loading]').count()
  await snap(page, testInfo, 'E6', 'bookings-loading')
  await page.waitForTimeout(3000)
  const search = page.locator('c2-search-field input').first()
  const t0 = Date.now()
  await search.click(); await page.keyboard.type('noordzee')
  log.typingMs = Date.now() - t0
  await page.waitForTimeout(800)
  log.whileFiltering = { loadingBar: await page.locator('c2-navigation-progress[active]').count(), value: await search.inputValue() }
  await snap(page, testInfo, 'E6', 'bookings-filtering')
  const navTo = async label => phone ? page.locator('c2-bottom-nav c2-bottom-nav-item').filter({ hasText: label }).first().click() : page.locator('c2-list.nav c2-list-item').filter({ hasText: label }).first().click()
  const phone = testInfo.project.name !== 'desktop'
  await navTo('Planner')
  await page.waitForTimeout(1200)
  log.plannerFrameKept = await page.locator('c2-app-shell').count()
  log.plannerSkeleton = await page.locator('c2-skeleton, c2-week-planner[loading]').count()
  await snap(page, testInfo, 'E6', 'planner-loading')
  await page.waitForTimeout(4000)
  await navTo('Messages')
  await page.waitForTimeout(4000)
  await page.locator('c2-list-item, a').filter({ hasText: conv.ref }).first().click()
  await page.waitForTimeout(1200)
  log.messagesSkeleton = await page.locator('c2-skeleton, c2-chat-message-list[loading]').count()
  await page.waitForTimeout(5000)
  const text = `E6 slow ${Date.now()}`
  await page.locator('c2-chat-input textarea').fill(text)
  await page.locator('c2-chat-input textarea').press('Enter')
  await page.waitForTimeout(500)
  log.sendingShown = await page.locator('c2-chat-message').filter({ hasText: text }).evaluate(el => el.getAttribute('data-state') ?? el.getAttribute('status') ?? el.status ?? 'shown').catch(() => null)
  await snap(page, testInfo, 'E6', 'message-sending')
  await page.waitForTimeout(4000)
  log.sentState = await page.locator('c2-chat-message').filter({ hasText: text }).evaluate(el => el.getAttribute('data-state') ?? el.getAttribute('status') ?? el.status ?? 'shown').catch(() => null)
  await writeJson(`E6-${testInfo.project.name}.json`, log)
  expect(log.bookingsSkeleton).toBeGreaterThan(0)
  expect(log.plannerSkeleton).toBeGreaterThan(0)
  expect(log.messagesSkeleton).toBeGreaterThan(0)
  expect(log.sendingShown).toBeTruthy()
  expect(log.whileFiltering.value).toBe('noordzee')
})
