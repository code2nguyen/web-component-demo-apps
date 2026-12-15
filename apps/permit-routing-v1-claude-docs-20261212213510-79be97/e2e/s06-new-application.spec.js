import { expect, test } from '@playwright/test'
import { apiAs, createType, signIn, uniq } from './helpers.js'
import { watchErrors, countRequests } from './chaos.js'
import { pickCountry, choosePermitType, chooseDistrict, typeDate } from './form-helpers.js'

test('S6 reviewer registers a paper application with structured address, date parts and euro amount', async ({ page }) => {
  test.setTimeout(120000)
  const errors = watchErrors(page)
  const designer = await apiAs('designer')
  const type = await createType(designer, { name: uniq('S6 intake') })
  await signIn(page, 'reviewer', '/applications/new')

  // 1. submit empty: an error summary whose links focus each field
  await page.getByTestId('register').click()
  const summary = page.locator('c2-form').first().locator('[part~="summary"]')
  await expect(summary).toBeVisible()
  await expect(summary).toContainText("Enter the applicant's name.")
  await summary.getByRole('link', { name: "Enter the applicant's name." }).click()
  await expect(page.getByTestId('applicant-name').locator('input')).toBeFocused()

  // 2. permit type, applicant, address in Japan and back to France, district by type-ahead
  await choosePermitType(page, type.name)
  await page.getByTestId('applicant-name').locator('input').fill('  Nguyễn Thị Hương  ')
  const address = page.getByTestId('address')
  await pickCountry(page, 'JP')
  await expect(address.getByRole('textbox', { name: 'City / ward' })).toBeVisible()
  await pickCountry(page, 'FR')
  await expect(address.getByRole('textbox', { name: 'City / ward' })).toHaveCount(0)
  await address.getByRole('textbox', { name: 'Address', exact: true }).fill("12 Rue de l'Église")
  await address.getByRole('textbox', { name: 'Postal code' }).fill('ABCDE')
  await address.getByRole('textbox', { name: 'City' }).fill('Lyon')
  await expect(address).toContainText(/postal code/i)
  await address.getByRole('textbox', { name: 'Postal code' }).fill('69001')
  const districts = (await designer.get('/api/districts?q=lyon')).body
  const district = districts[0] ?? (await designer.get('/api/districts?q=a')).body[0]
  await chooseDistrict(page, district.name, district.name)

  // 3. date parts: an impossible month is named, a future date is refused, 29/02/2024 is accepted
  await typeDate(page, '31', '13', '2025')
  await page.getByTestId('register').click()
  await expect(page.getByTestId('paper-date')).toContainText(/month/i)
  const nextYear = String(new Date().getFullYear() + 1)
  await typeDate(page, '01', '02', nextYear)
  await page.getByTestId('register').click()
  await expect(page.locator('c2-form-field', { has: page.getByTestId('paper-date') })).toContainText(/future|before|on or before|latest|later than/i)
  await typeDate(page, '29', '02', '2024')

  // 4. project value 0.01, 4,800,000,000, then text; optional email and phone left empty
  const value = page.getByTestId('project-value').locator('input')
  await value.fill('0.01')
  await value.blur()
  await expect(value).toHaveValue(/0[.,]01/)
  await value.fill('4800000000')
  await value.blur()
  await value.fill('abc')
  await expect(value).not.toHaveValue(/abc/)
  await value.fill('4800000000')
  await value.blur()
  const posts = countRequests(page, '**/api/applications', 'POST')
  await page.getByTestId('register').click()
  await expect(page).toHaveURL(/\/queue\?open=\d+/)
  expect(posts.count).toBe(1)
  await expect(page.locator('c2-toast-region:not([inline])')).toContainText('registered in the first step')
  const id = Number(new URL(page.url()).searchParams.get('open'))
  const created = (await designer.get(`/api/applications/${id}`)).body
  expect(created.applicant_name).toBe('Nguyễn Thị Hương')
  expect(created.step_label).toBe('Intake')
  expect(created.paper_date).toBe('2024-02-29')
  expect(Number(created.project_value_cents)).toBe(480000000000)
  expect(created.applicant_email).toBeNull()
  expect(created.applicant_phone).toBeNull()
  expect(created.address.country).toBe('FR')
  const drawer = page.getByTestId('drawer')
  await expect(drawer).toBeVisible()
  await expect(page.getByTestId('drawer-value')).toContainText(/4,800,000,000\.00|4 800 000 000,00/)
  await expect(drawer).toContainText('Not given')
  await expect(drawer).not.toContainText(/undefined|null|NaN|Invalid Date/)

  // 5. another application with unsaved changes: leaving asks first
  await page.goto('/applications/new')
  await page.getByTestId('applicant-name').locator('input').fill('Someone')
  await expect.poll(() => page.locator('c2-save-bar').evaluate(e => e.open)).toBe(true)
  await page.locator('c2-list-item[href="/insights"], c2-bottom-nav-item[href="/insights"]').locator('visible=true').first().click()
  await expect(page.getByText('Leave without saving?')).toBeVisible()
  await page.getByRole('button', { name: 'Stay' }).click()
  await expect(page).toHaveURL(/\/applications\/new/)
  await expect(page.getByTestId('applicant-name').locator('input')).toHaveValue('Someone')
  errors.expectNone()
  await designer.dispose()
})
