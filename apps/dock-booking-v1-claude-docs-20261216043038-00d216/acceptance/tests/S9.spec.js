// S9 (R9): navigation at each width, the current screen marked, collapse kept, unread counts, settings for format,
// clock and dark scheme previewed before saving, kept across reload and devices.
import { test, expect } from '@playwright/test'
import { snap } from './helpers.js'
import { signIn, api, settle, deepText, writeJson } from './support.js'

test('S9 navigation and settings', async ({ page, browser }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'walks 1280, 1024 and 375 widths itself')
  test.setTimeout(300000)
  const log = {}
  await signIn(page, 'ingrid')
  const original = (await api(page, 'GET', '/me')).body.settings ?? (await api(page, 'GET', '/me')).body.user?.settings
  log.original = original
  await page.goto('/bookings')
  await settle(page)
  // 1280: side nav, current marked
  log.desktop = await page.evaluate(() => {
    const items = [...document.querySelectorAll('c2-list.nav c2-list-item')]
    return { entries: items.map(i => i.textContent.replace(/\s+/g, ' ').trim()), current: items.filter(i => i.hasAttribute('current') || i.current).map(i => i.textContent.trim()) }
  })
  await snap(page, testInfo, 'S9', 'desktop-1280')
  expect(log.desktop.current.join()).toMatch(/Bookings/)
  // collapse and reload
  const toggle = page.locator('c2-app-shell').getByRole('button', { name: /navigation|menu/i }).first()
  await page.locator('c2-header').getByRole('button').first().click()
  await page.waitForTimeout(600)
  const collapsedWidth = await page.locator('c2-list.nav').first().evaluate(el => el.getBoundingClientRect().width)
  await page.reload(); await settle(page)
  const afterReloadWidth = await page.locator('c2-list.nav').first().evaluate(el => el.getBoundingClientRect().width)
  log.collapse = { collapsedWidth, afterReloadWidth }
  await snap(page, testInfo, 'S9', 'collapsed-after-reload')
  expect(Math.abs(collapsedWidth - afterReloadWidth)).toBeLessThan(4)
  await page.locator('c2-header').getByRole('button').first().click()
  await page.waitForTimeout(600)
  // 1024: rail
  await page.setViewportSize({ width: 1024, height: 768 })
  await page.waitForTimeout(800)
  await snap(page, testInfo, 'S9', 'tablet-1024')
  log.tabletNavWidth = await page.locator('c2-list.nav').first().evaluate(el => el.getBoundingClientRect().width)
  // 375: bottom bar
  await page.setViewportSize({ width: 375, height: 760 })
  await page.waitForTimeout(800)
  log.phone = { bottomItems: await page.locator('c2-bottom-nav c2-bottom-nav-item').allTextContents(), hScroll: await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth) }
  await snap(page, testInfo, 'S9', 'phone-375')
  expect(log.phone.bottomItems.length).toBeGreaterThan(2)
  expect(log.phone.hScroll).toBeLessThanOrEqual(1)
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.waitForTimeout(600)

  // unread counts on nav rise and fall
  const zctx = await browser.newContext()
  const zp = await zctx.newPage()
  await signIn(zp, 'zofia')
  const zb = (await api(zp, 'GET', '/bookings?status=confirmed&pageSize=5')).body.rows[0]
  const before = (await api(page, 'GET', '/unread')).body
  await api(zp, 'POST', `/conversations/${zb.id}/messages`, { body: `S9 nav count ${Date.now()}`, clientId: `s9-${Date.now()}` })
  await page.waitForTimeout(3000)
  const navMsg = async () => (await page.locator('c2-list.nav c2-list-item').filter({ hasText: 'Messages' }).locator('c2-badge').first().evaluate(el => el.count ?? el.getAttribute('count') ?? el.textContent).catch(() => null))
  log.navMessages = { apiBefore: before.messages, navAfterSend: await navMsg() }
  await page.goto(`/messages/${zb.id}`); await settle(page, 2000)
  log.navMessages.afterRead = await navMsg()
  log.navMessages.apiAfterRead = (await api(page, 'GET', '/unread')).body.messages
  await zctx.close()
  expect(Number(log.navMessages.navAfterSend)).toBe(before.messages + 1)
  expect(Number(log.navMessages.afterRead ?? 0)).toBe(before.messages)

  // settings: de-DE, 12-hour, dark previewed before save
  await page.goto('/settings'); await settle(page)
  await page.locator('c2-select[aria-label="Regional format"]').click()
  await page.locator('c2-select[aria-label="Regional format"] c2-list-item[value="de-DE"]').click()
  await page.getByRole('radio', { name: /12-hour/ }).click()
  // round 2: the scheme is one control (the theme select menu); fall back to the old radio when present
  if (await page.locator('c2-theme-select').count()) {
    await page.locator('c2-theme-select').getByRole('button', { name: /^(Theme|Color scheme)/ }).first().click() // round 3: the app aria-label was removed; the component names itself "Theme: …"
    await page.locator('c2-theme-select').getByRole('menuitemradio', { name: /Dark/ }).click()
  } else await page.getByRole('radio', { name: /^Dark/ }).click()
  log.schemeControls = { themeSelects: await page.locator('c2-theme-select').count(), radios: await page.getByRole('radio', { name: /^Dark/ }).count() }
  await page.waitForTimeout(800)
  log.preview = {
    hint: (await deepText(page)).match(/Example: [^·]*·[^E]*/)?.[0] ?? null,
    dark: await page.evaluate(() => document.documentElement.dataset.theme ?? document.documentElement.className ?? '') ,
    bg: await page.evaluate(() => getComputedStyle(document.body).backgroundColor),
    saveBar: await page.locator('c2-save-bar').evaluate(el => el.open)
  }
  await snap(page, testInfo, 'S9', 'settings-preview')
  expect(log.preview.hint).toContain('1.204.875,50')
  expect(log.preview.saveBar).toBe(true)
  // leave without saving: asked
  await page.locator('c2-list.nav c2-list-item').filter({ hasText: 'Bookings' }).click()
  await page.waitForTimeout(800)
  log.leaveAsked = (await deepText(page)).includes('Leave without saving?')
  await snap(page, testInfo, 'S9', 'leave-asked')
  await page.getByRole('button', { name: /stay|keep editing/i }).first().click().catch(() => page.keyboard.press('Escape'))
  await page.waitForTimeout(500)
  expect(log.leaveAsked).toBe(true)
  await page.locator('c2-save-bar').getByRole('button', { name: 'Save settings' }).click()
  await page.waitForTimeout(1500)
  // shown everywhere, survives reload, and another device
  await page.goto('/detention'); await settle(page, 2000)
  const dtext = await deepText(page)
  log.detentionDe = dtext.match(/\d{1,3}(\.\d{3})+,\d{2}\s*€/)?.[0] ?? null
  await page.goto('/planner?door=4&week=' + new Date().toISOString().slice(0, 10)); await settle(page, 2000)
  log.plannerClock = (await page.locator('c2-week-planner').evaluate(el => el.shadowRoot.textContent)).match(/\b\d{1,2}(:\d{2})?\s?(AM|PM|am|pm)\b/)?.[0] ?? null
  await snap(page, testInfo, 'S9', 'planner-12h-dark')
  await page.goto('/messages'); await settle(page)
  await snap(page, testInfo, 'S9', 'messages-dark')
  log.messagesClock = (await deepText(page)).match(/\b\d{1,2}:\d{2}\s?(AM|PM|am|pm)\b/)?.[0] ?? null
  await page.reload(); await settle(page)
  log.afterReloadBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
  const other = await browser.newContext()
  const op = await other.newPage()
  await signIn(op, 'ingrid')
  await op.goto('/detention'); await settle(op, 2000)
  log.otherDevice = { de: /\d{1,3}(\.\d{3})+,\d{2}\s*€/.test(await deepText(op)), bg: await op.evaluate(() => getComputedStyle(document.body).backgroundColor) }
  await snap(op, testInfo, 'S9', 'other-device')
  await other.close()
  expect(log.detentionDe).toBeTruthy()
  expect(log.plannerClock ?? log.messagesClock).toBeTruthy()
  expect(log.otherDevice.de).toBe(true)
  expect(log.otherDevice.bg).toBe(log.afterReloadBg)
  // restore
  log.restore = (await api(page, 'PUT', '/settings', original)).status
  await writeJson('S9.json', log)
})
