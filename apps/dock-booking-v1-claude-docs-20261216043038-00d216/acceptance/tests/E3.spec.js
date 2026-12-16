// E3 switch-during-load: hold door 4's planner and one conversation, switch away, release; nothing stale shows.
import { test, expect } from '@playwright/test'
import { snap } from './helpers.js'
import { holdResponses, watchErrors } from './chaos.js'
import { signIn, api, settle, weekStart, writeJson, deepText } from './support.js'

const blocks = page => page.locator('c2-week-planner').evaluate(el => [...el.shadowRoot.querySelectorAll('[part~=event]')].map(e => e.getAttribute('data-key')))

test('E3 switch views while data loads', async ({ page }, testInfo) => {
  test.setTimeout(120000)
  const errors = watchErrors(page)
  await signIn(page, 'ingrid')
  const week = weekStart(0)
  const d4 = (await api(page, 'GET', `/planner?door=4&week=${week}`)).body
  const d9 = (await api(page, 'GET', `/planner?door=9&week=${week}`)).body
  const ids = x => (x.bookings ?? x.rows ?? []).map(b => String(b.id))
  await page.goto(`/planner?door=9&week=${week}`); await settle(page, 2000)
  const clean9 = await blocks(page)
  await page.goto(`/planner?door=4&week=${week}`); await settle(page, 2000)
  const clean4 = await blocks(page)
  await page.goto(`/planner?door=1&week=${week}`); await settle(page)
  const hold = await holdResponses(page, /\/api\/planner\?door=4&/)
  await page.goto(`/planner?door=4&week=${week}`)
  await page.waitForTimeout(600)
  await page.goto(`/planner?door=9&week=${week}`)
  await page.waitForTimeout(1500)
  hold.release()
  await page.waitForTimeout(1500)
  const onDoor9 = await blocks(page)
  const log = { clean4: clean4.length, clean9: clean9.length, held: hold.held, door4: ids(d4).length, door9: ids(d9).length, shownOn9: onDoor9.length, leaked: onDoor9.filter(id => clean4.includes(id) && !clean9.includes(id)) }
  await snap(page, testInfo, 'E3', 'door9-after-release')
  await page.unrouteAll({ behavior: 'ignoreErrors' })
  // conversations
  const convs = (await api(page, 'GET', '/conversations?limit=10')).body.rows.filter(c => c.messageCount > 0)
  const [c1, c2] = convs
  await page.goto('/messages'); await settle(page)
  const holdC = await holdResponses(page, new RegExp(`/api/conversations/${c1.id}(\\?|$)`))
  await page.goto(`/messages/${c1.id}`)
  await page.waitForTimeout(600)
  await page.goto(`/messages/${c2.id}`)
  await page.waitForTimeout(1500)
  holdC.release()
  await page.waitForTimeout(1500)
  const header = await deepText(page)
  log.conv = { held: holdC.held, wanted: c2.ref, other: c1.ref, showsWanted: header.includes(c2.ref), showsOther: (await page.locator('c2-chat-message-list').evaluate((el, ref) => el.closest('[slot=detail], .detail, section')?.textContent.includes(ref) ?? false, c1.ref).catch(() => null)), messagesShown: await page.locator('c2-chat-message').count() }
  await page.unrouteAll({ behavior: 'ignoreErrors' })
  await page.goto(`/planner?door=4&week=${week}`); await settle(page, 2000)
  log.backOn4 = (await blocks(page)).length
  await page.goto(`/messages/${c1.id}`); await settle(page)
  log.backOnC1 = (await deepText(page)).includes(c1.ref)
  log.errors = errors.errors
  await writeJson(`E3-${testInfo.project.name}.json`, log)
  expect(log.leaked).toEqual([])
  expect(log.shownOn9).toBe(log.clean9)
  expect(log.conv.showsWanted).toBe(true)
  expect(log.conv.showsOther).toBe(false)
  expect(log.backOn4).toBe(log.clean4)
  expect(log.backOnC1).toBe(true)
  errors.expectNone()
})
