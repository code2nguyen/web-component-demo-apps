// Starter smoke test. Keep the accessibility and keyboard checks, and add one
// spec per acceptance scenario in case.json (name tests after scenario IDs, e.g. "S1").
import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('page renders c2n components without serious accessibility violations', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('h1')).toBeVisible()
  await page.waitForFunction(() => customElements.get('c2-button') !== undefined)
  const { violations } = await new AxeBuilder({ page }).analyze()
  const serious = violations.filter(v => ['serious', 'critical'].includes(v.impact))
  expect(serious, JSON.stringify(serious.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) })), null, 2)).toEqual([])
})

test('primary control is reachable by keyboard', async ({ page }) => {
  await page.goto('/')
  await page.waitForFunction(() => customElements.get('c2-button') !== undefined)
  await page.keyboard.press('Tab')
  const focused = await page.evaluate(() => document.activeElement?.tagName.toLowerCase())
  expect(focused).toBe('c2-button')
})
