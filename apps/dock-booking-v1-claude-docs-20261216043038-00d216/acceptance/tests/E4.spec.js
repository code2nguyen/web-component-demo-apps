// E4 edit-while-refresh: a half-written message while scrolled up in the long conversation; three messages arrive live.
import { test, expect } from '@playwright/test'
import { snap } from './helpers.js'
import { signIn, api, settle, writeJson } from './support.js'

const scroller = page => page.locator('c2-chat-message-list').evaluate(el => { const s = el.shadowRoot?.querySelector('[part~=scroller], .scroller, [class*=scroll]') ?? el; return s.scrollTop })

test('E4 draft and scroll kept while messages arrive', async ({ page, browser }, testInfo) => {
  test.setTimeout(180000)
  await signIn(page, 'zofia')
  const long = (await api(page, 'GET', '/conversations?limit=100')).body.rows.sort((a, b) => b.messageCount - a.messageCount)[0]
  await page.goto(`/messages/${long.id}`); await settle(page, 2000)
  await page.locator('c2-chat-message-list').evaluate(el => { const s = el.shadowRoot?.querySelector('[part~=scroller], .scroller, [class*=scroll]') ?? el; s.scrollTop = 300 })
  await page.waitForTimeout(800)
  const ta = page.locator('c2-chat-input textarea')
  await ta.click()
  await page.keyboard.type('Driver is stuck at the A15, new ETA is')
  await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft')
  const before = { scroll: await scroller(page), caret: await ta.evaluate(t => t.selectionStart) }
  const ictx = await browser.newContext()
  const ip = await ictx.newPage()
  await signIn(ip, 'ingrid')
  for (let i = 1; i <= 3; i++) { await api(ip, 'POST', `/conversations/${long.id}/messages`, { body: `E4 live message ${i} ${Date.now()}`, clientId: `e4-${i}-${Date.now()}` }); await page.waitForTimeout(700) }
  await ictx.close()
  await page.waitForTimeout(2500)
  const after = {
    scroll: await scroller(page), caret: await ta.evaluate(t => t.selectionStart), value: await ta.inputValue(),
    focused: await page.evaluate(() => { let el = document.activeElement; while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement; return el?.localName }),
    jump: await page.locator('c2-chat-message-list').getByRole('button', { name: /new messages/i }).textContent().catch(() => null)
  }
  const log = { before, after }
  await snap(page, testInfo, 'E4', 'draft-kept')
  await writeJson(`E4-${testInfo.project.name}.json`, log)
  expect(after.value).toBe('Driver is stuck at the A15, new ETA is')
  expect(after.caret).toBe(before.caret)
  expect(after.focused).toBe('textarea')
  expect(Math.abs(after.scroll - before.scroll)).toBeLessThan(40)
  expect(after.jump).toBeTruthy()
})
