import { expect } from '@playwright/test'
import { journey } from './workshop.js'
journey(
  'E9',
  'mechanic',
  async ({ p, b, hit, search, open, rows, field, notes, save, read, mobile }) => {
    await search('999999999')
    await expect(rows).toHaveCount(0)
    await search('25')
    await expect(rows).toHaveCount(1)
    await open(25)
    const text = (mobile ? 'Y' : 'X').repeat(500)
    await notes.fill(text)
    await field(/Estimate/).fill('0')
    await save()
    await expect.poll(async () => (await read(25)).notes).toBe(text)
    await p.reload()
    expect((await read(25)).estimate).toBe('0.00')
    await p.goto('/?page=12')
    await expect(rows.first()).toBeVisible()
    await expect(b('Next')).toBeDisabled()
  },
)
