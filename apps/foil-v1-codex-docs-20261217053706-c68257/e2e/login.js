import { expect } from '@playwright/test'
export const btn = (p, name) => p.getByRole('button', { name, exact: true })
export async function login(p, who = 'noor') {
  await p.goto('/login')
  await p.locator('c2-text-field input').fill(who + '@foil.test')
  await p.locator('c2-password-field input').fill('Stockroom27!')
  await btn(p, 'Sign in').click()
  await p.waitForURL('**/holds')
  await expect(p.locator('c2-tree-select')).toBeVisible()
}
