// E11 concurrent-edit: Kwame moves a block before Ingrid's planner updates; both confirm the same request.
import { test, expect } from '@playwright/test'
import { snap } from './helpers.js'
import { signIn, api, settle, weekStart, deepText, writeJson } from './support.js'
import { blockInfo, dragBlock } from './planner-kit.js'

const addDays = (iso, n) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) }
const siteIso = (date, hhmm) => new Date(`${date}T${hhmm}:00+01:00`).toISOString()

test('E11 two schedulers at once', async ({ page, browser }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'state-changing journey runs once')
  test.setTimeout(240000)
  const log = {}
  await signIn(page, 'ingrid')
  const week = weekStart(6)
  // round 3: also clear doors 7 and 8, which an earlier run of this spec leaves confirmed, so the spec can be re-run
  for (const door of [4, 7, 8]) for (const old of (await api(page, 'GET', `/planner?door=${door}&week=${week}`)).body.rows) await api(page, 'POST', `/bookings/${old.id}/cancel`, {})
  const thu = addDays(week, 3)
  const mk = (d, t) => api(page, 'POST', '/bookings', { carrierId: 1, direction: 'inbound', loadType: 'frozen', startAt: siteIso(d, t), durationMinutes: 60, pallets: 4, door: 4, description: 'E11', clientKey: `e11-${Date.now()}-${t}` })
  const a = (await mk(addDays(week, 1), '08:00')).body
  const bb = (await mk(addDays(week, 2), '10:00')).body
  await page.goto(`/planner?door=4&week=${week}`); await settle(page, 2000)
  // Kwame moves A to Thursday 10:00 through the API while Ingrid's stream is cut
  await page.route('**/api/stream', r => r.abort())
  const kctx = await browser.newContext()
  const kp = await kctx.newPage()
  await signIn(kp, 'kwame')
  log.kwameMove = (await api(kp, 'POST', `/bookings/${a.id}/move`, { startAt: siteIso(thu, '10:00'), endAt: siteIso(thu, '11:00') })).status
  // Ingrid drags B (Wed 10:00) one day right onto Thursday 10:00
  await dragBlock(page, bb.id, { dayDelta: 1 })
  await page.waitForTimeout(2000)
  log.ingridToast = await page.locator('c2-toast-region').evaluate(el => { const out = []; const v = r => { for (const n of r.querySelectorAll('*')) if (n.shadowRoot) v(n.shadowRoot); out.push(r.textContent) }; v(el.shadowRoot ?? el); v(el); return out.join(' ').replace(/\s+/g, ' ') })
  log.bAfter = (await blockInfo(page, bb.id))?.label
  log.aShownAt = (await blockInfo(page, a.id))?.label
  await snap(page, testInfo, 'E11', 'move-conflict')
  expect(log.kwameMove).toBe(200)
  expect(log.ingridToast).toContain(a.ref)
  expect(log.bAfter).toMatch(/Wednesday/)
  expect((await api(page, 'GET', `/bookings/${bb.id}`)).body.startAt).toBe(siteIso(addDays(week, 2), '10:00'))
  await page.unrouteAll({ behavior: 'ignoreErrors' })
  // both confirm the same request on different doors
  const zctx = await browser.newContext()
  const zp = await zctx.newPage()
  await signIn(zp, 'zofia')
  const req = (await api(zp, 'POST', '/bookings', { direction: 'inbound', loadType: 'ambient', startAt: siteIso(addDays(week, 4), '09:00'), durationMinutes: 60, pallets: 4, description: 'E11 double confirm', clientKey: `e11r-${Date.now()}` })).body
  await zctx.close()
  await page.goto(`/bookings/${req.id}`); await settle(page)
  await page.getByRole('button', { name: 'Confirm on a door' }).click()
  await page.waitForTimeout(1200)
  const dlg = page.locator('c2-modal').first()
  await dlg.locator('c2-select').click()
  await dlg.locator('c2-select c2-list-item[value="8"]').click()
  log.kwameConfirm = (await api(kp, 'POST', `/bookings/${req.id}/confirm`, { door: 7, startAt: req.startAt, endAt: req.endAt })).status
  await dlg.getByRole('button', { name: 'Confirm booking' }).click()
  await page.waitForTimeout(2000)
  log.ingridConfirmNotice = (await deepText(page)).match(/Kwame Mensah[^.]*door \d+[^.]*\.?/)?.[0] ?? null
  log.finalDoor = (await api(page, 'GET', `/bookings/${req.id}`)).body.door
  await snap(page, testInfo, 'E11', 'confirm-conflict')
  await kctx.close()
  await writeJson('E11.json', log)
  expect(log.kwameConfirm).toBe(200)
  expect(log.finalDoor).toBe(7)
  expect(log.ingridConfirmNotice).toBeTruthy()
})
