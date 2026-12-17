import { run } from './desk.js'
run(
  'S5',
  async ({ field, btn, click, link, txt, q, wait, photo, login, fill, create, p, expect }) => {
    await login()
    await create()
    await click('Add box')
    await click('Remove')
    await click('Save proof')
    await wait()
    await p.reload()
    await btn('Add box').waitFor()
    await expect(txt('Region label')).toHaveCount(0)
    await link('Inspect trace →')
    await q.fill('drift')
    await photo('search')
    await q.clear()
    await field('combobox', 'Severity').selectOption({ label: 'Warning' })
    await field('switch', 'Follow').click()
    await wait()
    await p.reload()
    await expect(field('combobox', 'Severity').locator('option:checked')).toHaveText('Warning')
    await expect(p.locator('c2-timeline')).toBeVisible()
  },
)
