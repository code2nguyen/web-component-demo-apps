import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { apiAs, signIn, createType, registerApp, moveApp, uniq } from './helpers.js'
import { delayResponses, failResponses, watchErrors } from './chaos.js'
import { fold, table, bodyRows, groupBands, rowRefs, groupCounts, expectedCounts } from './queue-helpers.js'


test('S5 reviewer works the grouped queue: groups, search, filters, sorting, empty, error and background refresh', async ({ page }, testInfo) => {
  test.setTimeout(150000)
  const errors = watchErrors(page)
  const reviewer = await apiAs('reviewer')
  const other = await apiAs('reviewer2')

  // 1. placeholders while loading
  await signIn(page, 'reviewer', '/insights')
  const slow = await delayResponses(page, '**/api/applications?**', 1200)
  await page.goto('/queue')
  await expect(table(page)).toHaveAttribute('loading', '')
  // placeholder step bands and rows shaped like the grouped queue, not a lone spinner
  await expect(page.getByTestId('queue-skeleton')).toBeVisible()
  await expect(page.getByTestId('queue-skeleton').locator('.queue-skeleton__band')).toHaveCount(3)
  await expect(bodyRows(page).first()).toBeVisible({ timeout: 10000 })
  await expect(page.getByTestId('queue-skeleton')).toBeHidden()
  await page.unroute('**/api/applications?**')
  expect(slow.requests).toBeGreaterThan(0)
  const all = (await reviewer.get('/api/applications')).body.rows
  expect(all.length).toBeGreaterThanOrEqual(300)

  // 2. groups with counts and overdue numbers that match the rows; collapse and expand
  await expect(groupBands(page).first()).toBeVisible()
  expect(await groupCounts(page)).toEqual(expectedCounts(all))
  // the windowed table recycles its band elements, so take the band painted at the top
  const firstGroup = await page.evaluate(() => {
    const labels = [...document.querySelector('[data-testid="queue-table"]').shadowRoot.querySelectorAll('[data-testid="group-label"]')]
    return labels.filter(l => l.getClientRects().length).sort((a, b) => a.getBoundingClientRect().y - b.getBoundingClientRect().y)[0].dataset.step
  })
  const toggle = table(page).locator('[part~="group-row"]').filter({ has: page.locator(`[data-testid="group-label"][data-step="${firstGroup}"]`) }).locator('[part~="group-toggle"]').first()
  await toggle.click()
  await expect(page).toHaveURL(new RegExp(`closed=${encodeURIComponent(firstGroup).replace(/%20/g, '(\\+|%20)')}`))
  await toggle.click()
  await expect(page).not.toHaveURL(/closed=[^&]+/)

  // 3. accent-insensitive server search, district by type-ahead, overdue only; remove one chip
  const search = page.getByTestId('queue-search').locator('input')
  await search.fill('eglise')
  await expect(page).toHaveURL(/q=eglise/)
  await expect(page.getByTestId('row-total')).not.toHaveText(`${all.length} applications`)
  const found = (await reviewer.get('/api/applications?q=eglise')).body.rows
  expect(found.length).toBeGreaterThan(0)
  for (const r of found) expect(fold(`${r.reference} ${r.applicant_name} ${r.address_text}`)).toContain('eglise')
  await expect(page.getByTestId('row-total')).toHaveText(`${found.length} applications`)
  for (const text of await bodyRows(page).allTextContents()) expect(fold(text).length).toBeGreaterThan(0)
  expect(await groupCounts(page)).toEqual(expectedCounts(found))

  const district = found[0].district
  const districtBox = page.getByTestId('district-filter').locator('input')
  await districtBox.fill(district)
  await page.getByTestId('district-filter').getByText(district, { exact: true }).first().click()
  await expect(page).toHaveURL(/district=\d+/)
  await page.getByTestId('overdue-filter').click()
  await expect(page).toHaveURL(/overdue=1/)
  await expect(page.getByTestId('filter-chip')).toHaveCount(2)
  const districtId = new URL(page.url()).searchParams.get('district')
  const both = (await reviewer.get(`/api/applications?q=eglise&district=${districtId}&overdue=1`)).body.rows
  if (both.length) await expect(page.getByTestId('row-total')).toHaveText(`${both.length} applications`)
  else await expect(page.getByTestId('queue-empty')).toBeVisible()
  const more = page.locator('c2-chip-group').getByRole('button', { name: /more/ })
  if (await more.isVisible()) await more.click()
  await page.getByTestId('filter-chip').filter({ hasText: 'Overdue only' }).getByRole('button').click()
  await expect(page.getByTestId('filter-chip')).toHaveCount(1)
  await expect(page).not.toHaveURL(/overdue=1/)
  const onlyDistrict = (await reviewer.get(`/api/applications?q=eglise&district=${districtId}`)).body.rows
  await expect(page.getByTestId('row-total')).toHaveText(`${onlyDistrict.length} applications`)

  // 4. sort within groups by due date then received date; truncated applicant keeps its full name
  await page.goto('/queue?q=rue')
  await expect(bodyRows(page).first()).toBeVisible()
  const rue = (await reviewer.get('/api/applications?q=rue')).body.rows
  const firstStep = await groupBands(page).first().getAttribute('data-step')
  const inGroup = rue.filter(r => r.step_label === firstStep)
  await table(page).getByRole('columnheader', { name: /Due/ }).click()
  await expect(page).toHaveURL(/sort=due_at%3Aasc|sort=due_at:asc/)
  const byDue = [...inGroup].sort((a, b) => (a.due_at === null) - (b.due_at === null) || new Date(a.due_at) - new Date(b.due_at))
  const shownDue = (await rowRefs(page)).slice(0, Math.min(5, byDue.length))
  expect(shownDue.map(ref => inGroup.find(r => r.reference === ref)?.due_at)).toEqual(byDue.slice(0, shownDue.length).map(r => r.due_at))
  await table(page).getByRole('columnheader', { name: /Received/ }).click()
  await expect(page).toHaveURL(/sort=received_at/)
  const byReceived = [...inGroup].sort((a, b) => new Date(a.received_at) - new Date(b.received_at))
  const shownRec = (await rowRefs(page)).slice(0, Math.min(5, byReceived.length))
  expect(shownRec.map(ref => inGroup.find(r => r.reference === ref)?.received_at)).toEqual(byReceived.slice(0, shownRec.length).map(r => r.received_at))
  // clipped cells reveal their full value with a c2-tooltip (text from data-tooltip), not a native title
  const longCell = table(page).locator('span.cell[data-tooltip]').filter({ hasText: /./ }).first()
  await expect(longCell).toHaveAttribute('data-tooltip', /.+/)
  await expect(longCell.locator('c2-tooltip')).toHaveCount(1)
  if (!testInfo.project.name.includes('375')) {
    await longCell.hover()
    await expect(longCell.locator('c2-tooltip')).toHaveJSProperty('showing', true)
  }

  // 5. empty result explains how to clear filters; a failed load offers a working retry
  await search.fill('zzqqxx-nothing')
  await expect(page.getByTestId('queue-empty')).toBeVisible()
  await expect(page.getByTestId('queue-empty')).toContainText('Clear them')
  await page.getByRole('button', { name: 'Clear search and filters' }).click()
  await expect(page).not.toHaveURL(/q=/)
  await expect(page.getByTestId('row-total')).toHaveText(`${all.length} applications`)
  await failResponses(page, '**/api/applications?**', { times: 1 })
  await page.reload()
  await expect(page.getByTestId('queue-error')).toBeVisible()
  await page.getByTestId('queue-error').getByRole('button', { name: 'Retry' }).click()
  await expect(bodyRows(page).first()).toBeVisible()
  await page.unroute('**/api/applications?**')

  // 6. select two rows, type while a background refresh brings an application moved by another reviewer
  const designer = await apiAs('designer')
  const type = await createType(designer, { name: uniq('S5 refresh') })
  const a1 = await registerApp(reviewer, type.id)
  const a2 = await registerApp(reviewer, type.id)
  const a3 = await registerApp(reviewer, type.id)
  await page.goto(`/queue?type=${type.id}`)
  await expect(page.getByTestId('row-total')).toHaveText('3 applications')
  const checkboxes = table(page).getByRole('checkbox', { name: /select/i })
  await bodyRows(page).filter({ hasText: a1.reference }).getByRole('checkbox').click()
  await bodyRows(page).filter({ hasText: a2.reference }).getByRole('checkbox').click()
  await expect(page.getByTestId('action-bar')).toHaveAttribute('count', '2')
  await moveApp(other, a3.id, 'complete')
  await search.click()
  await search.pressSequentially('BP-', { delay: 40 })
  await page.evaluate(() => window.__queueRefresh())
  await expect(groupBands(page).filter({ hasText: 'Zoning review' })).toBeVisible()
  await expect(search).toHaveValue('BP-')
  await expect(search).toBeFocused()
  await expect(page.getByTestId('action-bar')).toHaveAttribute('count', '2')
  void checkboxes

  const axe = await new AxeBuilder({ page }).analyze()
  expect(axe.violations.filter(v => v.impact === 'critical'), JSON.stringify(axe.violations.filter(v => v.impact === 'critical').map(v => v.id))).toEqual([])
  errors.expectNone()
  await reviewer.dispose(); await other.dispose(); await designer.dispose()
})
