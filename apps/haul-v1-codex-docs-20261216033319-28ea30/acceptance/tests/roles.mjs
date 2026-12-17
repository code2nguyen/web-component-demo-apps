import { request, expect } from '@playwright/test'
import fs from 'node:fs'
const baseURL = 'http://127.0.0.1:4173'
const context = () =>
  request.newContext({ baseURL, extraHTTPHeaders: { origin: baseURL } })
const call = async (ctx, path, data, status) => {
  const res = await ctx[data ? 'post' : 'get'](
    '/api/' + path,
    data ? { data } : {},
  )
  console.log(path, res.status())
  expect(res.status()).toBe(status)
  return res.json()
}
const password = process.env.ACCEPTANCE_PASSWORD
for (const role of ['viewer', 'dispatcher', 'admin']) {
  console.log(role)
  const ctx = await context()
  const email = role + '@example.test'
  await call(ctx, 'loads', null, 401)
  await call(ctx, 'auth/sign-in/email', { email, password: 'wrong' }, 401)
  await call(ctx, 'auth/sign-in/email', { email, password }, 200)
  expect((await call(ctx, 'me', null, 200)).role).toBe(role)
  await call(ctx, 'config', null, role === 'admin' ? 200 : 403)
  await call(
    ctx,
    'flag',
    { ids: [567], flagged: false },
    role === 'viewer' ? 403 : 200,
  )
  const rows = await call(ctx, 'loads?q=cafe', null, 200)
  console.log(rows.total)
  const arabic = await call(
    ctx,
    'loads?q=' + encodeURIComponent('الرياض'),
    null,
    200,
  )
  console.log(arabic.total)
  const vn = await call(ctx, 'loads?q=ha%20noi', null, 200)
  console.log('ha noi', vn.total)
  const vi = await call(
    ctx,
    'loads?q=' + encodeURIComponent('Hà Nội'),
    null,
    200,
  )
  console.log('Hà Nội', vi.total)
  await call(ctx, 'auth/sign-out', {}, 200)
  await call(ctx, 'loads', null, 401)
}
const ctx = await context(),
  email = Date.now() + '@example.test'
await call(ctx, 'auth/sign-up/email', { email, password, name: 'Viewer' }, 200)
expect((await call(ctx, 'me', null, 200)).role).toBe('viewer')
await call(ctx, 'auth/sign-out', {}, 200)
await call(ctx, 'auth/email-otp/request-password-reset', { email }, 200)
const otp = JSON.parse(
  fs.readFileSync(process.env.MAIL_FILE, 'utf8').trim().split('\n').at(-1),
).text
const changed = password + '2'
await call(
  ctx,
  'auth/email-otp/reset-password',
  { email, password: changed, otp: otp === '000000' ? '111111' : '000000' },
  400,
)
await call(
  ctx,
  'auth/email-otp/reset-password',
  { email, password: changed, otp },
  200,
)
await call(ctx, 'auth/sign-in/email', { email, password }, 401)
await call(ctx, 'auth/sign-in/email', { email, password: changed }, 200)
