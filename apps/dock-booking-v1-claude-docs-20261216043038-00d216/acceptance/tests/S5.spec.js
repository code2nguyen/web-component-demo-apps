// S5 (R5): the booking page: confirm with free cold doors, decline with a reason, the dock checklist, gate actions,
// completing with open items, copy, history and a stale edit refused.
import { test, expect } from '@playwright/test'
import { snap } from './helpers.js'
import { signIn, api, settle, deepText, writeJson } from './support.js'

const local = iso => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(iso)).replace(' ', 'T')

test('S5 answer and work a booking', async ({ page, browser, context }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'state-changing journey runs once; the phone layout of the page is covered by screens')
  test.setTimeout(300000)
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  const log = {}
  await signIn(page, 'ingrid')
  // a seeded frozen request
  const requests = (await api(page, 'GET', '/bookings?status=requested&loadType=frozen&pageSize=40')).body.rows.filter(r => Date.parse(r.startAt) > Date.now() + 86400000)
  let target = null, free = null
  for (const r of requests) {
    const s = new Date(Date.parse(r.startAt) + 1800000).toISOString(), e = new Date(Date.parse(r.endAt) + 1800000).toISOString()
    const f = await api(page, 'GET', `/bookings/${r.id}/free-doors?startAt=${encodeURIComponent(s)}&endAt=${encodeURIComponent(e)}`)
    if (f.body.doors.length) { target = r; free = f.body.doors; break }
  }
  log.request = { ref: target.ref, startAt: target.startAt, freeAfterShift: free }
  await page.goto(`/bookings?status=requested&loadType=frozen&q=${target.ref}`)
  await settle(page)
  await page.locator('c2-table.grid').getByText(target.ref).first().click()
  await page.waitForURL(new RegExp(`/bookings/${target.id}$`))
  await settle(page)
  await page.getByRole('button', { name: 'Confirm on a door' }).click()
  await page.waitForTimeout(1500)
  const dialog = page.locator('c2-modal').first()
  log.offeredBefore = await dialog.locator('c2-select c2-list-item').evaluateAll(els => els.map(e => e.getAttribute('value')))
  await dialog.getByLabel(/start/i).first().fill(local(new Date(Date.parse(target.startAt) + 1800000).toISOString()))
  await page.waitForTimeout(1500)
  log.offeredAfterShift = await dialog.locator('c2-select c2-list-item').evaluateAll(els => els.map(e => e.getAttribute('value')))
  log.dialogHint = (await deepText(page)).match(/\d+ free for this window[^.]*\./)?.[0] ?? null
  await snap(page, testInfo, 'S5', 'confirm-dialog')
  expect(log.offeredAfterShift.length).toBeGreaterThan(0)
  expect(log.offeredAfterShift.every(d => Number(d) <= 4)).toBe(true)
  await dialog.locator('c2-select').click()
  await dialog.locator(`c2-select c2-list-item[value="${log.offeredAfterShift[0]}"]`).click()
  await dialog.getByRole('button', { name: 'Confirm booking' }).click()
  await page.waitForTimeout(2000)
  const confirmed = (await api(page, 'GET', `/bookings/${target.id}`)).body
  log.confirmed = { status: confirmed.status, door: confirmed.door, startAt: confirmed.startAt }
  log.pageShowsConfirmed = (await page.locator('c2-page-header').textContent()).includes('Confirmed')
  await snap(page, testInfo, 'S5', 'confirmed')
  expect(confirmed.status).toBe('confirmed')
  expect(confirmed.startAt).toBe(new Date(Date.parse(target.startAt) + 1800000).toISOString())

  // decline another request: blocked without a reason
  const other = requests.find(r => r.id !== target.id)
  await page.goto(`/bookings/${other.id}`)
  await settle(page)
  await page.getByRole('button', { name: 'More actions' }).click()
  await page.locator('c2-menu-item[value=decline]').click()
  await page.waitForTimeout(800)
  const dd = page.locator('c2-modal').first()
  await dd.getByRole('button', { name: 'Decline request' }).click()
  await page.waitForTimeout(600)
  log.declineEmptyError = (await deepText(page)).match(/Give the carrier a reason[^.]*\./)?.[0] ?? null
  await snap(page, testInfo, 'S5', 'decline-empty')
  expect(log.declineEmptyError).toBeTruthy()
  expect((await api(page, 'GET', `/bookings/${other.id}`)).body.status).toBe('requested')
  const reason = 'No frozen door free before Friday; please request Friday 06:00–10:00.'
  await dd.locator('c2-textarea textarea').fill(reason)
  await dd.getByRole('button', { name: 'Decline request' }).click()
  await page.waitForTimeout(1500)
  log.declinedReasonShown = (await deepText(page)).includes(reason)
  await snap(page, testInfo, 'S5', 'declined')
  expect((await api(page, 'GET', `/bookings/${other.id}`)).body.status).toBe('declined')
  expect(log.declinedReasonShown).toBe(true)

  // checklist on the confirmed booking
  await page.goto(`/bookings/${target.id}`)
  await settle(page)
  const todo = page.locator('c2-todo-list')
  const boxes = todo.getByRole('checkbox')
  log.checklistItems = await boxes.count()
  await boxes.nth(0).click(); await page.waitForTimeout(700)
  await boxes.nth(1).click(); await page.waitForTimeout(700)
  await todo.getByRole('textbox', { name: 'New task' }).fill('Photograph the damaged pallet wrap')
  await todo.getByRole('textbox', { name: 'New task' }).press('Enter')
  await page.waitForTimeout(1200)
  // rename in place
  const added = todo.getByRole('button', { name: 'Actions for Photograph the damaged pallet wrap' })
  await added.click()
  await page.waitForTimeout(500)
  await snap(page, testInfo, 'S5', 'checklist-actions')
  const rename = page.getByRole('menuitem', { name: /rename|edit/i }).first()
  if (await rename.isVisible().catch(() => false)) await rename.click()
  else await todo.getByText('Photograph the damaged pallet wrap').dblclick()
  await page.waitForTimeout(400)
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.type('Photograph the damaged pallet wrap, both sides')
  await page.keyboard.press('Enter')
  await page.waitForTimeout(1200)
  // remove one item after confirming
  await todo.getByRole('button', { name: /^Actions for Sign the CMR/ }).click().catch(async () => { await todo.getByRole('button', { name: /^Actions for/ }).last().click() })
  await page.waitForTimeout(400)
  await page.getByRole('menuitem', { name: /delete|remove/i }).first().click()
  await page.waitForTimeout(700)
  log.removeAsked = (await deepText(page)).includes('Remove this checklist item?')
  await snap(page, testInfo, 'S5', 'remove-item-confirm')
  await page.getByRole('button', { name: 'Remove item' }).click()
  await page.waitForTimeout(1200)
  await page.reload()
  await settle(page)
  const list = (await api(page, 'GET', `/bookings/${target.id}`)).body.checklist
  log.checklistAfterReload = list
  log.progressText = (await page.locator('c2-progress').textContent()).trim()
  await snap(page, testInfo, 'S5', 'checklist-after-reload')
  expect(list.filter(i => i.done).length).toBe(2)
  expect(list.some(i => i.label === 'Photograph the damaged pallet wrap, both sides')).toBe(true)
  expect(log.removeAsked).toBe(true)

  // gate actions and completing with open items
  await api(page, 'PUT', `/bookings/${target.id}`, { ...(({ direction, loadType, startAt, pallets, version, description }) => ({ direction, loadType, startAt, pallets, version, description }))(confirmed), durationMinutes: Math.round((Date.parse(confirmed.endAt) - Date.parse(confirmed.startAt)) / 60000), containerNo: 'MSKU 123456 7', plate: 'WGM 5121K' })
  await page.reload(); await settle(page)
  await page.getByRole('button', { name: 'Mark arrived' }).click(); await page.waitForTimeout(1500)
  await page.getByRole('button', { name: /Send to door/ }).click(); await page.waitForTimeout(1500)
  await page.getByRole('button', { name: 'Complete' }).first().click(); await page.waitForTimeout(800)
  log.completeAsk = (await deepText(page)).match(/Complete BK-\d+ with \d+ checklist items? open\?/)?.[0] ?? null
  await snap(page, testInfo, 'S5', 'complete-open-items')
  expect(log.completeAsk).toBeTruthy()
  await page.getByRole('button', { name: 'Complete anyway' }).click(); await page.waitForTimeout(1500)
  expect((await api(page, 'GET', `/bookings/${target.id}`)).body.status).toBe('completed')

  // copy reference and container number
  await page.getByRole('button', { name: 'Copy reference' }).first().click(); await page.waitForTimeout(400)
  log.clipboardRef = await page.evaluate(() => navigator.clipboard.readText())
  await page.getByRole('button', { name: 'Copy container number' }).first().click(); await page.waitForTimeout(400)
  log.clipboardContainer = await page.evaluate(() => navigator.clipboard.readText())
  await snap(page, testInfo, 'S5', 'copied')
  expect(log.clipboardRef).toBe(target.ref)
  expect(log.clipboardContainer).toBe('MSKU 123456 7')

  // history
  const history = (await api(page, 'GET', `/bookings/${target.id}/history`)).body
  log.history = history.map(h => `${h.actorName}: ${h.summary}${h.oldValue ? ` [${h.oldValue} -> ${h.newValue}]` : ''}`)
  const htext = log.history.join('\n')
  expect(htext).toMatch(/confirm/i)
  expect(htext).toMatch(/arriv/i)
  expect(htext).toMatch(/complet/i)
  expect(htext).toMatch(/Photograph/)
  expect(history.find(h => /confirm/i.test(h.summary))?.oldValue).toBeTruthy()

  // stale edit: Kwame changes notes while Ingrid edits
  const vlist = await api(page, 'GET', '/bookings?status=confirmed&pageSize=10')
  log.victimList = vlist.status
  const victim = vlist.body.rows[0]
  await page.goto(`/bookings/${victim.id}/edit`)
  await settle(page)
  const kctx = await browser.newContext()
  const kp = await kctx.newPage()
  await signIn(kp, 'kwame')
  const v = (await api(kp, 'GET', `/bookings/${victim.id}`)).body
  const kres = await api(kp, 'PUT', `/bookings/${victim.id}`, { direction: v.direction, loadType: v.loadType, startAt: v.startAt, durationMinutes: Math.round((Date.parse(v.endAt) - Date.parse(v.startAt)) / 60000), pallets: v.pallets, description: v.description, notes: 'Kwame: driver needs a forklift', version: v.version, plate: v.plate, po: v.po, containerNo: v.containerNo, weightKg: v.weightKg, attributes: v.attributes })
  log.kwameSave = kres.status
  await kctx.close()
  const ingridNotes = 'Ingrid: call the gate before 06:00'
  await page.locator('c2-textarea[name=notes] textarea').fill(ingridNotes)
  await page.getByRole('button', { name: /^save booking$/i }).first().click()
  await page.waitForTimeout(2000)
  log.staleBanner = (await deepText(page)).match(/was changed by [^.]*while you were editing/)?.[0] ?? null
  log.ingridTextKept = await page.locator('c2-textarea[name=notes] textarea').inputValue()
  log.serverNotes = (await api(page, 'GET', `/bookings/${victim.id}`)).body.notes
  await snap(page, testInfo, 'S5', 'stale-edit')
  expect(log.staleBanner).toContain('Kwame Mensah')
  expect(log.ingridTextKept).toBe(ingridNotes)
  expect(log.serverNotes).toBe('Kwame: driver needs a forklift')
  await writeJson('S5.json', log)
})
