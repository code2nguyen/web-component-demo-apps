import { expect } from '@playwright/test'
export const button = (p, name) =>
  p.locator('c2-button').filter({ hasText: name }).first()
export const input = (p, tag = 'text-field') =>
  p.locator('c2-' + tag + ' input').first()
export async function login(
  p,
  who = 'noor',
  route = '/home',
  password = 'StudyCedar!42',
) {
  await p.goto('/login?next=' + encodeURIComponent(route))
  await input(p).fill(who + '@cedar.test')
  await input(p, 'password-field').fill(password)
  await button(p, 'Sign in').click()
  await p.waitForURL((u) => u.pathname === route.split('?')[0])
  await expect(p.locator('c2-app-shell')).toBeVisible()
}
