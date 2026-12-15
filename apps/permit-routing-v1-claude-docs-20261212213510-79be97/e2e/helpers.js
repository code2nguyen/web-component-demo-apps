// Shared steps of the workflow tests: sign in through the real c2n sign-in screen, call the API as a
// signed-in user (with its CSRF token), create isolated permit types and applications so parallel tests
// on the desktop and 375px projects never step on each other, and read MailDev's HTTP API.
import { expect, request as pwRequest } from '@playwright/test'

export const BASE = 'http://127.0.0.1:4173'
export const MAILDEV = `http://127.0.0.1:${process.env.MAILDEV_WEB_PORT ?? 1080}`
export const USERS = {
  designer: { email: 'designer@example.test', password: 'Designer!2026', name: 'Dana Designer' },
  reviewer: { email: 'reviewer@example.test', password: 'Reviewer!2026', name: 'Rémi Reviewer' },
  reviewer2: { email: 'reviewer2@example.test', password: 'Reviewer2!2026', name: 'Nguyễn Thị Hương' }
}
export const uniq = (prefix = 'T') => `${prefix} ${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
export const isMobile = testInfo => testInfo.project.name.includes('375')

export async function signIn(page, who = 'reviewer', next = '/queue') {
  const u = USERS[who]
  await page.goto(`/sign-in?next=${encodeURIComponent(next)}`)
  await page.getByLabel('Email').fill(u.email)
  await page.getByLabel('Password', { exact: true }).fill(u.password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await page.waitForURL(url => !url.pathname.startsWith('/sign-in'))
}

// A signed-in API client: { ctx, get, post, put, patch, del }.
export async function apiAs(who = 'designer', { password } = {}) {
  const ctx = await pwRequest.newContext({ baseURL: BASE, extraHTTPHeaders: { origin: BASE } })
  const u = USERS[who]
  const r = await ctx.post('/api/auth/sign-in/email', { data: { email: u.email, password: password ?? u.password } })
  expect(r.ok(), `sign-in of ${who}`).toBeTruthy()
  let token = null
  const csrf = async () => token ?? (token = (await (await ctx.get('/api/csrf')).json()).token)
  const call = async (method, url, data) => {
    const res = await ctx.fetch(url, { method, data, headers: method === 'GET' ? {} : { 'x-csrf-token': await csrf() } })
    const text = await res.text()
    let body = null
    try { body = JSON.parse(text) } catch { body = text }
    return { status: res.status(), body, ok: res.ok() }
  }
  return {
    ctx,
    get: url => call('GET', url),
    post: (url, data = {}) => call('POST', url, data),
    put: (url, data = {}) => call('PUT', url, data),
    patch: (url, data = {}) => call('PATCH', url, data),
    del: url => call('DELETE', url),
    dispose: () => ctx.dispose()
  }
}

export const key = () => crypto.randomUUID()

// A small published routing: intake → zoning → decision, with refusal and a notice step.
export function simpleGraph() {
  const n = (id, label, kind, x, y, extra = {}) => ({ id, label, kind, position: { x, y }, teamId: null, slaDays: kind === 'decision' ? null : 10, handbookSection: null, settings: {}, ...extra })
  return {
    nodes: [
      n('intake', 'Intake', 'intake', 40, 160, { slaDays: 5 }),
      n('zoning', 'Zoning review', 'review', 300, 160, { slaDays: 21, handbookSection: 'zoning-review', settings: { reviewFocus: 'zoning' } }),
      n('notice', 'Public notice', 'public_notice', 560, 60, { settings: { noticeDays: 15, publicationChannel: 'city website' } }),
      n('decision', 'Decision', 'decision', 820, 160, { settings: { outcome: 'approved' } }),
      n('refused', 'Refused', 'decision', 820, 320, { settings: { outcome: 'refused' } })
    ],
    edges: [
      { source: 'intake', target: 'zoning', label: 'complete' },
      { source: 'zoning', target: 'notice', label: 'approved' },
      { source: 'zoning', target: 'refused', label: 'refused' },
      { source: 'notice', target: 'decision', label: 'notice period over' }
    ]
  }
}

export const HANDBOOK = `# Handbook\n\nWhat reviewers check.\n\n## Intake\n\nCheck the form is complete.\n\n## Zoning review\n\nCompare the plans with the zoning rules.\n\n- Height\n- Setbacks\n\n## Public notice\n\nPublish the notice.\n\n## Decision\n\nWrite the decision.\n`

// Creates a permit type with a published routing, documents and (optionally) a published handbook.
export async function createType(designer, { name = uniq('E2E permit'), graph = simpleGraph(), docs = ['Site plan', 'Proof of ownership', 'Floor plans'], handbook = HANDBOOK, publish = true } = {}) {
  const t = await designer.post('/api/permit-types', { name, key: key() })
  expect(t.status, JSON.stringify(t.body)).toBe(200)
  const id = t.body.id
  expect((await designer.put(`/api/permit-types/${id}/draft`, { graph })).status).toBe(200)
  for (const d of docs) await designer.post(`/api/permit-types/${id}/documents`, { name: d, key: key() })
  if (handbook !== null) await designer.put(`/api/permit-types/${id}/handbook`, { content: handbook })
  if (publish) {
    const p = await designer.post(`/api/permit-types/${id}/publish`, { key: key() })
    expect(p.status, JSON.stringify(p.body)).toBe(200)
    if (handbook !== null) await designer.post(`/api/permit-types/${id}/handbook/publish`, { key: key() })
  }
  return { id, name }
}

export async function registerApp(reviewer, typeId, overrides = {}) {
  const body = {
    key: key(), permitTypeId: typeId, applicantName: overrides.applicantName ?? uniq('Applicant'),
    applicantEmail: null, applicantPhone: null,
    address: { line1: '12 Rue de l\'Église', line2: '', city: 'Lyon', postalCode: '69001', country: 'FR' },
    districtId: overrides.districtId ?? 1, paperDate: '2026-01-15', projectValueCents: 123456, description: 'E2E application', ...overrides
  }
  const r = await reviewer.post('/api/applications', body)
  expect(r.status, JSON.stringify(r.body)).toBe(200)
  return r.body
}

// Moves an application along a transition through the API (as "another reviewer").
export async function moveApp(reviewer, id, transition, reason) {
  const r = await reviewer.post('/api/applications/move', { ids: [id], transition, reason, key: key() })
  expect(r.status, JSON.stringify(r.body)).toBe(200)
  return r.body
}

export async function mailbox() {
  const ctx = await pwRequest.newContext()
  const res = await ctx.get(`${MAILDEV}/api/email?limit=1000`)
  const list = await res.json()
  await ctx.dispose()
  return list
}
export async function clearMailbox() {
  const ctx = await pwRequest.newContext()
  await ctx.delete(`${MAILDEV}/api/email/all`)
  await ctx.dispose()
}

// The queue filtered to one permit type, waiting until its rows are drawn.
export async function openQueue(page, query = '') {
  await page.goto(`/queue${query}`)
  await expect(page.getByTestId('queue-table')).toBeVisible()
}

// Clicks a step node of the c2-flow canvas (open shadow root; nodes are role=button named "<label>, <status>").
export const flowNode = (page, label) => page.locator('c2-flow').getByRole('button', { name: new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')},`) })

export async function graphOf(api, typeId) {
  return (await api.get(`/api/permit-types/${typeId}`)).body.graph
}

export async function noHorizontalScroll(page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow, 'page scrolls horizontally').toBeLessThanOrEqual(1)
}

// Text as painted, through the open shadow roots of c2-format-number and friends.
export const painted = locator => locator.evaluate(el => {
  const walk = n => n.nodeType === 3 ? n.textContent : n.nodeType === 1 && n.localName === 'style' ? '' : [...(n.shadowRoot ? n.shadowRoot.childNodes : []), ...(n.shadowRoot && !n.shadowRoot.querySelector('slot') ? [] : n.childNodes)].map(walk).join('')
  return walk(el).replace(/\s+/g, ' ').trim()
})
