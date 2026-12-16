// S10 (R10): sign-in, session, sign-out, anonymous API, rate limit, session list and revoke, password change.
import { test, expect, request as pwRequest } from '@playwright/test'
import { snap } from './helpers.js'
import { B, PASSWORD, people, signIn, signInUi, settle, deepText, writeJson } from './support.js'

test.describe.configure({ mode: 'serial' })

test('S10 sign-in, session, anonymous API, rate limit, revoke and password change', async ({ page, browser }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'state-changing account journey runs once')
  test.setTimeout(180000)
  const log = {}
  // signed out: /bookings shows sign-in
  await page.goto('/bookings')
  await expect(page).toHaveURL(/sign-in/)
  await snap(page, testInfo, 'S10', 'signed-out')
  // wrong password: one error, not naming a field
  await signInUi(page, 'luuk', 'wrong-password-1')
  await page.waitForTimeout(2500)
  log.wrongPasswordText = (await deepText(page)).match(/(not right|incorrect|wrong|not match|did not|invalid)[^.]*\./i)?.[0] ?? null
  await snap(page, testInfo, 'S10', 'wrong-password')
  expect(log.wrongPasswordText, 'one error for a wrong password').toBeTruthy()
  // right password returns to /bookings
  await page.goto('/sign-in?next=%2Fbookings')
  await signInUi(page, 'luuk')
  await expect(page).toHaveURL(/\/bookings/, { timeout: 15000 })
  await settle(page)
  await page.reload()
  await settle(page)
  await expect(page).toHaveURL(/\/bookings/)
  // sign out and Back
  await page.getByRole('button', { name: /account menu/i }).click()
  await page.locator('c2-menu-item[value=sign-out]').click()
  await expect(page).toHaveURL(/sign-in/, { timeout: 10000 })
  await page.goBack()
  await settle(page)
  log.afterBackUrl = page.url()
  log.afterBackShowsData = /BK-\d{6}/.test(await deepText(page))
  await snap(page, testInfo, 'S10', 'back-after-sign-out')
  expect(log.afterBackShowsData, 'Back after sign-out does not reveal bookings').toBe(false)

  // anonymous API calls
  const anon = await pwRequest.newContext({ baseURL: B })
  log.anonBookings = (await anon.get('/api/bookings')).status()
  const stream = await anon.get('/api/stream', { timeout: 5000 }).catch(e => ({ status: () => `error ${e.message}` }))
  log.anonStream = stream.status()
  expect(log.anonBookings).toBe(401)
  expect(log.anonStream).toBe(401)

  // eleven wrong passwords in a minute for one account -> 429 with retry message
  const statuses = []
  let lastBody = null
  for (let i = 0; i < 11; i++) {
    const r = await anon.post('/api/auth/sign-in/email', { data: { email: people.kwame, password: `nope-${i}` } })
    statuses.push(r.status())
    lastBody = await r.text()
  }
  log.rateLimitStatuses = statuses
  log.rateLimitBody = lastBody
  expect(statuses.at(-1)).toBe(429)
  await anon.dispose()

  // two contexts as Luuk; revoke the second from /account
  const second = await browser.newContext()
  const p2 = await second.newPage()
  await signIn(p2, 'luuk')
  await p2.goto('/bookings')
  await settle(p2)
  await signIn(page, 'luuk')
  await page.goto('/account')
  await settle(page, 2000)
  const sessionText = await deepText(page)
  log.sessionListMentionsLastSeen = /Last seen/i.test(sessionText)
  log.sessionRows = await page.locator('.session').count()
  await snap(page, testInfo, 'S10', 'sessions')
  await page.getByRole('button', { name: /^Revoke$/ }).first().click()
  await page.waitForTimeout(600)
  await snap(page, testInfo, 'S10', 'revoke-confirm')
  await page.getByRole('button', { name: /revoke session/i }).click()
  await page.waitForTimeout(1500)
  // act in second context
  await p2.goto('/messages')
  await settle(p2)
  log.secondAfterRevoke = p2.url()
  await snap(p2, testInfo, 'S10', 'revoked-context')
  expect(log.secondAfterRevoke).toMatch(/sign-in/)
  await second.close()

  // password change: wrong current, then right one, then sign in with new one
  const newPassword = 'Bayline-dock-2026-new'
  await page.locator('c2-password-field[name=current]').click()
  await page.keyboard.type('not-my-password')
  await page.locator('c2-password-field[name=new]').click()
  await page.keyboard.type(newPassword)
  await page.getByRole('button', { name: /change password/i }).click()
  await page.waitForTimeout(1500)
  log.wrongCurrentMessage = (await deepText(page)).match(/not your current password[^.]*\./i)?.[0] ?? null
  await snap(page, testInfo, 'S10', 'wrong-current-password')
  expect(log.wrongCurrentMessage).toBeTruthy()
  await page.locator('c2-password-field[name=current]').click()
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.type(PASSWORD)
  await page.getByRole('button', { name: /change password/i }).click()
  await page.waitForTimeout(1500)
  const fresh = await pwRequest.newContext({ baseURL: B })
  log.newPasswordSignIn = (await fresh.post('/api/auth/sign-in/email', { data: { email: people.luuk, password: newPassword } })).status()
  // restore the documented password for the other journeys
  const restore = await page.request.post(`${B}/api/auth/change-password`, { headers: { Origin: B }, data: { currentPassword: newPassword, newPassword: PASSWORD, revokeOtherSessions: false } })
  log.restore = restore.status()
  await fresh.dispose()
  await writeJson('S10.json', log)
  expect(log.newPasswordSignIn).toBe(200)
})
