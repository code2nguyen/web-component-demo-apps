// S14: first run for Mehmet, whose company has nothing yet: every empty screen explains itself and offers the first step.
import { test, expect } from '@playwright/test'
import { snap } from './helpers.js'
import { signIn, api, siteDate, settle, deepText, writeJson } from './support.js'

test('S14 first run with no data', async ({ page }, testInfo) => {
  test.setTimeout(240000)
  const log = { empty: {} }
  await signIn(page, 'mehmet')
  const existing = (await api(page, 'GET', '/bookings?pageSize=5')).body
  const fresh = existing.total === 0
  log.freshCompany = fresh
  if (fresh) {
    for (const path of ['/overview', '/bookings', '/messages', '/detention', '/notifications']) {
      await page.goto(path); await settle(page, 1800)
      const text = (await deepText(page)).replace(/\s+/g, ' ')
      log.empty[path] = {
        panel: await page.locator('c2-status-panel, c2-empty-state').first().evaluate(el => `${el.getAttribute('heading') ?? ''} | ${el.getAttribute('description') ?? ''}`).catch(() => null),
        offersRequest: /Request a booking/i.test(text),
        text: text.replace(/^.*?Account Settings Account|^.*?Sign out/, '').slice(0, 1500)
      }
      await snap(page, testInfo, 'S14', `empty${path.replace('/', '-')}`)
    }
    await writeJson(`S14-${testInfo.project.name}.json`, log)
    expect(log.empty['/detention'].text).toMatch(/nothing outstanding|no (open|outstanding)/i)
    expect(log.empty['/notifications'].text).toMatch(/nothing new|no notifications|all caught up/i)
    for (const p of ['/overview', '/bookings', '/messages']) expect(log.empty[p].offersRequest, `${p} offers the first step`).toBe(true)
  }
  if (testInfo.project.name !== 'desktop' || !fresh) { await writeJson(`S14-${testInfo.project.name}.json`, log); return }

  // request a booking from the overview's first action
  await page.goto('/overview'); await settle(page)
  await page.getByRole('button', { name: /Request a booking/ }).first().click()
  await page.waitForURL(/\/bookings\/new/)
  await settle(page)
  log.carrierFixed = (await deepText(page)).includes('Yıldız Lojistik A.Ş.')
  await page.getByRole('radio', { name: /Outbound/ }).click()
  await page.locator('c2-select[name=loadType]').click()
  await page.locator('c2-select[name=loadType] c2-list-item[value=ambient]').click()
  await page.getByLabel('Requested start').fill(`${siteDate(1)}T07:00`)
  const duration = page.getByRole('textbox', { name: 'Duration' })
  await duration.fill('45m'); await duration.press('Tab')
  await page.getByRole('spinbutton', { name: 'Pallets' }).fill('18')
  await page.getByRole('textbox', { name: /Load description|Description/ }).first().fill('Empty roll cages back to Gebze depot')
  await page.getByRole('button', { name: /request|create/i }).filter({ hasNotText: /cancel/i }).last().click()
  await page.waitForURL(/\/bookings\/\d+$/, { timeout: 15000 })
  const id = Number(page.url().match(/(\d+)$/)[1])
  // back to overview, bookings, messages without reloading (in-app navigation)
  const nav = async label => { await page.locator('c2-list.nav c2-list-item').filter({ hasText: label }).first().click(); await settle(page, 1500) }
  await nav('Overview')
  log.overviewWaiting = (await page.locator('a.list-row').count())
  log.overviewText = (await deepText(page)).replace(/\s+/g, ' ').slice(0, 500)
  await nav('Bookings')
  log.bookingsCount = (await deepText(page)).match(/\b1 booking\b/)?.[0] ?? null
  log.bookingsRows = await page.locator('c2-table.grid').evaluate(el => el.rows?.length ?? null).catch(() => null)
  await nav('Messages')
  log.messagesHasConversation = (await deepText(page)).includes((await api(page, 'GET', `/bookings/${id}`)).body.ref)
  await snap(page, testInfo, 'S14', 'after-request')
  expect(log.carrierFixed).toBe(true)
  expect(log.overviewWaiting).toBe(1)
  expect(log.bookingsCount).toBeTruthy()
  expect(log.messagesHasConversation).toBe(true)
  await page.goto(`/messages/${id}`); await settle(page)
  const first = 'First time at Waalhaven. Which gate for door bookings?'
  await page.locator('c2-chat-input textarea').fill(first)
  await page.locator('c2-chat-input textarea').press('Enter')
  await page.waitForTimeout(2000)
  await page.goto('/messages'); await settle(page)
  log.listShowsLast = (await deepText(page)).includes(first)
  await snap(page, testInfo, 'S14', 'first-message')
  expect(log.listShowsLast).toBe(true)
  await writeJson(`S14-${testInfo.project.name}.json`, log)
})
