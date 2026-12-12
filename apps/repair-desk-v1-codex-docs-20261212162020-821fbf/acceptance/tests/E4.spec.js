import { expect } from '@playwright/test'
import { journey } from './workshop.js'
import { holdResponses } from './chaos.js'
journey('E4', 'mechanic', async ({ p, list, hit, open, notes, d }) => {
  const h = await holdResponses(p, list)
  await hit(/Refresh/)
  await expect.poll(() => h.held).toBe(1)
  await open(1)
  await notes.fill('Preserve draft')
  const y = await p.evaluate(() => scrollY)
  h.release()
  await p.waitForTimeout(300)
  await expect(notes).toHaveValue('Preserve draft')
  await expect(notes).toBeFocused()
  await expect(d).toContainText('Café Vélo')
  expect(await p.evaluate(() => scrollY)).toBe(y)
})
