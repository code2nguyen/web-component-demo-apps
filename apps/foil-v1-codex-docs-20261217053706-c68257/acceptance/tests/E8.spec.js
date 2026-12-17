import { run } from './desk.js'
run('E8', async ({ q, wait, login, fill, p, i, expect, delayResponses }) => {
  await login()
  const pattern = '**/api/holds**'
  await delayResponses(p, pattern, 80)
  await q.fill('ink')
  await wait(600)
  await q.clear()
  await wait(600)
  await p.goBack()
  await wait()
  await expect(q).toHaveValue('ink')
  await expect(p.getByRole('grid').first()).toContainText(/ink/i)
  await p.goForward()
  await expect(q).toHaveValue('')
})
