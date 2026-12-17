import { run } from './desk.js'
run(
  'S4',
  async ({
    btn,
    click,
    txt,
    q,
    title,
    wait,
    photo,
    login,
    fill,
    create,
    tree,
    p,
    request,
    expect,
  }) => {
    await login()
    await btn('Refresh holds').focus()
    await btn('Refresh holds').hover()
    await photo('hint')
    await click('Refresh holds')
    await q.fill('foil')
    await wait()
    await q.clear()
    await wait()
    await tree()
    await wait()
    await photo('filtered')
    await expect(p.getByRole('grid').first()).toContainText('Humber 01')
    await btn('New hold').press('Enter')
    await click('Sheet limit')
    await photo('help')
    await click('Create hold')
    await photo('invalid')
    await fill()
    await txt('Reading 1').fill('RPM')
    await txt('Value 1').fill('90')
    await click('Create hold')
    await btn('Add box').waitFor()
    expect([400, 422]).toContain(
      (await p.request.post('/api/create', { data: { title, sheets: -1 } })).status(),
    )
  },
)
