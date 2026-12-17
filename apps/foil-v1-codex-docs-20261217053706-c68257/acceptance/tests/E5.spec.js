import { run } from './desk.js'
run('E5', async ({ btn, click, login, fill, create, p, expect, countRequests }) => {
  await login()
  const pattern = '**/api/holds**'
  let requests = countRequests(p, /api\/create/, 'POST')
  await click('New hold')
  await fill()
  await btn('Create hold').dblclick()
  await btn('Add box').waitFor()
  expect(requests.count).toBe(1)
})
