import { expect } from '@playwright/test'
import { journey } from './workshop.js'
import { holdResponses } from './chaos.js'
journey('E3', 'mechanic', async ({ p, list, hit, rows }) => {
  const h = await holdResponses(p, list)
  await hit('Open')
  await expect.poll(() => h.held).toBe(1)
  await hit('Account')
  h.release()
  await p.waitForTimeout(250)
  await expect(p.getByText(/Role.*mechanic/)).toBeVisible()
  await hit('Queue')
  await expect(rows.first()).toBeVisible()
})
