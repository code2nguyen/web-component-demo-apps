import { expect } from '@playwright/test'
import { journey } from './workshop.js'
journey('S5', 'mechanic', async ({ p, b, hit, open, read, shot, mobile }) => {
  const n = mobile ? 76 : 73
  await open(n)
  await hit('Flag for attention')
  await expect(b(/Unflag/)).toBeVisible()
  await shot('optimistic-undo-toasts-notifications')
  await hit('Undo')
  await expect.poll(async () => (await read(n)).flagged).toBe(false)
  await p.reload()
  await hit('Flag for attention')
  await expect.poll(async () => (await read(n)).flagged).toBe(true)
  await p.reload()
  await expect(b(/Unflag/)).toBeVisible()
})
