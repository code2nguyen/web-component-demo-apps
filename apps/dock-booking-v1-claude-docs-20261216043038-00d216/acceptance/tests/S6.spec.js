// S6 (R6): the gate crew day sheet at 375px: day strip in the URL, find by reference, one-tap stages, live countdown,
// no-show confirmation, live updates without moving the row being read, and the desktop columns.
import { test, expect } from '@playwright/test'
import { snap } from './helpers.js'
import { signIn, api, siteDate, settle, deepText, writeJson } from './support.js'

test('S6 day sheet at the gate', async ({ page, browser }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile-375', 'phone journey; desktop columns checked at the end')
  test.setTimeout(300000)
  const log = {}
  await signIn(page, 'kwame')
  const today = siteDate(0), tomorrow = siteDate(1)
  await page.goto(`/day/${today}`)
  await settle(page, 2000)
  await snap(page, testInfo, 'S6', 'today')
  // tomorrow in the strip, then back to today, reload, Back
  await page.locator('c2-date-strip').locator(`[data-date="${tomorrow}"]`).first().click()
  await page.waitForTimeout(1200)
  log.afterTomorrow = page.url()
  await page.locator('c2-date-strip').locator(`[data-date="${today}"]`).first().click()
  await page.waitForTimeout(1200)
  log.afterToday = page.url()
  await page.reload(); await settle(page)
  await page.goBack(); await page.waitForTimeout(1200)
  log.afterBack = page.url()
  log.todayMarked = await page.locator('c2-date-strip').evaluate((el, d) => { const n = el.shadowRoot.querySelector(`[data-date="${d}"]`); return n ? (n.className + ' ' + (n.getAttribute('aria-current') ?? '')) : null }, today)
  expect(log.afterTomorrow).toContain(`/day/${tomorrow}`)
  expect(log.afterToday).toContain(`/day/${today}`)
  expect(log.afterBack).toContain(`/day/${tomorrow}`)
  await page.goto(`/day/${today}`)
  await settle(page)

  // a confirmed booking due today: type its six digits
  const rows = (await api(page, 'GET', `/day/${today}`)).body.rows
  const due = rows.filter(r => r.stage === 'due' && Date.parse(r.startAt) > Date.now())
  const target = due[due.length - 1] ?? rows.find(r => r.stage === 'due')
  log.target = target.ref
  const refField = page.getByRole('textbox', { name: 'Booking reference' })
  await refField.click()
  await page.keyboard.type('abc' + target.ref.slice(3))
  await page.waitForTimeout(1200)
  log.refFieldValue = await refField.inputValue()
  log.focusedRow = await page.evaluate(() => document.activeElement?.id)
  await snap(page, testInfo, 'S6', 'found-by-reference')
  expect(log.refFieldValue).toBe(target.ref)
  expect(log.focusedRow).toBe(`truck-${target.id}`)
  // unknown reference
  await refField.fill('')
  await refField.click()
  await page.keyboard.type('999999')
  await page.waitForTimeout(800)
  log.unknownRef = (await deepText(page)).match(/No truck with reference BK-999999[^.]*\./)?.[0] ?? null
  expect(log.unknownRef).toBeTruthy()

  // tap arrived (twice quickly), then send to door, watch the countdown
  await page.locator(`#truck-${target.id}`).click()
  const writes = []
  page.on('request', r => { if (r.method() === 'POST' && /\/bookings\/\d+\/(arrive|to-door|complete|no-show)$/.test(r.url())) writes.push(r.url().split('/').pop()) })
  const thumb = page.locator('.thumb-bar c2-button').first()
  log.thumbBox = await thumb.boundingBox()
  await thumb.dblclick()
  await page.waitForTimeout(2000)
  await thumb.click()
  await page.waitForTimeout(2000)
  log.writes = [...writes]
  const afterDoor = (await api(page, 'GET', `/bookings/${target.id}`)).body
  log.afterDoor = { status: afterDoor.status, arrivedAt: afterDoor.arrivedAt, atDoorAt: afterDoor.atDoorAt }
  expect(writes.filter(w => w === 'arrive').length).toBe(1)
  expect(afterDoor.status).toBe('at-door')
  const c1 = await page.locator(`#truck-${target.id} c2-countdown`).evaluate(el => el.shadowRoot?.textContent ?? el.textContent).catch(() => null)
  await page.waitForTimeout(3000)
  const c2 = await page.locator(`#truck-${target.id} c2-countdown`).evaluate(el => el.shadowRoot?.textContent ?? el.textContent).catch(() => null)
  log.countdown = [c1, c2]
  await snap(page, testInfo, 'S6', 'at-door-countdown')
  expect(c1 && c2 && c1 !== c2).toBeTruthy()
  // the seeded truck past its free time
  log.overFree = (await deepText(page)).match(/\d[\d,.]* min over free time/g)
  expect(log.overFree?.length).toBeGreaterThan(0)

  // no-show on a truck more than an hour overdue: cancel first, then accept
  const overdue = rows.find(r => r.stage === 'due' && Date.now() - Date.parse(r.startAt) > 3600000)
  log.overdue = overdue?.ref
  if (overdue) {
    await page.locator(`#truck-${overdue.id}`).click()
    await page.locator('.thumb-bar c2-button.no-show').click()
    await page.waitForTimeout(700)
    log.noShowAsked = (await deepText(page)).includes(`Mark ${overdue.ref} as no-show?`)
    await snap(page, testInfo, 'S6', 'no-show-confirm')
    await page.getByRole('button', { name: 'Keep as is' }).click()
    await page.waitForTimeout(800)
    expect((await api(page, 'GET', `/bookings/${overdue.id}`)).body.status).toBe('confirmed')
    await page.locator('.thumb-bar c2-button.no-show').click()
    await page.waitForTimeout(500)
    await page.getByRole('button', { name: 'Mark no-show' }).click()
    await page.waitForTimeout(1500)
    expect((await api(page, 'GET', `/bookings/${overdue.id}`)).body.status).toBe('no-show')
    expect(log.noShowAsked).toBe(true)
  }

  // another session marks a different truck arrived while a middle row is being read
  const fresh = (await api(page, 'GET', `/day/${today}`)).body.rows
  const middle = fresh.filter(r => r.stage === 'due')[Math.floor(fresh.filter(r => r.stage === 'due').length / 2)]
  const otherTruck = fresh.filter(r => r.stage === 'due' && r.id !== middle.id && r.id !== target.id)[0]
  await page.locator(`#truck-${middle.id}`).scrollIntoViewIfNeeded()
  await page.evaluate(id => document.getElementById(id)?.scrollIntoView({ block: 'center' }), `truck-${middle.id}`)
  await page.waitForTimeout(1500)
  const yBefore = (await page.locator(`#truck-${middle.id}`).boundingBox()).y
  const ictx = await browser.newContext()
  const ip = await ictx.newPage()
  await signIn(ip, 'ingrid')
  log.otherArrive = (await api(ip, 'POST', `/bookings/${otherTruck.id}/arrive`, {})).status
  await ictx.close()
  let seen = false
  const t0 = Date.now()
  while (Date.now() - t0 < 22000 && !seen) { await page.waitForTimeout(1000); seen = (await page.locator('section#yard').getByText(otherTruck.ref).count()) > 0 }
  const yAfter = (await page.locator(`#truck-${middle.id}`).boundingBox()).y
  log.liveUpdate = { seen, ms: Date.now() - t0, yBefore, yAfter }
  await snap(page, testInfo, 'S6', 'live-update')
  expect(seen).toBe(true)
  expect(Math.abs(yAfter - yBefore)).toBeLessThan(8)

  // complete the first truck
  await page.locator(`#truck-${target.id}`).click()
  await page.locator('.thumb-bar c2-button').first().click()
  await page.waitForTimeout(1500)
  log.completed = (await api(page, 'GET', `/bookings/${target.id}`)).body.status
  expect(log.completed).toBe('completed')
  log.inDone = (await page.locator('section#done').getByText(target.ref).count()) > 0
  log.hScroll = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(log.hScroll).toBeLessThanOrEqual(1)
  await snap(page, testInfo, 'S6', 'completed')
  // desktop width
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.reload(); await settle(page)
  await snap(page, testInfo, 'S6', 'desktop-columns')
  await writeJson('S6.json', log)
})
