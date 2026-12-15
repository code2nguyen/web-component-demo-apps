// S7: application detail drawer, routing with undo, refusal, bulk moves. Written from case.json.
import { expect, test } from '@playwright/test'
import { snap, expectNoHorizontalScroll, auditHints } from './helpers.js'
import { failResponses, watchErrors } from './chaos.js'
import { signIn, apiJson, note, deepText, deepFocus, isMobile, softAxe } from './app.js'

async function zoningApps(page) {
  const types = await apiJson(page, '/api/permit-types')
  const pt = types.find(t => t.name === 'Building permit – single-family house')
  const q = await apiJson(page, `/api/applications?type=${pt.id}`)
  return { pt, rows: q.rows.filter(r => r.step_label === 'Zoning review'), transitions: q.transitions }
}

async function openFromQueue(page, app) {
  await page.goto(`/queue?q=${encodeURIComponent(app.reference)}`)
  const row = page.locator(`c2-group-table [data-row-key="${app.id}"]`)
  await expect(row).toBeVisible()
  await row.locator('[part~="cell-applicant_name"]').click()
  await expect(page.locator('#drawer-host c2-sheet')).toBeVisible()
  await expect.poll(async () => (await deepText(page, '#drawer-host c2-sheet')) ?? '').toContain(app.reference)
}

test.describe('S7 drawer', () => {
  test('S7 reviewer routes from the drawer with undo, refusal reasons and bulk moves', async ({ page }, testInfo) => {
    test.setTimeout(180000)
    const errors = watchErrors(page)
    await signIn(page, 'reviewer')
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
    let { rows } = await zoningApps(page)
    expect(rows.length).toBeGreaterThan(8)
    const r2 = (await apiJson(page, '/api/reviewers?q=')).find(u => u.email === 'reviewer2@example.test')
    rows = rows.filter(r => r.assignee !== r2.name)
    const first = rows[0]

    // 1. Open from the queue: details, checklist, handbook, activity; copy the reference.
    await openFromQueue(page, first)
    const sheet = page.locator('#drawer-host c2-sheet')
    const focusInside = await deepFocus(page)
    await note(testInfo, { step: 'focus after open', focusInside })
    expect(focusInside.chain.join('>')).toMatch(/c2-sheet/)
    if (!isMobile(testInfo)) {
      const box = await sheet.evaluate(s => { const p = s.shadowRoot.querySelector('[part~="panel"], [part~="sheet"], dialog'); const r = (p ?? s).getBoundingClientRect(); return { x: r.x, w: r.width } })
      expect(box.x, 'queue still visible beside the drawer').toBeGreaterThan(200)
    }
    await snap(page, testInfo, 'S7', '01-drawer')
    await softAxe(page, testInfo, 'drawer')
    const actions = sheet.getByTestId('route-action')
    const detail = await apiJson(page, `/api/applications/${first.id}`)
    await expect(actions).toHaveCount(detail.transitions.length)
    const offered = (await actions.allInnerTexts()).map(t => t.trim())
    expect(offered.sort()).toEqual(detail.transitions.map(t => `${t.label} → ${t.targetLabel}`).sort())
    await sheet.getByTestId('copy-reference').click()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(first.reference)
    await sheet.locator('c2-tab', { hasText: 'Handbook' }).click()
    await expect(sheet.getByTestId('drawer-handbook')).toBeVisible()
    await sheet.locator('c2-tab', { hasText: 'Activity' }).click()
    await expect(sheet.getByTestId('activity')).toBeVisible()

    // 2. Tick two documents; assign reviewer2 by type-ahead.
    await sheet.locator('c2-tab', { hasText: 'Documents' }).click()
    const checks = sheet.getByTestId('doc-check')
    const ticked = []
    for (let i = 0; i < 2; i++) {
      const c = checks.nth(i)
      const was = await c.evaluate(e => e.checked)
      if (!was) { await c.click(); ticked.push(i) } else ticked.push(i)
    }
    await expect.poll(async () => (await apiJson(page, `/api/applications/${first.id}`)).checklist.slice(0, 2).every(d => d.checked)).toBe(true)
    await sheet.locator('c2-tab', { hasText: 'Details' }).click()
    const assignee = sheet.locator('c2-autocomplete[data-testid="assignee"] input')
    await assignee.click()
    await assignee.pressSequentially('Ngu', { delay: 50 })
    const opt = sheet.locator('c2-autocomplete[data-testid="assignee"] c2-list-item').first()
    await expect(opt).toBeVisible()
    await page.keyboard.press('Enter')
    await expect.poll(async () => (await apiJson(page, `/api/applications/${first.id}`)).assignee_email).toBe('reviewer2@example.test')

    // 3. Route, undo from the toast, route again and let the toast expire.
    const approve = actions.filter({ hasText: /approved/ }).first()
    await approve.click()
    await expect(sheet.getByTestId('drawer-step')).toContainText('Public notice')
    const undo = page.getByRole('button', { name: 'Undo' }).filter({ visible: true }).first()
    await expect(undo).toBeVisible()
    await snap(page, testInfo, 'S7', '02-undo-toast')
    await undo.click()
    await expect.poll(async () => (await apiJson(page, `/api/applications/${first.id}`)).step_label).toBe('Zoning review')
    await expect(sheet.getByTestId('drawer-step')).toContainText('Zoning review')
    await expect(actions.first()).toBeEnabled()
    await actions.filter({ hasText: /approved/ }).first().click()
    await page.waitForTimeout(6000)
    await expect.poll(async () => (await apiJson(page, `/api/applications/${first.id}`)).step_label).toBe('Public notice')

    // 4. Refusal on another application: blocked without a reason, then with one.
    const second = rows[1]
    await openFromQueue(page, second)
    const refuse = sheet.getByTestId('route-action').filter({ hasText: /refus/i }).first()
    await expect(refuse).toBeVisible()
    await refuse.click()
    const dlg = page.locator('#refusal-dialog')
    await expect(dlg.getByRole('button', { name: 'Refuse' })).toBeVisible()
    await dlg.getByRole('button', { name: 'Refuse' }).click()
    await expect(dlg.getByRole('button', { name: 'Refuse' })).toBeVisible()
    expect((await apiJson(page, `/api/applications/${second.id}`)).step_label).toBe('Zoning review')
    await snap(page, testInfo, 'S7', '03-refusal-blocked')
    await dlg.locator('c2-textarea textarea').fill('The plans do not respect <b>the</b> height limit & setbacks.')
    await dlg.getByRole('button', { name: 'Refuse' }).click()
    await expect.poll(async () => (await apiJson(page, `/api/applications/${second.id}`)).step_label).toBe('Refused')
    expect((await apiJson(page, `/api/applications/${second.id}`)).refusal_reason).toContain('<b>the</b>')

    // 5. Bulk: three applications in the same step, then a failing bulk move of two others.
    await page.goto('/queue')
    rows = (await zoningApps(page)).rows
    const table = page.locator('c2-group-table')
    // Select by filtering the queue to the permit type and collapsing other groups.
    const types = (await zoningApps(page)).pt
    const otherGroups = ['Intake', 'Public notice', 'Zoning Review 2', 'Decision', 'Refused'].join('|')
    await page.goto(`/queue?type=${types.id}&closed=${encodeURIComponent(otherGroups)}`)
    await expect.poll(async () => table.locator('[data-row-key]').count()).toBeGreaterThan(4)
    const visibleKeys = await table.locator('[data-row-key]').evaluateAll(rs => rs.map(r => r.getAttribute('data-row-key')))
    const three = visibleKeys.slice(0, 3)
    for (const k of three) await table.locator(`[data-row-key="${k}"] c2-checkbox`).click()
    const bar = page.locator('c2-action-bar')
    const bulk = bar.getByTestId('bulk-transition').filter({ hasText: /approved/ }).first()
    await expect(bulk).toBeVisible()
    await snap(page, testInfo, 'S7', '04-bulk-selected')
    await bulk.click()
    for (const k of three) await expect.poll(async () => (await apiJson(page, `/api/applications/${k}`)).step_label).toBe('Public notice')
    await expect(page.getByRole('button', { name: 'Undo' }).filter({ visible: true }).first()).toBeVisible()
    await page.waitForTimeout(5500)
    // Failing bulk move rolls back.
    const two = (await table.locator('[data-row-key]').evaluateAll(rs => rs.map(r => r.getAttribute('data-row-key')))).filter(k => !three.includes(k)).slice(0, 2)
    for (const k of two) await table.locator(`[data-row-key="${k}"] c2-checkbox`).click()
    await failResponses(page, '**/api/applications/move', { status: 500, times: 1, method: 'POST' })
    await bar.getByTestId('bulk-transition').filter({ hasText: /approved/ }).first().click()
    await expect(page.getByText(/rolled back/i).first()).toBeVisible()
    await snap(page, testInfo, 'S7', '05-bulk-rollback')
    for (const k of two) expect((await apiJson(page, `/api/applications/${k}`)).step_label).toBe('Zoning review')
    await expect.poll(() => table.evaluate((t, ks) => ks.map(k => t.rows.find(r => String(r.id) === k)?.step_label), two)).toEqual(['Zoning review', 'Zoning review'])

    // 6. Close the drawer (focus returns to the row), reload, reopen the first application.
    await openFromQueue(page, first)
    await page.keyboard.press('Escape')
    await expect(page.locator('#drawer-host c2-sheet')).toHaveCount(0)
    const back = await deepFocus(page)
    await note(testInfo, { step: 'focus after close', back })
    expect.soft(back.chain.join('>'), 'focus returns to the row').toMatch(/c2-group-table/)
    await page.reload()
    await openFromQueue(page, first)
    const after = await apiJson(page, `/api/applications/${first.id}`)
    expect(after.checklist.slice(0, 2).every(d => d.checked)).toBe(true)
    expect(after.assignee_email).toBe('reviewer2@example.test')
    await sheet.locator('c2-tab', { hasText: 'Activity' }).click()
    const activity = await deepText(page, '#drawer-host [data-testid="activity"]')
    expect(activity).toMatch(/Zoning review\s*→\s*Public notice/)
    expect(activity).toMatch(/Assignee/)
    await snap(page, testInfo, 'S7', '06-activity')
    if (isMobile(testInfo)) await expectNoHorizontalScroll(page)
    const hints = await auditHints(page)
    await note(testInfo, { step: 'drawer auditHints', hints })
    expect.soft(hints).toEqual([])
    await errors.expectNone()
  })
})
