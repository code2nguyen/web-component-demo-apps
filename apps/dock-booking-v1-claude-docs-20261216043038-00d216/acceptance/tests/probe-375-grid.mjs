// Round 3 probe: clipping in the 375px bookings grid (Window and Booking cells), run with node from acceptance/.
import { chromium } from '@playwright/test'
const out = process.argv[2]
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 375, height: 740 }, isMobile: true, hasTouch: true, baseURL: 'http://127.0.0.1:4173' })
const page = await ctx.newPage()
const r = await page.request.post('http://127.0.0.1:4173/api/auth/sign-in/email', { data: { email: 'ingrid.vermeulen@waalhaven.test', password: 'Bayline-dock-2026' } })
console.log('sign-in', r.status())
for (const [name, url] of [['default', '/bookings'], ['oldest', '/bookings?sort=start&dir=asc'], ['cold', '/bookings?load=frozen']]) {
  await page.goto(url); await page.waitForTimeout(3000)
  await page.screenshot({ path: `${out}/r3-375-bookings-${name}.png` })
  const clipped = await page.evaluate(() => {
    const res = []
    const visit = root => { for (const el of root.querySelectorAll('*')) { if (el.shadowRoot) visit(el.shadowRoot); const t = (el.textContent || '').trim(); if (!t || el.children.length > 3) continue; const r = el.getBoundingClientRect(); if (r.width === 0) continue; if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflow !== 'visible') res.push({ tag: el.tagName.toLowerCase(), cls: String(el.className).slice(0, 40), text: t.slice(0, 40), scrollW: el.scrollWidth, clientW: el.clientWidth, ellipsis: getComputedStyle(el).textOverflow }) ; if (r.right > innerWidth + 1 && r.left < innerWidth) res.push({ beyondViewport: true, tag: el.tagName.toLowerCase(), text: t.slice(0, 40), right: Math.round(r.right) }) } }
    visit(document); return res.slice(0, 25)
  })
  console.log(name, JSON.stringify(clipped))
}
await b.close()
