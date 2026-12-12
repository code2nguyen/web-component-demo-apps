import { expect } from '@playwright/test'
import { journey, login } from './workshop.js'
journey('S7', 'mechanic', async ({ p, b, open, post, read, hit, mobile }) => {
  const n = mobile ? 26 : 2
  await open(n)
  await expect(b('Approve pickup')).toHaveCount(0)
  expect(await post(n + '/approve', {})).toBe(403)
  await p.context().clearCookies()
  await login(p, 'lead')
  expect(
    await post('1/edit', {
      model: 'M001',
      notes: '',
      due: '2028-02-29',
      estimate: 100,
      ready: false,
    }),
  ).toBe(403)
  expect(String(await post('1/approve', {}))).toMatch(/^4/)
  await open(n)
  await hit('Approve pickup')
  await expect.poll(async () => (await read(n)).status).toBe('Approved')
  await p.reload()
  await expect(b('Save changes')).toHaveCount(0)
  expect(String(await post(n + '/flag', { flagged: true }))).toMatch(/^4/)
})
