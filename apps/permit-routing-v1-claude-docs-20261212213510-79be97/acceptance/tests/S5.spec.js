// S5: grouped application queue. Written from case.json.
import { expect, test, request as pwRequest } from '@playwright/test'
import { snap, expectNoHorizontalScroll, expectNoSeriousAxe, auditHints } from './helpers.js'
import { delayResponses, failResponses, watchErrors } from './chaos.js'
import { signIn, apiJson, apiWrite, note, queueState, isMobile, softAxe, LOGIN, PASSWORD } from './app.js'

const strip = s => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

test.describe('S5 queue', () => {
  test('S5 reviewer works the grouped queue with search, filters, sort, states and refresh', async ({ page }, testInfo) => {
    test.setTimeout(150000)
    const errors = watchErrors(page)
    await signIn(page, 'reviewer')

    // 1. Placeholders while loading.
    await delayResponses(page, '**/api/applications?**', 1500)
    await delayResponses(page, '**/api/applications', 1500)
    await page.goto('/queue')
    const table = page.locator('c2-group-table')
    await expect(table).toHaveAttribute('loading', '')
    await page.screenshot({ path: `../review/screenshots/S5-${testInfo.project.name}-01-loading.png` })
    // Placeholders inside the table: its shadow root or content slotted into it (e.g. slot="loading"), visible on screen.
    const skeletonShown = await table.evaluate(t => [...t.shadowRoot.querySelectorAll('c2-skeleton, [part*="skeleton"]'), ...t.querySelectorAll('c2-skeleton')].some(el => el.getClientRects().length && el.getBoundingClientRect().width > 0))
    await note(testInfo, { step: 'loading placeholder', skeletonShown })
    expect.soft(skeletonShown, 'row placeholders (skeleton) while loading, not only a spinner').toBe(true)
    await expect(table).not.toHaveAttribute('loading', '', { timeout: 10000 })
    await page.unrouteAll({ behavior: 'ignoreErrors' })
    await softAxe(page, testInfo, 'queue')

    // 2. Groups: collapse and expand; counts and overdue numbers match the data.
    const api = await apiJson(page, '/api/applications')
    let st = await queueState(page)
    expect(st.groups.length).toBeGreaterThan(0)
    const firstGroup = st.groups[0].key
    // Collapse the first group: the next groups come into view (the table is windowed).
    await table.locator('[part~="group-toggle"]').first().click()
    await expect.poll(async () => (await queueState(page)).groups[0].expanded).toBe(false)
    await expect(page).toHaveURL(/closed=/)
    st = await queueState(page)
    expect(st.groups.length).toBeGreaterThan(1)
    const now = Date.now()
    for (const g of st.groups) {
      const rows = api.rows.filter(r => r.step_label === g.key)
      expect(g.count, `count of ${g.key}`).toBe(rows.length)
      const overdue = rows.filter(r => r.due_at && !r.decided_at && Date.parse(r.due_at) < now).length
      expect(Number(g.overdue.match(/\d+/)?.[0] ?? 0), `overdue of ${g.key}`).toBe(overdue)
    }
    await note(testInfo, { step: 'visible groups', groups: st.groups })
    await table.locator('[part~="group-toggle"]').first().click()
    await expect.poll(async () => (await queueState(page)).groups[0].expanded).toBe(true)
    await snap(page, testInfo, 'S5', '02-groups')

    // 3. Search "eglise" (accent-insensitive), district by type-ahead, overdue only; remove a chip.
    const search = page.locator('c2-search-field input')
    await search.fill('eglise')
    await expect(page).toHaveURL(/q=eglise/)
    await expect.poll(async () => (await queueState(page)).rows.length).toBeGreaterThan(0)
    const sApi = await apiJson(page, '/api/applications?q=eglise')
    expect(sApi.rows.length).toBeGreaterThan(0)
    for (const r of sApi.rows) expect(strip(`${r.reference} ${r.applicant_name} ${r.address_text}`)).toContain('eglise')
    expect(sApi.rows.some(r => /É|é/.test(`${r.applicant_name} ${r.address_text}`)), 'accented records found by "eglise"').toBe(true)
    await expect(page.getByTestId('row-total')).toHaveText(`${sApi.rows.length} applications`)
    await snap(page, testInfo, 'S5', '03-search-eglise')
    await search.fill('')
    await expect(page).not.toHaveURL(/q=eglise/)
    const district = sApi.rows[0].district
    const dInput = page.locator('c2-autocomplete[data-testid="district-filter"] input')
    await dInput.click()
    await dInput.pressSequentially(district.slice(0, 5), { delay: 40 })
    const opt = page.locator('c2-autocomplete[data-testid="district-filter"] c2-list-item', { hasText: district }).first()
    await expect(opt).toBeVisible()
    await opt.click()
    await expect(page).toHaveURL(/district=\d+/)
    await page.locator('c2-switch[data-testid="overdue-filter"]').click()
    await expect(page).toHaveURL(/overdue=1/)
    const chips = page.locator('c2-chip')
    await expect(chips).toHaveCount(2)
    await expect(chips.first()).toContainText(district)
    const fApi = await apiJson(page, `/api/applications?district=${new URL(page.url()).searchParams.get('district')}&overdue=1`)
    await expect(page.getByTestId('row-total')).toHaveText(`${fApi.rows.length} applications`)
    for (const r of fApi.rows) { expect(r.district).toBe(district); expect(Date.parse(r.due_at)).toBeLessThan(Date.now()) }
    await snap(page, testInfo, 'S5', '04-chips')
    if (!(await chips.nth(1).isVisible())) {
      // At 375px the chip group folds extra chips into "+N"; expand it first.
      await page.locator('c2-chip-group [part~="overflow"]').click()
      await note(testInfo, { step: 'chip group folded at narrow width' })
    }
    await chips.nth(1).locator('[part~="remove"], button').first().click()
    await expect(chips).toHaveCount(1)
    await expect(page).not.toHaveURL(/overdue=1/)
    await chips.first().locator('[part~="remove"], button').first().click()
    await expect(chips).toHaveCount(0)

    // 4. Sort within groups by due date, then received date; hover a truncated name.
    const dueHeader = table.locator('[role="columnheader"][data-field="due_at"]')
    await dueHeader.click()
    await expect(page).toHaveURL(/sort=due_at/)
    const byKey = new Map(api.rows.map(r => [String(r.id), r]))
    const ordered = (rows, field, dir) => rows.every((r, i) => i === 0 || (dir === 'asc' ? Date.parse(byKey.get(rows[i - 1].key)?.[field] ?? 0) <= Date.parse(byKey.get(r.key)?.[field] ?? 0) : Date.parse(byKey.get(rows[i - 1].key)?.[field] ?? 0) >= Date.parse(byKey.get(r.key)?.[field] ?? 0)))
    st = await queueState(page)
    const dir1 = (await dueHeader.getAttribute('aria-sort')) === 'descending' ? 'desc' : 'asc'
    const inGroup = st.rows.filter(r => r.group === st.groups[0].key && byKey.get(r.key)?.due_at)
    expect(ordered(inGroup, 'due_at', dir1), 'due-date order within group').toBe(true)
    expect(st.groups[0].key).toBe(firstGroup)
    const recHeader = table.locator('[role="columnheader"][data-field="received_at"]')
    await recHeader.click()
    await expect(page).toHaveURL(/sort=received_at/)
    st = await queueState(page)
    const dir2 = (await recHeader.getAttribute('aria-sort')) === 'descending' ? 'desc' : 'asc'
    expect(ordered(st.rows.filter(r => r.group === st.groups[0].key), 'received_at', dir2), 'received order within group').toBe(true)
    const longRow = api.rows.reduce((a, b) => (b.applicant_name?.length ?? 0) > (a.applicant_name?.length ?? 0) ? b : a)
    await search.fill(longRow.reference)
    await expect.poll(async () => (await queueState(page)).rows.length).toBe(1)
    // The full value must stay reachable: a c2-tooltip (hover and focus) or, at least, a title attribute.
    const cellRoot = table.locator(`[data-row-key="${longRow.id}"] [part~="cell-applicant_name"]`)
    const tip = cellRoot.locator('c2-tooltip')
    const mechanism = (await tip.count()) ? 'c2-tooltip' : (await cellRoot.locator('[title]').count()) ? 'title attribute only' : 'none'
    expect(mechanism, 'truncated applicant name has a way to read the full value').not.toBe('none')
    await cellRoot.locator('.cell, span').first().hover()
    if (mechanism === 'c2-tooltip') {
      await expect(tip.first()).toHaveAttribute('open', '', { timeout: 3000 })
      const tipText = await tip.first().evaluate(el => [el.textContent, el.getAttribute('content'), el.getAttribute('text'), el.shadowRoot?.textContent, el.closest('[data-tooltip]')?.getAttribute('data-tooltip')].filter(Boolean).join(' '))
      expect(tipText.replace(/\s+/g, ' '), 'tooltip carries the full applicant name').toContain(longRow.applicant_name.replace(/\s+/g, ' ').trim())
    } else {
      await expect(cellRoot.locator('[title]').first()).toHaveAttribute('title', longRow.applicant_name)
    }
    await snap(page, testInfo, 'S5', '05-truncated-name')
    await note(testInfo, { step: 'truncated applicant', mechanism, length: longRow.applicant_name.length })

    // 5. Empty result, then a failing request and retry.
    await search.fill('zzzz-no-such-application-qq')
    const empty = page.getByTestId('queue-empty')
    await expect(empty).toBeVisible()
    await expect(empty).toContainText(/clear/i)
    await snap(page, testInfo, 'S5', '06-empty')
    await empty.getByRole('button', { name: /clear/i }).click()
    await expect.poll(async () => (await queueState(page)).rows.length).toBeGreaterThan(1)
    await failResponses(page, '**/api/applications**', { status: 500, times: 1, method: 'GET' })
    await page.reload()
    const err = page.getByTestId('queue-error')
    await expect(err).toBeVisible()
    await snap(page, testInfo, 'S5', '07-error')
    await err.getByRole('button', { name: 'Retry' }).click()
    await expect.poll(async () => (await queueState(page)).rows.length).toBeGreaterThan(1)

    // 6. Select two rows; type while a background refresh brings in a move made by another reviewer.
    st = await queueState(page)
    const intakeGroup = st.groups.find(g => g.key === 'Intake') ?? st.groups[0]
    const candidates = st.rows.filter(r => r.group === intakeGroup.key)
    const sel = candidates.slice(0, 2)
    for (const r of sel) await table.locator(`[data-row-key="${r.key}"] c2-checkbox`).click()
    await expect.poll(async () => (await queueState(page)).rows.filter(r => r.selected).length).toBe(2)
    // Another reviewer moves a third application of that group.
    const fresh = await apiJson(page, '/api/applications')
    const victim = fresh.rows.find(r => r.step_label === intakeGroup.key && !sel.some(s => s.key === String(r.id)) && (fresh.transitions[`${r.permit_type_id}:${r.step_id}`] ?? []).some(t => !t.refusal))
    expect(victim, 'an application another reviewer can move').toBeTruthy()
    const tr = fresh.transitions[`${victim.permit_type_id}:${victim.step_id}`].find(t => !t.refusal)
    const other = await pwRequest.newContext({ baseURL: testInfo.project.use.baseURL })
    await other.post('/api/auth/sign-in/email', { data: { email: LOGIN.reviewer2, password: PASSWORD.reviewer2 } })
    const tok = (await (await other.get('/api/csrf')).json()).token
    const mv = await other.post('/api/applications/move', { data: { ids: [victim.id], transition: tr.label, key: `s5-${Date.now()}` }, headers: { 'x-csrf-token': tok } })
    expect(mv.ok(), await mv.text()).toBe(true)
    await other.dispose()
    await search.click()
    const beforeTop = await table.locator(`[data-row-key="${sel[0].key}"]`).boundingBox()
    await page.locator('c2-icon-button[data-testid="refresh"]').click()
    await search.focus()
    await page.keyboard.type('ab', { delay: 60 })
    await expect(search).toHaveValue('ab')
    await search.fill('')
    // The table is windowed: read the moved row's group from the rows the table holds after the refresh.
    await expect.poll(() => table.evaluate((t, id) => t.rows.find(r => r.id === id)?.step_label, victim.id), { timeout: 10000 }).toBe(tr.target)
    st = await queueState(page)
    expect(st.rows.filter(r => r.selected).map(r => r.key).sort()).toEqual(sel.map(r => r.key).sort())
    const afterTop = await table.locator(`[data-row-key="${sel[0].key}"]`).boundingBox()
    await note(testInfo, { step: 'refresh row shift', beforeTop: beforeTop?.y, afterTop: afterTop?.y })
    await snap(page, testInfo, 'S5', '08-after-refresh')
    if (isMobile(testInfo)) await expectNoHorizontalScroll(page)
    const hints = await auditHints(page)
    await note(testInfo, { step: 'queue auditHints', hints })
    expect(hints).toEqual([])
    void apiWrite
    await errors.expectNone()
  })
})
