// Experience moments not covered by the scenario specs: copy-value in the drawer, contextual help on insights.
import { expect, test } from '@playwright/test'
import { snap } from './helpers.js'
import { signIn, apiJson, note } from './app.js'

test('MOMENTS copy the reference in the drawer; median-days help on insights', async ({ page, context }, testInfo) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await signIn(page, 'reviewer')
  const app = (await apiJson(page, '/api/applications')).rows[0]
  await page.goto(`/queue?open=${app.id}`)
  const sheet = page.locator('#drawer-host c2-sheet')
  await expect(sheet).toBeVisible()
  const copy = sheet.locator('c2-copy-button').first()
  await expect(copy).toBeVisible()
  await copy.click()
  const clip = await page.evaluate(() => navigator.clipboard.readText()).catch(e => `ERR ${e}`)
  await note(testInfo, { step: 'copy reference', reference: app.reference, clip })
  expect(clip).toContain(app.reference)
  await snap(page, testInfo, 'MOMENTS', '01-copied')
  await page.keyboard.press('Escape')
  await page.goto('/insights')
  const help = page.locator('c2-toggletip').first()
  await expect(help).toBeVisible()
  await help.click()
  await expect.poll(() => help.evaluate(el => el.open ?? el.hasAttribute('open'))).toBe(true)
  const text = await help.evaluate(el => el.textContent.trim())
  await note(testInfo, { step: 'insights toggletip', text })
  await snap(page, testInfo, 'MOMENTS', '02-insights-help')
  await page.keyboard.press('Escape')
  await expect.poll(() => help.evaluate(el => el.open ?? el.hasAttribute('open'))).toBe(false)
})
