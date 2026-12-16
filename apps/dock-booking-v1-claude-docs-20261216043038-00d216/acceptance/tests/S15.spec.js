// S15 (R9, R10, R11): not-found, forbidden, session ended with restored input, server unreachable, health.
import { test, expect, request as pwRequest } from '@playwright/test'
import { snap } from './helpers.js'
import { failResponses, watchErrors } from './chaos.js'
import { B, signIn, signInUi, api, settle, deepText, writeJson, weekStart } from './support.js'

test('S15 system pages', async ({ page, browser }, testInfo) => {
  test.setTimeout(240000)
  const log = {}
  await signIn(page, 'ingrid')
  // unknown URL
  const r1 = await page.goto('/no-such-screen')
  await settle(page)
  log.unknownText = (await deepText(page)).match(/No screen at[^.]*/)?.[0] ?? null
  log.unknownHasLinks = await page.locator('c2-status-panel c2-link-button').count()
  log.unknownInFrame = await page.locator('c2-app-shell').count()
  await snap(page, testInfo, 'S15', 'not-found-url')
  expect(log.unknownText).toBeTruthy()
  expect(log.unknownHasLinks).toBeGreaterThanOrEqual(2)
  // missing booking
  await page.goto('/bookings/999999')
  await settle(page)
  log.missingText = (await deepText(page)).match(/No booking[^.]*/)?.[0] ?? null
  await snap(page, testInfo, 'S15', 'not-found-booking')
  expect(log.missingText).toBeTruthy()
  log.apiMissing = (await api(page, 'GET', '/bookings/999999')).status
  const direct = await page.request.get(`${B}/no-such-screen`)
  log.serverUnknownPathStatus = direct.status()
  const directBooking = await page.request.get(`${B}/bookings/999999`)
  log.serverMissingBookingPageStatus = directBooking.status()
  expect(log.apiMissing).toBe(404)

  // forbidden planner for Zofia
  const zctx = await browser.newContext()
  const zp = await zctx.newPage()
  await signIn(zp, 'zofia')
  await zp.goto('/planner')
  await settle(zp)
  log.forbiddenText = (await deepText(zp)).match(/for site schedulers/)?.[0] ?? null
  log.forbiddenLink = await zp.locator('c2-status-panel c2-link-button').count()
  await snap(zp, testInfo, 'S15', 'forbidden-planner')
  expect(log.forbiddenText).toBeTruthy()
  log.forbiddenApi = (await api(zp, 'GET', `/planner?door=4&week=${weekStart(0)}`)).status
  expect(log.forbiddenApi).toBe(403)

  // session revoked while typing a message and filling a form
  const own = (await api(zp, 'GET', '/conversations')).body.rows[0]
  await zp.goto(`/messages/${own.id}`)
  await settle(zp)
  const draft = 'Driver is 20 minutes out, can we keep door 2? ' + Date.now()
  await zp.locator('c2-chat-input textarea').click()
  await zp.keyboard.type(draft)
  const formTab = await zctx.newPage()
  await formTab.goto('/bookings/new')
  await settle(formTab)
  await formTab.locator('c2-text-field[name=plate]').click()
  await formTab.keyboard.type('WGM 5121K')
  await formTab.locator('c2-text-field[name=po]').click()
  await formTab.keyboard.type('4500781264')
  await formTab.waitForTimeout(500)
  // revoke every session of Zofia from a second context
  const other = await browser.newContext()
  const op = await other.newPage()
  await signIn(op, 'zofia')
  const sessions = await op.request.get(`${B}/api/auth/list-sessions`)
  const list = await sessions.json()
  const mine = await op.request.get(`${B}/api/me`)
  const myId = (await mine.json()).sessionId
  for (const s of list.filter(s => s.id !== myId)) await op.request.post(`${B}/api/auth/revoke-session`, { headers: { Origin: B }, data: { token: s.token } })
  await zp.keyboard.press('Enter')
  await zp.waitForTimeout(2500)
  log.afterSendUrl = zp.url()
  log.afterSendText = (await deepText(zp)).match(/session ended[^.]*/i)?.[0] ?? null
  await snap(zp, testInfo, 'S15', 'session-ended-send')
  expect(log.afterSendUrl).toMatch(/sign-in/)
  await formTab.getByRole('button', { name: /send request/i }).first().click()
  await formTab.waitForTimeout(2500)
  log.afterSaveUrl = formTab.url()
  await snap(formTab, testInfo, 'S15', 'session-ended-save')
  // sign in again from the page shown
  await signInUi(zp, 'zofia')
  await zp.waitForTimeout(3000)
  log.afterResignUrl = zp.url()
  log.messageRestored = await zp.locator('c2-chat-input textarea').inputValue().catch(() => null)
  await snap(zp, testInfo, 'S15', 'after-sign-in-message')
  expect(log.afterResignUrl).toContain(`/messages/${own.id}`)
  expect(log.messageRestored).toBe(draft)
  await formTab.reload()
  await settle(formTab)
  log.formTabUrl = formTab.url()
  if (/sign-in/.test(formTab.url())) { await signInUi(formTab, 'zofia'); await formTab.waitForTimeout(3000) }
  log.formRestoredPlate = await formTab.locator('c2-text-field[name=plate] input').inputValue().catch(() => null)
  log.formRestoredPo = await formTab.locator('c2-text-field[name=po] input').inputValue().catch(() => null)
  await snap(formTab, testInfo, 'S15', 'after-sign-in-form')
  expect(log.formRestoredPlate).toBe('WGM 5121K')
  await zctx.close(); await other.close()

  // server unreachable while Ingrid works on the planner and in a conversation
  const errors = watchErrors(page)
  const conv = (await api(page, 'GET', '/conversations')).body.rows[0]
  await page.goto(`/messages/${conv.id}`)
  await settle(page)
  const before = await page.locator('c2-chat-message').count()
  const text = 'Gate 2 please, the yard is full at gate 1. ' + Date.now()
  await page.locator('c2-chat-input textarea').click()
  await page.keyboard.type(text)
  await page.route('**/api/**', route => route.abort('connectionrefused'))
  await page.keyboard.press('Enter')
  await page.waitForTimeout(2000)
  log.unreachableNotice = (await deepText(page)).match(/site server cannot be reached[^.]*/i)?.[0] ?? null
  log.keptMessages = await page.locator('c2-chat-message').count()
  log.failedMarked = (await deepText(page)).includes('Not sent')
  await snap(page, testInfo, 'S15', 'unreachable-conversation')
  await page.unroute('**/api/**')
  await page.getByRole('button', { name: /^retry$/i }).first().click()
  await page.waitForTimeout(2500)
  log.afterRetryNotSent = (await deepText(page)).includes('Not sent')
  const serverMsgs = (await api(page, 'GET', `/conversations/${conv.id}`)).body.messages.filter(m => m.body === text).length
  log.serverCopies = serverMsgs
  expect(log.unreachableNotice).toBeTruthy()
  expect(log.keptMessages).toBeGreaterThanOrEqual(before)
  expect(log.failedMarked).toBe(true)
  expect(log.serverCopies).toBe(1)

  // health
  const anon = await pwRequest.newContext({ baseURL: B })
  const h = await anon.get('/health')
  log.health = { status: h.status(), body: await h.json() }
  expect(h.status()).toBe(200)
  expect(log.health.body.database).toBe('up')
  await anon.dispose()
  await writeJson(`S15-${testInfo.project.name}.json`, log)
})
