import { run } from './desk.js'
run('S7', async ({ go, click, wait, photo, login, p, i, expect }) => {
  await login('jo')
  await go('settings')
  let toggle = p.getByRole('switch'),
    initial = await toggle.isChecked()
  await toggle.click()
  await photo('edits')
  await click('Discard')
  await p
    .getByRole('button', { name: /cancel/i })
    .last()
    .click()
  await click('Discard')
  await p
    .getByRole('button', { name: /discard/i })
    .last()
    .click()
  await expect(toggle).toBeChecked({ checked: initial })
  await toggle.click()
  await click('Save')
  await wait()
  await go('holds')
  await wait()
  await expect(p.locator('c2-bubble-chart:visible')).toHaveCount(initial ? 0 : 1)
  await go('settings')
  await toggle.click()
  await click('Save')
})
