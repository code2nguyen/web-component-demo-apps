import { run } from './desk.js'
run(
  'E7',
  async ({
    btn,
    click,
    txt,
    title,
    wait,
    photo,
    login,
    fill,
    create,
    p,
    expect,
    failResponses,
  }) => {
    await login()
    const pattern = '**/api/holds**'
    let h = await failResponses(p, '**/api/create')
    await click('New hold')
    await fill()
    await click('Create hold')
    await wait()
    await photo('failed')
    expect(h.failed).toBe(1)
    await expect(txt('Title')).toHaveValue(title)
    await click('Create hold')
    await btn('Add box').waitFor()
  },
)
