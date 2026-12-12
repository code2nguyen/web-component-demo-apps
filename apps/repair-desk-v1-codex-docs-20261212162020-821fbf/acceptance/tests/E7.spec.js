import { expect } from '@playwright/test'
import { journey } from './workshop.js'
import { failResponses } from './chaos.js'
journey('E7', 'mechanic', async ({ p, open, hit, b, read, notes, save, mobile }) => {
  await open(1)
  await failResponses(p, /\/flag$/)
  await hit('Flag for attention')
  await expect(b('Flag for attention')).toBeVisible()
  expect((await read(1)).flagged).toBe(false)
  const text = mobile ? 'mobile retry' : 'desktop retry'
  await notes.fill(text)
  const bad = await failResponses(p, /\/edit$/)
  await save()
  await expect.poll(() => bad.failed).toBe(1)
  await expect(notes).toHaveValue(text)
  await save()
  await expect.poll(async () => (await read(1)).notes).toBe(text)
})
