// S1 (R1): the booking form, its validation, carrier type-ahead, container mask, attributes, edit and unsaved guard.
import { test, expect } from '@playwright/test'
import { snap } from './helpers.js'
import { signIn, api, siteDate, settle, deepText, writeJson } from './support.js'

test('S1 create and edit a booking through the rich form', async ({ page }, testInfo) => {
  test.setTimeout(240000)
  const log = {}
  await signIn(page, 'ingrid')
  await page.goto('/bookings/new')
  await settle(page)
  // empty submit
  await page.getByRole('button', { name: /create request|create and confirm/i }).first().click()
  await page.waitForTimeout(800)
  const summary = page.locator('c2-banner[variant=error]').first()
  await expect(summary).toBeVisible()
  log.summaryText = (await summary.textContent()).replace(/\s+/g, ' ').trim()
  await snap(page, testInfo, 'S1', 'empty-submit-summary')
  await summary.locator('c2-link-button').filter({ hasText: 'Pallets' }).click()
  await page.waitForTimeout(400)
  log.focusAfterSummaryLink = await page.evaluate(() => { let el = document.activeElement; while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement; return el?.getAttribute('aria-label') ?? el?.localName })
  expect(log.focusAfterSummaryLink).toMatch(/Pallets/)

  // carrier type-ahead without accents
  const carrier = page.getByRole('combobox', { name: 'Carrier' })
  await carrier.click()
  await page.keyboard.type('kowalczyk chlodnie', { delay: 30 })
  const option = page.locator('c2-list-item[id*=autocomplete-listbox]').filter({ hasText: 'Kowalczyk Chłodnie Sp. z o.o.' }).first()
  await expect(option).toBeVisible({ timeout: 8000 })
  await snap(page, testInfo, 'S1', 'carrier-typeahead')
  await option.click()
  await page.getByRole('radio', { name: /Inbound/ }).click()
  await page.locator('c2-select[name=loadType]').click()
  await page.locator('c2-select[name=loadType] c2-list-item[value=frozen]').click()
  const start = page.getByLabel('Requested start')
  await start.fill(`${siteDate(1)}T09:30`)
  const duration = page.getByRole('textbox', { name: 'Duration' })
  await duration.fill('1h 30m')
  await duration.press('Tab')
  const pallets = page.getByRole('spinbutton', { name: 'Pallets' })
  await pallets.fill('33')

  // container number mask
  const container = page.getByRole('textbox', { name: 'Container number' })
  await container.click()
  await page.keyboard.type('msku 123')
  await container.press('Tab')
  await page.waitForTimeout(500)
  log.containerPartialValue = await container.inputValue()
  log.containerError = (await deepText(page)).match(/"[^"]*" is incomplete[^.]*\./)?.[0] ?? null
  await snap(page, testInfo, 'S1', 'container-incomplete')
  expect(log.containerPartialValue).toMatch(/^MSKU 123/)
  expect(log.containerError).toBeTruthy()
  await container.click()
  await container.press('End')
  await page.keyboard.type('4567')
  await container.press('Tab')
  log.containerFull = await container.inputValue()
  expect(log.containerFull).toBe('MSKU 123456 7')
  await page.getByRole('textbox', { name: 'Trailer plate' }).fill('WGM 5121K')
  await page.getByRole('textbox', { name: 'Purchase order' }).fill('4500781264')

  // attributes with a duplicate name
  const kv = page.locator('c2-key-value-editor')
  await kv.getByRole('textbox', { name: 'Name 1' }).fill('Seal number')
  await kv.getByRole('textbox', { name: 'Value 1' }).fill('PL-0098831')
  await kv.getByRole('button', { name: /add attribute/i }).click()
  await kv.getByRole('textbox', { name: 'Name 2' }).fill('Set temperature')
  await kv.getByRole('textbox', { name: 'Value 2' }).fill('-18 °C')
  await kv.getByRole('button', { name: /add attribute/i }).click()
  await kv.getByRole('textbox', { name: 'Name 3' }).fill('Seal number')
  await kv.getByRole('textbox', { name: 'Value 3' }).fill('PL-0000001')
  await page.keyboard.press('Tab')
  await page.waitForTimeout(500)
  log.duplicateMessage = (await deepText(page)).match(/(already used|used twice)[^.]*\./)?.[0] ?? null
  await snap(page, testInfo, 'S1', 'duplicate-attribute')
  expect(log.duplicateMessage).toBeTruthy()

  // out of range duration and pallets
  const ranges = {}
  for (const [value, key] of [['5m', 'd5'], ['13h', 'd13']]) {
    await duration.fill(value)
    await duration.press('Tab')
    await page.getByRole('button', { name: /create request|create and confirm/i }).first().click()
    await page.waitForTimeout(500)
    ranges[key] = (await deepText(page)).match(/[^.]*15 minutes to 12 hours[^.]*\./)?.[0]?.trim() ?? null
  }
  await duration.fill('1h 30m'); await duration.press('Tab')
  await pallets.fill('10000')
  await page.getByRole('button', { name: /create request|create and confirm/i }).first().click()
  await page.waitForTimeout(500)
  ranges.p10000 = (await deepText(page)).match(/[^.]*0 to 9,999[^.]*\./)?.[0]?.trim() ?? null
  await snap(page, testInfo, 'S1', 'out-of-range')
  log.ranges = ranges
  expect(ranges.d5).toBeTruthy(); expect(ranges.d13).toBeTruthy(); expect(ranges.p10000).toBeTruthy()

  // fix and save
  await pallets.fill('33')
  log.kvButtonsBeforeFix = await kv.getByRole('button').evaluateAll(els => els.map(e => e.getAttribute('aria-label') || e.textContent.trim()))
  log.kvInputsBeforeFix = await kv.getByRole('textbox').evaluateAll(els => els.map(e => `${e.getAttribute('aria-label')}=${e.value}`))
  console.log('KV', JSON.stringify([log.kvButtonsBeforeFix, log.kvInputsBeforeFix]))
  const removeLast = kv.getByRole('button', { name: /^Remove / }).nth(2)
  await removeLast.evaluate(el => el.scrollIntoView({ block: 'center' }))
  await removeLast.focus()
  await page.keyboard.press('Enter')
  await page.waitForTimeout(300)
  await writeJson(`S1-${testInfo.project.name}.json`, log)
  await page.getByRole('button', { name: /create request|create and confirm/i }).first().click()
  await page.waitForURL(/\/bookings\/\d+$/, { timeout: 15000 })
  await settle(page)
  const id = Number(page.url().match(/\/bookings\/(\d+)$/)[1])
  const saved = (await api(page, 'GET', `/bookings/${id}`)).body
  log.saved = { ref: saved.ref, carrier: saved.carrierName, loadType: saved.loadType, direction: saved.direction, pallets: saved.pallets, containerNo: saved.containerNo, plate: saved.plate, po: saved.po, minutes: (Date.parse(saved.endAt) - Date.parse(saved.startAt)) / 60000, attributes: saved.attributes }
  await snap(page, testInfo, 'S1', 'saved-booking')
  expect(saved.carrierName).toBe('Kowalczyk Chłodnie Sp. z o.o.')
  expect(log.saved.minutes).toBe(90)
  expect(saved.containerNo).toBe('MSKU 123456 7')
  expect(saved.attributes.length).toBe(2)

  // edit: unsaved change and leave guard
  if (testInfo.project.name === 'desktop') await page.getByRole('button', { name: /^edit$/i }).first().click()
  else { await page.getByRole('button', { name: 'More actions' }).click(); await page.locator('c2-menu-item[value=edit]').click() }
  await page.waitForURL(new RegExp(`/bookings/${id}/edit`))
  await settle(page)
  log.editPalletsPrefilled = await page.getByRole('spinbutton', { name: 'Pallets' }).inputValue()
  await page.getByRole('spinbutton', { name: 'Pallets' }).fill('30')
  await page.waitForTimeout(500)
  log.saveBarOpen = await page.locator('c2-save-bar').evaluate(el => el.open ?? el.hasAttribute('open'))
  await snap(page, testInfo, 'S1', 'edit-unsaved')
  await page.getByRole('link', { name: /^Overview/ }).filter({ visible: true }).first().click()
  await page.waitForTimeout(800)
  log.leaveAsked = (await deepText(page)).includes('Leave without saving?')
  await snap(page, testInfo, 'S1', 'leave-guard')
  expect(log.leaveAsked).toBe(true)
  await page.getByRole('button', { name: 'Stay here' }).click()
  await page.waitForTimeout(400)
  await page.getByRole('button', { name: /^save booking$/i }).first().click()
  await page.waitForURL(new RegExp(`/bookings/${id}$`), { timeout: 15000 })
  await page.reload()
  await settle(page)
  const after = (await api(page, 'GET', `/bookings/${id}`)).body
  log.afterReload = { pallets: after.pallets, attributes: after.attributes.length }
  await snap(page, testInfo, 'S1', 'after-reload')
  expect(after.pallets).toBe(30)
  expect(after.attributes.length).toBe(2)
  await writeJson(`S1-${testInfo.project.name}.json`, log)
})
