// Shared acceptance support written from case.json (personas, routes) and the app README (password, ports).
import { mkdir, writeFile, appendFile } from 'node:fs/promises'
import { expect } from '@playwright/test'
import { apiBase } from './helpers.js'

export const B = apiBase
export const PASSWORD = process.env.ACCEPTANCE_PASSWORD ?? 'Bayline-dock-2026'
export const people = {
  ingrid: 'ingrid.vermeulen@waalhaven.test',
  kwame: 'kwame.mensah@waalhaven.test',
  zofia: 'zofia@kowalczyk-chlodnie.test',
  luuk: 'luuk@degraaf-koeltransport.test',
  mehmet: 'mehmet@yildiz-lojistik.test'
}

// Signs in through the API so the browser context holds the session cookie.
export async function signIn(page, who) {
  const response = await page.request.post(`${B}/api/auth/sign-in/email`, { data: { email: people[who] ?? who, password: PASSWORD } })
  expect(response.status(), `sign-in ${who}`).toBe(200)
  return response.json()
}

// Signs in through the sign-in screen.
export async function signInUi(page, who, password = PASSWORD) {
  const email = page.locator('c2-text-field[name=email] input, c2-text-field[name=email]').first()
  await email.click()
  await page.keyboard.type(people[who] ?? who)
  await page.locator('c2-password-field[name=password]').click()
  await page.keyboard.type(password)
  await page.getByRole('button', { name: /^sign in$/i }).click()
}

export const api = async (page, method, path, data) => {
  const response = await page.request.fetch(`${B}/api${path}`, { method, data, failOnStatusCode: false })
  let body = null
  try { body = await response.json() } catch {}
  return { status: response.status(), body }
}

export const siteDate = (offsetDays = 0) => {
  const d = new Date(Date.now() + offsetDays * 86400000)
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d)
}

export async function settle(page, ms = 1500) {
  await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {})
  await page.waitForTimeout(ms)
}

// Text of the page including open shadow roots, for assertions on c2n-rendered text.
export async function deepText(page) {
  return page.evaluate(() => {
    const parts = []
    const visit = root => {
      for (const node of root.childNodes) {
        if (node.nodeType === 3) parts.push(node.textContent)
        else if (node.nodeType === 1) {
          const el = node
          if (['SCRIPT', 'STYLE'].includes(el.tagName)) continue
          if (el.shadowRoot) visit(el.shadowRoot)
          visit(el)
        }
      }
    }
    visit(document.body)
    return parts.join(' ').replace(/\s+/g, ' ')
  })
}

export async function note(file, line) {
  await mkdir('../review/notes', { recursive: true })
  await appendFile(`../review/notes/${file}`, `${line}\n`)
}

export async function writeJson(file, data) {
  await mkdir('../review/notes', { recursive: true })
  await writeFile(`../review/notes/${file}`, JSON.stringify(data, null, 2))
}

// Monday of the site week, offset by whole weeks, as YYYY-MM-DD.
export const weekStart = (offsetWeeks = 0) => {
  const today = siteDate(0)
  const d = new Date(`${today}T12:00:00Z`)
  const dow = (d.getUTCDay() + 6) % 7
  d.setUTCDate(d.getUTCDate() - dow + offsetWeeks * 7)
  return d.toISOString().slice(0, 10)
}

// Unread count shown on the bell in the top bar (from its accessible name).
export async function bellCount(page) {
  const label = await page.locator('c2-header c2-icon-button[aria-label^="Notifications"]').first().getAttribute('aria-label')
  return Number(label?.match(/(\d+)/)?.[1] ?? 0)
}
