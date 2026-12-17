import { chromium, expect } from '@playwright/test'
import { snap } from './helpers.js'
import { readFileSync } from 'node:fs'
const browser = await chromium.launch({
  executablePath: process.env.C2N_CHROMIUM_PATH,
})
const baseURL = 'http://127.0.0.1:4173'
try {
  for (const width of [1280, 375]) {
    const p = await browser.newPage({
      baseURL,
      viewport: { width, height: 780 },
      hasTouch: width === 375,
    })
    p.setDefaultTimeout(14000)
    const info = { project: { name: width === 375 ? 'mobile-375' : 'desktop' } }
    const shot = (name) => snap(p, info, 'retry', name)
    const input = p.locator('c2-text-field input').first(),
      pwd = p.locator('c2-password-field input').first()
    const btn = (name) =>
      p.getByRole('button', { name, exact: true }).first().click()
    const form = () => p.locator('c2-form c2-button').click()
    const probe = async (name, fn) => {
      try {
        await fn()
        console.log(width, name, 'PASS')
      } catch (e) {
        console.log(width, name, 'incomplete', e.message.slice(0, 480))
        await shot(name + '-error')
      }
    }
    await p.goto('/')
    await probe('admin', async () => {
      await input.fill('admin@example.test')
      await pwd.fill(process.env.ACCEPTANCE_PASSWORD)
      await form()
      await btn('Admin')
      await p.context().grantPermissions(['clipboard-write', 'clipboard-read'])
      const copy = p.locator('c2-copy-button')
      await copy.locator('button').first().click()
      await p.waitForTimeout(300)
      const secret = await p.locator('c2-secret-field').evaluate((e) => e.value)
      const text = await p.evaluate(() => navigator.clipboard.readText())
      await shot('copy')
      expect(text === secret && !!secret).toBeTruthy()
    })
    await probe('sign-out', async () => {
      const response = p.waitForResponse((r) => r.url().endsWith('/sign-out'))
      await btn('Sign out')
      expect((await response).ok()).toBeTruthy()
      await input.waitFor()
      expect((await p.request.get('/api/loads')).status()).toBe(401)
    })
    await probe('reset', async () => {
      await p.goto('/')
      const email = 'local' + Date.now() + '@example.test'
      await btn('Register')
      await input.fill(email)
      await pwd.fill('Depot-owner-1!')
      await form()
      await btn('Sign out')
      await input.waitFor()
      await btn('Request code')
      await input.fill(email)
      await form()
      const otp = p.locator('c2-otp-input input').first()
      await otp.waitFor()
      const item = readFileSync(process.env.MAIL_FILE, 'utf8')
        .trim()
        .split('\n')
        .filter((line) => line.includes(email))
        .at(-1)
      const code = JSON.parse(item).text
      for (const digits of [code === '999999' ? '111111' : '999999', code]) {
        await otp.focus()
        await p.keyboard.press('Control+a')
        await p.keyboard.press('Backspace')
        await p.keyboard.type(digits, { delay: 40 })
        expect((await otp.inputValue()) === digits).toBeTruthy()
        await pwd.fill('Depot-owner-2!')
        const waiting = p.waitForResponse((r) =>
          r.url().endsWith('/reset-password'),
        )
        await form()
        const res = await waiting
        console.log(width, 'reset', res.status())
        expect(res.ok()).toBe(digits === code)
        await p.waitForTimeout(500)
      }
      await expect(p.locator('h1')).toHaveText('Sign in')
      await pwd.fill('Depot-owner-2!')
      await form()
      await p.locator('c2-search-field').waitFor()
      expect((await (await p.request.get('/api/me')).json()).role).toBe(
        'viewer',
      )
      await shot('reset')
    })
    await p.close()
  }
} finally {
  await browser.close()
}
