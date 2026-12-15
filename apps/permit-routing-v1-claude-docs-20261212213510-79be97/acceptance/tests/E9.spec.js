// E9 empty-and-boundary.
import { expect, test } from '@playwright/test'
import { snap } from './helpers.js'
import { auditOverflow, watchErrors } from './chaos.js'
import { signIn, apiJson, apiWrite, flowGraph, deepText, note, queueState } from './app.js'

test('E9 empty and single results, target boundaries and extreme registration values', async ({ page, browser }, testInfo) => {
  test.setTimeout(120000)
  const errors = watchErrors(page)
  await signIn(page, 'reviewer')
  await page.goto('/queue')
  const search = page.locator('c2-search-field input')
  await search.fill('qqq-matches-nothing-zz')
  await expect(page.getByTestId('queue-empty')).toBeVisible()
  await expect(page.getByTestId('queue-empty').getByRole('button', { name: /clear/i })).toBeVisible()
  await snap(page, testInfo, 'E9', '01-empty')
  const one = (await apiJson(page, '/api/applications')).rows[5]
  await search.fill(one.reference)
  await expect(page.getByTestId('row-total')).toHaveText('1 applications'.replace('1 applications', '1 applications'))
  const st = await queueState(page)
  expect(st.rows.map(r => r.key)).toEqual([String(one.id)])
  expect(st.groups.map(g => g.key)).toEqual([one.step_label])
  expect(st.groups[0].count).toBe(1)
  await note(testInfo, { step: 'single result label', total: await page.getByTestId('row-total').innerText() })

  // Step target 0 and 365 through the inspector (designer).
  const dctx = await browser.newContext({ baseURL: testInfo.project.use.baseURL, viewport: page.viewportSize() })
  const dp = await dctx.newPage()
  await signIn(dp, 'designer')
  const g = await flowGraph(dp, 2)
  const step = g.nodes.find(n => n.kind === 'review')
  await dp.goto('/routing/2/edit')
  await dp.locator(`c2-flow [data-node-id="${step.id}"]`).click()
  const sla = dp.locator('c2-number-input[name="slaDays"] input')
  for (const v of [0, 365]) {
    await sla.fill(String(v)); await sla.press('Tab')
    await dp.locator('c2-save-bar').getByRole('button', { name: /save/i }).click()
    await expect.poll(async () => (await flowGraph(dp, 2)).nodes.find(n => n.id === step.id).slaDays).toBe(v)
  }
  await dctx.close()

  // Register with a 2,000-character description, 10,000,000,000.00 and today's date.
  await page.goto('/applications/new')
  await page.locator('c2-select[name="permitTypeId"]').click()
  await page.locator('c2-select[name="permitTypeId"] c2-list-item', { hasText: 'Building permit – single-family house' }).first().click()
  const name = `E9 boundary ${testInfo.project.name} ${Date.now()}`
  await page.locator('c2-text-field[name="applicantName"] input').fill(name)
  const addr = page.locator('c2-address-field')
  await addr.locator('c2-text-field[data-part="line1"] input').fill('1 Rue de la Paix')
  await addr.locator('c2-text-field[data-part="postalCode"] input').fill('75002')
  await addr.locator('c2-text-field[data-part="city"] input').fill('Paris')
  const d = page.locator('c2-autocomplete[name="district"] input')
  await d.click(); await d.pressSequentially('Par', { delay: 40 })
  await expect(page.locator('c2-autocomplete[name="district"] c2-list-item').first()).toBeVisible()
  await page.keyboard.press('Enter')
  const now = new Date()
  const df = page.locator('c2-date-fields')
  await df.locator('input[data-part="d"]').fill(String(now.getDate())); await df.locator('input[data-part="m"]').fill(String(now.getMonth() + 1)); await df.locator('input[data-part="y"]').fill(String(now.getFullYear()))
  await page.locator('c2-money-input input').fill('10000000000.00'); await page.locator('c2-money-input input').press('Tab')
  const desc = ('Lorem ipsum <b>bold</b> & "quotes" \\ backslash ' + 'x'.repeat(40) + ' ').repeat(40).slice(0, 2000)
  await page.locator('c2-textarea[name="description"] textarea').fill(desc)
  await page.getByRole('button', { name: 'Register application' }).click()
  await expect(page).toHaveURL(/open=\d+/, { timeout: 10000 })
  const id = Number(new URL(page.url()).searchParams.get('open'))
  const a = await apiJson(page, `/api/applications/${id}`)
  expect(a.description.length).toBe(2000)
  expect(Number(a.project_value_cents)).toBe(1000000000000)
  await expect.poll(async () => ((await deepText(page, '#drawer-host c2-sheet')) ?? '').replace(/\s/g, '')).toContain('€10,000,000,000.00')
  const overflow = await auditOverflow(page, { root: '#drawer-host' })
  await note(testInfo, { step: 'E9 drawer overflow', overflow })
  await snap(page, testInfo, 'E9', '02-boundary-drawer')
  expect(overflow.filter(o => o.issue !== 'truncated-without-full-text')).toEqual([])
  await errors.expectNone()
})
