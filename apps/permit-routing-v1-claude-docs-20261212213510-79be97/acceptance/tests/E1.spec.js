// E1 stale-response: search responses arrive in reverse order.
import { expect, test } from '@playwright/test'
import { snap } from './helpers.js'
import { outOfOrder, watchErrors } from './chaos.js'
import { signIn, apiJson, note } from './app.js'

test('E1 typing over in-flight searches never shows stale results', async ({ page }, testInfo) => {
  test.setTimeout(90000)
  const errors = watchErrors(page)
  await signIn(page, 'reviewer')
  await page.goto('/queue')
  const total = page.getByTestId('row-total')
  await expect(total).toBeVisible()
  await outOfOrder(page, '**/api/applications?q=**', { firstMs: 2500, stepMs: 400 })
  // Record every value the total shows from now on.
  await page.evaluate(() => { window.__totals = []; const el = document.querySelector('[data-testid="row-total"]')?.parentElement; new MutationObserver(() => { const t = document.querySelector('[data-testid="row-total"]')?.textContent; if (t) window.__totals.push(t) }).observe(el, { subtree: true, childList: true, characterData: true }) })
  const search = page.locator('c2-search-field input')
  await search.click()
  await page.keyboard.type('église', { delay: 90 })
  await page.keyboard.press('Backspace'); await page.keyboard.press('Backspace')
  await page.keyboard.type('se', { delay: 90 })
  const expected = await apiJson(page, `/api/applications?q=${encodeURIComponent('église')}`)
  await expect(page).toHaveURL(/q=%C3%A9glise|q=église/)
  await page.waitForTimeout(4500)
  await expect(total).toHaveText(`${expected.rows.length} applications`)
  const shown = await page.locator('c2-group-table').evaluate(t => t.rows.map(r => r.id))
  expect(shown.sort()).toEqual(expected.rows.map(r => r.id).sort())
  const totals = await page.evaluate(() => window.__totals)
  const finalText = `${expected.rows.length} applications`
  const firstFinal = totals.indexOf(finalText)
  await note(testInfo, { step: 'totals sequence', totals, finalText })
  expect(totals.slice(firstFinal).every(t => t === finalText), 'no older result after the final one').toBe(true)
  await snap(page, testInfo, 'E1', 'final')
  await errors.expectNone()
})
