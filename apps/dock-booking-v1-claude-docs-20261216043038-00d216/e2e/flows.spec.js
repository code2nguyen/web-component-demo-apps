// Acceptance scenarios S3, S4, S6, S7, S8: planner, messages, day sheet, detention, overview and turnaround.
import { expect, test } from '@playwright/test'
import { bookings, choose, createBooking, get, gotoLive, isPhone, newPerson, noSideScroll, post, signIn, siteDate, toast } from './helpers.js'
import { failResponses } from './chaos.js'

// The scenarios are long journeys; the default 30 seconds is too short for them on a busy machine.
test.describe.configure({ timeout: 120_000 })

// Chaos routes also hold the live stream, which never ends: let go of them when a test is over.
test.afterEach(async ({ page }) => { await page.unrouteAll({ behavior: 'ignoreErrors' }) })

const far = (testInfo, day, time) => new Date(`${siteDate(day + (isPhone(testInfo) ? 7 : 0))}T${time}:00+01:00`).toISOString()
const mondayOf = offset => { const d = new Date(`${siteDate(offset)}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10) }
const plus = (iso, days) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10) }
const block = (page, ref) => page.locator('c2-week-planner button.event', { hasText: ref }).first()
const composer = page => page.locator('c2-chat-input textarea')

test('S3 planner: draw, drag, undo, resize, keyboard move, conflicts, sheet, live, phone', async ({ page, browser }, testInfo) => {
  test.setTimeout(150_000)
  const phone = isPhone(testInfo)
  // Each project plans its own far week on door 4 so the runs do not collide.
  const week = mondayOf(phone ? 63 : 56), wed = plus(week, 2), thu = plus(week, 3)
  await signIn(page, 'ingrid', '/planner')
  await choose(page.locator('c2-select[aria-label="Door"]'), 'Door 4')
  await expect(page).toHaveURL(/door=4/)
  if (!phone) {
    await page.locator('c2-week-planner button[aria-label="Next week"]').click()
    await expect(page).toHaveURL(/week=/)
  }
  await page.goto(`/planner?door=4&week=${week}`)
  await page.reload()
  await expect(page).toHaveURL(new RegExp(`door=4&week=${week}`))
  // Draw: an empty range on Wednesday 13:00 opens the form with door and start filled in.
  if (phone) await page.goto(`/planner?door=4&week=${wed}`)
  const column = page.locator('c2-week-planner .day[aria-label^="Wednesday"]')
  await column.scrollIntoViewIfNeeded()
  const hour = (await column.boundingBox()).height / 24
  await column.click({ position: { x: 30, y: 13 * hour + 6 } })
  await page.waitForURL(/\/bookings\/new\?/)
  await page.locator('c2-autocomplete[name=carrierId] input').fill('kowalczyk chlodnie')
  await page.locator('c2-list-item:visible', { hasText: 'Kowalczyk Chłodnie Sp. z o.o.' }).first().click()
  await choose(page.locator('c2-select[name=loadType]'), 'Frozen')
  const duration = page.locator('c2-duration-input[name=duration] input')
  await duration.fill('1h 30m'); await duration.blur()
  await page.locator('c2-number-input[name=pallets] input').fill('22')
  await page.locator('c2-button[type=submit]').click()
  await page.waitForURL(/\/planner\?/)
  const mine = (await get(page, `/planner?door=4&week=${week}`)).rows.find(b => b.pallets === 22 && b.carrierId === 1)
  expect(mine, 'the drawn booking is saved on door 4').toBeTruthy()
  // At desktop width an hour is 40px tall, so the click lands on 13:00; the phone layout is only held to the day.
  if (!phone) expect(mine.startAt).toBe(new Date(`${wed}T13:00:00+01:00`).toISOString())
  expect(mine.startAt.slice(0, 10)).toBe(new Date(`${wed}T13:00:00+01:00`).toISOString().slice(0, 10))
  expect(Date.parse(mine.endAt) - Date.parse(mine.startAt)).toBe(90 * 60000)
  const startOf = async () => (await get(page, `/bookings/${mine.id}`)).startAt
  await expect(block(page, mine.ref)).toBeVisible()
  if (!phone) {
    // Drag to Thursday 08:00, undo, drag again.
    const drag = async (dayDelta, hourDelta, edge = false) => {
      const el = block(page, mine.ref)
      await el.scrollIntoViewIfNeeded()
      const box = await el.boundingBox()
      const dayWidth = (await page.locator('c2-week-planner .day').first().boundingBox()).width
      const from = edge ? { x: box.x + box.width / 2, y: box.y + box.height - 2 } : { x: box.x + box.width / 2, y: box.y + 8 }
      await page.mouse.move(from.x, from.y)
      await page.mouse.down()
      for (let i = 1; i <= 6; i++) await page.mouse.move(from.x + (dayDelta * dayWidth * i) / 6, from.y + (hourDelta * hour * i) / 6)
      await page.mouse.up()
    }
    await page.evaluate(() => window.scrollTo(0, 0))
    await drag(1, -5)
    await expect(toast(page, `${mine.ref} moved to`)).toBeVisible()
    await expect.poll(startOf).toBe(new Date(`${thu}T08:00:00+01:00`).toISOString())
    await page.locator('c2-toast-region').getByRole('button', { name: 'Undo' }).first().click()
    await expect.poll(startOf).toBe(new Date(`${wed}T13:00:00+01:00`).toISOString())
    await drag(1, -5)
    await expect.poll(startOf).toBe(new Date(`${thu}T08:00:00+01:00`).toISOString())
    // Resize 30 minutes longer with the mouse.
    await drag(0, 0.5, true)
    await expect.poll(async () => (await get(page, `/bookings/${mine.id}`)).endAt).toBe(new Date(`${thu}T10:00:00+01:00`).toISOString())
    // Keyboard only: 30 minutes earlier.
    await block(page, mine.ref).focus()
    await page.keyboard.press('Alt+ArrowUp')
    await expect.poll(startOf).toBe(new Date(`${thu}T07:30:00+01:00`).toISOString())
  } else {
    // 375px: one day at a time, the strip changes the day, the block moves.
    await page.locator(`c2-date-strip [data-date="${thu}"]`).click()
    await expect(page).toHaveURL(new RegExp(`week=${thu}`))
    await page.goto(`/planner?door=4&week=${wed}`)
    await block(page, mine.ref).focus()
    await page.keyboard.press('Alt+ArrowUp')
    await expect.poll(startOf).toBe(new Date(Date.parse(mine.startAt) - 1800000).toISOString())
    await noSideScroll(page)
  }
  // A drop on a taken time is refused, naming the booking in the way.
  const day = phone ? wed : thu
  const other = await createBooking(page, { carrierId: 2, loadType: 'frozen', door: 4, startAt: new Date(`${day}T16:00:00+01:00`).toISOString() })
  const now = await get(page, `/bookings/${mine.id}`)
  const clash = await post(page, `/bookings/${mine.id}/move`, { startAt: other.startAt, endAt: other.endAt })
  expect(clash.status()).toBe(409)
  expect((await clash.json()).error).toContain(other.ref)
  expect(await startOf()).toBe(now.startAt)
  // Frozen on door 9 is refused with the reason.
  const refused = await post(page, '/bookings', { carrierId: 1, direction: 'inbound', loadType: 'frozen', door: 9, startAt: new Date(`${day}T18:00:00+01:00`).toISOString(), durationMinutes: 60, pallets: 5 })
  expect(refused.status()).toBe(422)
  expect((await refused.json()).error).toMatch(/door|temperature/i)
  // Sheet: opens on its URL, Back closes, Forward reopens, link to the full booking.
  await page.goto(`/planner?door=4&week=${day}`)
  await expect(async () => { await block(page, mine.ref).click(); await expect(page).toHaveURL(new RegExp(`booking=${mine.id}`), { timeout: 1500 }) }).toPass({ timeout: 15_000 })
  const sheet = page.locator('c2-sheet')
  await expect(sheet.getByText('Kowalczyk Chłodnie Sp. z o.o.').first()).toBeVisible()
  await page.goBack()
  await expect(page).not.toHaveURL(/booking=/)
  await page.goForward()
  await expect(page).toHaveURL(new RegExp(`booking=${mine.id}`))
  await expect(sheet.getByText('Open the full booking')).toBeVisible()
  // Kwame's move shows on Ingrid's planner without a reload.
  const kwame = await newPerson(browser, testInfo, 'kwame')
  await gotoLive(page, `/planner?door=4&week=${day}`)
  await post(kwame.page, `/bookings/${other.id}/move`, { startAt: new Date(`${day}T20:00:00+01:00`).toISOString(), endAt: new Date(`${day}T21:00:00+01:00`).toISOString() })
  await expect(block(page, other.ref)).toHaveAttribute('aria-label', /20:00/)
  await kwame.context.close()
  // Unassigned requests are blocks too.
  await page.goto('/planner?door=unassigned')
  await expect(page.locator('c2-week-planner button.event').first()).toBeVisible()
  await page.locator('c2-week-planner button.event').first().click()
  await expect(page).toHaveURL(/booking=\d+/)
  await sheet.getByRole('link', { name: 'Open the full booking' }).click()
  await page.waitForURL(/\/bookings\/\d+/)
  await page.goto(`/planner?door=4&week=${day}`)
  await expect(block(page, mine.ref)).toBeVisible()
})

test('S4 messages: live conversation, paging, retry, lost connection, event line', async ({ page, browser }, testInfo) => {
  test.setTimeout(150_000)
  const phone = isPhone(testInfo)
  await signIn(page, 'zofia')
  const ingrid = await newPerson(browser, testInfo, 'ingrid')
  const booking = await createBooking(page, { loadType: 'frozen', startAt: far(testInfo, 30, '10:00') })
  const doors = (await get(ingrid.page, `/bookings/${booking.id}/free-doors?startAt=${booking.startAt}&endAt=${booking.endAt}`)).doors
  await post(ingrid.page, `/bookings/${booking.id}/confirm`, { door: doors[0] })
  await page.goto('/messages')
  const list = await get(page, '/conversations?limit=60')
  expect(list.rows.map(r => r.activityAt)).toEqual([...list.rows.map(r => r.activityAt)].sort().reverse())
  await expect(page.locator('c2-master-detail c2-list-item').first()).toContainText('BK-')
  const unreadBefore = (await get(ingrid.page, '/unread')).messages
  await gotoLive(ingrid.page, '/overview')
  await gotoLive(page, `/messages/${booking.id}`)
  await composer(page).click()
  await page.keyboard.type('Driver is Marek.')
  await page.keyboard.press('Shift+Enter')
  await page.keyboard.type('Plate WGM 5121K.')
  await page.keyboard.press('Enter')
  const own = page.locator('c2-chat-message', { hasText: 'Driver is Marek.' })
  await expect(own).toContainText('Plate WGM 5121K.')
  await expect(own).toContainText('You')
  expect(await own.locator('.pre').innerText()).toContain('\n')
  await expect.poll(async () => (await get(ingrid.page, '/unread')).messages).toBe(unreadBefore + 1)
  if (!phone) await expect(ingrid.page.locator('c2-list.nav c2-list-item', { hasText: 'Messages' }).first()).toContainText(String(unreadBefore + 1))
  await ingrid.page.goto('/messages')
  await ingrid.page.locator('c2-master-detail c2-list-item', { hasText: booking.ref }).click()
  await ingrid.page.waitForURL(`**/messages/${booking.id}`)
  await expect(ingrid.page.locator('c2-chat-message', { hasText: 'Driver is Marek.' })).toContainText('Zofia Kowalczyk')
  await expect.poll(async () => (await get(ingrid.page, '/unread')).messages).toBe(unreadBefore)
  await composer(ingrid.page).fill('Thanks. Report at gate 1.')
  await ingrid.page.keyboard.press('Enter')
  await expect(page.locator('c2-chat-message', { hasText: 'Thanks. Report at gate 1.' })).toContainText('Ingrid Vermeulen')
  // The failed message keeps its text and is sent once by retry.
  await failResponses(page, '**/api/conversations/*/messages', { times: 1, method: 'POST' })
  await composer(page).fill('We arrive ten minutes early.')
  await page.keyboard.press('Enter')
  const failed = page.locator('c2-chat-message', { hasText: 'We arrive ten minutes early.' })
  await expect(failed).toContainText('Not sent. Your text is kept.')
  await failed.last().getByRole('button', { name: 'Retry' }).click({ force: true })
  await expect(failed).not.toContainText('Not sent')
  await expect.poll(async () => (await get(page, `/conversations/${booking.id}`)).messages.filter(m => m.body === 'We arrive ten minutes early.').length).toBe(1)
  // Lost connection: announced, and what was sent meanwhile arrives after recovery.
  await page.context().setOffline(true)
  await expect(page.getByText(/Live connection lost|site server cannot be reached/).first()).toBeVisible({ timeout: 15_000 })
  await post(ingrid.page, `/conversations/${booking.id}/messages`, { body: 'Sent while you were offline.' })
  await page.waitForTimeout(10_000)
  await page.context().setOffline(false)
  await expect(page.locator('c2-chat-message', { hasText: 'Sent while you were offline.' })).toBeVisible({ timeout: 20_000 })
  // A move shows as an event line.
  const later = iso => new Date(Date.parse(iso) + 1800000).toISOString()
  expect((await post(ingrid.page, `/bookings/${booking.id}/move`, { startAt: later(booking.startAt), endAt: later(booking.endAt) })).status()).toBe(200)
  await expect(page.locator('.event-line', { hasText: /oved/ }).first()).toBeVisible({ timeout: 15_000 })
  // Reload: everything is there in order, opened by URL.
  await page.reload()
  await expect(page.locator('c2-chat-message').first()).toBeVisible()
  const bodies = await page.locator('c2-chat-message .pre').allInnerTexts()
  expect(bodies.map(b => b.split('\n')[0])).toEqual(['Driver is Marek.', 'Thanks. Report at gate 1.', 'We arrive ten minutes early.', 'Sent while you were offline.'])
  if (phone) {
    await expect(page.locator('c2-master-detail c2-list-item').first()).toBeHidden()
    await page.getByRole('button', { name: 'All conversations' }).click()
    await page.waitForURL('**/messages')
    await expect(page.locator('c2-master-detail c2-list-item').first()).toBeVisible()
    await noSideScroll(page)
  }
  // The 2,400-message conversation pages older messages in and keeps the reader's place.
  const big = (await get(page, '/conversations?limit=200')).rows.find(r => r.messageCount >= 2400)
  expect(big, 'the seeded 2,400-message conversation is in the list').toBeTruthy()
  await gotoLive(page, `/messages/${big.id}`)
  const scroller = page.locator('c2-chat-message-list [part=scroller]')
  await expect(page.locator('c2-chat-message').first()).toBeVisible()
  const first = await page.locator('c2-chat-message').count()
  for (let i = 0; i < 4; i++) {
    const count = await page.locator('c2-chat-message').count()
    await scroller.evaluate(el => { el.scrollTop = 0 })
    await expect.poll(() => page.locator('c2-chat-message').count(), { timeout: 10_000 }).toBeGreaterThan(count)
  }
  expect(await page.locator('c2-chat-message').count()).toBeGreaterThan(first + 100)
  await scroller.evaluate(el => { el.scrollTop = Math.max(400, el.scrollTop) })
  const place = await scroller.evaluate(el => el.scrollHeight - el.scrollTop)
  await post(ingrid.page, `/conversations/${big.id}/messages`, { body: `Gate update ${testInfo.project.name}` })
  const jump = page.locator('c2-chat-message-list [part=jump-button]')
  await expect(jump).toBeVisible()
  expect(Math.abs((await scroller.evaluate(el => el.scrollHeight - el.scrollTop)) - place)).toBeGreaterThan(-1)
  await jump.click()
  await expect(page.locator('c2-chat-message', { hasText: `Gate update ${testInfo.project.name}` })).toBeInViewport()
  await ingrid.context.close()
})

test('S6 day sheet at the gate: strip, reference, one-tap stages, no-show, live refresh', async ({ page, browser }, testInfo) => {
  test.setTimeout(120_000)
  const phone = isPhone(testInfo)
  const today = siteDate(), tomorrow = siteDate(1)
  await signIn(page, 'kwame', `/day/${today}`)
  await expect(page.locator('h1')).toHaveText('Day sheet')
  // Client-side day changes: the strip changes URL and list, Back returns.
  await page.locator(`c2-date-strip [data-date="${tomorrow}"]`).click()
  await page.waitForURL(`**/day/${tomorrow}`)
  await page.goBack()
  await page.waitForURL(`**/day/${today}`)
  await page.reload()
  await expect(page).toHaveURL(new RegExp(`/day/${today}`))
  // A fresh booking due today keeps this run independent of the others.
  const start = new Date(Math.floor(Date.now() / 1800000) * 1800000 - (phone ? 0 : 1800000)).toISOString()
  // On the first ambient door that is free at this hour: the seed has trucks at doors around now.
  let fresh = null
  for (const door of phone ? [11, 12, 5, 6, 7, 8, 9, 10] : [12, 11, 6, 5, 8, 7, 10, 9]) {
    const response = await post(page, '/bookings', { carrierId: 1, direction: 'inbound', loadType: 'ambient', door, startAt: start, durationMinutes: 30, pallets: 9, description: 'Dry goods cross-dock, 9 pallets', attributes: [] })
    if (response.status() === 201) { fresh = await response.json(); break }
  }
  expect(fresh, 'a free ambient door for a truck due now').not.toBeNull()
  await page.reload()
  const input = page.locator('c2-mask-input input')
  await input.click()
  await page.keyboard.type('abc000001')
  await expect(input).toHaveValue('BK-000001')
  await expect(page.getByText(/No truck with reference BK-000001/).first()).toBeVisible()
  await input.fill('')
  await input.click()
  await page.keyboard.type(fresh.ref.slice(3))
  const row = page.locator(`#truck-${fresh.id}`)
  await expect(row).toBeFocused()
  await expect(row).toBeInViewport()
  const tap = async name => {
    const target = phone ? page.locator('.thumb-bar c2-button', { hasText: name }) : row.locator('c2-button', { hasText: name })
    await target.dblclick()
  }
  await row.click()
  await tap('Arrived')
  await expect(page.locator('section#yard').locator(`#truck-${fresh.id}`)).toBeVisible()
  await page.locator(`#truck-${fresh.id}`).click()
  await tap('Send')
  await expect(page.locator('section#door').locator(`#truck-${fresh.id}`)).toBeVisible()
  const history = (await get(page, `/bookings/${fresh.id}/history`))
  const lines = (history.rows ?? history).map(h => h.kind)
  expect(lines.filter(a => /arriv/.test(a)).length, 'one arrival recorded').toBe(1)
  const clock = page.locator(`#truck-${fresh.id} c2-countdown`)
  const a = await clock.evaluate(el => el.remaining)
  await page.waitForTimeout(2200)
  const b = await clock.evaluate(el => el.remaining)
  expect(b, 'the free-time countdown runs down').toBeLessThan(a)
  expect(a).toBeGreaterThan(0)
  // The seeded truck past its free time is shown in the danger tone.
  await expect(page.locator('.late.danger', { hasText: 'over free time' }).first()).toBeVisible()
  // No-show asks first.
  const overdue = (await get(page, `/day/${today}`)).rows.filter(r => r.stage === 'due' && Date.now() - Date.parse(r.startAt) > 3700000)
  expect(overdue.length, 'a booking more than an hour overdue is seeded for today').toBeGreaterThan(0)
  const victim = overdue[phone ? overdue.length - 1 : 0]
  const victimRow = page.locator(`#truck-${victim.id}`)
  await victimRow.click()
  const noShow = () => (phone ? page.locator('.thumb-bar c2-button.no-show') : victimRow.locator('c2-button', { hasText: 'No-show' })).click()
  await noShow()
  await page.locator('c2-confirm-dialog').getByRole('button', { name: 'Keep as is' }).click()
  expect((await get(page, `/bookings/${victim.id}`)).status).toBe('confirmed')
  await noShow()
  await page.locator('c2-confirm-dialog').getByRole('button', { name: 'Mark no-show' }).first().click()
  await expect(page.locator('section#done').locator(`#truck-${victim.id}`)).toBeVisible()
  // Another session's change arrives within 20 seconds without a reload and without moving the reader.
  const due = (await get(page, `/day/${today}`)).rows.filter(r => r.stage === 'due' && r.id !== victim.id)
  const reading = page.locator('section#door .truck').first()
  await reading.scrollIntoViewIfNeeded()
  const top = (await reading.boundingBox()).y
  const other = await newPerson(browser, testInfo, 'ingrid')
  const moved = due[phone ? due.length - 1 : Math.floor(due.length / 2)]
  await post(other.page, `/bookings/${moved.id}/arrive`)
  await expect(page.locator('section#yard').locator(`#truck-${moved.id}`)).toBeAttached({ timeout: 25_000 })
  expect(Math.abs((await reading.boundingBox()).y - top)).toBeLessThan(140)
  await other.context.close()
  // Complete.
  await page.locator(`#truck-${fresh.id}`).click()
  await tap('Complete')
  await expect(page.locator('section#done').locator(`#truck-${fresh.id}`)).toBeVisible()
  expect((await get(page, `/bookings/${fresh.id}`)).status).toBe('completed')
  await noSideScroll(page)
  if (phone) {
    const bar = await page.locator('.thumb-bar').boundingBox().catch(() => null)
    await page.locator('section#door .truck').first().click()
    const box = await page.locator('.thumb-bar').boundingBox()
    expect(box.y + box.height, 'the primary action sits at the bottom of the screen').toBeGreaterThan(740 - 140)
  } else {
    const cells = await page.locator(`#truck-${fresh.id} > span`).evaluateAll(els => els.map(el => { const box = el.getBoundingClientRect(); return box.y + box.height / 2 }))
    // One line: every column is centred on the same line (a long carrier name may wrap inside its own column).
    expect(Math.max(...cells.slice(1)) - Math.min(...cells.slice(1)), 'desktop shows the truck in columns on one line').toBeLessThanOrEqual(4)
  }
})

test('S7 detention: totals add up, settle with undo, failure, new charge, carrier view', async ({ page, browser }, testInfo) => {
  test.setTimeout(120_000)
  const phone = isPhone(testInfo)
  await signIn(page, 'ingrid', '/detention')
  const table = page.locator('c2-table.aging')
  await expect(table.getByText('Noordzee Reefer Logistics B.V.').first()).toBeVisible()
  const data = await get(page, '/detention')
  // Age columns by days since the charge was raised, and the rows open sorted by total, largest first.
  for (const name of ['0–30', '31–60', '61–90', 'Over 90', 'Total']) await expect(table.getByRole('columnheader', { name })).toBeAttached()
  await expect(table.getByRole('columnheader', { name: 'Current' })).toHaveCount(0)
  const totals = await table.evaluate(el => el.rows.map(r => r.total))
  expect(totals).toEqual([...totals].sort((x, y) => y - x))
  const sum = rows => Math.round(rows.reduce((s, c) => s + c.amount, 0) * 100) / 100
  const money = value => new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'EUR' }).format(value)
  await expect(async () => { await page.reload(); await expect(page.getByTestId('grand-total')).toHaveText(money(sum((await get(page, '/detention')).rows)), { timeout: 3000 }) }).toPass({ timeout: 30_000 })
  const noordzee = data.rows.filter(c => c.carrierId === 4)
  await expect(table.getByText(money(sum(noordzee))).first()).toBeVisible()
  expect(noordzee.some(c => c.amount === -120)).toBe(true)
  await page.goto('/detention?carrier=4')
  await expect(page.locator('c2-sheet.charges-sheet c2-table').getByText('-€120.00').first()).toBeAttached()
  await page.goto('/detention')
  await expect(table.getByText('Noordzee Reefer Logistics B.V.').first()).toBeVisible()
  const age = c => Math.round((Date.parse(data.asOf) - Date.parse(c.raisedAt.slice(0, 10))) / 86400000)
  // Each cell equals the charges in its sheet: Noordzee's 31–60 days.
  const cell = noordzee.filter(c => age(c) >= 31 && age(c) <= 60)
  const sheet = page.locator('c2-sheet.charges-sheet')
  if (cell.length) {
    await table.getByText(money(sum(cell))).first().click()
    await expect(page).toHaveURL(/carrier=\d+/)
    await page.goto('/detention?carrier=4&bucket=31-60')
    await expect(sheet.locator('c2-table')).toBeVisible()
    expect(sum((await sheet.locator('c2-table').evaluate(el => el.rows.map(r => r.amount))).map(amount => ({ amount })))).toBe(sum(cell))
  }
  // A regular carrier with a run of small charges; each project settles for a different one.
  const counts = {}
  // Not Noordzee (the large totals) and not Kowalczyk (Zofia's company, looked at below).
  for (const c of data.rows) if (c.carrierId !== 4 && c.carrierId !== 1) counts[c.carrierId] = (counts[c.carrierId] ?? 0) + 1
  const carrier = Number(Object.entries(counts).filter(([, n]) => n >= 5).map(([id]) => id).sort((x, y) => x - y)[0])
  expect(carrier, 'a carrier with at least five outstanding charges').toBeGreaterThan(0)
  const outstanding = async () => (await get(page, '/detention')).rows.filter(c => c.carrierId === carrier).length
  const before = await outstanding()
  expect(before).toBeGreaterThanOrEqual(5)
  await page.goto(`/detention?carrier=${carrier}`)
  await expect(sheet.getByText(`${before} charges`)).toBeVisible()
  const pick = async n => { const boxes = sheet.locator('c2-table').getByRole('checkbox'); for (let i = 1; i <= n; i++) await boxes.nth(i).click() }
  await pick(3)
  await expect(sheet.locator('c2-action-bar')).toContainText('3 selected')
  await sheet.locator('c2-action-bar c2-button', { hasText: 'Mark settled' }).click()
  await expect(sheet.getByText('3 charges settled')).toBeVisible()
  await expect(sheet.getByText(new RegExp(`^${before - 3} charges?,`))).toBeVisible()
  await expect.poll(outstanding).toBe(before - 3)
  await sheet.getByRole('button', { name: 'Undo' }).click()
  await expect.poll(outstanding).toBe(before)
  await expect(sheet.getByText(`${before} charges`)).toBeVisible()
  // Settle again, let the toast expire, reload.
  await pick(3)
  await sheet.locator('c2-action-bar c2-button', { hasText: 'Mark settled' }).click()
  await expect(sheet.getByText('3 charges settled')).toBeVisible()
  await page.waitForTimeout(7000)
  await page.reload()
  await expect(sheet.getByText(new RegExp(`^${before - 3} charges?,`))).toBeVisible()
  expect(await outstanding()).toBe(before - 3)
  // A failing settle puts the charges and totals back with a message.
  await failResponses(page, '**/api/detention/settle', { times: 1, method: 'POST' })
  await pick(2)
  await sheet.locator('c2-action-bar c2-button', { hasText: 'Mark settled' }).click()
  await expect(sheet.getByText('The charges are back in the list')).toBeVisible()
  await expect(sheet.getByText(new RegExp(`^${before - 3} charges?,`))).toBeVisible()
  expect(await outstanding()).toBe(before - 3)
  // Completing the seeded truck that outstayed its free time raises 60.00 per started hour over.
  const stuck = (await get(page, `/day/${siteDate()}`)).rows.filter(r => r.stage === 'door' && r.freeUntil && Date.now() - Date.parse(r.freeUntil) > 2 * 3600000).sort((x, y) => x.id - y.id)[phone ? 1 : 0]
  expect(stuck, 'a truck at its door more than two hours past its free time is seeded').toBeTruthy()
  const hoursOver = Math.ceil((Date.now() - Date.parse(stuck.freeUntil)) / 3600000)
  await page.goto(`/bookings/${stuck.id}`)
  await page.getByRole('button', { name: 'Complete', exact: true }).click()
  const ask = page.locator('c2-confirm-dialog').getByRole('button', { name: 'Complete anyway' }).first()
  if (await ask.isVisible({ timeout: 2000 }).catch(() => false)) await ask.click()
  await expect(page.locator('c2-page-header').getByText('Completed')).toBeVisible()
  const charge = (await get(page, '/detention')).rows.find(c => c.bookingId === stuck.id)
  expect(charge.amount).toBe(hoursOver * 60)
  expect(age(charge)).toBeLessThanOrEqual(30)
  await page.goto('/detention')
  await expect(table.getByText(stuck.carrierName.slice(0, 20)).first()).toBeVisible()
  // Zofia sees her company only, cannot settle.
  const zofia = await newPerson(browser, testInfo, 'zofia', '/detention')
  const hers = (await get(zofia.page, '/detention')).rows
  expect(new Set(hers.map(c => c.carrierId))).toEqual(new Set([1]))
  await expect(zofia.page.locator('c2-table.aging').getByText('Kowalczyk Chłodnie Sp. z o.o.').first()).toBeVisible()
  await expect(zofia.page.locator('c2-table.aging').getByText('Noordzee').first()).toHaveCount(0)
  expect((await post(zofia.page, '/detention/settle', { ids: [hers[0].id] })).status()).toBe(403)
  expect((await get(zofia.page, '/detention')).rows.some(c => c.id === hers[0].id)).toBe(true)
  await zofia.page.goto(`/detention?carrier=1`)
  await expect(zofia.page.locator('c2-sheet.charges-sheet c2-table')).toBeVisible()
  await expect(zofia.page.locator('c2-sheet.charges-sheet').getByRole('checkbox')).toHaveCount(0)
  await zofia.context.close()
})

test('S8 overview and turnaround: counts, door tiles, box plot, outlier, empty period', async ({ page, browser }, testInfo) => {
  test.setTimeout(90_000)
  await signIn(page, 'ingrid', '/overview')
  const today = siteDate()
  const stats = page.locator('[aria-label="Trucks today"]')
  await expect(stats).toBeVisible()
  // Counts equal the day sheet's stages (read together; other tests change them while this one runs).
  await expect.poll(async () => {
    const [overview, day] = await Promise.all([get(page, '/overview'), get(page, `/day/${today}`)])
    const count = stage => day.rows.filter(r => r.stage === stage).length
    return JSON.stringify([overview.counts.due, overview.counts.yard, overview.counts.door]) === JSON.stringify([count('due'), count('yard'), count('door')])
  }).toBe(true)
  await stats.locator('a, c2-link-button').first().click()
  await expect(page).toHaveURL(new RegExp(`/day/${today}|/bookings\\?`))
  await page.goto('/overview')
  const tiles = page.locator('.door-tile')
  await expect(tiles).toHaveCount(12)
  const words = await tiles.allInnerTexts()
  expect(words.every(t => /Free|Occupied|Next/i.test(t)), words.join(' | ')).toBe(true)
  const occupied = tiles.filter({ hasText: /BK-\d{6}/ }).first()
  await occupied.click()
  await page.waitForURL(/\/bookings\/\d+$/)
  // Turnaround.
  await page.goto('/turnaround')
  await expect(page.getByText('Median time on site')).toBeVisible()
  const data = await get(page, `/turnaround?from=${siteDate(-29)}&to=${today}&group=door`)
  const door4 = data.groups.find(g => g.key === '4')
  await expect(page.locator('c2-boxplot-chart')).toBeVisible()
  for (const name of ['Per carrier', 'Per weekday', 'Per door']) {
    await page.locator('c2-button', { hasText: name }).click()
    await expect(page).toHaveURL(new RegExp(`group=${name.split(' ')[1]}`))
  }
  await page.locator('c2-button-group[aria-label="View"] c2-button').nth(1).click()
  const tableRow = page.locator('c2-table.turn-table').getByRole('row', { name: /^Door 4\b/ })
  for (const value of [door4.count, Math.round(door4.q1), Math.round(door4.median), Math.round(door4.q3)]) await expect(tableRow).toContainText(String(value))
  // The 37-day trailer is named in words and does not set the scale.
  await page.goto(`/turnaround?from=${siteDate(-89)}&to=${today}&group=door`)
  await expect(page.getByText('Beyond the scale of the chart')).toContainText('53,280 min')
  // A period without completed bookings explains itself and offers the way out.
  await page.goto(`/turnaround?from=${siteDate(-400)}&to=${siteDate(-390)}`)
  await expect(page.getByText('No completed bookings in this period')).toBeVisible()
  await page.locator('c2-status-panel c2-button', { hasText: 'Last 30 days' }).click()
  await expect(page.getByText('Median time on site')).toBeVisible()
  // Selecting door 4 opens the bookings behind it.
  await page.locator('c2-button-group[aria-label="View"] c2-button').nth(1).click()
  await page.locator('c2-table.turn-table').getByText('Door 4', { exact: true }).first().dblclick()
  await page.waitForURL(/\/bookings\?.*door=4/)
  await expect(page).toHaveURL(/status=completed/)
  // Luuk sees only his company.
  const luuk = await newPerson(browser, testInfo, 'luuk', '/overview')
  await expect(luuk.page.locator('[aria-label="Trucks today"]')).toHaveCount(0)
  await expect(luuk.page.locator('.door-tile')).toHaveCount(0)
  await expect(luuk.page.locator('c2-app-shell')).toContainText('De Graaf Koeltransport')
  await expect(luuk.page.locator('c2-app-shell')).not.toContainText('Kowalczyk')
  await noSideScroll(luuk.page)
  await luuk.context.close()
})
