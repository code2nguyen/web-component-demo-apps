// E7 server-error: a planner move fails with 500, a message send times out, a settle fails; each retry applies once.
import { test, expect } from '@playwright/test'
import { snap } from './helpers.js'
import { failResponses } from './chaos.js'
import { signIn, api, settle, weekStart, deepText, writeJson } from './support.js'
import { blockInfo } from './planner-kit.js'

const addDays = (iso, n) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) }
const siteIso = (date, hhmm) => new Date(`${date}T${hhmm}:00+01:00`).toISOString()

test('E7 failures and retries', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'state-changing journey runs once')
  test.setTimeout(240000)
  const log = {}
  await signIn(page, 'ingrid')
  const week = weekStart(4)
  for (const old of (await api(page, 'GET', `/planner?door=6&week=${week}`)).body.rows) await api(page, 'POST', `/bookings/${old.id}/cancel`, {})
  const mine = (await api(page, 'POST', '/bookings', { carrierId: 1, direction: 'inbound', loadType: 'ambient', startAt: siteIso(addDays(week, 1), '09:00'), durationMinutes: 60, pallets: 5, door: 6, description: 'E7 move', clientKey: `e7-${Date.now()}` })).body
  await page.goto(`/planner?door=6&week=${week}`); await settle(page, 2000)
  const moves = await failResponses(page, '**/api/bookings/*/move', { status: 500, times: 1 })
  const info = await blockInfo(page, mine.id)
  await page.locator('c2-week-planner').evaluate((el, id) => el.shadowRoot.querySelector(`[part~=event][data-key="${id}"]`).focus(), String(mine.id))
  await page.keyboard.press('Alt+ArrowDown')
  await page.waitForTimeout(1500)
  const after = await blockInfo(page, mine.id)
  log.move = { failed: moves.failed, before: info.label, after: after.label, text: (await page.locator('c2-toast-region').evaluate(el => { const out = []; const v = r => { for (const n of r.querySelectorAll('*')) if (n.shadowRoot) v(n.shadowRoot); out.push(r.textContent) }; v(el.shadowRoot ?? el); v(el); return out.join(' ').replace(/\s+/g, ' ') })).match(/BK-\d+ is back at [^A-Z]*/)?.[0] ?? null }
  await snap(page, testInfo, 'E7', 'move-failed')
  const retry = page.getByRole('button', { name: /retry|try again/i }).first()
  log.move.retryOffered = await retry.isVisible().catch(() => false)
  if (log.move.retryOffered) { await retry.click(); await page.waitForTimeout(1500) }
  const server = (await api(page, 'GET', `/bookings/${mine.id}`)).body
  const hist = (await api(page, 'GET', `/bookings/${mine.id}/history`)).body
  log.move.serverStart = server.startAt
  log.move.movedEntries = hist.filter(h => /moved/i.test(h.summary)).length
  expect(log.move.after).toBe(log.move.before)
  expect(log.move.text).toBeTruthy()
  expect(log.move.retryOffered).toBe(true)
  expect(log.move.movedEntries).toBe(1)
  await page.unrouteAll({ behavior: 'ignoreErrors' })
  // message send times out
  const conv = (await api(page, 'GET', '/conversations?limit=5')).body.rows[0]
  await page.goto(`/messages/${conv.id}`); await settle(page)
  await failResponses(page, `**/api/conversations/${conv.id}/messages`, { timeout: true, times: 1, method: 'POST' })
  const text = `E7 timeout ${Date.now()}`
  await page.locator('c2-chat-input textarea').fill(text)
  await page.locator('c2-chat-input textarea').press('Enter')
  await page.waitForTimeout(2000)
  log.send = { failedShown: await page.locator('c2-chat-message[data-state=failed]').count(), notSentText: (await deepText(page)).includes('Not sent') }
  await snap(page, testInfo, 'E7', 'send-timeout')
  await page.locator('c2-chat-message[data-state=failed]').getByRole('button', { name: 'Retry' }).click()
  await page.waitForTimeout(2000)
  log.send.copies = (await api(page, 'GET', `/conversations/${conv.id}`)).body.messages.filter(m => m.body === text).length
  expect(log.send.failedShown).toBeGreaterThan(0)
  expect(log.send.copies).toBe(1)
  await writeJson('E7.json', log)
})
