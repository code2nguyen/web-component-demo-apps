// Keyboard-only journey: sign in, navigate, open an application, route it, close the drawer.
import { expect, test } from '@playwright/test'
import { snap } from './helpers.js'
import { deepFocus, note, apiJson, LOGIN, PASSWORD } from './app.js'

const focusVisible = page => page.evaluate(() => {
  let el = document.activeElement
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement
  if (!el) return false
  const s = getComputedStyle(el)
  const host = el.getRootNode()?.host
  const hs = host ? getComputedStyle(host) : null
  return (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || /\d/.test(s.boxShadow) || (hs && hs.outlineStyle !== 'none' && parseFloat(hs.outlineWidth) > 0) || el.matches(':focus-visible')
})

test('KB keyboard-only journey with visible focus', async ({ page }, testInfo) => {
  test.setTimeout(120000)
  const trail = []
  const tab = async (n = 1) => { for (let i = 0; i < n; i++) await page.keyboard.press('Tab') }
  const until = async (pred, max = 40) => { for (let i = 0; i < max; i++) { const f = await deepFocus(page); trail.push(f.label); if (pred(f)) return f; await tab() } throw new Error('focus target not reached: ' + trail.slice(-10).join(' | ')) }
  await page.goto('/sign-in')
  await until(f => f.tag === 'input' && /email/i.test(f.chain.join('') + (f.label ?? '')) || f.chain.some(c => c.startsWith('c2-text-field')))
  await page.keyboard.type(LOGIN.reviewer)
  await tab()
  await page.keyboard.type(PASSWORD.reviewer)
  await page.keyboard.press('Enter')
  await page.waitForTimeout(2500)
  const enterSubmits = /\/queue/.test(page.url())
  await note(testInfo, { step: 'Enter in the password field submits sign-in', enterSubmits })
  expect.soft(enterSubmits, 'Enter in the password field submits the sign-in form').toBe(true)
  if (!enterSubmits) { await tab(2); await page.keyboard.press('Enter') }
  await expect(page).toHaveURL(/\/queue/)
  await expect(page.getByTestId('row-total')).toBeVisible()
  // Reach the search field and search one application.
  const app = (await apiJson(page, '/api/applications')).rows.find(r => r.step_label === 'Zoning review')
  await until(f => f.chain.some(c => c.startsWith('c2-search-field')))
  expect(await focusVisible(page), 'visible focus on the search field').toBe(true)
  await page.keyboard.type(app.reference)
  await expect(page.getByTestId('row-total')).toHaveText('1 applications')
  // Tab into the grid and open the row with Enter.
  await until(f => f.chain.some(c => c.startsWith('c2-group-table')))
  let opened = false
  for (let i = 0; i < 8 && !opened; i++) {
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await page.waitForTimeout(500)
    opened = /open=/.test(page.url())
  }
  expect(opened, 'Enter on a row opens the drawer').toBe(true)
  await expect(page.locator('#drawer-host c2-sheet')).toBeVisible()
  await snap(page, testInfo, 'KB', '01-drawer-open')
  // Tab to a routing action and press Enter.
  const act = await until(f => /→/.test(f.label ?? '') || f.chain.some(c => c.includes('route-action')), 60)
  expect(await focusVisible(page), 'visible focus on the routing action').toBe(true)
  await snap(page, testInfo, 'KB', '02-action-focused')
  await page.keyboard.press('Enter')
  await expect.poll(async () => (await apiJson(page, `/api/applications/${app.id}`)).step_label).not.toBe('Zoning review')
  // Undo by keyboard is offered in the toast; Escape closes the drawer and focus returns to the grid.
  await page.waitForTimeout(5500)
  await page.keyboard.press('Escape')
  await expect(page.locator('#drawer-host c2-sheet')).toHaveCount(0)
  const back = await deepFocus(page)
  await note(testInfo, { step: 'keyboard trail', act, back, trail: trail.slice(-15) })
  expect.soft(back.chain.join('>'), 'focus returns to the queue after closing').toMatch(/c2-group-table/)
})
