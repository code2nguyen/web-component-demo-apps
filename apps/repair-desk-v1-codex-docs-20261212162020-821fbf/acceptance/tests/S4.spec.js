import { expect } from '@playwright/test'
import { journey } from './workshop.js'
journey(
  'S4',
  'mechanic',
  async ({ p, b, field, d, open, notes, save, read, post, shot, mobile }) => {
    const n = mobile ? 52 : 49
    await open(n)
    const money = field(/Estimate/),
      date = p.locator('c2-date-input input[type=date]')
    await money.fill('-1')
    await date.fill('')
    await save()
    await shot('complex-form-errors')
    await expect(d.getByRole('alert')).toBeVisible()
    await d.getByRole('alert').getByRole('link').first().press('Enter')
    await expect(date).toBeFocused()
    expect(
      String(
        await post(n + '/edit', {
          model: 'M102',
          due: '2028-04-04',
          estimate: '-1',
          notes: '',
          ready: false,
        }),
      ),
    ).toMatch(/^4/)
    const pick = p.getByRole('combobox')
    await pick.fill('M001')
    await p.locator('mark').first().waitFor()
    await shot('long-model')
    await pick.fill('M102')
    await p.waitForTimeout(500)
    await p.locator('mark').first().waitFor()
    await shot('combobox-typeahead-large-option-lists')
    await pick.press('ArrowDown')
    await pick.press('Enter')
    await date.fill('2028-02-29')
    await money.fill('43.20')
    await notes.fill('')
    await save()
    await expect.poll(async () => (await read(n)).estimate).toBe('43.20')
    await p.reload()
    if (!new URL(p.url()).search.includes(String(n))) await open(n)
    await expect(money).toHaveValue('43.20')
    expect((await read(n)).model).toBe('M102')
    await p.getByRole('checkbox', { name: 'Mark ready' }).press('Space')
    await save()
    await expect(d.getByRole('alert')).toBeVisible()
    await notes.fill('Brake test passed')
    await save()
    await expect.poll(async () => (await read(n)).status).toBe('Ready')
  },
)
