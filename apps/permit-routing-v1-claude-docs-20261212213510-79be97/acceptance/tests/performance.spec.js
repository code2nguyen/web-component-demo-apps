// Performance P1–P8 from case.json, measured on the perf dataset (README: SEED_MODE=perf / npm run seed:perf).
// Runs only when C2N_PERF_JSON is set, desktop project, 4x CPU throttling (perf-helpers.js).
import { test, expect, request as pwRequest } from '@playwright/test'
import { preparePerf, measureLoad, measureInteraction, measureDuringLoad, measureAnimation } from './perf-helpers.js'
import { signIn, apiJson, LOGIN, PASSWORD } from './app.js'

test.skip(!process.env.C2N_PERF_JSON, 'performance runs only with C2N_PERF_JSON')
test.describe.configure({ mode: 'serial' })
test.setTimeout(600000)

const ROWS = { selector: '[data-row-key]', minCount: 3 }

async function queueReady(page, url = '/queue') {
  await page.goto(url)
  await expect.poll(() => page.locator('c2-group-table [data-row-key]').count(), { timeout: 30000 }).toBeGreaterThan(2)
}

test('P1 cold load of the queue', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop')
  await signIn(page, 'reviewer')
  await preparePerf(page)
  // Rows and group bands live in the group table's shadow root; measureLoad matches light DOM only,
  // so a tiny per-frame watcher marks <html> once a group band with its count and 3 rows are painted.
  await page.addInitScript(() => {
    const tick = () => {
      const t = document.querySelector('c2-group-table')
      const sr = t?.shadowRoot
      if (sr && sr.querySelector('.row--group') && [...sr.querySelectorAll('[data-row-key]')].filter(r => r.getClientRects().length).length >= 3) document.documentElement.setAttribute('data-queue-ready', '')
      else requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })
  const r = await measureLoad(page, testInfo, 'P1', '/queue', { until: { selector: 'html[data-queue-ready]' }, samples: 5 })
  console.log('P1', JSON.stringify(r))
})

test('P2 overdue filter plus district', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop')
  await signIn(page, 'reviewer')
  await preparePerf(page)
  const apps = await apiJson(page, '/api/applications')
  const counts = {}
  for (const r of apps.rows) counts[r.district] = (counts[r.district] ?? 0) + 1
  const district = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0]
  const r = await measureInteraction(page, testInfo, 'P2', {
    samples: 16, warmup: 1,
    // The district is chosen first (not timed: it is a type-ahead pick), then the overdue filter is the measured input.
    reset: async () => {
      await queueReady(page)
      const dInput = page.locator('c2-autocomplete[data-testid="district-filter"] input')
      await dInput.click()
      await dInput.fill(district.slice(0, 6))
      await page.locator('c2-autocomplete[data-testid="district-filter"] c2-list-item', { hasText: district }).first().click()
      await expect(page.locator('c2-chip')).toHaveCount(1)
      await expect.poll(() => page.locator('c2-group-table [data-row-key]').count(), { timeout: 20000 }).toBeGreaterThan(0)
      await page.waitForTimeout(500)
    },
    action: async () => { await page.locator('c2-switch[data-testid="overdue-filter"]').click() },
    until: { selector: '[data-testid="group-count"], [part~="group-count"], .row--group', changed: true, timeoutMs: 20000 }
  })
  console.log('P2', JSON.stringify(r))
})

test('P3 open an application drawer', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop')
  await signIn(page, 'reviewer')
  await preparePerf(page)
  await queueReady(page)
  const r = await measureInteraction(page, testInfo, 'P3', {
    samples: 16, warmup: 1,
    reset: async i => {
      if (await page.locator('#drawer-host c2-sheet').count()) { await page.keyboard.press('Escape'); await expect(page.locator('#drawer-host c2-sheet')).toHaveCount(0) }
    },
    action: async i => { await page.locator('c2-group-table [data-row-key] [part~="cell-applicant_name"]').nth(i % 3).click() },
    until: { selector: '#drawer-host c2-sheet c2-tab', minCount: 2, timeoutMs: 20000 }
  })
  console.log('P3', JSON.stringify(r))
})

test('P4 typing in a 3,000-word handbook', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop')
  await signIn(page, 'designer')
  const types = await apiJson(page, '/api/permit-types')
  const big = []
  for (const t of types) { const d = await apiJson(page, `/api/permit-types/${t.id}`); if ((d.graph?.nodes?.length ?? 0) >= 40) big.push(d) }
  expect(big.length, 'a 40-step permit type from the perf seed').toBeGreaterThan(0)
  await preparePerf(page)
  await page.goto(`/handbook/${big[0].id}/edit`)
  const editor = page.locator('c2-page-editor')
  await expect(editor).toBeVisible()
  const words = await page.evaluate(() => String(document.querySelector('c2-page-editor')?.value ?? '').split(/\s+/).filter(Boolean).length)
  console.log('P4 words', words)
  // Put the caret at the end of the first paragraph-like block.
  await page.locator('c2-page-editor p').first().click().catch(async () => editor.click())
  await page.keyboard.press('End')
  const r = await measureInteraction(page, testInfo, 'P4', {
    samples: 20, warmup: 2, settleMs: 300,
    action: async i => { await page.keyboard.type(String.fromCharCode(97 + (i % 26))) },
    until: { selector: '[contenteditable="true"]', changed: true, timeoutMs: 5000 }
  })
  console.log('P4', JSON.stringify(r))
  // Do not save the typed characters.
  await page.keyboard.press(process.platform === 'darwin' ? 'Meta+z' : 'Control+z')
})

test('P5 drag a step of a 40-step routing', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop')
  await signIn(page, 'designer')
  const types = await apiJson(page, '/api/permit-types')
  let big = null
  for (const t of types) { const d = await apiJson(page, `/api/permit-types/${t.id}`); if ((d.graph?.nodes?.length ?? 0) >= 40) { big = d; break } }
  expect(big).toBeTruthy()
  await preparePerf(page)
  await page.goto(`/routing/${big.id}/edit`)
  const nodes = page.locator('c2-flow [data-node-id]')
  await expect.poll(() => nodes.count(), { timeout: 30000 }).toBeGreaterThan(39)
  // Zoom to a readable scale, then drag a step whose centre is not covered by another node.
  await page.waitForTimeout(1500)
  for (let k = 0; k < 3; k++) await page.locator('c2-icon-button[aria-label="Zoom in"]').click()
  await page.waitForTimeout(2000)
  const id = await page.evaluate(() => {
    const flow = document.querySelector('c2-flow')
    const box = flow.getBoundingClientRect()
    for (const n of flow.shadowRoot.querySelectorAll('[data-node-id]')) {
      const r = n.getBoundingClientRect()
      const cx = r.x + r.width / 2, cy = r.y + r.height / 2
      if (cx < box.x + 120 || cx > box.right - 120 || cy < box.y + 120 || cy > box.bottom - 60) continue
      const hit = flow.shadowRoot.elementFromPoint(cx, cy)?.closest?.('[data-node-id]')
      if (hit === n) return n.getAttribute('data-node-id')
    }
    return null
  })
  expect(id, 'a step free to drag').toBeTruthy()
  const node = page.locator(`c2-flow [data-node-id="${id}"]`)
  // Each sample: press on the step and move the pointer 30px in one move (the harness starts timing at
  // pointerdown); done when the step's transform follows. The release happens in the next reset (not timed).
  let pressed = false
  const r = await measureInteraction(page, testInfo, 'P5', {
    samples: 20, warmup: 2, settleMs: 300,
    reset: async () => {
      if (pressed) { await page.mouse.up(); pressed = false; await page.mouse.move(5, 5); await page.waitForTimeout(1200) }
      const b = await node.boundingBox()
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
      await page.waitForTimeout(200)
    },
    action: async i => {
      const b = await node.boundingBox()
      await page.mouse.down(); pressed = true
      await page.mouse.move(b.x + b.width / 2 + (i % 2 ? -30 : 30), b.y + b.height / 2 + (i % 2 ? -6 : 6))
    },
    until: { selector: `[data-node-id="${id}"]`, attribute: 'style', changed: true, timeoutMs: 5000 }
  })
  if (pressed) await page.mouse.up()
  console.log('P5', JSON.stringify(r))
})

test('P6 queue to insights and back', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop')
  await signIn(page, 'reviewer')
  await preparePerf(page)
  await queueReady(page)
  const link = href => page.locator(`a[href="${href}"]:visible, c2-nav-item[href="${href}"]:visible, [href="${href}"]:visible`).first()
  const toIns = await measureDuringLoad(page, testInfo, 'P6', {
    samples: 8, warmup: 1,
    reset: async () => { if (!page.url().endsWith('/queue')) await queueReady(page) },
    action: async () => { await link('/insights').click() },
    until: { selector: 'c2-area-chart', visible: true, timeoutMs: 20000 }
  })
  console.log('P6 to insights', JSON.stringify(toIns))
  const back = await measureDuringLoad(page, testInfo, 'P6-back', {
    samples: 8, warmup: 1,
    reset: async () => { await page.goto('/insights'); await expect(page.locator('c2-area-chart')).toBeVisible({ timeout: 20000 }) },
    action: async () => { await link('/queue').click() },
    until: { ...ROWS, timeoutMs: 20000 }
  })
  console.log('P6 back', JSON.stringify(back))
})

test('P7 queue refresh while typing, with a move from another session', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop')
  await signIn(page, 'reviewer')
  await preparePerf(page)
  await queueReady(page)
  const other = await pwRequest.newContext({ baseURL: testInfo.project.use.baseURL })
  await other.post('/api/auth/sign-in/email', { data: { email: LOGIN.reviewer2, password: PASSWORD.reviewer2 } })
  const tok = (await (await other.get('/api/csrf')).json()).token
  const search = page.locator('c2-search-field input')
  const r = await measureDuringLoad(page, testInfo, 'P7', {
    samples: 8, warmup: 1,
    reset: async i => {
      await search.fill('')
      const api = await apiJson(page, '/api/applications')
      expect(api.rows.length, 'perf dataset loaded').toBeGreaterThan(4000)
      const firstGroup = (await page.evaluate(() => document.querySelector('c2-group-table').shadowRoot.querySelector('.row--group')?.getAttribute('data-group-key') ?? '')).replace(/^step_label=/, '')
      const victim = api.rows.find((r, k) => r.step_label === firstGroup && k > i * 3 && (api.transitions[`${r.permit_type_id}:${r.step_id}`] ?? []).some(t => !t.refusal))
      const tr = api.transitions[`${victim.permit_type_id}:${victim.step_id}`].find(t => !t.refusal)
      const mv = await other.post('/api/applications/move', { data: { ids: [victim.id], transition: tr.label, key: `p7-${Date.now()}-${i}` }, headers: { 'x-csrf-token': tok } })
      expect(mv.ok()).toBe(true)
      await search.click()
    },
    action: async () => {
      await page.locator('c2-icon-button[data-testid="refresh"]').click()
      await search.focus()
      await page.keyboard.type('a', { delay: 30 })
      await page.keyboard.press('Backspace')
    },
    until: { selector: '.row--group', changed: true, timeoutMs: 20000 }
  })
  await other.dispose()
  console.log('P7', JSON.stringify(r))
})

test('P8 drawer slide transition', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop')
  await signIn(page, 'reviewer')
  await preparePerf(page)
  await queueReady(page)
  const sheet = page.locator('#drawer-host c2-sheet')
  const r = await measureAnimation(page, testInfo, 'P8', {
    samples: 5, durationMs: 1000,
    reset: async () => { if (await sheet.count()) { await page.keyboard.press('Escape'); await expect(sheet).toHaveCount(0) } },
    action: async i => { await page.locator('c2-group-table [data-row-key] [part~="cell-applicant_name"]').nth(i % 3).click() }
  })
  console.log('P8 open', JSON.stringify(r))
  const c = await measureAnimation(page, testInfo, 'P8-close', {
    samples: 5, durationMs: 1000,
    reset: async i => { if (!(await sheet.count())) { await page.locator('c2-group-table [data-row-key] [part~="cell-applicant_name"]').nth(i % 3).click(); await expect(sheet).toBeVisible(); await page.waitForTimeout(600) } },
    action: async () => { await page.keyboard.press('Escape') }
  })
  console.log('P8 close', JSON.stringify(c))
})
