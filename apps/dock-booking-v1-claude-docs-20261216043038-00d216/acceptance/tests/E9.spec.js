// E9 empty-and-boundary: nothing found, exactly one, the last page, boundary values, back-to-back and midnight,
// an empty planner week, and settling the only charge in a cell.
import { test, expect } from '@playwright/test'
import { snap } from './helpers.js'
import { auditOverflow } from './chaos.js'
import { signIn, api, settle, weekStart, deepText, writeJson } from './support.js'

const addDays = (iso, n) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) }
const siteIso = (date, hhmm) => new Date(`${date}T${hhmm}:00+01:00`).toISOString()
const rowsOf = page => page.locator('c2-table.grid').evaluate(el => (el.rows ?? []).map(r => ({ ...r })))

test('E9 empty and boundary values', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'state-changing; 375px views are checked in screens and E10')
  test.setTimeout(300000)
  const log = {}
  await signIn(page, 'ingrid')
  await page.goto('/bookings?q=nothing-matches-this-xyz'); await settle(page)
  log.empty = { text: (await deepText(page)).match(/No bookings match[^.]*\./)?.[0] ?? null, clearButton: await page.getByRole('button', { name: /clear/i }).count() }
  await snap(page, testInfo, 'E9', 'no-match')
  const one = (await api(page, 'GET', '/bookings?pageSize=5')).body.rows[0]
  await page.goto(`/bookings?q=${one.ref}`); await settle(page)
  log.single = { rows: (await rowsOf(page)).map(r => r.ref), footer: (await page.locator('.grid-footer span[aria-live], c2-table.grid [slot=footer] span[aria-live]').first().textContent()).trim() }
  const total = (await api(page, 'GET', '/bookings?pageSize=25')).body.total
  const last = Math.ceil(total / 25)
  await page.goto(`/bookings?page=${last}`); await settle(page)
  log.lastPage = { total, last, rows: (await rowsOf(page)).length, footer: (await page.locator('.grid-footer span[aria-live], c2-table.grid [slot=footer] span[aria-live]').first().textContent()).trim() }
  expect(log.empty.text).toBeTruthy()
  expect(log.single.rows).toEqual([one.ref])
  expect(log.lastPage.rows).toBe(total - (last - 1) * 25)

  // boundary values on door 10 in a quiet week
  const week = weekStart(5)
  for (const old of (await api(page, 'GET', `/planner?door=10&week=${week}`)).body.rows) await api(page, 'POST', `/bookings/${old.id}/cancel`, {})
  const mk = (start, minutes, pallets, extra = {}) => api(page, 'POST', '/bookings', { carrierId: 1, direction: 'inbound', loadType: 'ambient', startAt: start, durationMinutes: minutes, pallets, door: 10, description: `E9 ${minutes}m ${pallets}p`, clientKey: `e9-${Date.now()}-${Math.random()}`, ...extra })
  const notes = 'N'.repeat(2000)
  const r15 = await mk(siteIso(addDays(week, 0), '06:00'), 15, 0, { notes })
  const rBack = await mk(siteIso(addDays(week, 0), '06:15'), 60, 9999)
  const r12h = await mk(siteIso(addDays(week, 1), '06:00'), 720, 9999)
  const rMid = await mk(siteIso(addDays(week, 6), '23:00'), 120, 5)
  log.creates = { r15: [r15.status, r15.body?.message ?? r15.body?.error], back: rBack.status, r12h: r12h.status, midnight: [rMid.status, rMid.body?.endAt] }
  if (r15.status !== 201) { const r = await mk(siteIso(addDays(week, 0), '06:00'), 15, 0, { notes: 'N'.repeat(1000) }); log.creates.r15retry1000 = r.status }
  await page.goto(`/bookings/${rBack.body.id}`); await settle(page)
  log.pallets9999 = (await deepText(page)).match(/9,999/)?.[0] ?? null
  log.overflowDetail = (await auditOverflow(page)).length
  await page.goto(`/planner?door=10&week=${week}`); await settle(page, 2000)
  const labels = await page.locator('c2-week-planner').evaluate(el => [...el.shadowRoot.querySelectorAll('[part~=event]')].map(e => e.getAttribute('aria-label')))
  log.plannerLabels = labels
  await snap(page, testInfo, 'E9', 'boundaries-planner')
  await page.goto(`/planner?door=10&week=${addDays(week, 7)}`); await settle(page, 2000)
  log.nextWeekLabels = await page.locator('c2-week-planner').evaluate(el => [...el.shadowRoot.querySelectorAll('[part~=event]')].map(e => e.getAttribute('aria-label')))
  await snap(page, testInfo, 'E9', 'midnight-next-week')
  expect(rBack.status).toBe(201)
  expect(r12h.status).toBe(201)
  expect(rMid.status).toBe(201)
  expect(log.nextWeekLabels.some(l => /00:00–01:00/.test(l))).toBe(true)
  // empty week on door 12
  const emptyWeek = weekStart(8)
  for (const old of (await api(page, 'GET', `/planner?door=12&week=${emptyWeek}`)).body.rows) await api(page, 'POST', `/bookings/${old.id}/cancel`, {})
  await page.goto(`/planner?door=12&week=${emptyWeek}`); await settle(page, 2000)
  log.emptyWeek = (await deepText(page)).match(/(No bookings|Nothing booked|free all week)[^.]*\./i)?.[0] ?? null
  await snap(page, testInfo, 'E9', 'empty-week')
  // the detention cell with exactly one charge, settle it
  const data = (await api(page, 'GET', '/detention')).body
  const days = c => Math.round((Date.parse(data.asOf) - Date.parse(c.raisedAt.slice(0, 10))) / 86400000)
  const bucket = c => { const d = days(c); return d <= 0 ? 'current' : d <= 30 ? '1-30' : d <= 60 ? '31-60' : d <= 90 ? '61-90' : '90+' }
  const cells = {}
  for (const c of data.rows) (cells[`${c.carrierId}|${bucket(c)}`] ??= []).push(c)
  const [key, [only]] = Object.entries(cells).find(([, v]) => v.length === 1 && v[0].amount > 0)
  const [carrierId, b] = key.split('|')
  log.singleCell = { carrierId, bucket: b, ref: only.bookingRef, amount: only.amount }
  await page.goto(`/detention?carrier=${carrierId}&bucket=${b}`); await settle(page)
  await page.locator('c2-sheet c2-table').getByRole('checkbox').nth(1).click()
  await page.locator('c2-sheet c2-action-bar').getByRole('button', { name: 'Mark settled' }).click()
  await page.waitForTimeout(7500)
  log.afterSettle = { text: (await page.locator('c2-sheet').textContent().catch(() => '')).replace(/\s+/g, ' ').slice(0, 300), stillOutstanding: (await api(page, 'GET', '/detention')).body.rows.some(c => c.id === only.id) }
  await snap(page, testInfo, 'E9', 'only-charge-settled')
  await writeJson('E9.json', log)
  expect(log.afterSettle.stillOutstanding).toBe(false)
  expect(log.emptyWeek).toBeTruthy()
  expect(log.creates.r15[0]).toBe(201)
})
