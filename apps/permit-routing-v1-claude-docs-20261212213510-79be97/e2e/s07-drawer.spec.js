import { expect, test } from '@playwright/test'
import { apiAs, signIn, createType, registerApp, moveApp, uniq, isMobile, noHorizontalScroll } from './helpers.js'
import { failResponses, watchErrors } from './chaos.js'
import { table, bodyRows, groupCounts } from './queue-helpers.js'

const drawer = page => page.getByTestId('drawer')
const tab = (page, name) => drawer(page).locator('c2-tab', { hasText: name })
const stepOf = async (api, id) => (await api.get(`/api/applications/${id}`)).body
const focusIn = (page, selector) => page.evaluate(sel => {
  let el = document.activeElement
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement
  for (let n = el; n; n = n.parentElement ?? n.getRootNode?.().host) if (n.matches?.(sel)) return true
  return false
}, selector)
const openRow = async (page, ref) => {
  await bodyRows(page).filter({ hasText: ref }).locator('[part~="cell"]').nth(2).click()
  await expect(drawer(page).locator('#drawer-ref')).toHaveText(ref)
}

test('S7 reviewer works an application in the drawer: checklist, assignment, routing with undo, refusal reason, bulk move and rollback', async ({ page, context }, testInfo) => {
  test.setTimeout(150000)
  const errors = watchErrors(page)
  const designer = await apiAs('designer')
  const reviewer = await apiAs('reviewer')
  const type = await createType(designer, { name: uniq('S7 drawer') })
  const a1 = await registerApp(reviewer, type.id, { applicantName: 'Élodie Fontaine-Marchand' })
  const refuse = await registerApp(reviewer, type.id)
  await moveApp(reviewer, refuse.id, 'complete')
  const bulk = [await registerApp(reviewer, type.id), await registerApp(reviewer, type.id), await registerApp(reviewer, type.id)]
  const failing = [await registerApp(reviewer, type.id), await registerApp(reviewer, type.id)]

  await signIn(page, 'reviewer', `/queue?type=${type.id}`)
  await expect(page.getByTestId('row-total')).toHaveText('7 applications')

  // 1. open from the queue: drawer with focus inside, queue still visible on desktop
  await openRow(page, a1.reference)
  await expect(page).toHaveURL(new RegExp(`open=${a1.id}`))
  await expect.poll(() => focusIn(page, 'c2-sheet')).toBe(true)
  if (!isMobile(testInfo)) await expect(table(page)).toBeInViewport()
  await expect(drawer(page)).toContainText('Élodie Fontaine-Marchand')
  await expect(drawer(page)).toContainText('Lyon')
  await expect(page.getByTestId('drawer-step')).toHaveText('Intake')
  // only the transitions of the published routing leaving Intake are offered
  await expect(drawer(page).getByTestId('route-action')).toHaveText(['complete → Zoning review'])
  if (!isMobile(testInfo)) {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await drawer(page).getByTestId('copy-reference').click()
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(a1.reference)
  } else {
    await drawer(page).getByTestId('copy-reference').click()
  }

  // 2. tick two documents, read the handbook and the activity, assign reviewer2 by type-ahead
  await tab(page, 'Documents').click()
  const checks = drawer(page).getByTestId('doc-check')
  await expect(checks).toHaveCount(3)
  await checks.nth(0).click()
  await checks.nth(2).click()
  await expect.poll(async () => (await stepOf(reviewer, a1.id)).checklist.filter(d => d.checked).map(d => d.name)).toEqual(['Site plan', 'Floor plans'])
  await tab(page, 'Handbook').click()
  await expect(drawer(page).getByTestId('drawer-handbook')).toContainText('Check the form is complete.')
  await tab(page, 'Activity').click()
  await expect(drawer(page).getByTestId('activity')).toContainText('Registered by')
  await tab(page, 'Details').click()
  const assignee = drawer(page).getByTestId('assignee').locator('input')
  await assignee.click()
  await assignee.pressSequentially('nguy', { delay: 60 })
  await page.locator('c2-list-item', { hasText: 'Nguyễn Thị Hương' }).first().click()
  await expect(page.getByTestId('drawer-toasts')).toContainText('Assigned to Nguyễn Thị Hương')
  expect((await stepOf(reviewer, a1.id)).assignee).toBe('Nguyễn Thị Hương')

  // 3. route, undo from the toast, route again and let the toast expire
  await drawer(page).getByTestId('route-action').filter({ hasText: 'complete' }).click()
  await expect(page.getByTestId('drawer-step')).toHaveText('Zoning review', { timeout: 1500 })
  const toastRegion = page.getByTestId('drawer-toasts')
  await expect(toastRegion).toContainText(`${a1.reference} moved to Zoning review`)
  await toastRegion.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByTestId('drawer-step')).toHaveText('Intake')
  await expect.poll(async () => (await stepOf(reviewer, a1.id)).step_label).toBe('Intake')
  await drawer(page).getByTestId('route-action').filter({ hasText: 'complete' }).click()
  await expect(page.getByTestId('drawer-step')).toHaveText('Zoning review')
  await expect(toastRegion.getByRole('button', { name: 'Undo' })).toHaveCount(0, { timeout: 9000 })
  expect((await stepOf(reviewer, a1.id)).step_label).toBe('Zoning review')
  // the zoning step offers exactly its two outgoing transitions
  await expect(drawer(page).getByTestId('route-action')).toHaveText(['approved → Public notice', 'refused → Refused'])

  // 4. close: focus returns to the row
  await drawer(page).getByRole('button', { name: 'Close', exact: true }).click()
  await expect(drawer(page)).toHaveCount(0)
  await expect(page).not.toHaveURL(/open=/)
  await expect.poll(() => focusIn(page, '[data-testid="queue-table"]')).toBe(true)

  // 5. refusal needs a reason
  await page.goto(`/queue?type=${type.id}&open=${refuse.id}`)
  await expect(drawer(page).locator('#drawer-ref')).toHaveText(refuse.reference)
  await drawer(page).getByTestId('route-action').filter({ hasText: 'refused' }).click()
  const dialog = page.locator('#refusal-dialog')
  await expect(dialog.getByRole('button', { name: 'Refuse' })).toBeVisible()
  await dialog.getByRole('button', { name: 'Refuse' }).click()
  await expect(dialog.getByText('Fill in this field.').filter({ visible: true }).first()).toBeVisible()
  expect((await stepOf(reviewer, refuse.id)).step_label).toBe('Zoning review')
  await dialog.locator('c2-textarea textarea').fill('The extension exceeds the 7 m height limit of zone UA2.')
  await dialog.getByRole('button', { name: 'Refuse' }).click()
  await expect(page.getByTestId('drawer-step')).toHaveText('Refused')
  await expect.poll(async () => (await stepOf(reviewer, refuse.id)).refusal_reason).toBe('The extension exceeds the 7 m height limit of zone UA2.')
  await page.keyboard.press('Escape')
  await expect(drawer(page)).toHaveCount(0)

  // 6. bulk move three applications of the same step
  for (const a of bulk) await bodyRows(page).filter({ hasText: a.reference }).getByRole('checkbox').click()
  await expect(page.getByTestId('action-bar')).toHaveAttribute('count', '3')
  await page.getByTestId('bulk-transition').filter({ hasText: 'complete' }).click()
  await expect.poll(() => groupCounts(page).then(c => c['Zoning review']?.count)).toBe(4)
  for (const a of bulk) await expect.poll(async () => (await stepOf(reviewer, a.id)).step_label).toBe('Zoning review')
  await expect(page.locator('c2-toast-region:not([inline])')).toContainText('3 applications moved to Zoning review')

  // 7. a failing bulk move rolls back with an error
  const fail = await failResponses(page, '**/api/applications/move', { timeout: true, method: 'POST' })
  for (const a of failing) await bodyRows(page).filter({ hasText: a.reference }).getByRole('checkbox').click()
  await expect(page.getByTestId('action-bar')).toHaveAttribute('count', '2')
  await page.getByTestId('bulk-transition').filter({ hasText: 'complete' }).click()
  await expect(page.locator('c2-toast-region:not([inline])')).toContainText('The bulk move was rolled back')
  expect(fail.failed).toBe(1)
  await expect.poll(() => groupCounts(page).then(c => c.Intake?.count)).toBe(2)
  for (const a of failing) expect((await stepOf(reviewer, a.id)).step_label).toBe('Intake')
  await page.unroute('**/api/applications/move')
  await noHorizontalScroll(page)

  // 8. reload and reopen the first application: ticks, assignee, step and activity with before/after
  await page.goto(`/queue?type=${type.id}`)
  await page.reload()
  await openRow(page, a1.reference)
  await expect(page.getByTestId('drawer-step')).toHaveText('Zoning review')
  await expect(drawer(page)).toContainText('Currently Nguyễn Thị Hương')
  await tab(page, 'Documents').click()
  await expect(drawer(page).getByTestId('doc-check').nth(0)).toHaveJSProperty('checked', true)
  await expect(drawer(page).getByTestId('doc-check').nth(1)).toHaveJSProperty('checked', false)
  await expect(drawer(page).getByTestId('doc-check').nth(2)).toHaveJSProperty('checked', true)
  await tab(page, 'Activity').click()
  const activity = drawer(page).getByTestId('activity')
  await expect(activity).toContainText('Routed by Rémi Reviewer')
  await expect(activity).toContainText('Step: Intake → Zoning review')
  await expect(activity).toContainText('Move undone')
  await expect(activity).toContainText('Assignee: nobody → Nguyễn Thị Hương')

  expect(errors.errors.filter(e => !/ERR_TIMED_OUT|timed out/i.test(e))).toEqual([])
  await designer.dispose(); await reviewer.dispose()
})
