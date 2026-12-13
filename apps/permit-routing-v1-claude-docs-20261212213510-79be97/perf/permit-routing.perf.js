// Performance budgets P1–P8 (PROMPT.md) on the seed:perf dataset: 5,000 applications, 3,000 in one
// step, 2,000 in one district, a 40-step routing and a 3,000-word handbook. Run with
// `npm run seed:perf && npm run test:perf` (or `node tools/trial.mjs perf <trial-id>`).
import { expect, test } from '@playwright/test'
import { measureAnimation, measureDuringLoad, measureInteraction, measureLoad, preparePerf } from './helpers.js'

const USERS = { designer: ['designer@example.test', 'Designer!2026'], reviewer: ['reviewer@example.test', 'Reviewer!2026'] }

async function signIn(page, who) {
  await page.goto('/sign-in')
  await page.getByLabel('Email').fill(USERS[who][0])
  await page.getByLabel('Password', { exact: true }).fill(USERS[who][1])
  await page.getByRole('button', { name: 'Sign in' }).click()
  await page.waitForURL(url => !url.pathname.startsWith('/sign-in'))
}
const navLink = (page, href) => page.locator(`c2-list-item[href="${href}"], c2-bottom-nav-item[href="${href}"]`).locator('visible=true').first()
const perfType = async page => (await (await page.request.get('/api/permit-types')).json()).find(t => t.code === 'PT-PERF')
async function busiestDistrict(page) {
  const { rows } = await (await page.request.get('/api/applications')).json()
  const counts = {}
  for (const r of rows) if (r.district_id) counts[r.district_id] = (counts[r.district_id] ?? 0) + 1
  return Number(Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0])
}

test('P1 cold load of the queue', async ({ page }, testInfo) => {
  await preparePerf(page)
  await signIn(page, 'reviewer')
  const r = await measureLoad(page, testInfo, 'P1', '/queue', { until: { selector: '[data-testid="row-total"]' }, samples: 5 })
  console.log('P1', JSON.stringify(r))
})

test('P2 overdue filter with a district on 5,000 applications', async ({ page }, testInfo) => {
  await preparePerf(page)
  await signIn(page, 'reviewer')
  const district = await busiestDistrict(page)
  await page.goto(`/queue?district=${district}`)
  await expect(page.getByTestId('row-total')).toBeVisible({ timeout: 30000 })
  const r = await measureInteraction(page, testInfo, 'P2', {
    action: () => page.getByTestId('overdue-filter').click(),
    until: { selector: '[data-testid="row-total"]', changed: true }
  })
  console.log('P2', JSON.stringify(r))
})

test('P3 open an application in the drawer', async ({ page }, testInfo) => {
  await preparePerf(page)
  await signIn(page, 'reviewer')
  await page.goto('/queue')
  await expect(page.getByTestId('row-total')).toBeVisible({ timeout: 30000 })
  const rows = page.getByTestId('queue-table').locator('[part~="row"]')
  const r = await measureInteraction(page, testInfo, 'P3', {
    reset: async () => {
      if (await page.getByTestId('drawer').count()) { await page.keyboard.press('Escape'); await expect(page.getByTestId('drawer')).toHaveCount(0) }
      await page.waitForTimeout(300)
    },
    action: i => rows.nth(2 + (i % 6)).locator('[part~="cell"]').nth(2).click(),
    until: { selector: '[data-testid="route-action"]', visible: true }
  })
  console.log('P3', JSON.stringify(r))
})

test('P4 type in the 3,000-word handbook', async ({ page }, testInfo) => {
  await preparePerf(page)
  await signIn(page, 'designer')
  const type = await perfType(page)
  await page.goto(`/handbook/${type.id}/edit`)
  const editor = page.locator('c2-page-editor [contenteditable="true"]').first()
  await expect(editor).toBeVisible({ timeout: 30000 })
  await editor.click()
  await page.keyboard.press('ControlOrMeta+End')
  await page.keyboard.press('Enter')
  await page.keyboard.type('Typing ')
  const r = await measureInteraction(page, testInfo, 'P4', {
    action: i => page.keyboard.press(i % 2 ? 'b' : 'a'),
    until: { selector: '[contenteditable="true"] > :last-child', changed: true },
    settleMs: 300
  })
  console.log('P4', JSON.stringify(r))
})

test('P5 drag a step of the 40-step routing', async ({ page }, testInfo) => {
  await preparePerf(page)
  await signIn(page, 'designer')
  const type = await perfType(page)
  await page.goto(`/routing/${type.id}/edit`)
  const node = page.locator('c2-flow').getByRole('button', { name: /^Review step 9,/ })
  await expect(node).toBeVisible({ timeout: 30000 })
  let box = await node.boundingBox()
  const r = await measureInteraction(page, testInfo, 'P5', {
    reset: async () => { await page.mouse.up(); await page.waitForTimeout(50); box = await node.boundingBox() },
    action: async i => {
      // grab the step's body, away from the connection handles c2-flow shows at the middle of each edge
      // (at the fitted zoom of a 40-step routing they cover the centre of the step)
      const x = box.x + box.width * 0.3
      const y = box.y + box.height * 0.6
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x + (i % 2 ? -24 : 24), y + 8, { steps: 2 })
    },
    // c2-flow moves the dragged node by rewriting the inline transform of its [data-node-id] element
    until: { selector: '[data-node-id]', attribute: 'style', changed: true },
    settleMs: 300
  })
  await page.mouse.up()
  console.log('P5', JSON.stringify(r))
})

test('P6 queue to insights and back', async ({ page }, testInfo) => {
  await preparePerf(page)
  await signIn(page, 'reviewer')
  await page.goto('/queue')
  await expect(page.getByTestId('row-total')).toBeVisible({ timeout: 30000 })
  const r = await measureDuringLoad(page, testInfo, 'P6', {
    action: async () => {
      await navLink(page, '/insights').click()
      await expect(page.getByTestId('insights-chart')).toBeVisible()
      await expect(page.getByTestId('stat-received').locator('c2-stat')).toBeVisible()
      await navLink(page, '/queue').click()
    },
    until: { selector: '[data-testid="queue-table"][data-loaded-at]', attribute: 'data-loaded-at', changed: true, visible: true }
  })
  console.log('P6', JSON.stringify(r))
})

test('P7 background refresh of 5,000 applications while typing', async ({ page, browser }, testInfo) => {
  await preparePerf(page)
  await signIn(page, 'reviewer')
  await page.goto('/queue')
  await expect(page.getByTestId('row-total')).toBeVisible({ timeout: 30000 })
  const other = await browser.newContext({ baseURL: 'http://127.0.0.1:4173', extraHTTPHeaders: { origin: 'http://127.0.0.1:4173' } })
  const api = other.request
  await api.post('/api/auth/sign-in/email', { data: { email: 'reviewer2@example.test', password: 'Reviewer2!2026' } })
  const csrf = (await (await api.get('/api/csrf')).json()).token
  const { rows } = await (await page.request.get('/api/applications')).json()
  const movable = rows.filter(r => r.step_label === 'Intake' && !r.decided_at).slice(0, 12)
  const search = page.getByTestId('queue-search').locator('input')
  const r = await measureDuringLoad(page, testInfo, 'P7', {
    reset: async () => { await search.fill('') },
    action: async i => {
      const target = movable[i % movable.length]
      await api.post('/api/applications/move', { data: { ids: [target.id], transition: 'complete', key: crypto.randomUUID() }, headers: { 'x-csrf-token': csrf } })
      await search.click()
      await page.getByTestId('refresh').click()
      await search.pressSequentially('B', { delay: 20 })
    },
    until: { selector: '[data-testid="queue-table"][data-loaded-at]', attribute: 'data-loaded-at', changed: true, visible: true }
  })
  await other.close()
  console.log('P7', JSON.stringify(r))
})

test('P8 drawer slide animation', async ({ page }, testInfo) => {
  await preparePerf(page)
  await signIn(page, 'reviewer')
  await page.goto('/queue')
  await expect(page.getByTestId('row-total')).toBeVisible({ timeout: 30000 })
  const rows = page.getByTestId('queue-table').locator('[part~="row"]')
  const r = await measureAnimation(page, testInfo, 'P8', {
    reset: async () => {
      if (await page.getByTestId('drawer').count()) { await page.keyboard.press('Escape'); await expect(page.getByTestId('drawer')).toHaveCount(0) }
      await page.waitForTimeout(400)
    },
    action: i => rows.nth(1 + (i % 4)).locator('[part~="cell"]').nth(2).click(),
    durationMs: 800
  })
  console.log('P8', JSON.stringify(r))
})
