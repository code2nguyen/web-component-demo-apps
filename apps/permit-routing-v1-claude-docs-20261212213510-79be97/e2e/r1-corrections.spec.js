// Product Owner round 1 corrections: queue loading placeholders, sort restored from the URL, Enter submits
// sign-in, label-in-name and contrast on signed-in screens, readable inbox messages, an unclipped Due column
// and c2-tooltip on clipped queue cells.
import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { apiAs, signIn, createType, registerApp, uniq, USERS, isMobile } from './helpers.js'
import { holdResponses, watchErrors, auditOverflow } from './chaos.js'
import { table, bodyRows } from './queue-helpers.js'

const QUEUE_API = /\/api\/applications\?/
const seriousAxe = async page => {
  const result = await new AxeBuilder({ page }).analyze()
  return result.violations.filter(v => v.impact === 'serious' || v.impact === 'critical')
    .map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target.flat().join(' > ')) }))
}

test('R1-1 the queue shows placeholder groups and rows while it loads', async ({ page }) => {
  const errors = watchErrors(page)
  await signIn(page, 'reviewer', '/settings')
  const held = await holdResponses(page, QUEUE_API)
  await page.goto('/queue')
  await expect(table(page)).toHaveAttribute('loading', '')
  await expect.poll(() => held.held).toBeGreaterThan(0)
  const skeleton = page.getByTestId('queue-skeleton')
  await expect(skeleton).toBeVisible()
  await expect(skeleton).toHaveAttribute('aria-busy', 'true')
  // three step bands, each followed by placeholder rows
  await expect(skeleton.locator('.queue-skeleton__band')).toHaveCount(3)
  expect(await skeleton.locator('.queue-skeleton__row').count()).toBeGreaterThanOrEqual(9)
  const box = await skeleton.boundingBox()
  const tableBox = await table(page).boundingBox()
  expect(box.width).toBeGreaterThan(tableBox.width * 0.6)
  // no bare spinner stands in for the content
  expect(await table(page).evaluate(el => !!el.shadowRoot.querySelector('[part~="state"] c2-spinner:not([hidden])') && !el.querySelector('[slot="loading"]'))).toBe(false)
  held.release()
  await expect(page.getByTestId('row-total')).toBeVisible()
  await expect(skeleton).toBeHidden()
  errors.expectNone()
})

test('R1-2 a sort in the URL is applied after a reload and on a shared link', async ({ page }) => {
  test.setTimeout(90000)
  const errors = watchErrors(page)
  const designer = await apiAs('designer')
  const reviewer = await apiAs('reviewer')
  const type = await createType(designer, { name: uniq('R1 sort') })
  // the queue lists newest first by default, so ascending due dates (received + target days) reverse that order
  for (let i = 0; i < 4; i++) await registerApp(reviewer, type.id)
  const expected = async direction => {
    const rows = (await reviewer.get(`/api/applications?type=${type.id}`)).body.rows
    return [...rows].sort((a, b) => (new Date(a.due_at) - new Date(b.due_at)) * (direction === 'asc' ? 1 : -1)).map(r => r.reference)
  }
  const shown = () => bodyRows(page).evaluateAll(rows => rows.map(r => (r.textContent.match(/BP-\d{4}-\d{5}/) ?? [])[0]).filter(Boolean))
  const dueHeader = () => table(page).getByRole('columnheader', { name: /^Due/ })

  await signIn(page, 'reviewer', `/queue?type=${type.id}`)
  await expect(page.getByTestId('row-total')).toHaveText('4 applications')
  // rapid filter and sort changes, then a reload
  await page.getByTestId('overdue-filter').click()
  await page.getByTestId('overdue-filter').click()
  await dueHeader().click()
  await expect(page).toHaveURL(/sort=due_at(%3A|:)asc/)
  await page.reload()
  await expect(page.getByTestId('row-total')).toHaveText('4 applications')
  await expect(dueHeader()).toHaveAttribute('aria-sort', 'ascending')
  await expect.poll(shown).toEqual(await expected('asc'))

  // a shared link with a descending sort opens sorted that way
  await page.goto(`/queue?type=${type.id}&sort=due_at:desc`)
  await expect(page.getByTestId('row-total')).toHaveText('4 applications')
  await expect(dueHeader()).toHaveAttribute('aria-sort', 'descending')
  await expect.poll(shown).toEqual(await expected('desc'))
  errors.expectNone()
  await designer.dispose(); await reviewer.dispose()
})

test('R1-3 Enter in the email or password field submits the sign-in form', async ({ page }) => {
  const errors = watchErrors(page)
  // Enter in the email field with an empty password shows the password error, not a silent no-op
  await page.goto('/sign-in')
  await page.getByLabel('Email').fill(USERS.reviewer.email)
  await page.getByLabel('Email').press('Enter')
  await expect(page.getByText('Fill in this field.', { exact: true }).locator('visible=true')).toHaveCount(1)
  await expect(page.getByLabel('Password', { exact: true })).toBeFocused()
  await expect(page.getByTestId('signin-error')).toHaveCount(0)
  // Enter in the password field signs in
  await page.getByLabel('Password', { exact: true }).fill(USERS.reviewer.password)
  await page.getByLabel('Password', { exact: true }).press('Enter')
  await page.waitForURL(/\/queue/)
  await expect(page.getByTestId('queue-table')).toBeVisible()
  errors.expectNone()
})

test('R1-4 signed-in screens have no serious label-in-name, link-name or contrast violations', async ({ page }, testInfo) => {
  test.setTimeout(120000)
  const errors = watchErrors(page)
  await signIn(page, 'reviewer', '/queue')
  await expect(page.getByTestId('row-total')).toBeVisible()
  const brand = page.locator('a[slot="brand"]')
  await expect(brand).toHaveAccessibleName('Permit routing studio')
  const account = page.getByTestId('account-menu')
  await expect(account.getByRole('button')).toHaveAccessibleName(/^[A-ZÀ-Ý]{1,2}, account menu for /)
  const ids = v => v.map(x => x.id)
  // the app's own controls: account button, brand link, period trigger, current navigation item
  const appOwned = v => v.filter(x => !(x.id === 'label-content-name-mismatch' && x.nodes.every(n => /c2-select|c2-phone-input|c2-address-field|profile-avatar/.test(n))))
  // (those four are c2n-internal buttons whose names come from the component, recorded as c2n gaps in ai.json)
  for (const path of ['/queue', '/insights', '/settings', '/routing', '/handbook', '/account', '/applications/new']) {
    await page.goto(path)
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(400)
    const v = await seriousAxe(page)
    testInfo.annotations.push({ type: `axe ${path}`, description: JSON.stringify(v) })
    expect(appOwned(v), `${path}: ${JSON.stringify(v)}`).toEqual([])
    expect(ids(v)).not.toContain('color-contrast')
    expect(ids(v)).not.toContain('link-name')
  }
  if (!isMobile(testInfo)) {
    const current = page.locator('c2-side-nav c2-list-item[current]')
    await expect(current).toHaveCount(1)
  }
  errors.expectNone()
})

test('R1-5 long inbox messages can be read in full', async ({ page }) => {
  test.setTimeout(90000)
  const errors = watchErrors(page)
  const designer = await apiAs('designer')
  const name = uniq('R1 inbox ' + 'very long permit type name for the inbox '.repeat(3)).slice(0, 180)
  await createType(designer, { name })
  await signIn(page, 'reviewer', '/queue')
  await page.getByTestId('inbox-trigger').click()
  const center = page.locator('c2-notification-center')
  await expect(center).toBeVisible()
  const body = center.locator('[part~="body"]', { hasText: `The routing of ${name}` }).first()
  await expect(body).toBeVisible()
  await expect(body).toContainText(`The routing of ${name} was published as version 1.`)
  const fits = await body.evaluate(el => ({ sw: el.scrollWidth, cw: el.clientWidth, ws: getComputedStyle(el).whiteSpace }))
  expect(fits.ws).not.toBe('nowrap')
  expect(fits.sw).toBeLessThanOrEqual(fits.cw + 1)
  expect(await auditOverflow(page, { root: '#inbox-overlay', ignore: ['.visually-hidden'] })).toEqual([])
  errors.expectNone()
  await designer.dispose()
})

test('R1-6 the Due column shows whole dates at 1280 px and clipped cells reveal their text with c2-tooltip', async ({ page }, testInfo) => {
  test.skip(isMobile(testInfo), 'the 1280 px width is a desktop check')
  test.setTimeout(90000)
  const errors = watchErrors(page)
  await page.setViewportSize({ width: 1280, height: 800 })
  await signIn(page, 'reviewer', '/queue')
  await expect(page.getByTestId('row-total')).toBeVisible()
  await page.waitForTimeout(300)
  const dueCells = await table(page).evaluate(el => {
    const dates = [...el.shadowRoot.querySelectorAll('.due c2-format-date')]
    return dates.slice(0, 15).map(d => {
      const cell = d.closest('[part~="cell"]')
      const c = cell.getBoundingClientRect(), r = d.getBoundingClientRect()
      return { text: d.shadowRoot?.textContent?.trim() || d.textContent.trim(), inside: r.right <= c.right + 0.5, spill: cell.scrollWidth - cell.clientWidth }
    })
  })
  expect(dueCells.length).toBeGreaterThan(0)
  for (const c of dueCells) { expect(c.inside, JSON.stringify(c)).toBe(true); expect(c.spill, JSON.stringify(c)).toBeLessThanOrEqual(1) }
  expect(await auditOverflow(page, { root: '[data-testid="queue-table"]' })).toEqual([])

  // text cells carry a c2-tooltip (not a native title) that shows the full value on hover
  const cell = table(page).locator('span.cell[data-tooltip]').first()
  await expect(cell).toBeVisible()
  expect(await cell.getAttribute('title')).toBeNull()
  const value = await cell.getAttribute('data-tooltip')
  await cell.hover()
  const tip = cell.locator('c2-tooltip')
  await expect(tip).toHaveJSProperty('showing', true)
  expect(await tip.evaluate(t => t.target?.dataset.tooltip ?? null)).toBe(value)
  errors.expectNone()
})
