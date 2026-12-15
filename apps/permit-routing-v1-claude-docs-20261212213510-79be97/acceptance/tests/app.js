// Acceptance helpers for this trial, written from case.json and the app README only.
import { mkdir, appendFile } from 'node:fs/promises'
import { expect } from '@playwright/test'
import { passwordFor } from './helpers.js'

export const MAILDEV = process.env.MAILDEV_URL ?? 'http://127.0.0.1:1080'
export const LOGIN = { designer: 'designer@example.test', reviewer: 'reviewer@example.test', reviewer2: 'reviewer2@example.test' }
export const PASSWORD = {
  designer: passwordFor('designer') ?? 'Designer!2026',
  reviewer: passwordFor('reviewer') ?? 'Reviewer!2026',
  reviewer2: passwordFor('reviewer2') ?? 'Reviewer2!2026'
}

// Signs the page's browser context in through the auth API (the sign-in UI itself is covered by S10).
export async function signIn(page, role) {
  const response = await page.request.post('/api/auth/sign-in/email', { data: { email: LOGIN[role], password: PASSWORD[role] } })
  expect(response.ok(), `sign-in as ${role}: ${response.status()}`).toBe(true)
}

export async function apiJson(page, path) {
  const r = await page.request.get(path)
  expect(r.ok(), `${path} -> ${r.status()}`).toBe(true)
  return r.json()
}

// Writes through the API with the CSRF token the README documents (GET /api/csrf, header x-csrf-token).
export async function apiWrite(page, method, path, data) {
  const { token } = await (await page.request.get('/api/csrf')).json()
  return page.request.fetch(path, { method, data, headers: { 'x-csrf-token': token } })
}

export async function mails() {
  const r = await fetch(`${MAILDEV}/api/email`)
  if (!r.ok) throw new Error(`MailDev API ${r.status}`)
  return r.json()
}
export async function clearMails() { await fetch(`${MAILDEV}/api/email/all`, { method: 'DELETE' }) }
export const mailTo = (list, address) => list.filter(m => (m.to ?? []).some(t => t.address === address))

// The deepest focused element through shadow roots.
export const deepFocus = page => page.evaluate(() => {
  let el = document.activeElement
  const chain = []
  while (el) { chain.push(el.localName + (el.getAttribute?.('data-testid') ? `[${el.getAttribute('data-testid')}]` : '')); if (!el.shadowRoot?.activeElement) break; el = el.shadowRoot.activeElement }
  return { chain, label: el?.getAttribute?.('aria-label') ?? el?.textContent?.trim().slice(0, 80) ?? null, tag: el?.localName }
})

// Text of an element and its shadow trees, for assertions on c2n content.
export const deepText = (page, selector) => page.evaluate(sel => {
  const text = n => n.nodeType === 3 ? n.textContent : n.nodeType === 1 && ['STYLE', 'SCRIPT'].includes(n.tagName) ? '' : [...(n.shadowRoot ? n.shadowRoot.childNodes : []), ...(n.childNodes ?? [])].map(text).join(' ')
  const el = document.querySelector(sel)
  return el ? text(el).replace(/\s+/g, ' ').trim() : null
}, selector)

export const flowGraph = async (page, id) => (await apiJson(page, `/api/permit-types/${id}`)).graph

// Finds the permit type id by its exact name.
export async function typeId(page, name) {
  const types = await apiJson(page, '/api/permit-types')
  const t = types.find(x => x.name === name)
  expect(t, `permit type ${name}`).toBeTruthy()
  return t.id
}

// Appends one JSON line of observations to review/observations.jsonl.
export async function note(testInfo, data) {
  await mkdir('../review', { recursive: true })
  await appendFile('../review/observations.jsonl', JSON.stringify({ test: testInfo.title, project: testInfo.project.name, ...data }) + '\n')
}

export const isMobile = testInfo => testInfo.project.name === 'mobile-375'

// Clicks a node of c2-flow by its id (nodes live in the flow's shadow root).
export const flowNode = (page, id) => page.locator(`c2-flow [data-node-id="${id}"]`)

export async function waitSaved(page) {
  await expect(page.getByTestId('save-status')).toContainText(/Saved/, { timeout: 10000 })
}
