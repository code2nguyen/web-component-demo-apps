// E4 edit-while-refresh: the 30-second background refresh while the user selects and types.
import { expect, test, request as pwRequest } from '@playwright/test'
import { snap } from './helpers.js'
import { watchErrors } from './chaos.js'
import { signIn, apiJson, queueState, deepFocus, note, LOGIN, PASSWORD } from './app.js'

test('E4 background refresh keeps selection, typed text, focus, collapsed groups and scroll', async ({ page }, testInfo) => {
  test.setTimeout(90000)
  const errors = watchErrors(page)
  await page.clock.install()
  await signIn(page, 'reviewer')
  await page.goto('/queue')
  const table = page.locator('c2-group-table')
  await expect(page.getByTestId('row-total')).toBeVisible()
  let st = await queueState(page)
  // Collapse the first group, then select three rows of the next visible group.
  const collapsed = st.groups[0].key
  await table.locator('[part~="group-toggle"]').first().click()
  await expect.poll(async () => (await queueState(page)).groups[0].expanded).toBe(false)
  st = await queueState(page)
  const group = st.groups.find(g => g.expanded && st.rows.filter(r => r.group === g.key).length >= 4)
  const rows = st.rows.filter(r => r.group === group.key)
  const three = rows.slice(0, 3).map(r => r.key)
  for (const k of three) await table.locator(`[data-row-key="${k}"] c2-checkbox`).click()
  // Another session moves a fourth application of that group.
  const api = await apiJson(page, '/api/applications')
  const victim = api.rows.find(r => r.step_label === group.key && !three.includes(String(r.id)) && (api.transitions[`${r.permit_type_id}:${r.step_id}`] ?? []).some(t => !t.refusal))
  const tr = api.transitions[`${victim.permit_type_id}:${victim.step_id}`].find(t => !t.refusal)
  const other = await pwRequest.newContext({ baseURL: testInfo.project.use.baseURL })
  await other.post('/api/auth/sign-in/email', { data: { email: LOGIN.reviewer2, password: PASSWORD.reviewer2 } })
  const tok = (await (await other.get('/api/csrf')).json()).token
  expect((await other.post('/api/applications/move', { data: { ids: [victim.id], transition: tr.label, key: `e4-${Date.now()}` }, headers: { 'x-csrf-token': tok } })).ok()).toBe(true)
  await other.dispose()
  // Start typing, then let the 30-second timer fire.
  const search = page.locator('c2-search-field input')
  await search.click()
  await page.keyboard.type('BP-20', { delay: 20 })
  const scrollBefore = await table.evaluate(t => t.shadowRoot.querySelector('[part~="viewport"]')?.scrollTop ?? 0)
  const topBefore = (await table.locator(`[data-row-key="${three[0]}"]`).boundingBox())?.y
  await page.clock.runFor(31000)
  await page.waitForTimeout(1500)
  await page.clock.runFor(1000)
  await expect.poll(() => table.evaluate((t, id) => t.rows.find(r => r.id === id)?.step_label, victim.id), { timeout: 10000 }).toBe(tr.target)
  expect(await search.inputValue()).toBe('BP-20')
  const f = await deepFocus(page)
  expect(f.chain.join('>')).toMatch(/c2-search-field/)
  st = await queueState(page)
  expect(st.rows.filter(r => r.selected).map(r => r.key).sort()).toEqual([...three].sort())
  expect(st.groups.find(g => g.key === collapsed)?.expanded).toBe(false)
  const scrollAfter = await table.evaluate(t => t.shadowRoot.querySelector('[part~="viewport"]')?.scrollTop ?? 0)
  const topAfter = (await table.locator(`[data-row-key="${three[0]}"]`).boundingBox())?.y
  await note(testInfo, { step: 'E4 positions', scrollBefore, scrollAfter, topBefore, topAfter })
  expect(scrollAfter).toBe(scrollBefore)
  expect(Math.abs((topAfter ?? 0) - (topBefore ?? 0))).toBeLessThanOrEqual(1)
  await snap(page, testInfo, 'E4', 'after-refresh')
  await errors.expectNone()
})
