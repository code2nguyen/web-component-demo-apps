// Round 4 probe: proves the grid-clip check detects a cut chip, by forcing a wider row with an injected style (test-side only).
import { chromium } from '@playwright/test'
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 375, height: 740 }, isMobile: true, hasTouch: true, baseURL: 'http://127.0.0.1:4173' })
const page = await ctx.newPage()
await page.request.post('http://127.0.0.1:4173/api/auth/sign-in/email', { data: { email: 'ingrid.vermeulen@waalhaven.test', password: 'Bayline-dock-2026' } })
await page.goto('/bookings?load=frozen'); await page.waitForTimeout(3000)
const measure = () => page.evaluate(() => {
  const out = []
  for (const cell of document.querySelectorAll('c2-table.grid > [slot^="cell:"]')) for (const el of cell.querySelectorAll('*')) {
    const t = el.textContent.trim(); if (!['Frozen', 'Chilled', 'No door'].includes(t) || el.children.length) continue
    const r = el.getBoundingClientRect(); let p = el.parentElement, clip = null
    while (p) { if (getComputedStyle(p).overflowX !== 'visible') { clip = p; break } p = p.assignedSlot ?? p.parentElement ?? p.getRootNode().host }
    const c = clip?.getBoundingClientRect(); out.push({ t, right: Math.round(r.right), clipRight: c && Math.round(c.right), wraps: getComputedStyle(el.parentElement).flexWrap })
  }
  return out.slice(0, 6)
})
console.log('as shipped', JSON.stringify(await measure()))
await page.addStyleTag({ content: '.stack .row { width: 420px !important; }' })
console.log('forced wide', JSON.stringify(await measure()))
await b.close()
