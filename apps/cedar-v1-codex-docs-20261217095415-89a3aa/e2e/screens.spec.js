import { test } from '@playwright/test'
import { captureScreen } from './screens.js'
import { login } from './desk.js'
import { routes } from '../web/src/lib/constants.js'
for (const route of Object.keys(routes))
  test('screen ' + route, async ({ page }, info) => {
    if (route === 'login') await page.goto('/login')
    else await login(page, route === 'admin' ? 'ana' : 'noor', '/' + route)
    await page.locator('c2-skeleton').waitFor({ state: 'hidden' })
    if (route === 'home') {
      await page.locator('c2-bar-chart:state(ready)').waitFor()
      await page.locator('c2-bullet-chart:state(ready)').waitFor()
    }
    await captureScreen(page, info, route)
  })
