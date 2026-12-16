// Round 3 probe: are the cold-load chip and the "No door" text inside their grid cell at 375px?
import { chromium } from '@playwright/test'
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 375, height: 740 }, isMobile: true, hasTouch: true, baseURL: 'http://127.0.0.1:4173' })
const page = await ctx.newPage()
await page.request.post('http://127.0.0.1:4173/api/auth/sign-in/email', { data: { email: 'ingrid.vermeulen@waalhaven.test', password: 'Bayline-dock-2026' } })
for (const url of ['/bookings?load=frozen', '/bookings?sort=start&dir=asc']) {
  await page.goto(url); await page.waitForTimeout(3000)
  const res = await page.evaluate(() => {
    const out = []
    const all = []; const visit = r => { for (const e of r.querySelectorAll('*')) { all.push(e); if (e.shadowRoot) visit(e.shadowRoot) } }; visit(document)
    const cells = all.filter(e => e.getAttribute('role') === 'gridcell' || e.getAttribute('role') === 'cell')
    for (const el of all) {
      const t = (el.textContent || '').trim()
      if (!['No door', 'Frozen', 'Chilled'].includes(t) || el.children.length) continue
      const r = el.getBoundingClientRect(); if (r.width === 0 || r.top > innerHeight) continue
      // nearest clipping ancestor (crossing slots)
      let p = el.assignedSlot ?? el.parentElement, clip = null
      while (p) { const cs = getComputedStyle(p); if (cs.overflow !== 'visible' || cs.overflowX !== 'visible') { clip = p; break } p = p.assignedSlot ?? p.parentElement ?? p.getRootNode().host }
      const c = clip?.getBoundingClientRect()
      out.push({ text: t, left: Math.round(r.left), right: Math.round(r.right), clipRight: c && Math.round(c.right), clipTag: clip && `${clip.tagName.toLowerCase()}.${String(clip.className).slice(0, 30)}`, hiddenPx: c ? Math.max(0, Math.round(r.right - c.right)) : null })
    }
    return out.slice(0, 12)
  })
  console.log(url, JSON.stringify(res))
}
await b.close()
