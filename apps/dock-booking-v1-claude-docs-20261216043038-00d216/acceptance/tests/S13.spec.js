// S13: one booking from request to completed across Zofia, Ingrid and Kwame, with emails, live chat, planner,
// day sheet at 375px, checklist, history, overview, turnaround and a refused outsider.
import { test, expect } from '@playwright/test'
import { snap, mailbox, clearMailbox, mailpit } from './helpers.js'
import { signIn, signInUi, api, siteDate, settle, deepText, writeJson, people, bellCount } from './support.js'

const message = async id => (await fetch(`${mailpit}/api/v1/message/${id}`)).json()
const to = m => (m.To ?? []).map(t => t.Address)
const fmtLocal = d => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).format(d).replace(' ', 'T')

test('S13 lifecycle of one booking', async ({ page, browser }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'cross-role journey runs once and switches Kwame to 375px itself')
  test.setTimeout(420000)
  const log = {}
  await clearMailbox()
  // Zofia requests through the form
  await signIn(page, 'zofia')
  await page.goto('/bookings/new')
  await settle(page)
  const half = 1800000
  const start = new Date(Math.ceil((Date.now() + 2 * 3600000) / half) * half)
  log.requestedStart = start.toISOString()
  log.carrierFieldFixed = (await deepText(page)).includes('Kowalczyk Chłodnie Sp. z o.o.')
  await page.getByRole('radio', { name: /Inbound/ }).click()
  await page.locator('c2-select[name=loadType]').click()
  await page.locator('c2-select[name=loadType] c2-list-item[value=frozen]').click()
  await page.getByLabel('Requested start').fill(fmtLocal(start))
  const duration = page.getByRole('textbox', { name: 'Duration' })
  await duration.fill('1h 30m'); await duration.press('Tab')
  await page.getByRole('spinbutton', { name: 'Pallets' }).fill('33')
  await page.getByRole('textbox', { name: /Load description|Description/ }).first().fill('Frozen pierogi, 33 pallets, Biedronka promo week')
  await page.getByRole('textbox', { name: 'Trailer plate' }).fill('WGM 5121K')
  await page.getByRole('textbox', { name: 'Purchase order' }).fill('4500781264')
  const kv = page.locator('c2-key-value-editor')
  await kv.getByRole('textbox', { name: 'Name 1' }).fill('Seal number')
  await kv.getByRole('textbox', { name: 'Value 1' }).fill('PL-0098831')
  await kv.getByRole('button', { name: /add attribute/i }).click()
  await kv.getByRole('textbox', { name: 'Name 2' }).fill('Set temperature')
  await kv.getByRole('textbox', { name: 'Value 2' }).fill('-18 °C')
  await snap(page, testInfo, 'S13', 'zofia-form')
  await page.getByRole('button', { name: /request|create/i }).filter({ hasNotText: /cancel/i }).last().click()
  await page.waitForURL(/\/bookings\/\d+$/, { timeout: 15000 })
  const id = Number(page.url().match(/\/bookings\/(\d+)$/)[1])
  let b = (await api(page, 'GET', `/bookings/${id}`)).body
  log.created = { ref: b.ref, status: b.status, door: b.door, startAt: b.startAt, attributes: b.attributes }
  expect(b.status).toBe('requested')
  expect(b.startAt).toBe(start.toISOString())
  await page.goto('/bookings'); await settle(page)
  log.zofiaGridFirstPageHas = (await deepText(page)).includes(b.ref)
  await page.goto(`/bookings?q=${b.ref}`); await settle(page)
  log.zofiaGridHas = (await deepText(page)).includes(b.ref)
  await page.goto('/overview'); await settle(page)
  log.zofiaOverviewWaiting = (await page.locator('a.list-row').filter({ hasText: b.ref }).count()) > 0
  expect(log.zofiaGridHas).toBe(true)
  expect(log.zofiaOverviewWaiting).toBe(true)

  // Ingrid: bell and email
  const ictx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  const ip = await ictx.newPage()
  await signIn(ip, 'ingrid')
  await ip.goto('/notifications'); await settle(ip)
  const entry = (await api(ip, 'GET', '/notifications')).body.rows.find(n => n.bookingId === id)
  log.ingridEntry = entry && `${entry.title} | ${entry.body}`
  expect(log.ingridEntry).toMatch(/Kowalczyk Chłodnie/)
  await new Promise(r => setTimeout(r, 1500))
  const reqMail = (await mailbox()).find(m => (m.Subject ?? '').includes(b.ref) && to(m).includes(people.ingrid))
  const reqText = (await message(reqMail.ID)).Text
  const link = reqText.match(/https?:\/\/\S+\/bookings\/\d+/)[0]
  await ip.goto(link.replace(/^https?:\/\/[^/]+/, ''))
  await settle(ip)
  log.emailLinkOpens = ip.url()
  expect(ip.url()).toContain(`/bookings/${id}`)

  // conversation: Ingrid asks, Zofia sees unread live, opens from inbox, replies
  await page.goto('/overview'); await settle(page)
  const zUnreadBefore = (await api(page, 'GET', '/unread')).body
  await ip.goto(`/messages/${id}`); await settle(ip)
  const q = 'Frozen doors are tight then. Can the driver come 30 minutes later? I can give you a frozen door.'
  await ip.locator('c2-chat-input textarea').fill(q)
  await ip.locator('c2-chat-input textarea').press('Enter')
  await page.waitForTimeout(3000)
  log.zofiaBell = { before: zUnreadBefore, liveNav: (await page.locator('c2-list.nav c2-list-item').filter({ hasText: 'Messages' }).first().textContent()).replace(/\s+/g, ' ').trim() }
  await page.goto('/notifications'); await settle(page)
  await page.locator('c2-notification-center').getByText(b.ref).first().click()
  await page.waitForTimeout(1500)
  log.zofiaFromInbox = page.url()
  if (!/\/messages\//.test(page.url())) await page.goto(`/messages/${id}`)
  await settle(page)
  const a = '30 minutes later works. Driver is Marek, same plate.'
  await page.locator('c2-chat-input textarea').fill(a)
  await page.locator('c2-chat-input textarea').press('Enter')
  await ip.waitForTimeout(2500)
  log.ingridSawAnswer = (await deepText(ip)).includes(a)
  expect(log.ingridSawAnswer).toBe(true)

  // Ingrid confirms 30 minutes later on a free cold door
  await ip.goto(`/bookings/${id}`); await settle(ip)
  await ip.getByRole('button', { name: 'Confirm on a door' }).click()
  await ip.waitForTimeout(1200)
  const dialog = ip.locator('c2-modal').first()
  await dialog.getByLabel(/start/i).first().fill(fmtLocal(new Date(start.getTime() + half)))
  await ip.waitForTimeout(1500)
  const offered = await dialog.locator('c2-select c2-list-item').evaluateAll(els => els.map(e => e.getAttribute('value')))
  log.offered = offered
  await dialog.locator('c2-select').click()
  await dialog.locator(`c2-select c2-list-item[value="${offered[0]}"]`).click()
  await dialog.getByRole('button', { name: 'Confirm booking' }).click()
  await ip.waitForTimeout(2000)
  b = (await api(ip, 'GET', `/bookings/${id}`)).body
  log.confirmed = { status: b.status, door: b.door, startAt: b.startAt }
  expect(b.status).toBe('confirmed')
  expect(b.door).toBeLessThanOrEqual(4)
  const monday = (() => { const d = new Date(`${siteDate(0)}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10) })()
  await ip.goto(`/planner?door=${b.door}&week=${monday}`); await settle(ip, 2000)
  log.plannerBlock = await ip.locator('c2-week-planner').evaluate((el, id) => el.shadowRoot.querySelector(`[part~=event][data-key="${id}"]`)?.getAttribute('aria-label') ?? null, id)
  await snap(ip, testInfo, 'S13', 'planner-block')
  expect(log.plannerBlock).toBeTruthy()

  // Zofia: confirmation email, event line, overview next
  await new Promise(r => setTimeout(r, 1500))
  const cMail = (await mailbox()).find(m => (m.Subject ?? '').includes(b.ref) && to(m).includes(people.zofia) && /confirm/i.test(m.Subject))
  const cText = cMail ? (await message(cMail.ID)).Text : ''
  log.confirmMail = { subject: cMail?.Subject, namesDoor: new RegExp(`[Dd]oor ${b.door}\\b`).test(cText) }
  expect(log.confirmMail.namesDoor).toBe(true)
  await page.goto(`/messages/${id}`); await settle(page)
  log.eventLine = (await page.locator('.event-line').allTextContents()).find(t => /Confirmed/.test(t)) ?? null
  await page.goto('/overview'); await settle(page)
  log.zofiaNext = (await page.locator('a.list-row').filter({ hasText: b.ref }).first().textContent().catch(() => '')).replace(/\s+/g, ' ')
  expect(log.eventLine).toBeTruthy()

  // Kwame at 375px: day sheet, type the six digits, arrived, door, checklist, complete
  const kctx = await browser.newContext({ baseURL: testInfo.project.use.baseURL, viewport: { width: 375, height: 760 }, hasTouch: true, isMobile: true })
  const kp = await kctx.newPage()
  await kp.goto('/sign-in'); await settle(kp)
  await signInUi(kp, 'kwame')
  await kp.waitForURL(u => !u.pathname.startsWith('/sign-in'), { timeout: 15000 })
  await kp.goto(`/day/${siteDate(0)}`); await settle(kp, 2000)
  await kp.getByRole('textbox', { name: 'Booking reference' }).click()
  await kp.keyboard.type(b.ref.slice(3))
  await kp.waitForTimeout(800)
  await kp.locator(`#truck-${id}`).click()
  await kp.locator('.thumb-bar c2-button').first().click(); await kp.waitForTimeout(1500)
  await kp.locator('.thumb-bar c2-button').first().click(); await kp.waitForTimeout(1500)
  await snap(kp, testInfo, 'S13', 'kwame-at-door')
  await kp.goto(`/bookings/${id}`); await settle(kp)
  const boxes = kp.locator('c2-todo-list').getByRole('checkbox')
  const n = await boxes.count()
  for (let i = 0; i < n; i++) { await boxes.nth(i).click(); await kp.waitForTimeout(500) }
  await kp.getByRole('button', { name: 'Complete' }).first().click()
  await kp.waitForTimeout(1500)
  if (await kp.getByRole('button', { name: 'Complete anyway' }).isVisible().catch(() => false)) log.askedWithAllTicked = true
  b = (await api(kp, 'GET', `/bookings/${id}`)).body
  log.final = { status: b.status, checklistDone: b.checklist.filter(i => i.done).length, checklistItems: b.checklist.length }
  await snap(kp, testInfo, 'S13', 'kwame-completed')
  await kctx.close()
  expect(b.status).toBe('completed')

  // Zofia's inbox and history
  const zn = (await api(page, 'GET', '/notifications')).body.rows.filter(n => n.bookingId === id).map(n => n.title)
  log.zofiaInbox = zn
  expect(zn.some(t => /arriv/i.test(t))).toBe(true)
  expect(zn.some(t => /complet/i.test(t))).toBe(true)
  const hist = (await api(page, 'GET', `/bookings/${id}/history`)).body
  log.history = hist.map(h => `${h.actorName}: ${h.summary}`)
  await page.goto(`/bookings/${id}`); await settle(page)
  await snap(page, testInfo, 'S13', 'zofia-history')
  const names = new Set(hist.map(h => h.actorName))
  expect([...names].sort()).toEqual(['Ingrid Vermeulen', 'Kwame Mensah', 'Zofia Kowalczyk'])
  expect(hist.filter(h => /ticked/i.test(h.summary)).length).toBe(n)
  log.detentionRaised = (await api(ip, 'GET', '/detention')).body.rows.some(c => c.bookingId === id)
  expect(log.detentionRaised).toBe(false)

  // Ingrid: overview, completed today, turnaround door
  await ip.goto(`/bookings?status=completed&from=${siteDate(0)}&to=${siteDate(0)}`); await settle(ip)
  log.completedFilterHas = (await deepText(ip)).includes(b.ref)
  const ta = (await api(ip, 'GET', `/turnaround?from=${siteDate(0)}&to=${siteDate(0)}&group=door`)).body
  log.turnaroundDoor = ta.groups.find(g => g.key === String(b.door))
  await ip.goto(`/turnaround?from=${siteDate(0)}&to=${siteDate(0)}&group=door&view=table`); await settle(ip, 2000)
  await snap(ip, testInfo, 'S13', 'turnaround-today')
  expect(log.completedFilterHas).toBe(true)
  expect(log.turnaroundDoor?.count).toBeGreaterThan(0)
  await ictx.close()

  // Luuk refused
  const lctx = await browser.newContext()
  const lp = await lctx.newPage()
  await signIn(lp, 'luuk')
  await lp.goto(`/bookings/${id}`); await settle(lp)
  const lt1 = await deepText(lp)
  await lp.goto(`/messages/${id}`); await settle(lp)
  const lt2 = await deepText(lp)
  log.luuk = { api: (await api(lp, 'GET', `/bookings/${id}`)).status, leak: [lt1, lt2].some(t => t.includes('pierogi') || t.includes('WGM 5121K')) }
  await snap(lp, testInfo, 'S13', 'luuk-refused')
  await lctx.close()
  expect([403, 404]).toContain(log.luuk.api)
  expect(log.luuk.leak).toBe(false)
  await page.reload(); await settle(page)
  log.afterReload = (await deepText(page)).includes('Frozen pierogi')
  expect(log.afterReload).toBe(true)
  await writeJson('S13.json', log)
})
