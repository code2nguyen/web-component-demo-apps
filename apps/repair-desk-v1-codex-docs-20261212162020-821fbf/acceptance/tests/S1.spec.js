import { expect } from '@playwright/test'
import { journey, login } from './workshop.js'
import { expectNoSeriousAxe } from './helpers.js'
journey('S1', null, async ({ p, request, b, hit, field, shot }) => {
  expect((await request.get('/api/tickets')).status()).toBe(401)
  await p.goto('/')
  await field('Email').fill('mechanic@example.test')
  await p.locator('input[type=password]').fill('invalid')
  await hit('Sign in')
  await expect(p.getByRole('alert')).toBeVisible()
  await login(p, 'mechanic', false)
  const cookie = (await p.context().cookies()).map((x) => x.name + '=' + x.value).join('; ')
  await hit('Account')
  await expect(p.getByText(/Role.*mechanic/)).toBeVisible()
  await shot('responsive-navigation')
  await expectNoSeriousAxe(p)
  await hit('Queue')
  await expect(b('#1')).toBeVisible()
  await hit('Account')
  await hit('Sign out')
  await expect(b('Sign in')).toBeVisible()
  expect((await request.get('/api/tickets', { headers: { cookie } })).status()).toBe(401)
})
