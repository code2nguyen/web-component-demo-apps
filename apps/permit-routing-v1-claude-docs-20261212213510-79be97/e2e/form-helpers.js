// Steps on the new-application form shared by the intake workflow tests.
import { expect } from '@playwright/test'

export async function pickCountry(page, code) {
  const address = page.getByTestId('address')
  await address.getByRole('button', { name: 'Country or region' }).click()
  await address.locator(`c2-list-item[value="${code}"]`).click()
}
export async function choosePermitType(page, name) {
  await page.getByTestId('permit-type').click()
  const search = page.getByTestId('permit-type').getByRole('searchbox').or(page.getByTestId('permit-type').getByRole('textbox')).first()
  if (await search.isVisible().catch(() => false)) await search.fill(name.slice(0, 20))
  await page.getByTestId('permit-type').locator('c2-list-item', { hasText: name }).click()
}
export async function chooseDistrict(page, text, full) {
  const box = page.getByTestId('district').locator('input')
  await box.fill(text)
  await page.getByTestId('district').getByText(full ?? text, { exact: !!full }).first().click()
}
export async function typeDate(page, d, m, y) {
  const inputs = page.getByTestId('paper-date').locator('input')
  await inputs.nth(0).fill(d)
  await inputs.nth(1).fill(m)
  await inputs.nth(2).fill(y)
  await inputs.nth(2).blur()
}

