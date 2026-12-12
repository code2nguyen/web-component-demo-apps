import { test, expect } from '@playwright/test'
import { login } from './workshop.js'
test('Seed coverage in fresh checkout', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop')
  await login(page)
  const totals = []
  for (const status of ['Open', 'Ready', 'Approved']) {
    const { count } = await (await page.request.get('/api/tickets?status=' + status)).json()
    console.log(status, count)
    totals.push(count)
    expect(count).toBeGreaterThanOrEqual(60)
    await expect(page.locator('.repair[data-status="' + status + '"]').first()).toBeVisible()
  }
  expect(totals.reduce((a, b) => a + b, 0)).toBe(240)
})
