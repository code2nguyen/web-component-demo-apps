import { expect } from '@playwright/test'
import { journey } from './workshop.js'
import { outOfOrder } from './chaos.js'
journey('E2', 'lead', async ({ p, list, hit, rows }) => {
  await outOfOrder(p, list, { firstMs: 500, stepMs: 140 })
  await hit('Open')
  await hit('Ready')
  await expect(p.getByRole('button', { name: /Due/ })).toBeEnabled()
  await hit(/Due/)
  await expect(p.getByRole('button', { name: 'Next' })).toBeEnabled()
  await expect(p.locator('c2-pagination')).toBeVisible()
  await hit('Next')
  await p.waitForTimeout(600)
  await expect(p).toHaveURL(/Ready/)
  await expect(p).toHaveURL(/page=2/)
  const data = await (await p.request.get('/api/tickets?status=Ready&sort=desc&page=2')).json()
  expect(await rows.evaluateAll((rr) => rr.map((r) => +r.dataset.id))).toEqual(
    data.rows.map((r) => r.id),
  )
})
