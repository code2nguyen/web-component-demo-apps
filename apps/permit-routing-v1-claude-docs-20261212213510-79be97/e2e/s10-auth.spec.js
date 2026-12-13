import { expect, test, request as pwRequest } from '@playwright/test'
import { apiAs, signIn, createType, registerApp, simpleGraph, uniq, key, USERS, BASE } from './helpers.js'
import { watchErrors } from './chaos.js'

const NEW_PASSWORD = 'Reviewer2!2026-new'

test('S10 sign-in, session, sign-out, anonymous and wrong-role API calls, session revocation and password change', async ({ page, browser }) => {
  test.setTimeout(180000)
  const errors = watchErrors(page)
  const designer = await apiAs('designer')
  const reviewer = await apiAs('reviewer')
  const type = await createType(designer, { name: uniq('S10 auth') })
  const app = await registerApp(reviewer, type.id)

  // 1. signed out: the app sends to sign-in; a wrong password gets a generic error; reveal, then sign in
  await page.goto('/queue')
  await expect(page).toHaveURL(/\/sign-in/)
  await page.getByLabel('Email').fill(USERS.reviewer.email)
  await page.getByLabel('Password', { exact: true }).fill('wrong-password-123')
  await page.getByRole('button', { name: 'Sign in' }).click()
  const banner = page.getByTestId('signin-error')
  await expect(banner).toBeVisible()
  await expect(banner).toHaveAttribute('message', 'The email or password is not correct. Check both and try again.')
  const password = page.getByLabel('Password', { exact: true })
  await password.fill(USERS.reviewer.password)
  await expect(password).toHaveAttribute('type', 'password')
  await page.locator('c2-password-field').getByRole('button', { name: /show/i }).click()
  await expect(password).toHaveAttribute('type', 'text')
  await expect(password).toHaveValue(USERS.reviewer.password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).toHaveURL(/\/queue/)

  // 2. the session survives a reload; after sign-out Back returns to sign-in
  await page.reload()
  await expect(page).toHaveURL(/\/queue/)
  await expect(page.getByTestId('queue-table')).toBeVisible()
  await page.goto('/insights')
  await expect(page.getByTestId('insights-chart')).toBeVisible()
  await page.getByTestId('account-menu').click()
  await page.locator('c2-menu-item[value="signout"]').click()
  await expect(page).toHaveURL(/\/sign-in/)
  await page.goBack()
  await expect(page).toHaveURL(/\/sign-in/)
  await expect(page.getByTestId('insights-chart')).toHaveCount(0)

  // 3. anonymous API calls get 401
  const anon = await pwRequest.newContext({ baseURL: BASE, extraHTTPHeaders: { origin: BASE } })
  for (const url of ['/api/applications', '/api/permit-types', `/api/permit-types/${type.id}`, `/api/applications/${app.id}`]) {
    expect((await anon.get(url)).status(), url).toBe(401)
  }
  expect((await anon.put(`/api/permit-types/${type.id}/draft`, { data: { graph: simpleGraph() } })).status()).toBe(401)
  await anon.dispose()

  // 4. wrong role: 403 and nothing changes
  const before = (await designer.get(`/api/permit-types/${type.id}`)).body
  const changed = simpleGraph()
  changed.nodes[1].label = 'Hijacked by a reviewer'
  expect((await reviewer.put(`/api/permit-types/${type.id}/draft`, { graph: changed })).status).toBe(403)
  expect((await reviewer.post(`/api/permit-types/${type.id}/publish`, { key: key() })).status).toBe(403)
  expect((await reviewer.put(`/api/permit-types/${type.id}/handbook`, { content: '# Hijacked' })).status).toBe(403)
  expect((await designer.post('/api/applications/move', { ids: [app.id], transition: 'complete', key: key() })).status).toBe(403)
  const after = (await designer.get(`/api/permit-types/${type.id}`)).body
  expect(after.graph).toEqual(before.graph)
  expect(after.published_version).toBe(before.published_version)
  expect((await reviewer.get(`/api/applications/${app.id}`)).body.step_label).toBe('Intake')
  // the UI shows an access error with a way back
  await signIn(page, 'reviewer', `/routing/${type.id}/edit`)
  await expect(page.getByText('You do not have access to this screen')).toBeVisible()
  await page.getByRole('link', { name: 'Read the published routing' }).or(page.locator('c2-link-button', { hasText: 'Read the published routing' })).first().click()
  await expect(page).toHaveURL(new RegExp(`/routing/${type.id}$`))

  // 5. a second session; revoke it from the account page; change the password
  const ctx2 = await browser.newContext({ baseURL: BASE, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1' })
  const page2 = await ctx2.newPage()
  try {
    await signIn(page2, 'reviewer', '/queue')
    await expect(page2.getByTestId('queue-table')).toBeVisible()
    await page.goto('/account')
    const rows = page.getByTestId('session-row')
    const phone = rows.filter({ hasText: /iPhone|iOS/ }).first()
    await expect(phone).toBeVisible()
    const totalBefore = (await reviewer.get('/api/me/sessions')).body.total
    await phone.getByTestId('revoke-session').click()
    await expect(page.getByText('Revoke this session?')).toBeVisible()
    await page.locator('c2-confirm-dialog[open]').getByRole('button', { name: 'Revoke', exact: true }).click()
    await expect(page.getByText(/Session on .* revoked/)).toBeVisible()
    await expect.poll(async () => (await reviewer.get('/api/me/sessions')).body.total).toBe(totalBefore - 1)
    await page2.goto('/insights')
    await expect(page2).toHaveURL(/\/sign-in\?next=%2Finsights/)

    const form = page.getByTestId('password-form')
    await form.getByLabel('Current password').fill(USERS.reviewer.password)
    await form.getByLabel('New password', { exact: true }).fill(NEW_PASSWORD)
    await form.getByLabel('Repeat the new password').fill(NEW_PASSWORD)
    await page.getByTestId('change-password').click()
    await expect(page.getByText('Password changed', { exact: true })).toBeVisible()
    const fresh = await pwRequest.newContext({ baseURL: BASE, extraHTTPHeaders: { origin: BASE } })
    expect((await fresh.post('/api/auth/sign-in/email', { data: { email: USERS.reviewer.email, password: USERS.reviewer.password } })).status()).toBe(401)
    expect((await fresh.post('/api/auth/sign-in/email', { data: { email: USERS.reviewer.email, password: NEW_PASSWORD } })).ok()).toBeTruthy()
    await fresh.dispose()
    await page2.getByLabel('Email').fill(USERS.reviewer.email)
    await page2.getByLabel('Password', { exact: true }).fill(NEW_PASSWORD)
    await page2.getByRole('button', { name: 'Sign in' }).click()
    await expect(page2).toHaveURL(/\/insights/)
  } finally {
    // put the seeded password back for the other tests
    const back = await apiAs('reviewer', { password: NEW_PASSWORD }).catch(() => null)
    if (back) { await back.post('/api/auth/change-password', { currentPassword: NEW_PASSWORD, newPassword: USERS.reviewer.password, revokeOtherSessions: false }); await back.dispose() }
    await ctx2.close()
  }
  expect(errors.errors.filter(e => !/401|403|Unauthorized|Forbidden/i.test(e))).toEqual([])
  await designer.dispose(); await reviewer.dispose()
})
