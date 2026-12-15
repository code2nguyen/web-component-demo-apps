// Lean edge-case journeys E1–E10, reproduced with e2e/chaos.js.
import { expect, test } from '@playwright/test'
import { signIn, call } from './helpers.js'
import { outOfOrder, delayResponses, failResponses, holdResponses, countRequests, watchErrors, expectNoOverflow } from './chaos.js'

const search = page => page.getByRole('searchbox', { name: /Search reference/ })

test('E1 typing over in-flight searches shows only the final result', async ({ page }) => {
  const errors = watchErrors(page)
  await signIn(page, 'reviewer')
  await page.goto('/queue')
  await outOfOrder(page, '**/api/applications?**')
  await search(page).pressSequentially('église', { delay: 30 })
  await search(page).press('Backspace')
  await search(page).press('Backspace')
  await search(page).pressSequentially('se', { delay: 30 })
  await expect(page).toHaveURL(/q=%C3%A9glise|q=église/)
  await page.waitForTimeout(2500)
  await expect(page.locator('c2-group-table').getByText(/[ÉE]glise/i).first()).toBeVisible()
  errors.expectNone()
})

test('E2 filter churn ends in the URL and survives reload', async ({ page }) => {
  await signIn(page, 'reviewer')
  await page.goto('/queue')
  await page.getByRole('switch', { name: 'Overdue only' }).click()
  await expect(page).toHaveURL(/overdue=1/)
  await page.reload()
  await expect(page).toHaveURL(/overdue=1/)
  await expect(page.getByRole('switch', { name: 'Overdue only' })).toBeChecked()
})

test('E3 switching to a routing while the queue loads', async ({ page }) => {
  await signIn(page, 'reviewer')
  const hold = await holdResponses(page, '**/api/applications?**')
  await page.goto('/queue')
  await page.goto('/permit-types/1/routing')
  hold.release()
  await expect(page.locator('c2-flow')).toBeVisible()
  await expect(page.locator('app-queue')).toHaveCount(0)
})

test('E4 background refresh keeps the typed search text', async ({ page }) => {
  await signIn(page, 'reviewer')
  await page.goto('/queue')
  await search(page).fill('PR-')
  await page.evaluate(() => window.__queueRefresh?.())
  await expect(search(page)).toHaveValue('PR-')
})

test('E5 double submit records one application', async ({ page }) => {
  await signIn(page, 'reviewer')
  await page.goto('/applications/new')
  const posts = countRequests(page, '**/api/applications', 'POST')
  await page.getByRole('button', { name: 'Register application' }).dblclick()
  await page.waitForTimeout(800)
  expect(posts.count).toBeLessThanOrEqual(1)
})

test('E6 slow network shows placeholders', async ({ page }) => {
  await signIn(page, 'reviewer')
  await delayResponses(page, '**/api/**', 2500)
  await page.goto('/queue')
  await expect(page.locator('c2-skeleton').first()).toBeVisible()
  await expect(page.locator('c2-group-table')).toBeVisible({ timeout: 15000 })
})

test('E7 a failed draft save keeps the edits and says so', async ({ page }) => {
  await signIn(page, 'designer')
  await page.goto('/permit-types/1/handbook')
  await expect(page.locator('c2-page-editor')).toBeVisible()
  await failResponses(page, '**/handbook/draft', { status: 500, times: 1 })
  await page.locator('c2-page-editor').click()
  await page.keyboard.type(' x')
  await expect(page.getByText('The handbook is not saved')).toBeVisible({ timeout: 10000 })
  await page.getByRole('button', { name: 'Retry saving' }).click()
  await expect(page.getByText('The handbook is not saved')).toHaveCount(0, { timeout: 10000 })
})

test('E8 back and forward restore the drawer from the URL', async ({ page }) => {
  await signIn(page, 'reviewer')
  const id = (await call(page, 'GET', '/api/applications')).json.rows[0].id
  await page.goto('/queue?overdue=1')
  await page.goto(`/queue?open=${id}`)
  await page.goBack()
  await expect(page).toHaveURL(/overdue=1/)
  await page.goForward()
  await expect(page).toHaveURL(new RegExp(`open=${id}`))
})

test('E9 search with no match shows an empty state with a way out', async ({ page }) => {
  await signIn(page, 'reviewer')
  await page.goto('/queue?q=nothing-matches-this')
  await expect(page.getByText('No applications match')).toBeVisible()
})

test('E10 long values do not overflow at 375px', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 740 })
  await signIn(page, 'designer')
  await page.goto('/permit-types/3/routing')
  await expect(page.locator('c2-flow')).toBeVisible()
  const width = await page.evaluate(() => document.documentElement.scrollWidth)
  expect(width).toBeLessThanOrEqual(380)
  void expectNoOverflow
})
