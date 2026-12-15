// E3 switch-during-load: open a routing while the queue is still loading.
import { expect, test } from '@playwright/test'
import { snap } from './helpers.js'
import { holdResponses, watchErrors } from './chaos.js'
import { signIn, apiJson } from './app.js'

test('E3 switching to a routing while the queue loads shows no queue data or errors', async ({ page }, testInfo) => {
  test.setTimeout(90000)
  const errors = watchErrors(page)
  await signIn(page, 'reviewer')
  const hold = await holdResponses(page, '**/api/applications**')
  await page.goto('/queue')
  await expect.poll(() => hold.held).toBeGreaterThan(0)
  await page.locator('c2-side-nav c2-list-item[href="/routing"], c2-bottom-nav-item[value="routing"]').filter({ visible: true }).first().click()
  await expect(page).toHaveURL(/\/routing$/)
  await page.goto('/routing/1')
  await expect(page.locator('c2-flow')).toBeVisible()
  hold.release()
  await page.waitForTimeout(1500)
  await expect(page.locator('c2-group-table')).toHaveCount(0)
  await expect(page.getByTestId('error-panel')).toHaveCount(0)
  await expect(page.locator('c2-flow')).toBeVisible()
  await snap(page, testInfo, 'E3', 'routing-after-release')
  await page.unrouteAll({ behavior: 'ignoreErrors' })
  await page.locator('c2-side-nav c2-list-item[href="/queue"], c2-bottom-nav-item[value="queue"]').filter({ visible: true }).first().click()
  const api = await apiJson(page, '/api/applications')
  await expect(page.getByTestId('row-total')).toHaveText(`${api.rows.length} applications`)
  await snap(page, testInfo, 'E3', 'queue-back')
  await errors.expectNone()
})
