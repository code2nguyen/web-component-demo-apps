import { expect } from '@playwright/test'
export const button = (p, name) =>
  p
    .locator('c2-button')
    .filter({ hasText: name })
    .filter({ visible: true })
    .first()
export const click = (p, name) => button(p, name).click()
export const row = (p) =>
  p
    .locator('c2-table')
    .getByText(/Café Saigon/)
    .first()
export async function login(
  p,
  role = 'dispatcher',
  password = 'Depot-local-123!',
  guide = false,
) {
  if (!guide) await p.addInitScript(() => localStorage.setItem('guided', '1'))
  await p.goto('/')
  await p
    .locator('c2-text-field input')
    .fill(role.includes('@') ? role : role + '@example.test')
  await p.locator('c2-password-field input').fill(password)
  await click(p, 'Sign in')
  await expect(p.locator('c2-table')).toBeVisible({ timeout: 15000 })
}
