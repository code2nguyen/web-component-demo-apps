// Edge cases E1–E10: racing, slow and failing responses, double submits, history, boundaries and
// overflow, reproduced deterministically with e2e/chaos.js against the real server and seeded data.
import { expect, test } from '@playwright/test'
import { apiAs, signIn, createType, registerApp, moveApp, uniq, flowNode, graphOf, clearMailbox, mailbox, noHorizontalScroll, USERS } from './helpers.js'
import { outOfOrder, delayResponses, failResponses, holdResponses, countRequests, watchErrors, auditOverflow } from './chaos.js'
import { table, bodyRows, groupBands, rowRefs, groupCounts, expectedCounts } from './queue-helpers.js'
import { pickCountry, choosePermitType, chooseDistrict, typeDate } from './form-helpers.js'

const QUEUE_API = /\/api\/applications\?/
const search = page => page.getByTestId('queue-search').locator('input')
const navTo = (page, href) => page.locator(`c2-list-item[href="${href}"], c2-bottom-nav-item[href="${href}"]`).locator('visible=true').first().click()
const openChipsOverflow = async page => {
  const more = page.locator('c2-chip-group').getByRole('button', { name: /more/ })
  if (await more.isVisible().catch(() => false)) await more.click()
}
const toggleGroup = async (page, step) => {
  // the band's own expand/collapse button is the closest [aria-expanded] ancestor-sibling of the label
  const band = page.locator(`[data-testid="group-label"][data-step="${step}"]`)
  await band.evaluate(el => {
    for (let n = el; n; n = n.parentElement ?? n.getRootNode?.().host) {
      const btn = n.matches?.('[aria-expanded]') ? n : n.querySelector?.(':scope > [aria-expanded]')
      if (btn) { btn.click(); return }
    }
    throw new Error('no group toggle')
  })
}

test('E1 typing over in-flight searches shows only the results of the final text', async ({ page }) => {
  test.setTimeout(90000)
  const errors = watchErrors(page)
  const reviewer = await apiAs('reviewer')
  await signIn(page, 'reviewer', '/queue')
  await expect(bodyRows(page).first()).toBeVisible()
  const initial = await page.getByTestId('row-total').textContent()
  const stats = await outOfOrder(page, /\/api\/applications\?.*q=/, { firstMs: 1600, stepMs: 300 })
  await page.evaluate(() => {
    window.__totals = []
    const el = document.querySelector('[data-testid="row-total"]')
    new MutationObserver(() => window.__totals.push(el.textContent)).observe(el, { childList: true, characterData: true, subtree: true })
  })
  await search(page).click()
  await search(page).pressSequentially('église', { delay: 35 })
  await search(page).press('Backspace')
  await search(page).press('Backspace')
  await search(page).pressSequentially('se', { delay: 35 })
  await expect(search(page)).toHaveValue('église')
  const final = (await reviewer.get(`/api/applications?q=${encodeURIComponent('église')}`)).body.rows
  expect(final.length).toBeGreaterThan(0)
  await expect(page.getByTestId('row-total')).toHaveText(`${final.length} applications`)
  await expect.poll(() => stats.delivered + stats.cancelled, { timeout: 10000 }).toBe(stats.requests)
  await page.waitForTimeout(400)
  await expect(page.getByTestId('row-total')).toHaveText(`${final.length} applications`)
  expect(await groupCounts(page)).toEqual(expectedCounts(final))
  const refs = await rowRefs(page)
  for (const ref of refs) expect(final.map(r => r.reference)).toContain(ref)
  const seen = [...new Set((await page.evaluate(() => window.__totals)).map(t => t.trim()).filter(Boolean))]
  for (const t of seen) expect([initial.trim(), `${final.length} applications`]).toContain(t)
  await expect(page).toHaveURL(/q=%C3%A9glise|q=église/)
  errors.expectNone()
  await reviewer.dispose()
})

test('E2 rapid filter churn ends in one consistent state that survives a reload', async ({ page }) => {
  test.setTimeout(120000)
  const errors = watchErrors(page)
  const reviewer = await apiAs('reviewer')
  const overdue = (await reviewer.get('/api/applications?overdue=1')).body.rows
  const byDistrict = {}
  for (const r of overdue) if (r.district) byDistrict[r.district] = (byDistrict[r.district] ?? 0) + 1
  const district = Object.entries(byDistrict).sort((a, b) => b[1] - a[1])[0][0]
  const types = (await reviewer.get('/api/permit-types')).body
  const busiest = types.find(t => t.id === 1) ?? types[0]
  await signIn(page, 'reviewer', '/queue')
  await expect(bodyRows(page).first()).toBeVisible()

  // quickly: permit type, district, overdue only, sort by due date, collapse two groups, clear the permit type
  await page.getByTestId('type-filter').click()
  await page.locator('c2-list-item', { hasText: busiest.name }).first().click()
  await page.getByTestId('district-filter').locator('input').fill(district)
  await page.getByTestId('district-filter').getByText(district, { exact: true }).first().click()
  await page.getByTestId('overdue-filter').click()
  await table(page).getByRole('columnheader', { name: /Due/ }).click()
  await openChipsOverflow(page)
  await page.getByTestId('filter-chip').filter({ hasText: busiest.name }).getByRole('button').click()
  const expected = (await reviewer.get(`/api/applications?overdue=1&district=${new URL(page.url()).searchParams.get('district')}`)).body.rows
  await expect(page.getByTestId('row-total')).toHaveText(`${expected.length} applications`)
  const steps = Object.keys(expectedCounts(expected))
  for (const step of steps.slice(0, 2)) await toggleGroup(page, step)
  await expect.poll(() => new URL(page.url()).searchParams.get('closed')?.split('|').length ?? 0).toBe(Math.min(2, steps.length))

  const snapshot = async () => ({
    url: Object.fromEntries([...new URL(page.url()).searchParams].filter(([k]) => k !== 'open').sort()),
    total: await page.getByTestId('row-total').textContent(),
    counts: await groupCounts(page),
    rows: await rowRefs(page),
    // the sort in the URL is what the table applies: header state and row order
    dueSort: await table(page).getByRole('columnheader', { name: /^Due/ }).getAttribute('aria-sort')
  })
  const before = await snapshot()
  expect(before.url.type).toBeUndefined()
  expect(before.url.overdue).toBe('1')
  expect(before.url.sort).toBe('due_at:asc')
  expect(before.dueSort).toBe('ascending')
  expect(before.counts).toEqual(expectedCounts(expected))
  await page.reload()
  await expect(page.getByTestId('row-total')).toHaveText(`${expected.length} applications`)
  await expect.poll(async () => (await snapshot()).rows.length).toBe(before.rows.length)
  expect(await snapshot()).toEqual(before)
  await openChipsOverflow(page)
  await expect(page.getByTestId('filter-chip')).toHaveCount(2)
  errors.expectNone()
  await reviewer.dispose()
})

test('E3 switching to a routing while the queue loads never shows queue data there', async ({ page }) => {
  test.setTimeout(90000)
  const errors = watchErrors(page)
  const designer = await apiAs('designer')
  const reviewer = await apiAs('reviewer')
  const type = await createType(designer, { name: uniq('E3 switch') })
  await registerApp(reviewer, type.id)
  await signIn(page, 'reviewer', '/insights')
  const held = await holdResponses(page, QUEUE_API)
  await navTo(page, '/queue')
  await expect(table(page)).toHaveAttribute('loading', '')
  await expect.poll(() => held.held).toBeGreaterThan(0)
  await navTo(page, '/routing')
  await page.locator('c2-search-field').locator('input').fill(type.name)
  await page.locator('c2-list-item', { hasText: type.name }).first().click()
  await expect(flowNode(page, 'Zoning review')).toBeVisible()
  held.release()
  await page.waitForTimeout(800)
  await expect(page).toHaveURL(new RegExp(`/routing/${type.id}$`))
  await expect(table(page)).toHaveCount(0)
  await expect(page.getByTestId('queue-error')).toHaveCount(0)
  await expect(page.locator('c2-toast-region')).not.toContainText(/failed|error/i)
  await page.unroute(QUEUE_API)
  await navTo(page, '/queue')
  const all = (await reviewer.get('/api/applications')).body.rows
  await expect(page.getByTestId('row-total')).toHaveText(`${all.length} applications`)
  expect(await groupCounts(page)).toEqual(expectedCounts(all))
  errors.expectNone()
  await designer.dispose(); await reviewer.dispose()
})

test('E4 a background refresh keeps selection, typed text, focus, collapsed groups and scroll', async ({ page }) => {
  test.setTimeout(90000)
  const errors = watchErrors(page)
  const designer = await apiAs('designer')
  const reviewer = await apiAs('reviewer')
  const other = await apiAs('reviewer2')
  const type = await createType(designer, { name: uniq('E4 refresh') })
  const apps = []
  for (let i = 0; i < 6; i++) apps.push(await registerApp(reviewer, type.id))
  await moveApp(reviewer, apps[5].id, 'complete')
  await signIn(page, 'reviewer', `/queue?type=${type.id}`)
  await expect(page.getByTestId('row-total')).toHaveText('6 applications')
  for (const a of apps.slice(0, 3)) await bodyRows(page).filter({ hasText: a.reference }).getByRole('checkbox').click()
  await expect(page.getByTestId('action-bar')).toHaveAttribute('count', '3')
  await toggleGroup(page, 'Zoning review')
  await expect(page).toHaveURL(/closed=Zoning/)
  await search(page).click()
  await search(page).pressSequentially('BP-20', { delay: 40 })
  await expect(page).toHaveURL(/q=BP-20/)
  await expect(page.getByTestId('row-total')).toHaveText('6 applications')
  await search(page).pressSequentially('2', { delay: 40 })
  const scrollBefore = await page.evaluate(() => [scrollX, scrollY, document.querySelector('[data-testid="queue-table"]')?.shadowRoot?.querySelector('[part~="viewport"]')?.scrollTop ?? 0])
  const refsBefore = await rowRefs(page)

  await moveApp(other, apps[4].id, 'complete')
  await page.evaluate(() => window.__queueRefresh())
  await expect.poll(() => groupCounts(page).then(c => c['Zoning review']?.count)).toBe(2)
  await expect(search(page)).toHaveValue('BP-202')
  await expect(search(page)).toBeFocused()
  await expect(page.getByTestId('action-bar')).toHaveAttribute('count', '3')
  await expect(page).toHaveURL(/closed=Zoning/)
  expect(await page.evaluate(() => [scrollX, scrollY, document.querySelector('[data-testid="queue-table"]')?.shadowRoot?.querySelector('[part~="viewport"]')?.scrollTop ?? 0])).toEqual(scrollBefore)
  // the other rows keep their order; only the moved application left its group
  expect((await rowRefs(page)).filter(r => r !== apps[4].reference)).toEqual(refsBefore.filter(r => r !== apps[4].reference))
  errors.expectNone()
  await designer.dispose(); await reviewer.dispose(); await other.dispose()
})

test('E5 double submits record one application, one move and one version with one email each', async ({ page, browser }) => {
  test.setTimeout(150000)
  const errors = watchErrors(page)
  const designer = await apiAs('designer')
  const reviewer = await apiAs('reviewer')
  const type = await createType(designer, { name: uniq('E5 repeat') })

  // double-click Register
  await signIn(page, 'reviewer', '/applications/new')
  const applicant = uniq('E5 Double Click')
  await choosePermitType(page, type.name)
  await page.getByTestId('applicant-name').locator('input').fill(applicant)
  await pickCountry(page, 'FR')
  const address = page.getByTestId('address')
  await address.getByRole('textbox', { name: 'Address', exact: true }).fill('3 Place Bellecour')
  await address.getByRole('textbox', { name: 'Postal code' }).fill('69002')
  await address.getByRole('textbox', { name: 'City' }).fill('Lyon')
  const district = (await designer.get('/api/districts?q=a')).body[0]
  await chooseDistrict(page, district.name, district.name)
  await typeDate(page, '02', '03', '2026')
  const posts = countRequests(page, '**/api/applications', 'POST')
  await page.getByTestId('register').dblclick()
  await expect(page).toHaveURL(/\/queue\?open=\d+/)
  await page.waitForTimeout(500)
  expect(posts.count).toBe(1)
  const created = (await reviewer.get(`/api/applications?q=${encodeURIComponent(applicant)}`)).body.rows
  expect(created).toHaveLength(1)

  // Enter twice on a routing action in the drawer
  const id = created[0].id
  const moves = countRequests(page, '**/api/applications/move', 'POST')
  const action = page.getByTestId('drawer').getByTestId('route-action').first()
  await expect(action).toBeVisible()
  await action.focus()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('drawer-step')).toHaveText('Zoning review')
  await page.waitForTimeout(600)
  expect(moves.count).toBe(1)
  const detail = (await reviewer.get(`/api/applications/${id}`)).body
  expect(detail.activity.filter(a => a.action === 'routed')).toHaveLength(1)

  // double-click Publish on a valid routing: one version, one email per reviewer
  const ctx = await browser.newContext({ baseURL: 'http://127.0.0.1:4173', viewport: page.viewportSize() })
  const dpage = await ctx.newPage()
  await signIn(dpage, 'designer', `/routing/${type.id}/edit`)
  await expect(flowNode(dpage, 'Zoning review')).toBeVisible()
  const versionBefore = (await designer.get(`/api/permit-types/${type.id}`)).body.publishedVersion
  await clearMailbox()
  const publishes = countRequests(dpage, '**/api/permit-types/*/publish', 'POST')
  await dpage.getByTestId('publish').dblclick()
  await expect(dpage.getByTestId('published-badge')).toContainText(`v${versionBefore + 1}`)
  await dpage.waitForTimeout(800)
  expect(publishes.count).toBe(1)
  expect((await designer.get(`/api/permit-types/${type.id}`)).body.publishedVersion).toBe(versionBefore + 1)
  await expect.poll(async () => (await mailbox()).filter(m => m.subject === `Routing published: ${type.name} – version ${versionBefore + 1}`).length, { timeout: 10000 }).toBe(2)
  await dpage.waitForTimeout(500)
  const mails = (await mailbox()).filter(m => m.subject.includes(type.name))
  expect(mails.map(m => m.to[0].address).sort()).toEqual([USERS.reviewer.email, USERS.reviewer2.email].sort())
  await ctx.close()
  errors.expectNone()
  await designer.dispose(); await reviewer.dispose()
})

test('E6 on a slow network placeholders hold the space, controls answer and actions wait for data', async ({ page }) => {
  test.setTimeout(120000)
  const errors = watchErrors(page)
  const designer = await apiAs('designer')
  const reviewer = await apiAs('reviewer')
  const type = await createType(designer, { name: uniq('E6 slow') })
  const app = await registerApp(reviewer, type.id)
  await signIn(page, 'reviewer', `/queue?type=${type.id}`)
  await expect(bodyRows(page).first()).toBeVisible()
  await navTo(page, '/insights')
  await expect(page.getByTestId('insights-chart')).toBeVisible()
  await delayResponses(page, /\/api\//, 2500)
  // CLS as browsers define it: the largest session window of shifts (gaps under 1 s, at most 5 s long)
  await page.evaluate(() => {
    window.__cls = 0
    let win = { start: 0, last: 0, value: 0 }
    new PerformanceObserver(list => {
      for (const e of list.getEntries()) {
        if (e.hadRecentInput) continue
        if (e.startTime - win.last > 1000 || e.startTime - win.start > 5000) win = { start: e.startTime, last: e.startTime, value: 0 }
        win.value += e.value
        win.last = e.startTime
        ;(window.__shifts ??= []).push([Math.round(e.startTime), +e.value.toFixed(3), e.sources.map(x => { const n = x.node?.nodeType === 3 ? x.node.parentElement : x.node; return `${n ? n.localName + '.' + (n.className?.split?.(' ')[0] ?? '') + '#' + (n.dataset?.testid ?? '') : '?'} ${Math.round(x.previousRect.x)},${Math.round(x.previousRect.y)}→${Math.round(x.currentRect.y)} ${Math.round(x.previousRect.width)}x${Math.round(x.previousRect.height)}→${Math.round(x.currentRect.height)}` })])
        window.__cls = Math.max(window.__cls, win.value)
      }
    }).observe({ type: 'layout-shift', buffered: false })
  })

  // queue: the table shows its loading placeholder at once; the overdue switch answers while loading
  await page.goBack()
  await expect(table(page)).toHaveAttribute('loading', '', { timeout: 1000 })
  await expect(page.getByTestId('queue-skeleton')).toBeVisible({ timeout: 1000 })
  const t0 = Date.now()
  await page.getByTestId('overdue-filter').click()
  await expect(page.getByTestId('overdue-filter')).toHaveJSProperty('checked', true)
  expect(Date.now() - t0).toBeLessThan(1000)
  await page.getByTestId('overdue-filter').click()
  await expect(bodyRows(page).first()).toBeVisible({ timeout: 15000 })

  // drawer: a skeleton the size of the content; no routing action until the application arrives
  await bodyRows(page).filter({ hasText: app.reference }).locator('[part~="cell"]').nth(2).click()
  await expect(page.getByTestId('drawer').locator('.drawer-loading')).toBeVisible({ timeout: 1000 })
  await expect(page.getByTestId('drawer').getByTestId('route-action')).toHaveCount(0)
  await expect(page.getByTestId('drawer').getByTestId('route-action')).toBeVisible({ timeout: 15000 })

  // handbook and routing: placeholders first, then the content without a jump
  await page.getByTestId('drawer').locator('c2-tab', { hasText: 'Handbook' }).click()
  await expect(page.getByTestId('drawer-handbook')).toBeVisible({ timeout: 15000 })
  await page.getByTestId('drawer-handbook').locator('c2-link-button').click()
  await expect(page.locator('[aria-busy="true"] c2-skeleton').first()).toBeVisible({ timeout: 1000 })
  await expect(page.getByText('Compare the plans with the zoning rules.')).toBeVisible({ timeout: 15000 })
  await page.goBack()
  await expect(page.getByTestId('drawer').getByTestId('open-routing')).toBeVisible({ timeout: 15000 })
  await page.getByTestId('drawer').getByTestId('open-routing').click()
  await expect(page.locator('.canvas-loading')).toBeVisible({ timeout: 1000 })
  await expect(flowNode(page, 'Zoning review')).toBeVisible({ timeout: 15000 })
  const cls = await page.evaluate(() => window.__cls)
  expect(cls, `layout shift while data arrived ${JSON.stringify(await page.evaluate(() => window.__shifts))}`).toBeLessThan(0.1)
  errors.expectNone()
  await designer.dispose(); await reviewer.dispose()
})

test('E7 failed saves keep the edits with a clear notice, the failed bulk move rolls back, retries apply once', async ({ page }) => {
  test.setTimeout(150000)
  const errors = watchErrors(page)
  const designer = await apiAs('designer')
  const reviewer = await apiAs('reviewer')
  const type = await createType(designer, { name: uniq('E7 errors') })

  // routing draft save fails once
  await signIn(page, 'designer', `/routing/${type.id}/edit`)
  await flowNode(page, 'Public notice').click()
  const inspector = page.getByTestId('inspector')
  const name = inspector.getByRole('textbox', { name: 'Step name' })
  await failResponses(page, /\/api\/permit-types\/\d+\/draft$/, { status: 500, method: 'PUT' })
  await name.fill('Public notice – 30 days')
  await page.getByTestId('inspector-save-bar').getByRole('button', { name: 'Save' }).click()
  const saveError = page.getByTestId('save-error')
  await expect(saveError).toBeVisible()
  await expect(saveError).toHaveAttribute('heading', 'The draft is not saved')
  await expect(flowNode(page, 'Public notice – 30 days')).toBeVisible()
  expect((await graphOf(designer, type.id)).nodes.find(n => n.id === 'notice').label).toBe('Public notice')
  await saveError.getByRole('button', { name: 'Retry saving' }).click()
  await expect(saveError).toHaveCount(0)
  await expect.poll(async () => (await graphOf(designer, type.id)).nodes.filter(n => n.label === 'Public notice – 30 days').length).toBe(1)
  await page.unroute(/\/api\/permit-types\/\d+\/draft$/)

  // handbook autosave fails once
  await page.goto(`/handbook/${type.id}/edit`)
  const editor = page.locator('c2-page-editor [contenteditable="true"]').first()
  await expect(editor).toBeVisible()
  await failResponses(page, /\/api\/permit-types\/\d+\/handbook$/, { status: 500, method: 'PUT' })
  await editor.click()
  await page.keyboard.press('ControlOrMeta+End')
  await page.keyboard.press('Enter')
  await page.keyboard.type('Unsaved sentence about parking.')
  const hbError = page.getByTestId('save-error')
  await expect(hbError).toBeVisible({ timeout: 10000 })
  await expect(hbError).toHaveAttribute('heading', 'The handbook is not saved')
  await expect(editor).toContainText('Unsaved sentence about parking.')
  await hbError.getByRole('button', { name: 'Retry saving' }).click()
  await expect(hbError).toHaveCount(0)
  await expect.poll(async () => (await designer.get(`/api/permit-types/${type.id}/handbook`)).body.draft).toContain('Unsaved sentence about parking.')
  expect(((await designer.get(`/api/permit-types/${type.id}/handbook`)).body.draft.match(/Unsaved sentence about parking\./g) ?? []).length).toBe(1)
  await page.unroute(/\/api\/permit-types\/\d+\/handbook$/)

  // bulk move times out, rolls back; the retry moves each application once
  const a = await registerApp(reviewer, type.id)
  const b = await registerApp(reviewer, type.id)
  await signIn(page, 'reviewer', `/queue?type=${type.id}`)
  await expect(page.getByTestId('row-total')).toHaveText('2 applications')
  await failResponses(page, '**/api/applications/move', { timeout: true, method: 'POST' })
  for (const x of [a, b]) await bodyRows(page).filter({ hasText: x.reference }).getByRole('checkbox').click()
  await page.getByTestId('bulk-transition').filter({ hasText: 'complete' }).click()
  await expect(page.locator('c2-toast-region:not([inline])')).toContainText('The bulk move was rolled back')
  await expect.poll(() => groupCounts(page).then(c => c.Intake?.count)).toBe(2)
  await expect(page.getByTestId('action-bar')).toHaveAttribute('count', '2')
  await page.getByTestId('bulk-transition').filter({ hasText: 'complete' }).click()
  await expect.poll(() => groupCounts(page).then(c => c['Zoning review']?.count)).toBe(2)
  for (const x of [a, b]) {
    // the counts above are optimistic; wait for the server to confirm the retried move
    await expect.poll(async () => (await reviewer.get(`/api/applications/${x.id}`)).body.step_label).toBe('Zoning review')
    const d = (await reviewer.get(`/api/applications/${x.id}`)).body
    expect(d.activity.filter(e => e.action === 'routed')).toHaveLength(1)
  }
  expect(errors.errors.filter(e => !/ERR_TIMED_OUT|timed out/i.test(e))).toEqual([])
  await designer.dispose(); await reviewer.dispose()
})

test('E8 back and forward restore filters, open groups, the drawer and the routing from the URL', async ({ page }) => {
  test.setTimeout(90000)
  const errors = watchErrors(page)
  const designer = await apiAs('designer')
  const reviewer = await apiAs('reviewer')
  const type = await createType(designer, { name: uniq('E8 history') })
  const app = await registerApp(reviewer, type.id)
  const second = await registerApp(reviewer, type.id)
  await moveApp(reviewer, second.id, 'complete')
  await signIn(page, 'reviewer', '/queue')
  await page.getByTestId('type-filter').click()
  await page.locator('c2-list-item', { hasText: type.name }).first().click()
  await expect(page.getByTestId('row-total')).toHaveText('2 applications')
  await toggleGroup(page, 'Zoning review')
  await expect(page).toHaveURL(/closed=Zoning/)
  const filtered = page.url()
  await bodyRows(page).filter({ hasText: app.reference }).locator('[part~="cell"]').nth(2).click()
  await expect(page.getByTestId('drawer').locator('#drawer-ref')).toHaveText(app.reference)
  const withDrawer = page.url()
  await page.getByTestId('drawer').getByTestId('open-routing').click()
  await expect(page).toHaveURL(new RegExp(`/routing/${type.id}$`))
  await expect(flowNode(page, 'Intake')).toBeVisible()
  await expect(page.getByTestId('drawer')).toHaveCount(0)

  await page.goBack()
  await expect(page).toHaveURL(withDrawer)
  await expect(page.getByTestId('drawer').locator('#drawer-ref')).toHaveText(app.reference)
  await expect.poll(() => page.evaluate(() => !!document.activeElement?.closest('c2-sheet'))).toBe(true)
  await page.goBack()
  await expect(page).toHaveURL(filtered)
  await expect(page.getByTestId('drawer')).toHaveCount(0)
  await expect(page.getByTestId('row-total')).toHaveText('2 applications')
  await expect(page.getByTestId('filter-chip').first()).toBeAttached()
  await page.goForward()
  await expect(page).toHaveURL(withDrawer)
  await expect(page.getByTestId('drawer').locator('#drawer-ref')).toHaveText(app.reference)
  await page.reload()
  await expect(page.getByTestId('drawer').locator('#drawer-ref')).toHaveText(app.reference)
  await expect(page).toHaveURL(/closed=Zoning/)
  await page.keyboard.press('Escape')
  await expect(page).toHaveURL(filtered)
  await expect(page.getByTestId('row-total')).toHaveText('2 applications')
  errors.expectNone()
  await designer.dispose(); await reviewer.dispose()
})

test('E9 empty results, a single match, SLA bounds 0 and 365 and an application at the limits', async ({ page }) => {
  test.setTimeout(150000)
  const errors = watchErrors(page)
  const designer = await apiAs('designer')
  const reviewer = await apiAs('reviewer')
  const type = await createType(designer, { name: uniq('E9 bounds') })
  const one = await registerApp(reviewer, type.id)

  // nothing, then exactly one
  await signIn(page, 'reviewer', '/queue')
  await search(page).fill('zz-no-such-application-qq')
  await expect(page.getByTestId('queue-empty')).toBeVisible()
  await expect(page.getByTestId('queue-empty')).toContainText('Clear them to see the whole queue')
  await page.getByRole('button', { name: 'Clear search and filters' }).click()
  await expect(page).not.toHaveURL(/q=/)
  await search(page).fill(one.reference)
  await expect(page.getByTestId('row-total')).toHaveText('1 applications')
  expect(await groupCounts(page)).toEqual({ Intake: { count: 1, overdue: 0 } })
  expect(await rowRefs(page)).toEqual([one.reference])

  // a step's target at 0 and 365
  await signIn(page, 'designer', `/routing/${type.id}/edit`)
  await flowNode(page, 'Zoning review').click()
  const sla = page.getByTestId('inspector').getByRole('spinbutton', { name: 'Service-level target (days)' })
  for (const v of ['0', '365']) {
    await sla.fill(v)
    await page.getByTestId('inspector-save-bar').getByRole('button', { name: 'Save' }).click()
    await expect.poll(async () => (await graphOf(designer, type.id)).nodes.find(n => n.id === 'zoning').slaDays).toBe(Number(v))
  }
  await expect(flowNode(page, 'Zoning review')).toBeVisible()
  await noHorizontalScroll(page)

  // 2,000-character description, 10,000,000,000.00 EUR, paper form dated today
  await signIn(page, 'reviewer', '/applications/new')
  const applicant = uniq('E9 Boundary')
  await choosePermitType(page, type.name)
  await page.getByTestId('applicant-name').locator('input').fill(applicant)
  await pickCountry(page, 'FR')
  const address = page.getByTestId('address')
  await address.getByRole('textbox', { name: 'Address', exact: true }).fill('1 Quai de la Fosse')
  await address.getByRole('textbox', { name: 'Postal code' }).fill('44000')
  await address.getByRole('textbox', { name: 'City' }).fill('Nantes')
  const district = (await designer.get('/api/districts?q=a')).body[0]
  await chooseDistrict(page, district.name, district.name)
  const now = new Date()
  await typeDate(page, String(now.getDate()).padStart(2, '0'), String(now.getMonth() + 1).padStart(2, '0'), String(now.getFullYear()))
  const value = page.getByTestId('project-value').locator('input')
  await value.fill('10000000000.00')
  await value.blur()
  const description = ('Extension with a rooftop terrace, a heat pump and a new staircase. ').repeat(40).slice(0, 2000)
  expect(description).toHaveLength(2000)
  await page.getByTestId('description').locator('textarea').fill(description)
  await page.getByTestId('register').click()
  await expect(page).toHaveURL(/\/queue\?open=\d+/)
  const id = Number(new URL(page.url()).searchParams.get('open'))
  const created = (await reviewer.get(`/api/applications/${id}`)).body
  expect(Number(created.project_value_cents)).toBe(1000000000000)
  expect(created.description).toHaveLength(2000)
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  expect(created.paper_date).toBe(today)
  await expect(page.getByTestId('drawer-value')).toBeVisible()
  await noHorizontalScroll(page)
  const problems = await auditOverflow(page, { root: '[data-testid="drawer"]' })
  expect(problems, JSON.stringify(problems)).toEqual([])
  await page.keyboard.press('Escape')
  await page.goto(`/queue?type=${type.id}`)
  const row = bodyRows(page).filter({ hasText: created.reference })
  await expect(row).toBeVisible()
  const rowProblems = await auditOverflow(page, { root: '[data-testid="queue-table"]' })
  expect(rowProblems, JSON.stringify(rowProblems)).toEqual([])
  errors.expectNone()
  await designer.dispose(); await reviewer.dispose()
})

test('E10 long names at 375px truncate with the full text reachable; diagram, drawer and combobox survive resizes', async ({ page }) => {
  test.setTimeout(150000)
  const errors = watchErrors(page)
  const designer = await apiAs('designer')
  const reviewer = await apiAs('reviewer')
  // the routing with the longest step names and the application with the longest values in the seed
  const types = (await designer.get('/api/permit-types')).body.filter(t => t.published_version)
  let longest = null
  let longestLen = 0
  for (const t of types.slice(0, 40)) {
    const g = (await designer.get(`/api/permit-types/${t.id}`)).body.graph
    const len = Math.max(0, ...(g?.nodes ?? []).map(n => n.label.length))
    if (len > longestLen) { longestLen = len; longest = t }
  }
  expect(longestLen).toBeGreaterThanOrEqual(80)
  const rows = (await reviewer.get('/api/applications')).body.rows
  const app = [...rows].sort((a, b) => (b.applicant_name.length + (b.address_text ?? '').length) - (a.applicant_name.length + (a.address_text ?? '').length))[0]

  await page.setViewportSize({ width: 375, height: 760 })
  await signIn(page, 'designer', `/routing/${longest.id}/edit`)
  await expect(page.locator('c2-flow')).toBeVisible()
  await expect(page.locator('c2-flow').getByRole('button').first()).toBeVisible()
  await noHorizontalScroll(page)
  const flowProblems = (await auditOverflow(page)).filter(p => p.issue === 'wider-than-viewport' || p.issue === 'truncated-without-full-text')
  expect(flowProblems, JSON.stringify(flowProblems)).toEqual([])

  // the team combobox of the inspector opens inside the viewport with long names readable
  await page.locator('c2-flow').getByRole('button').nth(1).click()
  const team = page.getByTestId('inspector').getByRole('combobox').first()
  await team.click()
  await team.pressSequentially('Zoning Review', { delay: 30 })
  const option = page.getByTestId('team-picker').getByText(/Zoning Review/).first()
  await expect(option).toBeVisible()
  const box = await option.boundingBox()
  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.x + box.width).toBeLessThanOrEqual(376)
  await page.keyboard.press('Escape')
  await noHorizontalScroll(page)

  // the application with the longest applicant, address and description; resize with the drawer open
  await signIn(page, 'reviewer', `/queue?open=${app.id}`)
  const drawer = page.getByTestId('drawer')
  await expect(drawer.locator('#drawer-ref')).toHaveText(app.reference)
  // the clamped title keeps the full name reachable in a c2-tooltip on hover
  await expect(drawer.getByTestId('drawer-title-tooltip')).toHaveText(app.applicant_name)
  await drawer.locator('[slot="title"] c2-truncate').hover()
  await expect(drawer.getByTestId('drawer-title-tooltip')).toBeVisible()
  await noHorizontalScroll(page)
  let problems = await auditOverflow(page, { root: '[data-testid="drawer"]' })
  expect(problems, JSON.stringify(problems)).toEqual([])
  await page.setViewportSize({ width: 1366, height: 860 })
  await expect(drawer.locator('#drawer-ref')).toBeVisible()
  const wide = await drawer.locator('[part="panel"]').boundingBox()
  expect(wide.x + wide.width).toBeLessThanOrEqual(1367)
  await page.setViewportSize({ width: 375, height: 760 })
  await expect(drawer.locator('#drawer-ref')).toBeInViewport()
  const narrow = await drawer.locator('[part="panel"]').boundingBox()
  expect(narrow.x).toBeGreaterThanOrEqual(-1)
  expect(narrow.x + narrow.width).toBeLessThanOrEqual(376)
  await expect(drawer.getByTestId('route-action').first()).toBeInViewport()
  problems = await auditOverflow(page, { root: '[data-testid="drawer"]' })
  expect(problems, JSON.stringify(problems)).toEqual([])
  errors.expectNone()
  await designer.dispose(); await reviewer.dispose()
})
