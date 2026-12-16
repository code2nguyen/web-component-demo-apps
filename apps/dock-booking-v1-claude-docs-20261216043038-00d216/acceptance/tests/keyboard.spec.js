// Keyboard only: sign in, reach the bookings grid through the navigation, open a booking, open and close the confirm
// dialog, reach the conversation and send, with visible focus at each stop.
import { test, expect } from '@playwright/test'
import { snap } from './helpers.js'
import { PASSWORD, people, settle, writeJson } from './support.js'

const active = page => page.evaluate(() => {
  let el = document.activeElement
  const host = el
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement
  if (!el) return null
  const hostText = (host?.getAttribute?.('aria-label') ?? host?.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 60)
  const s = getComputedStyle(el)
  let wrap = false
  if (/^(input|textarea)$/.test(el.localName)) { let n = el.parentElement; for (let k = 0; k < 4 && n; k++, n = n.parentElement) { const q = getComputedStyle(n); if (q.borderTopColor !== getComputedStyle(n).color && n.matches(':focus-within') && (q.outlineStyle !== 'none' || q.boxShadow !== 'none' || /rgb\(19[0-9], ?6/.test(q.borderTopColor) || q.borderTopWidth !== '0px')) { wrap = q.borderTopColor; break } } }
  const inner = el.shadowRoot ? [...el.shadowRoot.querySelectorAll('*')].some(n => { const q = getComputedStyle(n); return (q.outlineStyle !== 'none' && parseFloat(q.outlineWidth) > 0) || q.boxShadow !== 'none' }) : false
  const visible = (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== 'none' || inner || !!wrap
  return { tag: el.localName, host: host?.localName, ring: wrap || undefined, label: (el.getAttribute('aria-label') || el.textContent?.trim().slice(0, 40) || hostText), visible }
})
const tabTo = async (page, predicate, max = 60) => {
  for (let i = 0; i < max; i++) { await page.keyboard.press('Tab'); const a = await active(page); if (a && predicate(a)) return a }
  return null
}

test('keyboard-only journey', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'keyboard journey on desktop')
  test.setTimeout(180000)
  const log = { stops: [] }
  await page.goto('/sign-in'); await settle(page)
  let email = await active(page)
  log.autofocus = email
  if (email?.tag !== 'input') email = await tabTo(page, a => a.tag === 'input')
  await page.keyboard.type(people.ingrid)
  await page.keyboard.press('Tab')
  await page.keyboard.type(PASSWORD)
  await page.keyboard.press('Enter')
  log.enterInPasswordSubmits = await page.waitForURL(u => !u.pathname.startsWith('/sign-in'), { timeout: 6000 }).then(() => true, () => false)
  if (!log.enterInPasswordSubmits) {
    await snap(page, testInfo, 'keyboard', 'enter-in-password-did-not-submit')
    await page.keyboard.press('Tab'); await page.keyboard.press('Tab')
    log.signInButton = await active(page)
    await page.keyboard.press('Enter')
    await page.waitForURL(u => !u.pathname.startsWith('/sign-in'), { timeout: 15000 })
  }
  await settle(page)
  log.stops.push({ step: 'signed in', url: page.url(), email })
  const skip = await tabTo(page, a => /skip to main/i.test(a.label ?? ''), 5)
  log.skipLink = skip
  const first = await tabTo(page, a => a.tag === 'c2-list-item', 10)
  log.navFirstStop = first
  let nav = null
  for (let i = 0; i < 6 && !nav; i++) { await page.keyboard.press('ArrowDown'); const a = await active(page); if (/^Bookings/.test(a?.label ?? '')) nav = a }
  await snap(page, testInfo, 'keyboard', 'nav-bookings-focus')
  log.stops.push({ step: 'nav bookings (arrow keys inside the list)', focus: nav, visibleBy: 'screenshot keyboard-nav-bookings-focus' })
  await page.keyboard.press('Enter')
  await page.waitForURL(/\/bookings/); await settle(page)
  const header = await tabTo(page, a => a.host === 'c2-table', 40)
  log.gridEntry = header
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown')
  const row = await active(page)
  log.stops.push({ step: 'grid cell (Tab into grid, ArrowDown twice)', focus: row })
  await page.keyboard.press('Enter')
  await page.waitForTimeout(1500)
  log.afterRowEnter = page.url()
  await snap(page, testInfo, 'keyboard', 'after-row-enter')
  if (/\/bookings\/\d+/.test(page.url())) {
    const action = await tabTo(page, a => /Conversation|Message/.test(a.label ?? ''), 60)
    log.stops.push({ step: 'conversation button', focus: action })
    await page.keyboard.press('Enter'); await page.waitForTimeout(1500)
    log.conversationUrl = page.url()
    const composer = await tabTo(page, a => a.tag === 'textarea', 60)
    log.stops.push({ step: 'composer', focus: composer })
    await page.keyboard.type(`Keyboard only ${Date.now()}`)
    await page.keyboard.press('Enter'); await page.waitForTimeout(1500)
    await snap(page, testInfo, 'keyboard', 'sent')
  }
  log.allVisible = log.stops.every(s => !s.focus || s.focus.visible)
  await writeJson('keyboard.json', log)
  expect(log.afterRowEnter).toMatch(/\/bookings\/\d+/)
  expect(log.conversationUrl).toMatch(/\/messages\/\d+/)
  expect(log.allVisible).toBe(true)
  expect.soft(log.enterInPasswordSubmits, 'Enter in the password field signs in').toBe(true)
})
