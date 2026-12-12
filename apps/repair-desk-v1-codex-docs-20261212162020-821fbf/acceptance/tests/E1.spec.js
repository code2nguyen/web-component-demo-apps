import { expect } from '@playwright/test'
import { journey } from './workshop.js'
import { outOfOrder } from './chaos.js'
journey('E1', 'mechanic', async ({ p, list, q, rows }) => {
  const stats = await outOfOrder(p, list, { firstMs: 950, stepMs: 900 })
  await q.fill('cafe')
  await expect.poll(() => stats.requests).toBe(1)
  await q.fill('東京')
  await p.waitForTimeout(1200)
  expect(stats.requests).toBe(2)
  await expect(rows.first()).toContainText('東京')
  expect((await rows.allTextContents()).every((x) => x.includes('東京'))).toBe(true)
})
