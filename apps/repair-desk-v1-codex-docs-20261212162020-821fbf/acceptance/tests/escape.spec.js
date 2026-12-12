import { test, expect } from '@playwright/test'
import { login } from './workshop.js'

test('Escape clears the query and reloads the full queue', async ({ page }) => {
  await login(page)
  const field = page.getByRole('searchbox')
  const count = page.locator('#count')
  const initial = await count.textContent()
  await field.fill('東京')
  await expect(page.locator('.repair').first()).toContainText('東京')
  await expect(count).not.toHaveText(initial)
  await field.press('Escape')
  await expect(field).toHaveValue('')
  await expect(page).not.toHaveURL(/q=/)
  await expect(count).toHaveText(initial)
  await expect(field).toBeFocused()
})
