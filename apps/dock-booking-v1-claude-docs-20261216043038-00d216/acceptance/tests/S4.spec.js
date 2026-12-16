// S4 (R4): booking conversations between a carrier and the site, live on both sides, the 2,400-message history,
// a failed send with retry, a lost live connection, event lines, reload and the phone layout.
import { test, expect } from '@playwright/test'
import { snap } from './helpers.js'
import { failResponses, watchErrors } from './chaos.js'
import { signIn, api, settle, deepText, writeJson } from './support.js'

const list = page => page.locator('c2-chat-message-list')
const scrollTopOf = page => list(page).evaluate(el => { const s = el.shadowRoot?.querySelector('[part~=scroller], .scroller, [class*=scroll]') ?? el; return { top: s.scrollTop, height: s.scrollHeight, client: s.clientHeight } })
const navUnread = page => page.locator('c2-list.nav c2-list-item').filter({ hasText: 'Messages' }).locator('c2-badge').getAttribute('count').catch(() => null)

test('S4 conversation between Zofia and Ingrid', async ({ page, browser }, testInfo) => {
  test.setTimeout(300000)
  const phone = testInfo.project.name !== 'desktop'
  const log = {}
  const zErrors = watchErrors(page)
  await signIn(page, 'zofia')
  const ictx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  const ip = await ictx.newPage()
  await signIn(ip, 'ingrid')
  // Zofia: messages list, then one confirmed booking's conversation
  await page.goto('/messages')
  await settle(page)
  const convs = (await api(page, 'GET', '/conversations?limit=60')).body.rows
  log.listOrderedByActivity = convs.every((c, i) => i === 0 || Date.parse(convs[i - 1].activityAt) >= Date.parse(c.activityAt))
  await snap(page, testInfo, 'S4', 'zofia-list')
  const own = (await api(page, 'GET', '/bookings?status=confirmed&pageSize=20')).body.rows.find(r => r.ref)
  await ip.goto('/overview')
  await settle(ip)
  const ingridUnreadBefore = (await api(ip, 'GET', '/unread')).body.messages
  await page.goto(`/messages/${own.id}`)
  await settle(page)
  const stamp = Date.now()
  const line1 = `Driver Marek ${stamp}`, line2 = 'plate WGM 5121K, ETA 14:10'
  const input = page.locator('c2-chat-input textarea')
  await input.click()
  await page.keyboard.type(line1)
  await page.keyboard.press('Shift+Enter')
  await page.keyboard.type(line2)
  await page.keyboard.press('Enter')
  await page.waitForTimeout(400)
  log.appearedAtOnce = (await deepText(page)).includes(line1)
  await page.waitForTimeout(1500)
  const saved = (await api(page, 'GET', `/conversations/${own.id}`)).body.messages.find(m => m.body.startsWith(line1))
  log.savedBody = saved?.body
  expect(saved?.body).toBe(`${line1}\n${line2}`)
  log.lineBreakShown = await page.locator('c2-chat-message').filter({ hasText: line1 }).last().evaluate(el => el.innerText.includes('\n') || getComputedStyle(el.querySelector('.pre') ?? el).whiteSpace.includes('pre'))
  await snap(page, testInfo, 'S4', 'zofia-sent')
  // Ingrid: unread rises without reload, clears on open
  await ip.waitForTimeout(2500)
  const ingridUnreadAfter = await ip.locator('c2-list.nav c2-list-item').filter({ hasText: 'Messages' }).textContent()
  log.ingridUnread = { before: ingridUnreadBefore, navText: ingridUnreadAfter.replace(/\s+/g, ' ').trim(), api: (await api(ip, 'GET', '/unread')).body.messages }
  await snap(ip, testInfo, 'S4', 'ingrid-unread-live')
  await ip.goto('/messages')
  await settle(ip)
  await ip.goto(`/messages/${own.id}`)
  await settle(ip)
  log.ingridUnreadAfterOpen = (await api(ip, 'GET', '/unread')).body.messages
  const convRow = (await api(ip, 'GET', '/conversations?limit=60')).body.rows.find(r => r.id === own.id)
  log.ingridRowUnreadAfterOpen = convRow?.unread
  expect(log.ingridRowUnreadAfterOpen).toBe(0)
  // Ingrid replies; Zofia reads it live
  const reply = `Door 2 is yours at 14:30 ${stamp}`
  await ip.locator('c2-chat-input textarea').click()
  await ip.keyboard.type(reply)
  await ip.keyboard.press('Enter')
  await page.waitForTimeout(3000)
  log.zofiaSawReplyLive = (await deepText(page)).includes(reply)
  expect(log.zofiaSawReplyLive).toBe(true)

  // the 2,400-message conversation: scroll up through older pages, stay while a new message arrives
  const long = (await api(page, 'GET', '/conversations?limit=100')).body.rows.sort((a, b) => b.messageCount - a.messageCount)[0]
  log.long = { ref: long.ref, messageCount: long.messageCount }
  await page.goto(`/messages/${long.id}`)
  await settle(page, 2000)
  const countStart = await page.locator('c2-chat-message, .event-line').count()
  for (let i = 0; i < 5; i++) {
    await list(page).evaluate(el => { const s = el.shadowRoot?.querySelector('[part~=scroller], .scroller, [class*=scroll]') ?? el; s.scrollTop = 0 })
    await page.waitForTimeout(1300)
  }
  const countAfter = await page.locator('c2-chat-message, .event-line').count()
  log.olderPaged = { countStart, countAfter }
  expect(countAfter).toBeGreaterThan(countStart + 100)
  await list(page).evaluate(el => { const s = el.shadowRoot?.querySelector('[part~=scroller], .scroller, [class*=scroll]') ?? el; s.scrollTop = 600 })
  await page.waitForTimeout(500)
  const anchorBefore = await scrollTopOf(page)
  const incoming = `New from the gate ${stamp}`
  await api(ip, 'POST', `/conversations/${long.id}/messages`, { body: incoming, clientId: `s4-${stamp}` })
  await page.waitForTimeout(2500)
  const anchorAfter = await scrollTopOf(page)
  log.keepPlace = { before: anchorBefore, after: anchorAfter }
  const jump = page.locator('c2-chat-message-list').getByRole('button', { name: /new messages/i })
  log.jumpVisible = await jump.isVisible().catch(() => false)
  await snap(page, testInfo, 'S4', 'scrolled-up-new-message')
  expect(Math.abs(anchorAfter.top - anchorBefore.top)).toBeLessThan(40)
  expect(log.jumpVisible).toBe(true)
  await jump.click()
  await page.waitForTimeout(1000)

  // a send that fails once, then retry
  await page.goto(`/messages/${own.id}`)
  await settle(page)
  await failResponses(page, `**/api/conversations/${own.id}/messages`, { status: 500, times: 1, method: 'POST' })
  const failing = `Retry me ${stamp}`
  await page.locator('c2-chat-input textarea').click()
  await page.keyboard.type(failing)
  await page.keyboard.press('Enter')
  await page.waitForTimeout(1500)
  log.failedMarked = (await page.locator('c2-chat-message[data-state=failed]').count()) > 0
  await snap(page, testInfo, 'S4', 'send-failed')
  await page.locator('c2-chat-message[data-state=failed]').getByRole('button', { name: 'Retry' }).click()
  await page.waitForTimeout(2000)
  const copies = (await api(page, 'GET', `/conversations/${own.id}`)).body.messages.filter(m => m.body === failing).length
  log.retryCopies = copies
  expect(log.failedMarked).toBe(true)
  expect(copies).toBe(1)

  // lose the live connection for ten seconds
  await page.context().setOffline(true)
  await page.waitForTimeout(4000)
  log.lostNotice = (await deepText(page)).match(/Live connection lost[^.]*\./)?.[0] ?? null
  await snap(page, testInfo, 'S4', 'live-lost')
  const meanwhile = `Sent while you were offline ${stamp}`
  await api(ip, 'POST', `/conversations/${own.id}/messages`, { body: meanwhile, clientId: `s4m-${stamp}` })
  await page.waitForTimeout(6000)
  await page.context().setOffline(false)
  await page.waitForTimeout(8000)
  log.recovered = { noticeGone: !(await deepText(page)).includes('Live connection lost'), meanwhileShown: (await deepText(page)).includes(meanwhile) }
  expect(log.lostNotice).toBeTruthy()
  expect(log.recovered.noticeGone).toBe(true)
  expect(log.recovered.meanwhileShown).toBe(true)

  // Ingrid moves the booking by 30 minutes: an event line appears in the stream
  const b = (await api(ip, 'GET', `/bookings/${own.id}`)).body
  let movedOk = false
  for (const d of [1, -1, 2, -2, 3]) {
    const r = await api(ip, 'POST', `/bookings/${own.id}/move`, { startAt: new Date(Date.parse(b.startAt) + d * 1800000).toISOString(), endAt: new Date(Date.parse(b.endAt) + d * 1800000).toISOString() })
    if (r.status === 200) { movedOk = true; break }
  }
  await page.waitForTimeout(3000)
  log.eventLines = await page.locator('.event-line').allTextContents()
  log.moveEventShown = log.eventLines.some(t => /moved/i.test(t))
  expect(movedOk).toBe(true)
  expect(log.moveEventShown).toBe(true)

  // reload both, open the conversation URL directly
  await page.reload(); await ip.reload()
  await settle(page); await settle(ip)
  const order = (await api(page, 'GET', `/conversations/${own.id}`)).body.messages.map(m => m.id)
  log.inOrder = order.every((id, i) => i === 0 || order[i - 1] < id)
  log.afterReloadHas = [line1, reply, failing, meanwhile].map(t => t && 0).length
  const text = await deepText(page)
  log.afterReloadAllPresent = [line1, reply, failing, meanwhile].every(t => text.includes(t))
  expect(log.afterReloadAllPresent).toBe(true)
  if (phone) {
    log.phoneDetailOnly = await page.locator('c2-master-detail').evaluate(el => el.open)
    log.backLabel = (await deepText(page)).includes('All conversations')
    const box = await page.locator('c2-chat-input').boundingBox()
    log.composerBox = box
    await snap(page, testInfo, 'S4', 'phone-conversation')
  }
  log.consoleErrors = zErrors.errors
  await ictx.close()
  await writeJson(`S4-${testInfo.project.name}.json`, log)
})
