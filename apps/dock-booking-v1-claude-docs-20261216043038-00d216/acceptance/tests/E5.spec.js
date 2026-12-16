// E5 rapid-repeat: double-click save, Enter twice on confirm, double-tap arrived: one write and one email each.
import { test, expect } from '@playwright/test'
import { snap, mailbox, clearMailbox } from './helpers.js'
import { countRequests } from './chaos.js'
import { signIn, api, siteDate, settle, writeJson } from './support.js'

test('E5 repeated clicks write once', async ({ page, browser }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'state-changing; the double tap at 375px is run inside')
  test.setTimeout(240000)
  const log = {}
  await clearMailbox()
  await signIn(page, 'zofia')
  await page.goto('/bookings/new'); await settle(page)
  const desc = `E5 double save ${Date.now()}`
  const po = `E5${Date.now()}`
  await page.getByRole('radio', { name: /Inbound/ }).click()
  await page.locator('c2-select[name=loadType]').click()
  await page.locator('c2-select[name=loadType] c2-list-item[value=ambient]').click()
  await page.getByLabel('Requested start').fill(`${siteDate(2)}T10:00`)
  const duration = page.getByRole('textbox', { name: 'Duration' })
  await duration.fill('1h'); await duration.press('Tab')
  await page.getByRole('spinbutton', { name: 'Pallets' }).fill('10')
  await page.getByRole('textbox', { name: /Load description|Description/ }).first().fill(desc)
  await page.getByRole('textbox', { name: 'Purchase order' }).fill(po)
  const posts = countRequests(page, /\/api\/bookings$/, 'POST')
  await page.getByRole('button', { name: /request|create/i }).filter({ hasNotText: /cancel/i }).last().dblclick()
  await page.waitForURL(/\/bookings\/\d+$/, { timeout: 15000 })
  await page.waitForTimeout(1500)
  const created = (await api(page, 'GET', `/bookings?q=${po}&pageSize=10`)).body
  log.create = { posts: posts.count, rows: created.total }
  await new Promise(r => setTimeout(r, 1500))
  const ref = created.rows[0].ref
  log.requestMails = (await mailbox()).filter(m => (m.Subject ?? '').includes(ref)).length
  expect(created.total).toBe(1)
  expect(log.requestMails).toBe(2)
  // Ingrid: Enter twice on confirm
  const ictx = await browser.newContext({ baseURL: testInfo.project.use.baseURL })
  const ip = await ictx.newPage()
  await signIn(ip, 'ingrid')
  const id = created.rows[0].id
  await ip.goto(`/bookings/${id}`); await settle(ip)
  await ip.getByRole('button', { name: 'Confirm on a door' }).click()
  await ip.waitForTimeout(1500)
  const confirms = countRequests(ip, /\/confirm$/, 'POST')
  const dlg = ip.locator('c2-modal').first()
  await dlg.locator('c2-select').click()
  await dlg.locator('c2-select c2-list-item').nth(0).click()
  await ip.waitForTimeout(300)
  const btn = dlg.getByRole('button', { name: 'Confirm booking' })
  await btn.focus()
  await ip.keyboard.press('Enter'); await ip.keyboard.press('Enter')
  await ip.waitForTimeout(2500)
  const hist = (await api(ip, 'GET', `/bookings/${id}/history`)).body
  log.confirm = { posts: confirms.count, historyConfirms: hist.filter(h => /confirm/i.test(h.summary)).length, status: (await api(ip, 'GET', `/bookings/${id}`)).body.status }
  await snap(ip, testInfo, 'E5', 'after-double-enter')
  await new Promise(r => setTimeout(r, 1500))
  log.confirmMails = (await mailbox()).filter(m => (m.Subject ?? '').includes(ref) && /confirm/i.test(m.Subject)).length
  expect(log.confirm.historyConfirms).toBe(1)
  expect(log.confirmMails).toBe(1)
  await ictx.close()
  await writeJson('E5.json', log)
})
