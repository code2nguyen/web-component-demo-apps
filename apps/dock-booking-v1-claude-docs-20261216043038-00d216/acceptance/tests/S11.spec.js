// S11 (R11): carrier scope, forbidden scheduler screens and actions, server rules for overlap and temperature doors.
import { test, expect } from '@playwright/test'
import { snap } from './helpers.js'
import { signIn, api, siteDate, settle, deepText, writeJson, weekStart } from './support.js'

test('S11 roles are enforced by the server and the UI', async ({ page, browser }, testInfo) => {
  test.setTimeout(180000)
  const log = {}
  await signIn(page, 'zofia')
  const mine = await api(page, 'GET', '/bookings?pageSize=100')
  log.zofiaTotal = mine.body.total
  log.zofiaCarriers = [...new Set(mine.body.rows.map(r => r.carrierName))]
  expect(log.zofiaCarriers).toEqual(['Kowalczyk Chłodnie Sp. z o.o.'])
  const convs = await api(page, 'GET', '/conversations')
  log.zofiaConvCarriers = [...new Set(convs.body.rows.map(r => r.carrierName))]
  expect(log.zofiaConvCarriers.every(n => n === 'Kowalczyk Chłodnie Sp. z o.o.')).toBe(true)
  const det = await api(page, 'GET', '/detention')
  log.zofiaChargeCarriers = [...new Set(det.body.rows.map(r => r.carrier))]
  expect(log.zofiaChargeCarriers.length).toBeLessThanOrEqual(1)
  const notes = await api(page, 'GET', '/notifications')
  log.notificationsStatus = notes.status

  // another company's booking as a scheduler would see it
  const ctxI = await browser.newContext()
  const pi = await ctxI.newPage()
  await signIn(pi, 'ingrid')
  const deGraaf = (await api(pi, 'GET', `/bookings?q=${encodeURIComponent('De Graaf Koeltransport B.V.')}&pageSize=10`)).body.rows.find(r => r.carrierName === 'De Graaf Koeltransport B.V.')
  log.otherBooking = deGraaf?.ref
  const other = await api(page, 'GET', `/bookings/${deGraaf.id}`)
  const otherConv = await api(page, 'GET', `/conversations/${deGraaf.id}`)
  log.otherBookingApi = other.status
  log.otherConvApi = otherConv.status
  expect([403, 404]).toContain(other.status)
  expect([403, 404]).toContain(otherConv.status)
  expect(JSON.stringify(other.body)).not.toContain(deGraaf.ref)
  await page.goto(`/bookings/${deGraaf.id}`)
  await settle(page)
  const t1 = await deepText(page)
  log.otherBookingUiForbidden = /another carrier|not for this account/i.test(t1)
  log.otherBookingUiLeaks = t1.includes(deGraaf.ref)
  await snap(page, testInfo, 'S11', 'other-company-booking')
  expect(log.otherBookingUiForbidden).toBe(true)
  expect(log.otherBookingUiLeaks).toBe(false)
  await page.goto(`/messages/${deGraaf.id}`)
  await settle(page)
  log.otherConvUiLeaks = (await deepText(page)).includes(deGraaf.ref)
  await snap(page, testInfo, 'S11', 'other-company-conversation')

  // scheduler screens by URL and their APIs
  for (const [name, url, apiPath] of [['planner', '/planner', `/planner?door=4&week=${weekStart(0)}`], ['turnaround', '/turnaround', `/turnaround?from=${siteDate(-30)}&to=${siteDate(0)}`], ['day', `/day/${siteDate(0)}`, `/day/${siteDate(0)}`]]) {
    await page.goto(url)
    await settle(page)
    const text = await deepText(page)
    log[`${name}Ui`] = /for site schedulers/i.test(text)
    await snap(page, testInfo, 'S11', `forbidden-${name}`)
    log[`${name}Api`] = (await api(page, 'GET', apiPath)).status
    expect(log[`${name}Ui`]).toBe(true)
    expect(log[`${name}Api`]).toBe(403)
  }
  // navigation has no scheduler entries
  const nav = await page.locator('c2-list.nav c2-list-item, c2-bottom-nav-item').allTextContents()
  log.zofiaNav = nav.map(s => s.trim())
  expect(log.zofiaNav.join(' ')).not.toMatch(/Planner|Day sheet|Turnaround/)

  // scheduler actions on her own booking
  const ownConfirmed = mine.body.rows.find(r => r.status === 'confirmed') ?? (await api(page, 'GET', '/bookings?status=confirmed&pageSize=5')).body.rows[0]
  const ownRequested = (await api(page, 'GET', '/bookings?status=requested&pageSize=5')).body.rows[0]
  log.actions = {}
  for (const action of ['confirm', 'move', 'arrive']) {
    const r = await api(page, 'POST', `/bookings/${ownRequested.id}/${action}`, { door: 2, startAt: ownRequested.startAt, endAt: ownRequested.endAt })
    log.actions[action] = r.status
    expect(r.status).toBe(403)
  }
  const ownCharge = det.body.rows[0]
  if (ownCharge) {
    log.actions.settle = (await api(page, 'POST', '/detention/settle', { ids: [ownCharge.id] })).status
    expect(log.actions.settle).toBe(403)
  }
  const afterReq = await api(page, 'GET', `/bookings/${ownRequested.id}`)
  expect(afterReq.body.status).toBe('requested')

  // edit her request, refuse edit of confirmed, cancel confirmed
  const edit = await api(page, 'PUT', `/bookings/${ownRequested.id}`, { direction: afterReq.body.direction, loadType: afterReq.body.loadType, startAt: afterReq.body.startAt, durationMinutes: Math.round((Date.parse(afterReq.body.endAt) - Date.parse(afterReq.body.startAt)) / 60000), pallets: afterReq.body.pallets + 1, version: afterReq.body.version, description: afterReq.body.description })
  log.editRequest = edit.status
  expect(edit.status).toBe(200)
  const confirmed = await api(page, 'GET', `/bookings/${ownConfirmed.id}`)
  const editConfirmed = await api(page, 'PUT', `/bookings/${ownConfirmed.id}`, { direction: confirmed.body.direction, loadType: confirmed.body.loadType, startAt: confirmed.body.startAt, durationMinutes: 60, pallets: 1, version: confirmed.body.version, description: 'x' })
  log.editConfirmed = editConfirmed.status
  expect([403, 409, 422]).toContain(editConfirmed.status)
  await page.goto(`/bookings/${ownConfirmed.id}/edit`)
  await settle(page)
  log.editConfirmedUi = (await deepText(page)).match(/can no longer be changed[^.]*/)?.[0] ?? null
  await snap(page, testInfo, 'S11', 'edit-confirmed-refused')
  const cancel = await api(page, 'POST', `/bookings/${ownConfirmed.id}/cancel`, {})
  log.cancelConfirmed = cancel.status
  expect(cancel.status).toBe(200)

  // scheduler: overlap 409 naming the booking, chilled on door 7 422
  const week = (await api(pi, 'GET', `/planner?door=4&week=${weekStart(1)}`)).body.rows.filter(r => ['confirmed'].includes(r.status))
  const [a, b2] = week
  if (a && b2) {
    const r = await api(pi, 'POST', `/bookings/${b2.id}/move`, { startAt: a.startAt, endAt: a.endAt })
    log.overlap = { status: r.status, body: r.body }
    expect(r.status).toBe(409)
    expect(JSON.stringify(r.body)).toContain(a.ref)
    expect((await api(pi, 'GET', `/bookings/${b2.id}`)).body.startAt).toBe(b2.startAt)
  }
  const chilled = (await api(pi, 'GET', '/bookings?status=requested&loadType=chilled&pageSize=5')).body.rows[0]
  const toSeven = await api(pi, 'POST', `/bookings/${chilled.id}/confirm`, { door: 7, startAt: chilled.startAt, endAt: chilled.endAt })
  log.chilledDoor7 = { status: toSeven.status, body: toSeven.body }
  expect(toSeven.status).toBe(422)
  expect((await api(pi, 'GET', `/bookings/${chilled.id}`)).body.status).toBe('requested')
  // scheduler sees all carriers
  const all = await api(pi, 'GET', '/bookings?pageSize=100')
  log.ingridCarriersOnFirstPage = new Set(all.body.rows.map(r => r.carrierName)).size
  expect(log.ingridCarriersOnFirstPage).toBeGreaterThan(5)
  await ctxI.close()
  await writeJson(`S11-${testInfo.project.name}.json`, log)
})
