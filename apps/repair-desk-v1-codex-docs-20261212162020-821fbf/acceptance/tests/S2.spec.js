import { expect } from '@playwright/test'
import { journey } from './workshop.js'
journey('S2', 'mechanic', async ({ p, hit, search, rows, shot }) => {
  await search('cafe velo')
  await expect(rows.first()).toContainText('Café Vélo')
  await shot('unicode')
  await search('')
  await hit('Open')
  const verify = async (sort, page) => {
    const data = await (
      await p.request.get('/api/tickets?status=Open&sort=' + sort + '&page=' + page)
    ).json()
    await expect(p.locator('#count')).toContainText(String(data.count))
    await expect
      .poll(() => rows.evaluateAll((a) => a.map((x) => +x.dataset.id)))
      .toEqual(data.rows.map((x) => x.id))
    const dates = data.rows.map((r) => r.due)
    expect(dates).toEqual(sort === 'asc' ? [...dates].sort() : [...dates].sort().reverse())
  }
  await verify('asc', 1)
  await hit(/Due/)
  await verify('desc', 1)
  await hit('Next')
  await verify('desc', 2)
  await shot('data-grid')
  const c = p.getByRole('checkbox', { name: 'Estimate' })
  await c.press('Space')
  await expect(p.locator('.price').first()).toBeHidden()
  await c.press('Space')
  await expect(p.locator('.price').first()).toBeVisible()
})
