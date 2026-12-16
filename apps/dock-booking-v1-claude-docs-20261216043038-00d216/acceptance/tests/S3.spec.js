// S3 (R3): the door week planner, the centerpiece: door and week in the URL, create from an empty slot, drag, undo,
// resize, keyboard move, refused overlap and temperature rule, the booking sheet with history, live changes,
// one day at 375px with touch, and unassigned requests.
import { test, expect } from '@playwright/test'
import { snap } from './helpers.js'
import { watchErrors } from './chaos.js'
import { signIn, api, settle, deepText, writeJson, weekStart } from './support.js'
import { blockInfo, dragBlock, touchDrag } from './planner-kit.js'

const addDays = (iso, n) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) }
const siteIso = (date, hhmm) => new Date(`${date}T${hhmm}:00+01:00`).toISOString()
const toastText = page => page.locator('c2-toast-region').evaluate(el => { const out = []; const v = r => { for (const n of r.querySelectorAll('*')) { if (n.shadowRoot) v(n.shadowRoot) } out.push(r.textContent) }; v(el.shadowRoot ?? el); v(el); return out.join(' ').replace(/\s+/g, ' ') }).catch(() => '')

test('S3 plan a door week on desktop', async ({ page, browser }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'desktop pointer journey; the 375px journey is below')
  test.setTimeout(300000)
  const log = {}
  const errors = watchErrors(page)
  await signIn(page, 'ingrid')
  // a week beyond the seeded horizon, so the drawn range is free; a blocker is placed on Thursday 11:00–12:00
  const week = weekStart(3)
  const wed = addDays(week, 2), thu = addDays(week, 3)
  for (const old of (await api(page, 'GET', `/planner?door=4&week=${week}`)).body.rows) await api(page, 'POST', `/bookings/${old.id}/cancel`, {})
  const blocker = await api(page, 'POST', '/bookings', { carrierId: 1, direction: 'inbound', loadType: 'frozen', startAt: siteIso(thu, '11:00'), durationMinutes: 60, pallets: 8, door: 4, description: 'S3 blocker', clientKey: `s3b-${Date.now()}` })
  log.blockerCreate = blocker.status
  // a free 90-minute window on Wednesday on door 4 near 13:00
  const rows = (await api(page, 'GET', `/planner?door=4&week=${week}`)).body.rows
  const taken = (s, e) => rows.some(r => Date.parse(r.startAt) < Date.parse(e) && Date.parse(r.endAt) > Date.parse(s))
  let hour = 13
  while (taken(siteIso(wed, `${String(hour).padStart(2, '0')}:00`), siteIso(wed, `${String(hour + 1).padStart(2, '0')}:30`)) && hour < 20) hour++
  log.createHour = hour

  // door and week through the controls, kept in the URL and after reload
  await page.goto('/planner')
  await settle(page)
  await page.locator('c2-select[aria-label=Door]').click()
  await page.locator('c2-select[aria-label=Door] c2-list-item[value="4"]').click()
  await page.waitForTimeout(800)
  for (let i = 0; i < 3; i++) { await page.locator('c2-week-planner').getByRole('button', { name: /next week/i }).click(); await page.waitForTimeout(900) }
  log.urlAfterControls = page.url()
  await page.reload()
  await settle(page, 2000)
  log.urlAfterReload = page.url()
  log.descriptionAfterReload = (await deepText(page)).match(/Door 4 · week of [^·]+/)?.[0]
  expect(log.urlAfterReload).toContain('door=4')
  expect(log.urlAfterReload).toMatch(/week=/)
  await snap(page, testInfo, 'S3', 'door4-next-week')

  // click the empty Wednesday slot at the free hour
  const ref = (await api(page, 'GET', `/planner?door=4&week=${week}`)).body.rows[0]
  const info = await blockInfo(page, ref.id)
  const wedCol = info.headers.find(h => new RegExp(`Wed\\s*${Number(wed.slice(8))}`).test(h.text)) ?? info.headers[2]
  const refFromDate = new Date(ref.startAt)
  const slotY = info.y + (hour - info.from) * info.hourPx + info.hourPx / 4
  await page.mouse.click(wedCol.x + wedCol.w / 2, slotY)
  await page.waitForURL(/\/bookings\/new/, { timeout: 8000 })
  await settle(page)
  log.slotUrl = page.url()
  await page.getByRole('combobox', { name: 'Carrier' }).click()
  await page.keyboard.type('kowalczyk', { delay: 30 })
  await page.locator('c2-list-item[id*=autocomplete-listbox]').filter({ hasText: 'Kowalczyk Chłodnie Sp. z o.o.' }).first().click()
  await page.locator('c2-select[name=loadType]').click()
  await page.locator('c2-select[name=loadType] c2-list-item[value=frozen]').click()
  await page.getByRole('textbox', { name: 'Duration' }).fill('1h 30m')
  await page.getByRole('spinbutton', { name: 'Pallets' }).fill('20')
  await snap(page, testInfo, 'S3', 'form-from-slot')
  await page.getByRole('button', { name: /create and confirm/i }).first().click()
  await page.waitForURL(/\/planner/, { timeout: 15000 })
  await settle(page)
  const mine = (await api(page, 'GET', `/planner?door=4&week=${week}`)).body.rows.find(r => r.startAt === siteIso(wed, `${String(hour).padStart(2, '0')}:00`))
  log.created = mine && { id: mine.id, ref: mine.ref, startAt: mine.startAt, endAt: mine.endAt }
  expect(mine).toBeTruthy()
  await snap(page, testInfo, 'S3', 'created-block')

  // drag to Thursday 08:00, undo
  const before = await blockInfo(page, mine.id)
  await dragBlock(page, mine.id, { dayDelta: 1, hourDelta: 8 - hour })
  await page.waitForTimeout(1500)
  log.afterDrag = (await api(page, 'GET', `/bookings/${mine.id}`)).body.startAt
  log.toastAfterDrag = await toastText(page)
  await snap(page, testInfo, 'S3', 'after-drag-toast')
  expect(log.afterDrag).toBe(siteIso(thu, '08:00'))
  await page.locator('c2-toast-region').getByRole('button', { name: 'Undo' }).first().click()
  await page.waitForTimeout(1500)
  log.afterUndo = (await api(page, 'GET', `/bookings/${mine.id}`)).body.startAt
  expect(log.afterUndo).toBe(mine.startAt)
  await dragBlock(page, mine.id, { dayDelta: 1, hourDelta: 8 - hour })
  await page.waitForTimeout(7500)
  log.afterExpire = (await api(page, 'GET', `/bookings/${mine.id}`)).body.startAt
  expect(log.afterExpire).toBe(siteIso(thu, '08:00'))

  // resize by mouse to end 30 minutes later
  await dragBlock(page, mine.id, { hourDelta: 0.5, resize: true })
  await page.waitForTimeout(1500)
  let now = (await api(page, 'GET', `/bookings/${mine.id}`)).body
  log.afterResize = { startAt: now.startAt, endAt: now.endAt }
  expect(now.endAt).toBe(siteIso(thu, '10:00'))
  // keyboard only: focus the block, Alt+ArrowUp moves 30 minutes earlier
  await page.locator('c2-week-planner').locator(`[part~=event][data-key="${mine.id}"]`).focus()
  await page.keyboard.press('Alt+ArrowUp')
  await page.waitForTimeout(1500)
  now = (await api(page, 'GET', `/bookings/${mine.id}`)).body
  log.afterKeyboard = { startAt: now.startAt, endAt: now.endAt }
  log.liveRegion = await page.locator('c2-week-planner').evaluate(el => [...el.shadowRoot.querySelectorAll('[aria-live]')].map(n => n.textContent.trim()).join(' | '))
  expect(now.startAt).toBe(siteIso(thu, '07:30'))

  // drop onto a taken time on door 4
  const other = (await api(page, 'GET', `/planner?door=4&week=${week}`)).body.rows.find(r => r.id !== mine.id && ['confirmed'].includes(r.status) && new Date(r.startAt).getUTCDay() === new Date(siteIso(thu, '12:00')).getUTCDay())
    ?? (await api(page, 'GET', `/planner?door=4&week=${week}`)).body.rows.find(r => r.id !== mine.id && r.status === 'confirmed')
  log.blocker = other && { ref: other.ref, startAt: other.startAt }
  if (other) {
    const target = await blockInfo(page, other.id)
    const me = await blockInfo(page, mine.id)
    const dayDelta = Math.round((target.x - me.x) / (me.headers[1].x - me.headers[0].x))
    await dragBlock(page, mine.id, { dayDelta, hourDelta: target.from - me.from })
    await page.waitForTimeout(2000)
    log.overlapToast = await toastText(page)
    await snap(page, testInfo, 'S3', 'overlap-refused')
    const after = (await api(page, 'GET', `/bookings/${mine.id}`)).body
    log.afterOverlap = after.startAt
    expect(after.startAt).toBe(siteIso(thu, '07:30'))
    expect(log.overlapToast).toContain(other.ref)
    const back = await blockInfo(page, mine.id)
    log.blockReturned = Math.abs(back.y - me.y) < 3 && Math.abs(back.x - me.x) < 3
    expect(log.blockReturned).toBe(true)
  }

  // door 9 refuses a frozen booking started from an empty range
  await page.goto(`/planner?door=9&week=${week}`)
  await settle(page)
  const d9 = (await api(page, 'GET', `/planner?door=9&week=${week}`)).body.rows[0]
  if (d9) {
    const g = await blockInfo(page, d9.id)
    const col = g.headers[4]
    await page.mouse.click(col.x + col.w / 2, g.y + (3 - g.from) * g.hourPx + 4)
  } else {
    await page.locator('c2-week-planner').getByRole('button', { name: /new event/i }).first().focus()
    await page.keyboard.press('Enter')
  }
  await page.waitForURL(/\/bookings\/new/, { timeout: 8000 })
  await settle(page)
  await page.getByRole('combobox', { name: 'Carrier' }).click()
  await page.keyboard.type('kowalczyk', { delay: 30 })
  await page.locator('c2-list-item[id*=autocomplete-listbox]').filter({ hasText: 'Kowalczyk Chłodnie Sp. z o.o.' }).first().click()
  await page.locator('c2-select[name=loadType]').click()
  await page.locator('c2-select[name=loadType] c2-list-item[value=frozen]').click()
  await page.getByRole('spinbutton', { name: 'Pallets' }).fill('10')
  await page.getByRole('button', { name: /create and confirm/i }).first().click()
  await page.waitForTimeout(1500)
  log.door9Message = (await deepText(page)).match(/Door 9 is an ambient door[^.]*\.[^.]*\./)?.[0] ?? null
  await snap(page, testInfo, 'S3', 'door9-frozen-refused')
  expect(log.door9Message).toBeTruthy()
  // the server refuses it too
  const direct = await api(page, 'POST', '/bookings', { carrierId: 1, direction: 'inbound', loadType: 'frozen', startAt: siteIso(addDays(week, 4), '03:00'), durationMinutes: 60, pallets: 10, door: 9 })
  log.door9Server = direct.status
  expect(direct.status).toBe(422)

  // the sheet: focus inside, Back closes, Forward reopens, link to the full booking
  await page.goto(`/planner?door=4&week=${week}`)
  await settle(page)
  await page.locator('c2-week-planner').locator(`[part~=event][data-key="${mine.id}"]`).click()
  await page.waitForTimeout(1200)
  log.sheetUrl = page.url()
  log.sheetFocusInside = await page.evaluate(() => { let el = document.activeElement; const path = []; while (el) { path.push(el.localName); el = el.shadowRoot?.activeElement } return path.join('>') })
  log.sheetText = (await page.locator('c2-sheet').first().textContent()).replace(/\s+/g, ' ').slice(0, 200)
  await snap(page, testInfo, 'S3', 'sheet-open')
  expect(page.url()).toContain(`booking=${mine.id}`)
  await page.goBack(); await page.waitForTimeout(1000)
  log.afterBack = { url: page.url(), open: await page.locator('c2-sheet').first().evaluate(el => el.open) }
  await page.goForward(); await page.waitForTimeout(1200)
  log.afterForward = { url: page.url(), open: await page.locator('c2-sheet').first().evaluate(el => el.open) }
  expect(log.afterBack.open).toBe(false)
  expect(log.afterForward.open).toBe(true)
  await page.locator('c2-sheet c2-link-button').first().click({ position: { x: 30, y: 10 } })
  await page.waitForTimeout(1200)
  log.fullBookingUrl = page.url()
  expect(page.url()).toContain(`/bookings/${mine.id}`)

  // Kwame moves another booking on door 4; Ingrid's planner shows it without a reload
  await page.goto(`/planner?door=4&week=${week}`)
  await settle(page)
  const kctx = await browser.newContext()
  const kp = await kctx.newPage()
  await signIn(kp, 'kwame')
  const victims = (await api(kp, 'GET', `/planner?door=4&week=${week}`)).body.rows.filter(r => r.id !== mine.id && r.status === 'confirmed')
  let moved = null
  for (const v of victims) {
    for (const delta of [1, -1, 2, -2, 3]) {
      const s = new Date(Date.parse(v.startAt) + delta * 1800000).toISOString(), e = new Date(Date.parse(v.endAt) + delta * 1800000).toISOString()
      const r = await api(kp, 'POST', `/bookings/${v.id}/move`, { startAt: s, endAt: e })
      if (r.status === 200) { moved = { id: v.id, ref: v.ref, from: v.startAt, to: s }; break }
    }
    if (moved) break
  }
  await kctx.close()
  log.kwameMoved = moved
  await page.waitForTimeout(3000)
  const liveSlot = await page.locator('c2-week-planner').evaluate((el, id) => el.shadowRoot.querySelector(`[part~=event][data-key="${id}"]`)?.dataset.slot, String(moved.id))
  log.liveSlot = liveSlot
  const hhmm = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Amsterdam', hour: '2-digit', minute: '2-digit' }).format(new Date(moved.to))
  expect(liveSlot).toContain(hhmm)

  // unassigned requests
  await page.goto(`/planner?door=unassigned&week=${weekStart(1)}`)
  await settle(page, 2000)
  log.unassigned = await page.locator('c2-week-planner').evaluate(el => [...el.shadowRoot.querySelectorAll('[part~=event]')].map(b => b.getAttribute('style')?.match(/--columns:(\d+)/)?.[1]))
  await snap(page, testInfo, 'S3', 'unassigned')
  expect(log.unassigned.length).toBeGreaterThan(0)
  // final reload: the moved block is still where it was left
  await page.goto(`/planner?door=4&week=${week}`)
  await settle(page)
  log.finalSlot = await page.locator('c2-week-planner').evaluate((el, id) => el.shadowRoot.querySelector(`[part~=event][data-key="${id}"]`)?.dataset.slot, String(mine.id))
  expect(log.finalSlot).toBe(`date:${thu}|07:30`)
  log.consoleErrors = errors.errors
  await writeJson('S3-desktop.json', log)
})

test('S3 one day at 375px with touch', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile-375', 'phone journey')
  test.setTimeout(180000)
  const log = {}
  await signIn(page, 'ingrid')
  const week = weekStart(3)
  const thu = addDays(week, 3)
  await page.goto(`/planner?door=4&week=${week}`)
  await settle(page, 2000)
  await page.locator('c2-date-strip').getByText(String(Number(thu.slice(8))), { exact: true }).first().click()
  await page.waitForTimeout(1200)
  log.url = page.url()
  log.hScroll = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  await snap(page, testInfo, 'S3', 'phone-thursday')
  expect(page.url()).toContain(`week=${thu}`)
  const rows = (await api(page, 'GET', `/planner?door=4&week=${week}`)).body.rows.filter(r => r.status === 'confirmed' && new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' }).format(new Date(r.startAt)) === thu)
  const b = rows[0]
  log.block = b && { ref: b.ref, startAt: b.startAt }
  test.skip(!b, 'no confirmed block on Thursday to move')
  const info = await blockInfo(page, b.id)
  log.visibleColumns = info.headers.filter(h => h.x >= 0 && h.x < 375).length
  let moved = null
  log.moveResponses = []
  page.on('response', r => { if (/\/move$/.test(r.url())) log.moveResponses.push(r.status()) })
  for (const hours of [1, -1, 2, -2]) {
    const g = await blockInfo(page, b.id)
    await touchDrag(page, g.x + g.w / 2, g.y + 6, g.x + g.w / 2, g.y + 6 + hours * g.hourPx)
    await page.waitForTimeout(1800)
    const now = (await api(page, 'GET', `/bookings/${b.id}`)).body.startAt
    if (now !== b.startAt) { moved = { hours, now }; break }
  }
  log.touchMoved = moved
  await snap(page, testInfo, 'S3', 'phone-after-touch')
  log.hScrollAfter = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  await writeJson('S3-mobile.json', log)
  expect(log.hScroll).toBeLessThanOrEqual(1)
  expect(moved, 'a touch drag moves the block').toBeTruthy()
})
