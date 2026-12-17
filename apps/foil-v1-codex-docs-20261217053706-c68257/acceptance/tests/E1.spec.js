import { run } from './desk.js'
run('E1', async ({ q, wait, login, fill, p, i, expect, outOfOrder }) => {
  await login()
  const pattern = '**/api/holds**'
  let s = await outOfOrder(p, pattern, { firstMs: 950, stepMs: 850 })
  await q.fill('foil')
  await wait(340)
  await q.fill('ink')
  await wait(1400)
  expect(s.requests).toBeGreaterThanOrEqual(2)
  await expect(p.getByRole('grid').first()).toContainText(/ink/i)
  await expect(p.getByRole('grid').first()).not.toContainText('Varnish')
})
