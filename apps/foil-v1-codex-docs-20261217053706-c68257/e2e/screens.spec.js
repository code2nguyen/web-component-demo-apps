import { test, expect } from '@playwright/test'
import { captureScreen } from './screens.js'
import { login } from './login.js'
test('Seeded views', async ({ page: p }, info) => {
  await p.goto('/login')
  await captureScreen(p, info, 'login')
  await login(p)
  for (let key of ['holds', 'proof', 'trace', 'inbox', 'account', 'settings']) {
    await p.goto('/' + key)
    await expect(p.locator('h1')).toBeVisible()
    if (key === 'holds') {
      await p.locator('.plot').scrollIntoViewIfNeeded()
      await p.waitForTimeout(450)
      await p.evaluate(() => window.scrollTo(0, 0))
    }
    await captureScreen(p, info, key)
  }
})
