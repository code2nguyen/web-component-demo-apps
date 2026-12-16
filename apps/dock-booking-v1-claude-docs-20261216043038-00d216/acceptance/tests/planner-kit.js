// Geometry helpers for the door week planner (a c2n week planner inside a shadow root).
export async function blockInfo(page, id, scroll = true) {
  return page.locator('c2-week-planner').evaluate((el, [id, scroll]) => {
    const block = el.shadowRoot.querySelector(`[part~=event][data-key="${id}"]`)
    if (!block) return null
    if (scroll) block.scrollIntoView({ block: 'center' })
    const r = block.getBoundingClientRect()
    const style = block.getAttribute('style') ?? ''
    const t = (block.getAttribute('aria-label') ?? '').match(/(\d{2}):(\d{2})–(\d{2}):(\d{2})/)
    const from = t ? Number(t[1]) + Number(t[2]) / 60 : Number(style.match(/--from:\s*([\d.]+)/)?.[1])
    const end = t ? Number(t[3]) + Number(t[4]) / 60 : NaN
    const span = t ? ((end || 24) - from) : Number(style.match(/--span:\s*([\d.]+)/)?.[1])
    const headers = [...el.shadowRoot.querySelectorAll('.day-header')].map(h => { const b = h.getBoundingClientRect(); return { x: b.left, w: b.width, text: h.textContent.trim() } })
    return { x: r.left, y: r.top, w: r.width, h: r.height, from, span, hourPx: r.height / span, slot: block.dataset.slot, label: block.getAttribute('aria-label'), headers }
  }, [String(id), scroll])
}

// Drags a block by its upper part; dayDelta columns sideways and hourDelta hours down.
export async function dragBlock(page, id, { dayDelta = 0, hourDelta = 0, resize = false, steps = 12 }) {
  let info = await blockInfo(page, id)
  if (!info) throw new Error(`block ${id} not found`)
  const vh = page.viewportSize().height
  const targetY = info.y + hourDelta * info.hourPx
  const top = 230, bottom = vh - 60
  if (targetY < top || targetY > bottom) {
    const shift = targetY < top ? targetY - top : targetY - bottom
    await page.evaluate(dy => window.scrollBy(0, dy), shift)
    await page.waitForTimeout(200)
    info = await blockInfo(page, id, false)
  }
  const col = info.headers.length > 1 ? info.headers[1].x - info.headers[0].x : info.w
  const startX = info.x + info.w / 2
  const startY = resize ? info.y + info.h - 2 : info.y + Math.min(8, info.h / 3)
  await page.mouse.move(startX, startY)
  await page.mouse.down()
  await page.mouse.move(startX + 3, startY + 3, { steps: 2 })
  await page.mouse.move(startX + dayDelta * col, startY + hourDelta * info.hourPx, { steps })
  await page.waitForTimeout(150)
  await page.mouse.up()
  return info
}

// Touch drag through the Chrome DevTools protocol (Playwright has no touch move).
export async function touchDrag(page, x1, y1, x2, y2, steps = 14, holdMs = 300) {
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: Math.round(x1), y: Math.round(y1) }] })
  await page.waitForTimeout(holdMs)
  for (let i = 1; i <= steps; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: Math.round(x1 + (x2 - x1) * i / steps), y: Math.round(y1 + (y2 - y1) * i / steps) }] })
    await page.waitForTimeout(16)
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await cdp.detach()
}
