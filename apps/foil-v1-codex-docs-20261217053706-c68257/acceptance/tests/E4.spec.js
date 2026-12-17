import { run } from './desk.js'
run('E4', async ({ click, txt, title, wait, login, fill, p, expect, holdResponses }) => {
  await login()
  const pattern = '**/api/holds**'
  const h = await holdResponses(p, pattern)
  await click('Refresh holds')
  await click('New hold')
  await txt('Title').fill(title)
  h.release()
  await wait()
  expect(h.held).toBeTruthy()
  await expect(txt('Title')).toHaveValue(title)
})
