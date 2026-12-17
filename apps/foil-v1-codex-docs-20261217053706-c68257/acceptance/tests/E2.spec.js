import { run } from './desk.js'
run('E2', async ({ click, wait, photo, login, tree, p, i, expect, outOfOrder }) => {
  await login()
  const pattern = '**/api/holds**'
  await outOfOrder(p, pattern)
  await tree()
  await tree('02')
  await photo('churn')
  await p.getByRole('button', { name: /clear/i }).first().click()
  await wait(1800)
  await expect(p.getByRole('grid').first()).toContainText(/Aire|Don|Avon/)
})
