// E10 resize-overflow: the booking with the 140-character carrier, 200-character description and 45-character PO
// at 375px in the conversation, sheet, picker and detention table; resize with the sheet and dialog open.
import { test, expect } from '@playwright/test'
import { snap } from './helpers.js'
import { auditOverflow } from './chaos.js'
import { signIn, api, settle, writeJson } from './support.js'

test('E10 long values at 375px and resizing', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile-375', 'starts at 375px and resizes itself')
  test.setTimeout(240000)
  const log = { overflow: {} }
  await signIn(page, 'ingrid')
  const all = []
  for (let p = 1; p <= 20; p++) { const r = (await api(page, 'GET', `/bookings?pageSize=100&page=${p}`)).body; all.push(...r.rows); if (all.length >= r.total) break }
  const b = all.filter(r => r.carrierName.length > 120).sort((x, y) => (y.description ?? '').length - (x.description ?? '').length)[0]
  log.booking = { ref: b.ref, carrier: b.carrierName.length, description: (b.description ?? '').length, po: (b.po ?? '').length, door: b.door, startAt: b.startAt }
  const audit = async name => { const f = await auditOverflow(page); log.overflowRaw = log.overflowRaw ?? {}; log.overflowRaw[name] = f; log.overflow[name] = f.filter(x => !(x.px > 0 && /visually-hidden|sr-only|live|status/.test(x.element)) && !/unread notifications|, \d+ new|Press Space to pick up|Format: _|Unsaved changes to this/.test(x.text)).map(x => `${x.issue}: ${x.element} ${String(x.text ?? '').slice(0, 60)}`); await snap(page, testInfo, 'E10', name) }
  await page.goto(`/messages/${b.id}`); await settle(page, 2000)
  await audit('conversation')
  await page.goto(`/bookings/${b.id}`); await settle(page, 2000)
  await audit('detail')
  const monday = (() => { const d = new Date(b.startAt); const s = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' }).format(d); const x = new Date(`${s}T12:00:00Z`); x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7)); return x.toISOString().slice(0, 10) })()
  await page.goto(`/planner?door=${b.door}&week=${monday}&booking=${b.id}`); await settle(page, 2000)
  log.sheetOpen = await page.locator('c2-sheet[open]').count()
  await audit('sheet')
  // resize with the sheet open
  await page.setViewportSize({ width: 1280, height: 800 }); await page.waitForTimeout(800)
  log.sheetAtDesktop = await page.locator('c2-sheet[open]').evaluate(el => { const r = el.getBoundingClientRect(); return { open: el.open, x: r.x, w: r.width } }).catch(() => null)
  await snap(page, testInfo, 'E10', 'sheet-desktop')
  await page.setViewportSize({ width: 375, height: 760 }); await page.waitForTimeout(800)
  log.sheetBack = await page.locator('c2-sheet[open]').evaluate(el => { const r = el.getBoundingClientRect(); return { open: el.open, x: r.x, w: r.width } }).catch(() => null)
  await snap(page, testInfo, 'E10', 'sheet-back-375')
  // carrier picker
  await page.goto('/bookings/new'); await settle(page)
  await page.getByRole('combobox', { name: 'Carrier' }).click()
  await page.keyboard.type('Internationale')
  await page.waitForTimeout(1500)
  await audit('picker')
  // detention table
  await page.goto('/detention'); await settle(page, 2000)
  await audit('detention')
  // confirm dialog through a resize
  const req = all.find(r => r.status === 'requested' && Date.parse(r.startAt) > Date.now())
  await page.goto(`/bookings/${req.id}`); await settle(page)
  await page.getByRole('button', { name: 'Confirm on a door' }).click().catch(async () => { await page.getByRole('button', { name: 'More actions' }).click(); await page.locator('c2-menu-item[value=confirm]').click() })
  await page.waitForTimeout(1000)
  const dlgBox = () => page.locator('c2-modal').first().evaluate(el => { const d = el.shadowRoot?.querySelector('dialog, [part~=dialog], [part~=panel]') ?? el; const r = d.getBoundingClientRect(); return { open: el.open, x: Math.round(r.x), w: Math.round(r.width), vw: innerWidth } })
  log.dialog375 = await dlgBox()
  await page.setViewportSize({ width: 1280, height: 800 }); await page.waitForTimeout(800)
  log.dialogDesktop = await dlgBox()
  await page.setViewportSize({ width: 375, height: 760 }); await page.waitForTimeout(800)
  log.dialogBack = await dlgBox()
  await snap(page, testInfo, 'E10', 'dialog-back-375')
  log.hScroll = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  await writeJson('E10.json', log)
  expect(log.dialogBack.open).toBe(true)
  expect(log.dialogBack.x + log.dialogBack.w).toBeLessThanOrEqual(375)
  expect(log.sheetBack?.open).toBe(true)
  for (const [k, v] of Object.entries(log.overflow)) expect.soft(v, `overflow audit on ${k}`).toEqual([])
})
