import { chromium, expect } from '@playwright/test'
import { snap } from './helpers.js'
const browser = await chromium.launch({
  executablePath: process.env.C2N_CHROMIUM_PATH,
})
try {
  for (const width of [1280, 375]) {
    const baseURL = 'http://127.0.0.1:4173',
      p = await browser.newPage({
        baseURL,
        viewport: { width, height: 780 },
        hasTouch: width === 375,
      })
    const info = { project: { name: width === 375 ? 'mobile-375' : 'desktop' } }
    p.setDefaultTimeout(16000)
    await p.request.post('/api/auth/sign-in/email', {
      headers: { origin: baseURL },
      data: {
        email: 'admin@example.test',
        password: process.env.ACCEPTANCE_PASSWORD,
      },
    })
    await p.goto('/')
    const tab = (name) =>
      p.locator('.tabs c2-button').filter({ hasText: name }).click()
    await tab('Account')
    const trigger = p.locator('c2-theme-select button').first()
    const theme = () => p.locator('c2-theme-select').evaluate((e) => e.value)
    await trigger.waitFor()
    const initial = await theme()
    await trigger.click()
    await p.waitForTimeout(500)
    const draft = await theme()
    console.log(
      width,
      'initial and draft',
      initial,
      draft,
      await p
        .locator('c2-save-bar')
        .evaluate((e) => [e.open, e.hasAttribute('open')]),
    )
    await snap(p, info, 'verify', 'dirty')
    p.on('dialog', async (dialog) => {
      console.log('protected', dialog.message())
      await dialog.dismiss()
    })
    await tab('Shifts')
    await p.waitForTimeout(700)
    await snap(p, info, 'verify', 'leave')
    if (await p.locator('c2-week-planner').isVisible()) {
      await tab('Account')
      await trigger.waitFor()
      console.log(width, 'after returning', await theme())
    }
    await p.close()
  }
} finally {
  await browser.close()
}
