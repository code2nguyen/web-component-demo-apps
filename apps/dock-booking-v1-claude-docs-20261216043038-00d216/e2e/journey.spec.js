// S13 one booking from request to completed across both roles, S14 the newcomer's first run, S15 system pages.
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { expect, test } from '@playwright/test'
import { bookings, choose, fillSignIn, get, gotoLive, isPhone, mail, newPerson, noSideScroll, PEOPLE, post, signIn, siteDate, toast } from './helpers.js'

// The scenarios are long journeys; the default 30 seconds is too short for them on a busy machine.
test.describe.configure({ timeout: 120_000 })

const composer = page => page.locator('c2-chat-input textarea')
const siteStamp = date => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Amsterdam', dateStyle: 'short', timeStyle: 'short' }).format(date).replace(' ', 'T')
const hhmm = iso => new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Amsterdam', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(iso))

test('S13 a booking travels from request to completed across carrier, scheduler and gate', async ({ page, browser, request }, testInfo) => {
  test.setTimeout(180_000)
  const phone = isPhone(testInfo)
  // The mailbox is shared with tests running beside this one, so mail is found by the booking reference instead of clearing it.
  await signIn(page, 'zofia', '/bookings/new')
  await expect(page.locator('c2-text-field[name=carrierId] input')).toHaveValue('Kowalczyk Chłodnie Sp. z o.o.')
  // The first window from two hours ahead (six on the phone project) for which a cold door is free half an hour later,
  // as the journey confirms it there: the seed fills the cold doors differently at each hour of the day.
  let start = new Date(Math.ceil((Date.now() + 2 * 3600000) / 1800000) * 1800000 + (phone ? 4 * 3600000 : 0))
  const desk = await newPerson(browser, testInfo, 'kwame', '/overview')
  const frozen = (await get(desk.page, '/bookings?loadType=frozen')).rows[0]
  for (let tries = 0; tries < 16; tries++) {
    const from = new Date(start.getTime() + 1800000), to = new Date(start.getTime() + 120 * 60000)
    if ((await get(desk.page, `/bookings/${frozen.id}/free-doors?startAt=${from.toISOString()}&endAt=${to.toISOString()}`)).doors.some(d => d <= 4)) break
    start = new Date(start.getTime() + 1800000)
  }
  await desk.context.close()
  await choose(page.locator('c2-select[name=loadType]'), 'Frozen')
  await page.locator('c2-date-time-picker[name=start] input').first().fill(siteStamp(start))
  const duration = page.locator('c2-duration-input[name=duration] input')
  await duration.fill('1h 30m'); await duration.blur()
  await page.locator('c2-number-input[name=pallets] input').fill('33')
  await page.locator('c2-textarea[name=description] textarea').fill('Frozen pierogi, 33 pallets, Biedronka promo week')
  await page.locator('c2-text-field[name=plate] input').fill('WGM 5121K')
  await page.locator('c2-text-field[name=po] input').fill('4500781264')
  const editor = page.locator('c2-key-value-editor')
  for (const [i, [name, value]] of [['Seal number', 'PL-0098831'], ['Set temperature', '-18 °C']].entries()) {
    if ((await editor.locator('input').count()) < (i + 1) * 2) await editor.getByRole('button', { name: 'Add attribute' }).click()
    await editor.locator('input').nth(i * 2).fill(name)
    await editor.locator('input').nth(i * 2 + 1).fill(value)
  }
  await page.locator('c2-button[type=submit]').click()
  await page.waitForURL(/\/bookings\/\d+$/)
  const id = Number(page.url().split('/').pop())
  const made = await get(page, `/bookings/${id}`)
  expect(made).toMatchObject({ status: 'requested', door: null, pallets: 33, loadType: 'frozen', startAt: start.toISOString(), plate: 'WGM 5121K', po: '4500781264' })
  expect(Date.parse(made.endAt) - Date.parse(made.startAt)).toBe(90 * 60000)
  await page.goto(`/bookings?q=${made.ref}`)
  await expect(page.locator('c2-table.grid').getByText(made.ref).first()).toBeVisible()
  await page.goto('/overview')
  await expect(page.locator('c2-app-shell').getByText(made.ref).first()).toBeVisible()
  // Ingrid: inbox entry, email with a link that opens the booking.
  const ingrid = await newPerson(browser, testInfo, 'ingrid', '/notifications')
  const entry = ingrid.page.locator('c2-notification-center').getByText(`${made.ref} requested by Kowalczyk Chłodnie Sp. z o.o.`)
  await expect(entry).toBeVisible()
  const mails = (to, kind) => mail.list(request, `to:${to} subject:${made.ref}`).then(list => list.filter(m => m.Subject.includes(kind)))
  await expect.poll(() => mails(PEOPLE.ingrid.email, 'requested').then(l => l.length)).toBe(1)
  const requestMail = await mail.read(request, (await mails(PEOPLE.ingrid.email, 'requested'))[0].ID)
  expect(requestMail.Text).toContain(`${hhmm(made.startAt)}–${hhmm(made.endAt)}`)
  const link = requestMail.Text.match(/http:\/\/\S+\/bookings\/\d+/)[0]
  await ingrid.page.goto(new URL(link).pathname)
  await expect(ingrid.page.locator('h1')).toHaveText(made.ref)
  // Question and answer, live.
  await gotoLive(page, '/overview')
  const unread = (await get(page, '/unread')).messages
  await ingrid.page.goto(`/messages/${id}`)
  await composer(ingrid.page).fill('Frozen doors are tight then. Can the driver come 30 minutes later? I can give you a frozen door.')
  await ingrid.page.keyboard.press('Enter')
  await expect.poll(async () => (await get(page, '/unread')).messages).toBeGreaterThan(unread)
  await page.goto('/notifications')
  await page.locator('c2-notification-center').getByText(`Ingrid Vermeulen wrote about ${made.ref}`).first().click()
  await page.waitForURL(`**/messages/${id}`)
  await expect(page.locator('c2-chat-message', { hasText: 'Frozen doors are tight then.' })).toBeVisible()
  await composer(page).fill('30 minutes later works. Driver is Marek, same plate.')
  await page.keyboard.press('Enter')
  await expect(ingrid.page.locator('c2-chat-message', { hasText: '30 minutes later works.' })).toContainText('Zofia Kowalczyk')
  // Confirm 30 minutes later on an offered cold door.
  const newStart = new Date(start.getTime() + 1800000), newEnd = new Date(start.getTime() + 120 * 60000)
  const offered = (await get(ingrid.page, `/bookings/${id}/free-doors?startAt=${newStart.toISOString()}&endAt=${newEnd.toISOString()}`)).doors
  expect(offered.length).toBeGreaterThan(0)
  expect(offered.every(d => d <= 4)).toBe(true)
  await gotoLive(page, `/messages/${id}`)
  await ingrid.page.goto(`/bookings/${id}`)
  await ingrid.page.locator('c2-button', { hasText: 'Confirm on a door' }).click()
  const dialog = ingrid.page.locator('c2-modal')
  await dialog.locator('c2-date-time-picker input').first().fill(siteStamp(newStart))
  await choose(dialog.locator('c2-select'), `Door ${offered[0]}`)
  await dialog.locator('c2-button', { hasText: 'Confirm booking' }).click()
  await expect(ingrid.page.locator('c2-page-header').getByText('Confirmed')).toBeVisible()
  const confirmed = await get(ingrid.page, `/bookings/${id}`)
  expect(confirmed).toMatchObject({ status: 'confirmed', door: offered[0], startAt: newStart.toISOString() })
  const day = siteStamp(newStart).slice(0, 10)
  await ingrid.page.goto(`/planner?door=${offered[0]}&week=${day}`)
  await expect(ingrid.page.locator('c2-week-planner button.event', { hasText: made.ref }).first()).toHaveAttribute('aria-label', new RegExp(hhmm(confirmed.startAt)))
  // Zofia: email, event line, overview.
  await expect.poll(() => mails(PEOPLE.zofia.email, 'confirmed').then(l => l.length)).toBe(1)
  const confirmMail = await mail.read(request, (await mails(PEOPLE.zofia.email, 'confirmed'))[0].ID)
  expect(confirmMail.Text).toMatch(new RegExp(`oor ${offered[0]}\\b`))
  expect(confirmMail.Text).toContain(`${hhmm(confirmed.startAt)}–${hhmm(confirmed.endAt)}`)
  expect(confirmMail.Text).toContain(`/bookings/${id}`)
  await expect(page.locator('.event-line', { hasText: /onfirmed/ }).first()).toBeVisible()
  await page.goto('/overview')
  await expect(page.locator('c2-app-shell').getByText(made.ref).first()).toBeVisible()
  // Kwame at the gate.
  const kwame = await newPerson(browser, testInfo, 'kwame', `/day/${day}`)
  const input = kwame.page.locator('c2-mask-input input')
  await input.click()
  await kwame.page.keyboard.type(made.ref.slice(3))
  const row = kwame.page.locator(`#truck-${id}`)
  await expect(row).toBeFocused()
  const tap = name => (phone ? kwame.page.locator('.thumb-bar c2-button', { hasText: name }) : row.locator('c2-button', { hasText: name })).click()
  await tap('Arrived')
  await expect(kwame.page.locator('section#yard').locator(`#truck-${id}`)).toBeVisible()
  await kwame.page.locator(`#truck-${id}`).click()
  await tap('Send')
  await expect(kwame.page.locator('section#door').locator(`#truck-${id}`)).toBeVisible()
  await kwame.page.locator(`#truck-${id}`).getByText('Open').click()
  await kwame.page.waitForURL(`**/bookings/${id}`)
  const boxes = kwame.page.locator('c2-todo-list').getByRole('checkbox')
  await expect(boxes).toHaveCount(6)
  for (let i = 0; i < 6; i++) { await boxes.nth(i).click(); await expect(kwame.page.getByText(`${i + 1} of 6 done`).first()).toBeVisible() }
  await kwame.page.getByRole('button', { name: 'Complete', exact: true }).click()
  await expect(kwame.page.locator('c2-page-header').getByText('Completed')).toBeVisible()
  // Zofia's inbox and the history.
  const kinds = (await get(page, '/notifications')).rows.filter(n => n.bookingId === id).map(n => n.kind)
  expect(kinds).toEqual(expect.arrayContaining(['confirmed', 'arrived', 'completed']))
  await page.goto(`/bookings/${id}`)
  const history = page.locator('c2-timeline')
  for (const text of ['Requested', `Confirmed on door ${offered[0]}`, 'Arrived at the gate', 'Checklist item ticked', 'Completed', 'Zofia Kowalczyk', 'Ingrid Vermeulen', 'Kwame Mensah']) await expect(history.getByText(text).first()).toBeVisible()
  expect((await get(page, `/bookings/${id}/history`)).filter(h => /tick/i.test(h.summary)).length).toBe(6)
  // Ingrid: completed filter, turnaround, no detention.
  await ingrid.page.goto(`/bookings?status=completed&from=${day}&to=${day}&q=${made.ref}`)
  await expect(ingrid.page.locator('c2-table.grid').getByText(made.ref).first()).toBeVisible()
  const turn = await get(ingrid.page, `/turnaround?from=${siteDate()}&to=${siteDate()}&group=door`)
  expect(turn.groups.find(g => g.key === String(offered[0]))?.count).toBeGreaterThan(0)
  await ingrid.page.goto(`/turnaround?from=${siteDate()}&to=${siteDate()}&group=door&view=table`)
  await expect(ingrid.page.locator('c2-table.turn-table').getByText(`Door ${offered[0]}`, { exact: true }).first()).toBeVisible()
  expect((await get(ingrid.page, '/detention')).rows.some(c => c.bookingId === id)).toBe(false)
  await ingrid.page.goto('/overview')
  await expect(ingrid.page.locator('[aria-label="Trucks today"]')).toBeVisible()
  // Luuk is refused.
  const luuk = await newPerson(browser, testInfo, 'luuk')
  expect([403, 404]).toContain((await luuk.page.request.get(`/api/bookings/${id}`)).status())
  for (const path of [`/bookings/${id}`, `/messages/${id}`]) {
    await luuk.page.goto(path)
    await expect(luuk.page.getByText('This booking belongs to another carrier')).toBeVisible()
    await expect(luuk.page.locator('c2-app-shell')).not.toContainText(made.ref)
    await expect(luuk.page.locator('c2-app-shell')).not.toContainText('pierogi')
  }
  await page.reload()
  await expect(page.locator('c2-page-header').getByText('Completed')).toBeVisible()
  await expect(page.getByText('PL-0098831')).toBeVisible()
  for (const person of [ingrid, kwame, luuk]) await person.context.close()
})

test('S14 a newcomer with no records is guided to the first booking', async ({ page }, testInfo) => {
  test.setTimeout(120_000)
  await signIn(page, 'mehmet')
  if (isPhone(testInfo)) {
    // Mehmet's company is empty only once. The desktop run walks the empty screens at both widths and files the first
    // request; this run waits for it and checks the lived-in state at 375px. Run the desktop project with it.
    await expect.poll(async () => (await bookings(page, '')).length, { timeout: 100_000, intervals: [2000] }).toBeGreaterThan(0)
    await page.goto('/bookings')
    await expect(page.locator('c2-table.grid').getByText('BK-').first()).toBeVisible()
    await page.goto('/messages')
    await expect(page.locator('c2-master-detail c2-list-item').first()).toBeVisible()
    await noSideScroll(page)
    return
  }
  expect((await bookings(page, '')).length, 'Yıldız Lojistik starts without bookings').toBe(0)
  const empty = [['/overview', /No bookings yet for Yıldız Lojistik A\.Ş\./], ['/bookings', /No bookings yet for Yıldız Lojistik A\.Ş\./], ['/messages', /No conversations yet/], ['/detention', /Nothing outstanding/], ['/notifications', /Nothing new/]]
  for (const size of [{ width: 1280, height: 720 }, { width: 375, height: 740 }]) {
    await page.setViewportSize(size)
    for (const [path, text] of empty) {
      await page.goto(path)
      await expect(page.getByText(text).first()).toBeVisible()
      if (['/overview', '/bookings', '/messages'].includes(path)) await expect(page.locator('c2-app-shell').getByText(/Request a booking|Request your first booking/).first()).toBeVisible()
      await noSideScroll(page)
    }
  }
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/overview')
  await page.locator('c2-app-shell').getByText(/Request a booking|Request your first booking/).first().click()
  await page.waitForURL('**/bookings/new')
  await expect(page.locator('c2-text-field[name=carrierId] input')).toHaveValue('Yıldız Lojistik A.Ş.')
  await expect(page.locator('c2-text-field[name=carrierId] input')).not.toBeEditable()
  await page.locator('c2-radio', { hasText: 'Outbound' }).click()
  await choose(page.locator('c2-select[name=loadType]'), 'Ambient')
  await page.locator('c2-date-time-picker[name=start] input').first().fill(`${siteDate(1)}T07:00`)
  const duration = page.locator('c2-duration-input[name=duration] input')
  await duration.fill('45m'); await duration.blur()
  await page.locator('c2-number-input[name=pallets] input').fill('18')
  await page.locator('c2-textarea[name=description] textarea').fill('Empty roll cages back to Gebze depot')
  await page.locator('c2-button[type=submit]').click()
  await page.waitForURL(/\/bookings\/\d+$/)
  const id = Number(page.url().split('/').pop())
  expect(await get(page, `/bookings/${id}`)).toMatchObject({ direction: 'outbound', loadType: 'ambient', pallets: 18, status: 'requested', carrierName: 'Yıldız Lojistik A.Ş.' })
  // Back through the app, no reload.
  const nav = label => page.locator('c2-list.nav c2-list-item', { hasText: label }).first().click()
  await nav('Overview')
  await expect(page.getByText('No bookings yet for Yıldız Lojistik A.Ş.')).toHaveCount(0)
  await expect(page.locator('c2-app-shell').getByText(/BK-\d{6}/).first()).toBeVisible()
  await nav('Bookings')
  await expect(page.locator('c2-page-header').getByText(/^1 booking\b/)).toBeVisible()
  await expect(page.locator('c2-table.grid').getByText(/BK-\d{6}/).first()).toBeVisible()
  await nav('Messages')
  await page.locator('c2-master-detail c2-list-item').first().click()
  await page.waitForURL(`**/messages/${id}`)
  await expect(page.getByText('No messages yet').first()).toBeVisible()
  await composer(page).fill('First time at Waalhaven. Which gate for door bookings?')
  await page.keyboard.press('Enter')
  await expect(page.locator('c2-chat-message', { hasText: 'First time at Waalhaven.' })).toBeVisible()
  await expect(page.locator('c2-master-detail c2-list-item').first()).toContainText('First time at Waalhaven.')
})

test('S15 system pages: not found, forbidden, session ended, server unreachable, health', async ({ page, browser, request }, testInfo) => {
  test.setTimeout(150_000)
  await signIn(page, 'ingrid')
  for (const [path, text] of [['/no-such-screen', 'No screen at /no-such-screen'], ['/bookings/99999999', /No booking (with number )?99999999/]]) {
    for (const size of [{ width: 1280, height: 720 }, { width: 375, height: 740 }]) {
      await page.setViewportSize(size)
      const response = await page.goto(path)
      expect(response.status()).toBe(404)
      await expect(page.getByText(text).first()).toBeVisible()
      await expect(page.locator('c2-header')).toBeVisible()
      await expect(page.locator('c2-app-shell c2-link-button', { hasText: /bookings/i }).first()).toBeVisible()
      await expect(page.locator('c2-app-shell c2-link-button', { hasText: /overview/i }).first()).toBeVisible()
    }
  }
  expect((await page.request.get('/api/bookings/99999999')).status()).toBe(404)
  expect((await page.request.get('/api/no-such-thing')).status()).toBe(404)
  await page.setViewportSize(testInfo.project.use.viewport)
  // Forbidden.
  const zofia = await newPerson(browser, testInfo, 'zofia', '/planner')
  await expect(zofia.page.getByText('This part of Bayline is for site schedulers')).toBeVisible()
  await expect(zofia.page.locator('c2-app-shell c2-link-button', { hasText: /bookings/i }).first()).toBeVisible()
  expect((await zofia.page.request.get(`/api/planner?door=1&week=${siteDate()}`)).status()).toBe(403)
  // Session revoked while a message and a form are half done in two tabs.
  const conversation = (await get(zofia.page, '/conversations')).rows[0]
  await zofia.page.goto(`/messages/${conversation.id}`)
  await composer(zofia.page).fill('Driver asks whether gate 2 is open again on Thursday')
  const tab = await zofia.context.newPage()
  await tab.goto('/bookings/new')
  await choose(tab.locator('c2-select[name=loadType]'), 'Chilled')
  await tab.locator('c2-date-time-picker[name=start] input').first().fill(`${siteDate(3)}T09:00`)
  await tab.locator('c2-number-input[name=pallets] input').fill('27')
  await tab.locator('c2-textarea[name=description] textarea').fill('Half-filled: chilled quark, 27 pallets')
  await tab.locator('c2-text-field[name=plate] input').click()
  const elsewhere = await newPerson(browser, testInfo, 'zofia')
  expect((await elsewhere.page.request.post('/api/auth/revoke-other-sessions', { data: {}, headers: { Origin: 'http://127.0.0.1:4173' } })).status()).toBe(200)
  await composer(zofia.page).press('Enter')
  await zofia.page.waitForURL(/\/sign-in\?reason=ended/)
  await expect(zofia.page.getByText('Your session ended')).toBeVisible()
  await tab.locator('c2-button[type=submit]').click()
  await tab.waitForURL(/\/sign-in\?reason=ended/)
  await fillSignIn(zofia.page, 'zofia')
  await zofia.page.waitForURL(`**/messages/${conversation.id}`)
  await expect(composer(zofia.page)).toHaveValue('Driver asks whether gate 2 is open again on Thursday')
  await tab.reload()
  await tab.goto('/bookings/new')
  await expect(tab.locator('c2-number-input[name=pallets] input')).toHaveValue('27')
  await expect(tab.locator('c2-textarea[name=description] textarea')).toHaveValue('Half-filled: chilled quark, 27 pallets')
  await zofia.context.close(); await elsewhere.context.close()
  // Server unreachable: what is shown stays, the move returns, the message is kept unsent, retry works.
  const mine = await (await post(page, '/bookings', { carrierId: 2, direction: 'inbound', loadType: 'ambient', door: isPhone(testInfo) ? 7 : 8, startAt: new Date(`${siteDate(100)}T10:00:00+01:00`).toISOString(), durationMinutes: 60, pallets: 4 })).json()
  await page.goto(`/planner?door=${mine.door}&week=${siteDate(100)}`)
  const block = page.locator('c2-week-planner button.event', { hasText: mine.ref }).first()
  await expect(block).toBeVisible()
  await page.route('**/api/**', route => route.abort('connectionrefused'))
  await block.focus()
  await page.keyboard.press('Alt+ArrowUp')
  await expect(page.getByText('The site server cannot be reached').first()).toBeVisible()
  await expect(toast(page, `${mine.ref} is back at`)).toBeVisible()
  await expect(block).toHaveAttribute('aria-label', /10:00/)
  await page.unroute('**/api/**')
  expect((await get(page, `/bookings/${mine.id}`)).startAt).toBe(mine.startAt)
  await page.goto(`/messages/${mine.id}`)
  await expect(composer(page)).toBeVisible()
  await page.route('**/api/**', route => route.abort('connectionrefused'))
  await composer(page).fill('Gate 1 is the only gate today.')
  await page.keyboard.press('Enter')
  const unsent = page.locator('c2-chat-message', { hasText: 'Gate 1 is the only gate today.' })
  await expect(unsent).toContainText('Not sent. Your text is kept.')
  await expect(page.getByText('The site server cannot be reached').first()).toBeVisible()
  await page.unroute('**/api/**')
  await unsent.getByRole('button', { name: 'Retry' }).click()
  await expect(unsent).not.toContainText('Not sent')
  await expect.poll(async () => (await get(page, `/conversations/${mine.id}`)).messages.filter(m => m.body === 'Gate 1 is the only gate today.').length).toBe(1)
  // Health: database and mailbox reachable; a server whose database is unreachable answers 503.
  const health = await request.get('/health')
  expect(health.status()).toBe(200)
  expect(await health.json()).toMatchObject({ database: 'up', mailbox: 'up' })
  // The shared database stays up for the tests running beside this one: a second API process is pointed at a port
  // where no database listens, which is what the app sees when PostgreSQL is stopped.
  const port = isPhone(testInfo) ? 4188 : 4187
  const api = spawn(process.execPath, ['api/src/server.ts'], { cwd: fileURLToPath(new URL('..', import.meta.url)), env: { ...process.env, PORT: String(port), DATABASE_URL: 'postgres://bayline:bayline@127.0.0.1:54999/bayline', LOG_LEVEL: 'silent' }, stdio: 'ignore' })
  try {
    await expect.poll(async () => (await request.get(`http://127.0.0.1:${port}/health`).catch(() => null))?.status() ?? 0, { timeout: 20_000 }).toBe(503)
    expect(await (await request.get(`http://127.0.0.1:${port}/health`)).json()).toMatchObject({ database: 'down' })
  } finally { api.kill() }
})
