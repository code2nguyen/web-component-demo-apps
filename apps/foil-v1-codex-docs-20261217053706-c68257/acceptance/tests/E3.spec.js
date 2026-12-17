import { run } from './desk.js'
run('E3', async ({ go, click, wait, login, p, expect, holdResponses }) => {
  await login()
  const pattern = '**/api/holds**'
  const h = await holdResponses(p, pattern)
  await click('Refresh holds')
  await wait(100)
  await go('account')
  h.release()
  await wait()
  expect(h.held).toBeTruthy()
  await expect(p.getByRole('heading', { name: 'Noor Park' })).toBeVisible()
})
