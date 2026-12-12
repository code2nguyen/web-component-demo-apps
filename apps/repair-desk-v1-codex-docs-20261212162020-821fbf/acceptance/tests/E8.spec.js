import { expect } from '@playwright/test'
import { journey } from './workshop.js'
journey('E8', 'lead', async ({ p, hit, rows, open, first, d }) => {
  await hit('Ready')
  await expect(rows.first()).toHaveAttribute('data-status', 'Ready')
  await hit('Next')
  await expect(p).toHaveURL(/page=2/)
  await p.waitForTimeout(200)
  const n = await first()
  await open(n)
  await p.goBack()
  await expect(d).toBeHidden()
  await expect(p).toHaveURL(/page=2/)
  await p.goForward()
  await expect(d).toContainText('#' + n)
  await p.reload()
  await expect(d).toContainText('#' + n)
})
