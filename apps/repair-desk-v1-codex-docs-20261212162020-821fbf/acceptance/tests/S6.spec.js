import { expect } from '@playwright/test'
import { journey } from './workshop.js'
import { failResponses } from './chaos.js'
journey('S6', 'lead', async ({ p, b, hit, list, search, shot }) => {
  await failResponses(p, list)
  await p.reload()
  await b(/Retry/i).waitFor()
  await shot('error')
  await hit(/Retry/i)
  await expect(b('#1')).toBeVisible()
  await search('nobody_xyz')
  await shot('empty')
  await hit(/Clear filters/i)
  await expect(b('#1')).toBeVisible()
  await hit(/Refresh/)
  await expect(p.locator('#count')).toContainText('240')
})
