import { run } from './desk.js'
run('E9', async ({ btn, click, q, title, photo, login, fill, p, expect, delayResponses }) => {
  await login()
  const pattern = '**/api/holds**'
  await delayResponses(p, pattern, 100)
  await q.fill(title)
  await expect(p.locator('c2-status-panel:visible').first()).toBeVisible()
  await photo('empty')
  await q.clear()
  await p.locator('#grid').waitFor()
  await click('New hold')
  await fill(1000000)
  await click('Create hold')
  await btn('Add box').waitFor()
  await expect(p.getByText('1,000,000 sheets', { exact: true })).toBeVisible()
})
