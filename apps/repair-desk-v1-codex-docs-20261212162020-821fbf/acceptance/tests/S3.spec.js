import { expect } from '@playwright/test'
import { journey } from './workshop.js'
import { expectNoSeriousAxe } from './helpers.js'
journey('S3', 'lead', async ({ p, b, d, open, close, shot }) => {
  await shot('date-edges')
  await expectNoSeriousAxe(p)
  await open(4)
  await expect(d).toContainText('Velodrome')
  await shot('dialog-drawer-long-text')
  await expectNoSeriousAxe(p)
  for (let i = 0; i < 8; i++) {
    await p.keyboard.press('Tab')
    expect(await d.evaluate((x) => x.matches(':focus-within'))).toBe(true)
  }
  await close()
  await expect(b('#4')).toBeFocused()
  await open(97)
  await expect(d).toContainText('No work notes')
  await shot('missing-optional-master-detail')
  await close()
  await open(2)
  await expect(d).toContainText('<script>')
  await shot('markup-like-extreme-numbers')
})
