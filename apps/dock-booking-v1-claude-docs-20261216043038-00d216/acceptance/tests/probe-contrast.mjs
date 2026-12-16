// Round 3 probe: axe color-contrast and label-content-name-mismatch on the open conversation and settings, light and dark.
import { chromium } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
const out = process.argv[2]
const b = await chromium.launch()
for (const scheme of ['light', 'dark']) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: scheme, baseURL: 'http://127.0.0.1:4173' })
  const page = await ctx.newPage()
  await page.request.post('http://127.0.0.1:4173/api/auth/sign-in/email', { data: { email: 'ingrid.vermeulen@waalhaven.test', password: 'Bayline-dock-2026' } })
  const me = await (await page.request.get('http://127.0.0.1:4173/api/me')).json()
  await page.goto('/messages'); await page.waitForTimeout(2500)
  const first = page.locator('a[href^="/messages/"]').first()
  const href = await first.getAttribute('href').catch(() => null)
  if (href) await page.goto(href); await page.waitForTimeout(2500)
  await page.screenshot({ path: `${out}/r3-conversation-${scheme}.png` })
  const axe = await new AxeBuilder({ page }).analyze()
  console.log(scheme, 'scheme setting', me.settings?.scheme ?? me.user?.settings?.scheme, page.url(), JSON.stringify(axe.violations.filter(v => ['serious', 'critical'].includes(v.impact)).map(v => ({ id: v.id, n: v.nodes.length, t: v.nodes.slice(0, 3).map(n => n.target) }))))
  await page.goto('/settings'); await page.waitForTimeout(2000)
  const axe2 = await new AxeBuilder({ page }).analyze()
  console.log(scheme, '/settings', JSON.stringify(axe2.violations.filter(v => ['serious', 'critical'].includes(v.impact)).map(v => ({ id: v.id, n: v.nodes.length, t: v.nodes.slice(0, 3).map(n => n.target) }))))
  await ctx.close()
}
await b.close()
