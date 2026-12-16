// S12 (R12): request, confirmation and move emails through Mailpit, in-app inbox with live count, email preferences.
import { test, expect } from '@playwright/test'
import { snap, mailbox, clearMailbox, mailpit } from './helpers.js'
import { B, signIn, signInUi, api, siteDate, settle, deepText, writeJson, people, bellCount } from './support.js'

const message = async id => (await fetch(`${mailpit}/api/v1/message/${id}`)).json()
const to = m => (m.To ?? []).map(t => t.Address)

test('S12 notifications by email and inbox', async ({ page, browser }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'mail journey runs once; the inbox at 375px is covered by screens and S14')
  test.setTimeout(240000)
  const log = {}
  await clearMailbox()
  // Luuk requests a chilled inbound booking tomorrow 14:00, 26 pallets (markup in the description)
  const luukCtx = await browser.newContext()
  const lp = await luukCtx.newPage()
  await signIn(lp, 'luuk')
  const startAt = new Date(`${siteDate(1)}T14:00:00+01:00`).toISOString()
  const created = await api(lp, 'POST', '/bookings', { direction: 'inbound', loadType: 'chilled', startAt, durationMinutes: 60, pallets: 26, description: 'Chilled dairy <b>mixed</b> load & <script>alert(1)</script> "Jumbo"', clientKey: `s12-${Date.now()}` })
  expect(created.status).toBe(201)
  const b = created.body
  log.ref = b.ref
  await new Promise(r => setTimeout(r, 2500))
  let mails = await mailbox()
  const requestMails = mails.filter(m => (m.Subject ?? '').includes(b.ref))
  log.requestMailRecipients = requestMails.flatMap(to)
  log.requestSubjects = requestMails.map(m => m.Subject)
  expect(log.requestMailRecipients.sort()).toEqual([people.ingrid, people.kwame].sort())
  const reqBody = await message(requestMails[0].ID)
  log.requestText = reqBody.Text
  log.requestHtmlHasRawScript = /<script>alert\(1\)<\/script>/.test(reqBody.HTML ?? '')
  log.requestLink = (reqBody.Text.match(/https?:\/\/\S+\/bookings\/\d+/) ?? [])[0]
  expect(reqBody.Text).toContain('De Graaf Koeltransport B.V.')
  expect(log.requestLink).toBeTruthy()
  expect(log.requestHtmlHasRawScript).toBe(false)

  // Ingrid: bell and /notifications, open the entry
  await signIn(page, 'ingrid')
  await page.goto('/overview')
  await settle(page)
  const bellBefore = await bellCount(page)
  log.ingridBell = bellBefore
  await page.goto('/notifications')
  await settle(page)
  await snap(page, testInfo, 'S12', 'ingrid-inbox')
  const entry = page.locator('c2-notification-center').getByText(b.ref).first()
  await expect(entry).toBeVisible()
  await entry.click()
  await page.waitForTimeout(1500)
  log.entryOpened = page.url()
  expect(log.entryOpened).toContain(`/bookings/${b.id}`)
  const notes = (await api(page, 'GET', '/notifications')).body.rows.filter(n => n.bookingId === b.id)
  log.entryReadAfterOpen = notes.every(n => n.readAt)
  expect(log.entryReadAfterOpen).toBe(true)

  // Luuk has the app open; Ingrid confirms on a free door, then moves it by an hour
  await lp.goto('/overview')
  await settle(lp)
  const luukBellBefore = await bellCount(lp)
  const free = await api(page, 'GET', `/bookings/${b.id}/free-doors?startAt=${encodeURIComponent(b.startAt)}&endAt=${encodeURIComponent(new Date(Date.parse(b.endAt) + 7200000).toISOString())}`)
  const door = free.body.doors[0]
  const conf = await api(page, 'POST', `/bookings/${b.id}/confirm`, { door, startAt: b.startAt, endAt: b.endAt })
  expect(conf.status).toBe(200)
  const plus1 = t => new Date(Date.parse(t) + 3600000).toISOString()
  const moved = await api(page, 'POST', `/bookings/${b.id}/move`, { startAt: plus1(b.startAt), endAt: plus1(b.endAt) })
  expect(moved.status).toBe(200)
  await lp.waitForTimeout(3000)
  const luukBellAfter = await bellCount(lp)
  log.luukBell = [luukBellBefore, luukBellAfter]
  await snap(lp, testInfo, 'S12', 'luuk-bell-live')
  expect(luukBellAfter).toBeGreaterThan(luukBellBefore)
  mails = await mailbox()
  const luukMails = mails.filter(m => to(m).includes(people.luuk) && (m.Subject ?? '').includes(b.ref))
  log.luukSubjects = luukMails.map(m => m.Subject)
  expect(luukMails.length).toBe(2)
  for (const m of luukMails) {
    const full = await message(m.ID)
    expect(full.Text).toMatch(new RegExp(`Door ${door}|door ${door}`))
    expect(full.Text).toMatch(/\d{2}:\d{2}/)
  }
  const confirmText = (await message(luukMails.find(m => /confirm/i.test(m.Subject)).ID)).Text
  log.confirmText = confirmText
  // the link opens the booking after sign-in
  const link = (confirmText.match(/https?:\/\/\S+\/bookings\/\d+/) ?? [])[0]
  const anonCtx = await browser.newContext()
  const ap = await anonCtx.newPage()
  await ap.goto(link.replace(/^https?:\/\/[^/]+/, B))
  await settle(ap)
  expect(ap.url()).toMatch(/sign-in/)
  await signInUi(ap, 'luuk')
  await ap.waitForTimeout(2500)
  log.linkAfterSignIn = ap.url()
  expect(log.linkAfterSignIn).toContain(`/bookings/${b.id}`)
  await anonCtx.close()
  // Luuk opens /notifications and an entry
  await lp.goto('/notifications')
  await settle(lp)
  await snap(lp, testInfo, 'S12', 'luuk-inbox')
  await lp.locator('c2-notification-center').getByText(/moved/i).first().click()
  await lp.waitForTimeout(1500)
  log.luukEntryOpens = lp.url()

  // Luuk turns off the move email in settings and saves
  await lp.goto('/settings')
  await settle(lp)
  await lp.locator('c2-switch').filter({ hasText: 'Booking moved' }).click()
  await lp.waitForTimeout(500)
  await snap(lp, testInfo, 'S12', 'luuk-settings-unsaved')
  await lp.getByRole('button', { name: /save settings/i }).click()
  await lp.waitForTimeout(1500)
  const me = await api(lp, 'GET', '/me')
  log.luukEmailSettings = me.body.settings.emails
  expect(me.body.settings.emails.moved).toBe(false)
  const beforeCount = (await mailbox()).filter(m => to(m).includes(people.luuk)).length
  const notesBefore = (await api(lp, 'GET', '/notifications')).body.rows.length
  const plus2 = t => new Date(Date.parse(t) + 7200000).toISOString()
  expect((await api(page, 'POST', `/bookings/${b.id}/move`, { startAt: plus2(b.startAt), endAt: plus2(b.endAt) })).status).toBe(200)
  await page.waitForTimeout(2500)
  const afterCount = (await mailbox()).filter(m => to(m).includes(people.luuk)).length
  const notesAfter = (await api(lp, 'GET', '/notifications')).body.rows.length
  log.secondMove = { emailsBefore: beforeCount, emailsAfter: afterCount, inboxBefore: notesBefore, inboxAfter: notesAfter }
  expect(afterCount).toBe(beforeCount)
  expect(notesAfter).toBeGreaterThan(notesBefore)
  // Ingrid sends a message; Luuk's inbox gets an entry that opens the conversation
  expect((await api(page, 'POST', `/conversations/${b.id}/messages`, { body: 'Door confirmed, please bring the seal number.', clientId: `s12-${Date.now()}` })).status).toBeLessThan(300)
  await page.waitForTimeout(1500)
  const msgNote = (await api(lp, 'GET', '/notifications')).body.rows.find(n => n.bookingId === b.id && /messages/.test(n.href))
  log.messageNotification = msgNote
  expect(msgNote).toBeTruthy()
  // restore Luuk's preference
  await api(lp, 'PUT', '/settings', { ...me.body.settings, emails: { ...me.body.settings.emails, moved: true } })
  // nothing left the machine: every message went to Mailpit (SMTP 127.0.0.1)
  log.totalMails = (await mailbox()).length
  await luukCtx.close()
  await writeJson('S12.json', log)
})
