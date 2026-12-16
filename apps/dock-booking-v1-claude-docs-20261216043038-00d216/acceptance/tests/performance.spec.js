// P1–P12 on the seed:perf dataset (6,000 bookings), measured with the perf harness under 4x CPU throttling.
// Run only with C2N_PERF_JSON set: C2N_PERF_JSON=$PWD/../review/perf.jsonl npx playwright test performance --project=desktop
import { test, expect } from '@playwright/test'
import { preparePerf, measureInteraction, measureDuringLoad, measureAnimation, measureScroll, measureLoad } from './perf-helpers.js'
import { signIn, api, settle, weekStart, siteDate } from './support.js'

test.skip(!process.env.C2N_PERF_JSON, 'performance runs only with C2N_PERF_JSON')

const rowSel = '[role=row]'

test.beforeEach(async ({}, testInfo) => { test.skip(testInfo.project.name !== 'desktop', 'one project; P9 sets 375px itself') })

test('P1 cold load of the bookings grid', async ({ page }, testInfo) => {
  test.setTimeout(240000)
  await preparePerf(page)
  await signIn(page, 'ingrid')
  const r = await measureLoad(page, testInfo, 'P1', '/bookings', { until: { selector: '.grid-footer span[aria-live]' /* round 2: the pager bar moved below the table */, minCount: 1 }, samples: 5 })
  expect(r).toBeTruthy()
})

test('P2 and P3 filter and sort', async ({ page }, testInfo) => {
  test.setTimeout(300000)
  await preparePerf(page)
  await signIn(page, 'ingrid')
  await page.goto('/bookings'); await settle(page, 2500)
  const pick = async (label, value) => { const sel = page.locator(`c2-select[aria-label="${label}"]`).filter({ visible: true }).first(); await sel.click(); await sel.locator(`c2-list-item[value="${value}"]`).click() }
  const expectedCount = (await api(page, 'GET', '/bookings?status=confirmed&door=4&pageSize=25')).body.total.toLocaleString('en-GB')
  await measureInteraction(page, testInfo, 'P2', {
    samples: 15, warmup: 1,
    reset: async () => { await page.goto('/bookings?status=confirmed'); await settle(page, 2000) },
    action: async () => pick('Door', '4'),
    // round 2: the case ends P2 when rows, chips and count reflect both filters, so wait for the count line, not only the chip
    until: { selector: '.grid-footer span[aria-live]', text: `${expectedCount} bookings`, timeoutMs: 15000 }
  })
  await page.goto('/bookings?status=confirmed&door=4&sort=carrier&dir=asc'); await settle(page, 2000)
  let asc = true
  await measureInteraction(page, testInfo, 'P3', {
    samples: 15, warmup: 1,
    action: async i => { await page.locator('c2-table.grid').getByRole('columnheader', { name: i % 2 ? /Carrier/ : /Window/ }).first().click() },
    until: { selector: '[role=row]', changed: true, timeoutMs: 15000 }
  })
})

test('P4 open the booking sheet', async ({ page }, testInfo) => {
  test.setTimeout(300000)
  await preparePerf(page)
  await signIn(page, 'ingrid')
  const week = weekStart(0)
  await page.goto(`/planner?door=4&week=${week}`); await settle(page, 3000)
  const ids = await page.locator('c2-week-planner').evaluate(el => [...el.shadowRoot.querySelectorAll('[part~=event]')].map(e => e.getAttribute('data-key')))
  const blocks = ids.length
  await measureInteraction(page, testInfo, 'P4', {
    samples: 15, warmup: 1,
    reset: async () => { await page.goto(`/planner?door=4&week=${week}`); await settle(page, 1500) },
    action: async i => { const r = await page.locator('c2-week-planner').evaluate((el, id) => { const b = el.shadowRoot.querySelector(`[part~=event][data-key="${id}"]`); b.scrollIntoView({ block: 'center' }); const q = b.getBoundingClientRect(); return { x: q.x + q.width / 2, y: q.y + Math.min(10, q.height / 2) } }, ids[(i * 7) % ids.length]); await page.mouse.click(r.x, r.y) },
    until: { selector: 'c2-sheet[open] .sheet-body', timeoutMs: 15000 }
  })
})

test('P6 drag on a full week', async ({ page }, testInfo) => {
  test.setTimeout(300000)
  await preparePerf(page)
  await signIn(page, 'ingrid')
  const week = weekStart(0)
  await page.goto(`/planner?door=4&week=${week}`); await settle(page, 3000)
  const ids = await page.locator('c2-week-planner').evaluate(el => [...el.shadowRoot.querySelectorAll('[part~=event]')].map(e => e.getAttribute('data-key')))
  const blocks = ids.length
  const id = ids[Math.floor(ids.length / 2)]
  const box = await page.locator('c2-week-planner').evaluate((el, id) => { const b = el.shadowRoot.querySelector(`[part~=event][data-key="${id}"]`); b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + Math.min(8, r.height / 3) } }, id)
  let dir = 1
  await measureInteraction(page, testInfo, 'P6', {
    samples: 15, warmup: 1, settleMs: 300,
    reset: async () => { await page.mouse.up().catch(() => {}); await page.waitForTimeout(1200); const b = await page.locator('c2-week-planner').evaluate((el, id) => { const q = el.shadowRoot.querySelector(`[part~=event][data-key="${id}"]`); q.scrollIntoView({ block: 'center' }); const r = q.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + Math.min(8, r.height / 3) } }, id); box.x = b.x; box.y = b.y; await page.mouse.move(box.x, box.y) },
    action: async () => { await page.mouse.down(); await page.mouse.move(box.x + 4, box.y + 4, { steps: 2 }); await page.mouse.move(box.x + dir * 140, box.y + 4, { steps: 4 }); dir = -dir },
    until: { selector: '.preview', minCount: 1, timeoutMs: 5000 }
  })
  await page.mouse.up()
  testInfo.annotations.push({ type: 'blocks', description: String(blocks) })
})


test('P5 carrier picker typing', async ({ page }, testInfo) => {
  test.setTimeout(240000)
  await preparePerf(page)
  await signIn(page, 'ingrid')
  await page.goto('/bookings/new'); await settle(page, 2500)
  const box = page.getByRole('combobox', { name: 'Carrier' })
  await measureInteraction(page, testInfo, 'P5', {
    samples: 15, warmup: 1,
    reset: async () => { await box.fill(''); await page.keyboard.press('Escape'); await page.waitForTimeout(300); await box.click() },
    action: async () => page.keyboard.type('koel'),
    until: { selector: 'c2-list-item[id*=autocomplete-listbox]', text: 'Koel', timeoutMs: 15000 }
  })
})

test('P7 navigate bookings to planner to messages', async ({ page }, testInfo) => {
  test.setTimeout(240000)
  await preparePerf(page)
  await signIn(page, 'ingrid')
  await measureDuringLoad(page, testInfo, 'P7', {
    samples: 8, warmup: 1,
    reset: async () => { await page.goto('/bookings'); await settle(page, 2000) },
    action: async () => {
      await page.locator('c2-list.nav c2-list-item').filter({ hasText: 'Planner' }).first().click()
      await page.waitForFunction(() => { const p = document.querySelector('c2-week-planner'); return p?.shadowRoot?.querySelector('[part~=event]') }, null, { timeout: 20000 })
      await page.locator('c2-list.nav c2-list-item').filter({ hasText: 'Messages' }).first().click()
    },
    until: { selector: 'c2-scroll-area a, .conv-list a, .conv-list c2-list-item', minCount: 3, timeoutMs: 20000 }
  })
})

test('P8 twenty live messages while typing', async ({ page, browser }, testInfo) => {
  test.setTimeout(400000)
  await preparePerf(page)
  await signIn(page, 'zofia')
  const long = (await api(page, 'GET', '/conversations?limit=100')).body.rows.sort((a, b) => b.messageCount - a.messageCount)[0]
  await page.goto(`/messages/${long.id}`); await settle(page, 3000)
  const ctx = await browser.newContext()
  const other = await ctx.newPage()
  await signIn(other, 'ingrid')
  await page.locator('c2-chat-input textarea').click()
  await page.keyboard.type('Typing while messages arrive')
  const until = { selector: 'c2-chat-message-list', text: '', timeoutMs: 20000 }
  let tag = ''
  await measureDuringLoad(page, testInfo, 'P8', {
    samples: 8, warmup: 0,
    reset: async k => { tag = `P8b${k}x${Date.now()}`; until.text = `${tag} #20` },
    action: async () => { await page.keyboard.type('.'); for (let i = 0; i < 20; i++) { const res = await api(other, 'POST', `/conversations/${long.id}/messages`, { body: `${tag} #${i + 1}`, clientId: `${tag}-${i}` }); if (res.status !== 201) throw new Error(`post ${res.status}`) } },
    until
  })
  await ctx.close()
})

test('P10 scroll up the long conversation', async ({ page }, testInfo) => {
  test.setTimeout(300000)
  await preparePerf(page)
  await signIn(page, 'zofia')
  const long = (await api(page, 'GET', '/conversations?limit=100')).body.rows.sort((a, b) => b.messageCount - a.messageCount)[0]
  await page.goto(`/messages/${long.id}`); await settle(page, 3000)
  for (let i = 0; i < 5; i++) { await page.locator('c2-chat-message-list').evaluate(el => { const s = el.shadowRoot?.querySelector('[part~=scroller], .scroller, [class*=scroll]') ?? el; s.scrollTop = 0 }); await page.waitForTimeout(1500) }
  await measureScroll(page, testInfo, 'P10', '.c2-chat-message-list__scroller', { distance: 6000, durationMs: 3000, repeats: 3 })
})

test('P9 day sheet refresh at 375px while scrolling', async ({ page, browser }, testInfo) => {
  test.setTimeout(300000)
  await page.setViewportSize({ width: 375, height: 760 })
  await preparePerf(page)
  await signIn(page, 'kwame')
  const day = siteDate(0)
  await page.goto(`/day/${day}`); await settle(page, 3000)
  const due = (await api(page, 'GET', `/day/${day}`)).body.rows.filter(r => r.stage === 'due')
  const ctx = await browser.newContext()
  const other = await ctx.newPage()
  await signIn(other, 'ingrid')
  const until = { selector: 'section#yard [id^=truck-]', minCount: 1, timeoutMs: 20000 }
  await measureDuringLoad(page, testInfo, 'P9', {
    samples: 8, warmup: 0,
    reset: async () => { until.minCount = (await page.locator('section#yard [id^=truck-]').count()) + 1 },
    action: async k => { await page.mouse.move(180, 400); await page.mouse.wheel(0, 400); const res = await api(other, 'POST', `/bookings/${due[k].id}/arrive`, {}); if (res.status !== 200) throw new Error(`arrive ${res.status}`) },
    until
  })
  await ctx.close()
})

test('P11 sheet transitions', async ({ page }, testInfo) => {
  test.setTimeout(240000)
  await preparePerf(page)
  await signIn(page, 'ingrid')
  const week = weekStart(0)
  await page.goto(`/planner?door=4&week=${week}`); await settle(page, 2500)
  const id = await page.locator('c2-week-planner').evaluate(el => el.shadowRoot.querySelector('[part~=event]').getAttribute('data-key'))
  await measureAnimation(page, testInfo, 'P11', {
    samples: 4, durationMs: 900,
    reset: async () => { if (await page.locator('c2-sheet[open]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(800) } },
    action: async () => page.locator('c2-week-planner').evaluate((el, id) => el.shadowRoot.querySelector(`[part~=event][data-key="${id}"]`).click(), id)
  })
})

test('P12 settle forty charges', async ({ page }, testInfo) => {
  test.setTimeout(300000)
  await preparePerf(page)
  await signIn(page, 'ingrid')
  const rows = (await api(page, 'GET', '/detention')).body.rows
  const counts = {}
  for (const c of rows) counts[c.carrierId] = (counts[c.carrierId] ?? 0) + 1
  const carrier = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0]
  await page.goto(`/detention?carrier=${carrier}`); await settle(page, 2500)
  const checks = page.locator('c2-sheet c2-table').getByRole('checkbox')
  const available = (await checks.count()) - 1
  const take = Math.min(40, available)
  await measureInteraction(page, testInfo, 'P12', {
    samples: 15, warmup: 0, settleMs: 800,
    reset: async i => {
      if (i > 0) { await page.locator('c2-sheet c2-banner').getByRole('button', { name: 'Undo' }).click(); await page.waitForTimeout(1500) }
      for (let k = 1; k <= take; k++) await checks.nth(k).click()
    },
    action: async () => page.locator('c2-sheet c2-action-bar').getByRole('button', { name: 'Mark settled' }).click(),
    until: { selector: 'c2-sheet c2-banner', minCount: 1, timeoutMs: 20000 }
  })
  await page.locator('c2-sheet c2-banner').getByRole('button', { name: 'Undo' }).click().catch(() => {})
  testInfo.annotations.push({ type: 'selected', description: String(take) })
})
