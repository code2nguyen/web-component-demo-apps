import { run } from './desk.js'
run(
  'S6',
  async ({ go, click, title, wait, photo, login, create, logout, p, expect, delayResponses }) => {
    await login()
    await create()
    await logout()
    await login('jo')
    await go('inbox')
    const row = p.getByRole('listitem').filter({ hasText: title }).first()
    await row.waitFor()
    await delayResponses(p, /api\//, 450)
    await row.getByRole('button', { name: 'Mark as read' }).click()
    await photo('undo')
    await click('Undo')
    await wait(1100)
    await p.reload()
    await row.getByRole('button', { name: 'Mark as read' }).click()
    await wait(900)
    await p.reload()
    await row.waitFor()
    await expect(row.getByRole('button', { name: 'Mark as read' })).toHaveCount(0)
  },
)
