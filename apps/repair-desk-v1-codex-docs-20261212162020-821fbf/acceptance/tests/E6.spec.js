import { expect } from '@playwright/test'
import { journey } from './workshop.js'
import { delayResponses } from './chaos.js'
journey('E6', 'lead', async ({ p, list, shot, rows }) => {
  const stats = await delayResponses(p, list, 2100)
  await p.reload()
  await expect.poll(() => stats.requests).toBe(1)
  await shot('loading-empty-error-states')
  await expect(rows.first()).toBeVisible()
  await expect(rows).toHaveCount(20)
})
