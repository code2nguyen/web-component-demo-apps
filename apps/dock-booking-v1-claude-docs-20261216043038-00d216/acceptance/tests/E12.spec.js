// E12 session-expired: a long message, the session revoked elsewhere, send leads to sign-in and back with the text.
import { test, expect } from '@playwright/test'
import { snap } from './helpers.js'
import { B, signIn, signInUi, api, settle, deepText, writeJson } from './support.js'

test('E12 session ends while writing', async ({ page, browser }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'session journey runs once')
  test.setTimeout(180000)
  const log = {}
  const me = await signIn(page, 'zofia')
  const conv = (await api(page, 'GET', '/conversations?limit=5')).body.rows[0]
  await page.goto(`/messages/${conv.id}`); await settle(page)
  const long = `E12 ${Date.now()} ` + 'Driver Marek reports the reefer unit alarmed twice on the A15 near Gorinchem; temperature held at minus eighteen, logger attached on arrival. '.repeat(3)
  await page.locator('c2-chat-input textarea').fill(long.trim())
  const other = await browser.newContext()
  const op = await other.newPage()
  await signIn(op, 'zofia')
  const sessions = await op.request.get(`${B}/api/auth/list-sessions`, { headers: { Origin: B } })
  const list = await sessions.json()
  const mine = (await api(page, 'GET', '/me')).body.sessionId
  const token = list.find(s => s.id === mine)?.token
  log.revoke = (await op.request.post(`${B}/api/auth/revoke-session`, { headers: { Origin: B }, data: { token } })).status()
  await other.close()
  await page.locator('c2-chat-input textarea').press('Enter')
  await page.waitForURL(/\/sign-in/, { timeout: 15000 })
  log.signInUrl = page.url()
  await page.waitForTimeout(800)
  log.explains = /session (has )?ended|signed out/i.test(await deepText(page))
  await snap(page, testInfo, 'E12', 'sign-in')
  await signInUi(page, 'zofia')
  await page.waitForURL(new RegExp(`/messages/${conv.id}`), { timeout: 15000 })
  await settle(page)
  log.restored = await page.locator('c2-chat-input textarea').inputValue()
  await page.locator('c2-chat-input textarea').press('Enter')
  await page.waitForTimeout(2000)
  log.copies = (await api(page, 'GET', `/conversations/${conv.id}`)).body.messages.filter(m => m.body === long.trim()).length
  await snap(page, testInfo, 'E12', 'sent-after-sign-in')
  await writeJson('E12.json', log)
  expect(log.revoke).toBe(200)
  expect(log.signInUrl).toMatch(/reason=ended/)
  expect(log.explains).toBe(true)
  expect(log.restored).toBe(long.trim())
  expect(log.copies).toBe(1)
})
