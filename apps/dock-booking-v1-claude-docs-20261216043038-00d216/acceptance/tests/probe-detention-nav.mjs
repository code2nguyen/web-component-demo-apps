// Round 3 probe: width of the side navigation on /detention against other screens at 1280px.
import { chromium } from '@playwright/test'
const out = process.argv[2]
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, baseURL: 'http://127.0.0.1:4173' })
const page = await ctx.newPage()
await page.request.post('http://127.0.0.1:4173/api/auth/sign-in/email', { data: { email: 'ingrid.vermeulen@waalhaven.test', password: 'Bayline-dock-2026' } })
for (const url of ['/bookings', '/detention', '/turnaround', '/detention']) {
  await page.goto(url); await page.waitForTimeout(3000)
  const w = await page.evaluate(() => { const n = document.querySelector('c2-list.nav'); const r = n?.getBoundingClientRect(); const items = [...document.querySelectorAll('c2-list.nav c2-list-item')].map(i => ({ t: i.textContent.trim(), sw: i.scrollWidth, cw: i.clientWidth })).filter(x => x.sw > x.cw + 1); return { navWidth: r && Math.round(r.width), clippedItems: items, docScroll: document.documentElement.scrollWidth } })
  console.log(url, JSON.stringify(w))
  await page.screenshot({ path: `${out}/r3-desktop-${url.slice(1)}.png` })
}
await b.close()
