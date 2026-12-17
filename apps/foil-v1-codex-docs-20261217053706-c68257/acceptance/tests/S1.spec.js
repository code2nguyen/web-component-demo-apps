import { run } from './desk.js'
run(
  'S1',
  async ({
    go,
    btn,
    click,
    link,
    txt,
    q,
    title,
    wait,
    photo,
    login,
    fill,
    create,
    logout,
    p,
    request,
    expect,
  }) => {
    await login()
    await create()
    const id = Number(new URL(p.url()).searchParams.get('id'))
    await click('Add box')
    await txt('Region label').fill('Drift')
    await txt('Region label').fill('Red drift')
    await click('Save proof')
    await wait()
    await p.reload()
    await expect(txt('Region label')).toHaveValue('Red drift')
    await btn('Copy hold ID').press('Enter')
    await photo('proof')
    await logout()
    await login('jo')
    await go('inbox')
    await p
      .getByRole('link', { name: new RegExp(title) })
      .first()
      .click()
    await link('Inspect trace →')
    await photo('audit')
    await link('View proof')
    await click('Release batch')
    await wait()
    await logout()
    await login()
    await go('inbox')
    await p
      .getByRole('link', { name: new RegExp(title) })
      .first()
      .click()
    await link('Inspect trace →')
    await expect(p.locator('c2-timeline')).toContainText('Jo Wells')
    await go('holds')
    await q.fill(title)
    await expect(p.getByRole('row').filter({ hasText: title }).first()).toContainText('Released')
    expect(
      (await p.request.post('/api/decide', { data: { id, state: 'Rejected' } })).status(),
    ).toBe(403)
  },
)
