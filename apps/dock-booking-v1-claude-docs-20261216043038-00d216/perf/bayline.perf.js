// Performance interactions P1 to P12 on the perf seed (npm run seed:perf): 6,000 bookings, about 120 arrivals today,
// about 60 blocks on door 4 this week, the 2,400-message conversation and 48 charges for one carrier.
import { expect, test } from '@playwright/test'
import { measureAnimation, measureDuringLoad, measureInteraction, measureLoad, measureScroll, preparePerf } from './helpers.js'
import { get, post, signIn, siteDate } from '../e2e/helpers.js'

const phoneOf = testInfo => testInfo.project.name.includes('mobile')
const second = async (browser, testInfo, who) => { const context = await browser.newContext({ ...testInfo.project.use, baseURL: 'http://127.0.0.1:4173' }); const page = await context.newPage(); await signIn(page, who); return { context, page } }

test('P1 P2 P3 bookings grid: load, filter, sort', async ({ page }, testInfo) => {
  const phone = phoneOf(testInfo)
  await preparePerf(page)
  await signIn(page, 'ingrid')
  await measureLoad(page, testInfo, 'P1', '/bookings', { until: { selector: 'c2-table.grid span.mono', minCount: 5 } })
  // P2: status confirmed is chosen; the timed action opens the Door list and picks door 4. Done when the count line of the
  // page says the new number (the chips change earlier, before the rows arrive).
  await measureInteraction(page, testInfo, 'P2', {
    samples: 15, warmup: 1,
    reset: async () => {
      await page.goto('/bookings?status=confirmed')
      await page.locator('c2-table.grid span.mono').first().waitFor()
      if (phone) await page.locator('c2-button', { hasText: 'Filters' }).first().click()
    },
    action: async () => {
      await page.locator('c2-select[aria-label="Door"]').click()
      await page.locator('c2-list-item:visible', { hasText: 'Door 4' }).first().click()
    },
    until: { selector: 'c2-page-header', changed: true }
  })
  await page.goto('/bookings?status=confirmed&door=4')
  await page.locator('c2-table.grid span.mono').first().waitFor()
  // P3: before every sample the grid is sorted by carrier; the timed click sorts it by start time.
  const header = name => page.locator('c2-table.grid').getByRole('columnheader', { name })
  const mono = () => page.locator('c2-table.grid span.mono').evaluateAll(els => els.slice(0, 12).map(el => el.textContent).join('|'))
  await measureInteraction(page, testInfo, 'P3', {
    samples: 15, warmup: 1,
    reset: async () => { const before = await mono(); await header(/^(Carrier|Booking)/).click(); await page.waitForFunction(([b]) => [...document.querySelectorAll('c2-table.grid span.mono')].slice(0, 12).map(el => el.textContent).join('|') !== b, [before]); await page.waitForTimeout(250) },
    action: () => header(/^Window/).click(),
    until: { selector: 'c2-table.grid span.mono', changed: true }
  })
})

test('P4 P6 P11 planner: open sheet, drag, sheet transition', async ({ page }, testInfo) => {
  const phone = phoneOf(testInfo)
  await preparePerf(page)
  await signIn(page, 'ingrid', `/planner?door=4&week=${siteDate()}`)
  const blocks = page.locator('c2-week-planner button.event:visible')
  await blocks.first().waitFor()
  const closeSheet = async () => {
    for (let attempt = 0; attempt < 4 && /booking=/.test(page.url()); attempt++) {
      await page.keyboard.press('Escape')
      await page.waitForFunction(() => !/booking=/.test(location.search), null, { timeout: 3000 }).catch(() => page.locator('c2-sheet').getByRole('button', { name: /close/i }).first().click({ timeout: 2000 }).catch(() => {}))
    }
    await page.waitForTimeout(350)
  }
  await measureInteraction(page, testInfo, 'P4', {
    samples: 15, warmup: 1, reset: closeSheet,
    action: i => blocks.nth(i % 3).click(),
    until: { selector: 'c2-sheet c2-description-list', visible: true }
  })
  await closeSheet()
  await measureAnimation(page, testInfo, 'P11', {
    samples: 6, durationMs: 700,
    action: i => (i % 2 ? page.keyboard.press('Escape') : blocks.first().click())
  })
  await closeSheet()
  if (!phone) {
    // P6: every sample picks a block up and moves it: timed from the press to the frame in which the block's preview is
    // painted at the pointer. (The harness times from a press, so one sample is press plus move.) The block is put
    // back where it was before it is released, so nothing is saved.
    const box = await blocks.nth(1).boundingBox()
    const day = await page.locator('c2-week-planner .day').first().boundingBox()
    const dayWidth = day.width
    const x = box.x + box.width / 2, y = box.y + 6
    let held = false
    const putBack = async () => { if (held) { await page.mouse.move(x, y, { steps: 2 }); await page.mouse.up(); held = false; await page.waitForTimeout(150) } await page.mouse.move(x, y) }
    await measureInteraction(page, testInfo, 'P6', {
      samples: 20, warmup: 2, settleMs: 200, reset: putBack,
      action: async i => { held = true; await page.mouse.down(); await page.mouse.move(day.x + dayWidth * (1.5 + (i % 4)), 320 + (i % 7) * 52) },
      until: { selector: '.preview', visible: true }
    })
    await putBack()
  }
})

test('P5 carrier picker', async ({ page }, testInfo) => {
  await preparePerf(page)
  await signIn(page, 'ingrid', '/bookings/new')
  const input = page.locator('c2-autocomplete[name=carrierId] input')
  await input.waitFor()
  const words = ['ko', 'gr', 'no', 'fr', 'tr', 'de']
  await measureInteraction(page, testInfo, 'P5', {
    samples: 15, warmup: 2,
    reset: async i => { await input.fill(words[i % words.length].slice(0, 1)); await page.waitForTimeout(400) },
    action: i => input.press(words[i % words.length][1]),
    until: { selector: 'c2-list-item, [role=option]', changed: true }
  })
})

test('P7 navigate between bookings, planner and messages', async ({ page }, testInfo) => {
  const phone = phoneOf(testInfo)
  await preparePerf(page)
  await signIn(page, 'ingrid', '/bookings')
  const go = label => (phone ? page.locator('c2-bottom-nav-item', { hasText: label }) : page.locator('c2-list.nav c2-list-item', { hasText: label }).first()).click()
  await measureDuringLoad(page, testInfo, 'P7', {
    samples: 8, warmup: 1,
    reset: async i => { if (i % 2 === 0) { await go('Bookings'); await page.locator('c2-table.grid span.mono').first().waitFor() } },
    action: i => go(i % 2 === 0 ? 'Planner' : 'Messages'),
    until: { selector: 'button.event, c2-master-detail c2-list-item', minCount: 1 }
  })
})

test('P8 P10 conversation: live burst while typing, scrolling older messages', async ({ page, browser }, testInfo) => {
  await preparePerf(page)
  await signIn(page, 'zofia')
  const big = (await get(page, '/conversations?limit=200')).rows.find(r => r.messageCount >= 2400)
  const ingrid = await second(browser, testInfo, 'ingrid')
  const stream = page.waitForRequest(/\/api\/stream/)
  await page.goto(`/messages/${big.id}`)
  await stream
  await page.locator('c2-chat-message').first().waitFor()
  const composer = page.locator('c2-chat-input textarea')
  await composer.click()
  let burst = 0
  await measureDuringLoad(page, testInfo, 'P8', {
    samples: 8, warmup: 1,
    action: async () => {
      const mark = `burst ${testInfo.project.name} ${++burst}`
      const sending = (async () => { for (let n = 1; n <= 20; n++) await post(ingrid.page, `/conversations/${big.id}/messages`, { body: n === 20 ? `Last of ${mark}` : `Gate update ${n} of ${mark}` }) })()
      await page.keyboard.type('Typing while they arrive ', { delay: 30 })
      await sending
    },
    until: { selector: 'c2-chat-message .pre, .c2-chat-message-list__jump-button:not([hidden])', changed: true }
  })
  await composer.fill('')
  await measureScroll(page, testInfo, 'P10', '.c2-chat-message-list__scroller', { distance: -30000, durationMs: 4000, repeats: 3 })
  await ingrid.context.close()
})

test('P9 day sheet refresh while scrolling', async ({ page, browser }, testInfo) => {
  // P9 is defined at 375px: the desktop project (the one the budgets are checked on) runs it in a 375px viewport too.
  if (!phoneOf(testInfo)) await page.setViewportSize({ width: 375, height: 740 })
  await preparePerf(page)
  await signIn(page, 'kwame')
  const today = siteDate()
  const ingrid = await second(browser, testInfo, 'ingrid')
  const due = (await get(page, `/day/${today}`)).rows.filter(r => r.stage === 'due')
  const stream = page.waitForRequest(/\/api\/stream/)
  await page.goto(`/day/${today}`)
  await stream
  await page.locator('.truck').first().waitFor()
  await measureDuringLoad(page, testInfo, 'P9', {
    samples: 8, warmup: 1,
    action: async i => {
      const arriving = post(ingrid.page, `/bookings/${due[i].id}/arrive`)
      for (let step = 0; step < 6; step++) { await page.mouse.wheel(0, 240); await page.waitForTimeout(40) }
      await arriving
    },
    until: { selector: 'section#yard .truck', changed: true }
  })
  await ingrid.context.close()
})

test('P11 P12 detention: sheet transition, settle forty charges', async ({ page }, testInfo) => {
  test.setTimeout(900_000)
  await preparePerf(page)
  await signIn(page, 'ingrid', '/detention')
  const table = page.locator('c2-table.aging')
  await table.getByText('Kowalczyk Chłodnie Sp. z o.o.').first().waitFor()
  await measureAnimation(page, testInfo, 'P11', {
    samples: 6, durationMs: 700,
    action: i => (i % 2 ? page.keyboard.press('Escape') : page.locator('c2-table.aging c2-link-button.total').first().click())
  })
  const mine = async () => (await get(page, '/detention')).rows.filter(c => c.carrierId === 1)
  const all = await mine()
  const sheet = page.locator('c2-sheet.charges-sheet')
  await measureInteraction(page, testInfo, 'P12', {
    samples: testInfo.project.name.includes('mobile') ? 3 : 15, warmup: 0, settleMs: 1200,
    reset: async () => {
      const left = await mine()
      const gone = all.filter(c => !left.some(l => l.id === c.id)).map(c => c.id)
      if (gone.length) await post(page, '/detention/unsettle', { ids: gone })
      await page.goto('/detention?carrier=1')
      await sheet.locator('c2-table').waitFor()
      const boxes = sheet.locator('c2-table').getByRole('checkbox')
      await boxes.nth(1).waitFor()
      // Forty of the carrier's charges: select all, then take the surplus rows out again.
      const chosen = async () => Number((await sheet.locator('c2-action-bar').innerText().catch(() => '0')).match(/(\d+) selected/)?.[1] ?? 0)
      await boxes.nth(0).click()
      const rows = await boxes.count() - 1
      await expect.poll(chosen).toBe(rows)
      for (let n = 1; n <= rows - 40; n++) await boxes.nth(n).click()
      await expect(sheet.locator('c2-action-bar')).toContainText('40 selected')
    },
    action: () => sheet.locator('c2-action-bar c2-button', { hasText: 'Mark settled' }).click(),
    // The line above the table counts the charges left in the list and their total; both change when the forty are gone.
    until: { selector: 'c2-sheet.charges-sheet .sheet-body > p, c2-sheet.charges-sheet c2-status-panel', changed: true }
  })
  // Leave the charges as they were found, for the next project.
  const left = await mine()
  const gone = all.filter(c => !left.some(l => l.id === c.id)).map(c => c.id)
  if (gone.length) await post(page, '/detention/unsettle', { ids: gone })
})
