// Shared steps of the workflow tests: sign in through the real c2n sign-in screen, call the API with the
// session of a page (CSRF header included), and read MailDev through its HTTP API.
import { expect } from '@playwright/test'

export const PASSWORD = process.env.SEED_PASSWORD ?? 'Permits!2026'
export const MAILDEV = `http://127.0.0.1:${process.env.MAILDEV_WEB_PORT ?? 1080}`
export const users = { designer: 'designer@example.test', reviewer: 'reviewer@example.test', reviewer2: 'reviewer2@example.test' }

export async function signIn(page, role = 'reviewer', next = '') {
  await page.goto(`/sign-in${next ? `?next=${encodeURIComponent(next)}` : ''}`)
  await page.getByLabel('Email').fill(users[role] ?? role)
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).not.toHaveURL(/sign-in/, { timeout: 15000 })
}

export const isPhone = page => (page.viewportSize()?.width ?? 1200) < 600

// API calls with the page's cookies; writes carry the CSRF token the app would send.
export async function call(page, method, path, body) {
  const request = page.context().request
  const headers = {}
  if (method !== 'GET') headers['x-csrf-token'] = (await (await request.get('/api/csrf')).json()).token
  const response = await request.fetch(path, { method, headers, data: body })
  const text = await response.text()
  let json = null
  try { json = text ? JSON.parse(text) : null } catch {}
  return { status: response.status(), json }
}

export async function clearMail(request) { await request.delete(`${MAILDEV}/email/all`) }
export async function mails(request) { return (await request.get(`${MAILDEV}/email`)).json() }

// The open (undecided) applications of a step, from the API.
export async function applicationsIn(page, params) {
  const { json } = await call(page, 'GET', `/api/applications?${new URLSearchParams(params)}`)
  return json.rows ?? json
}

export const flowNode = (page, label) => page.locator('c2-flow').getByText(label, { exact: true }).first()
