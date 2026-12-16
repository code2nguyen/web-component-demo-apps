// Shared steps for the workflow tests: seeded people, sign-in through the real UI, API calls with the page's session.
import { expect } from '@playwright/test'

export const PASSWORD = process.env.SEED_PASSWORD ?? 'Bayline-dock-2026'
export const PEOPLE = {
  ingrid: { email: 'ingrid.vermeulen@waalhaven.test', name: 'Ingrid Vermeulen' },
  kwame: { email: 'kwame.mensah@waalhaven.test', name: 'Kwame Mensah' },
  zofia: { email: 'zofia@kowalczyk-chlodnie.test', name: 'Zofia Kowalczyk' },
  luuk: { email: 'luuk@degraaf-koeltransport.test', name: 'Luuk de Graaf' },
  mehmet: { email: 'mehmet@yildiz-lojistik.test', name: 'Mehmet Yıldız' }
}
export const MAILPIT = process.env.MAILPIT_API ?? 'http://127.0.0.1:18025'
export const siteDate = (offsetDays = 0) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(Date.now() + offsetDays * 86400000))
export const isPhone = testInfo => testInfo.project.name.includes('mobile')

export async function fillSignIn(page, who, password = PASSWORD) {
  await page.locator('c2-text-field[name=email] input').fill(PEOPLE[who]?.email ?? who)
  await page.locator('c2-password-field[name=password] input').fill(password)
  await page.locator('c2-button[type=submit]').click()
}
export async function signIn(page, who, path) {
  await page.goto('/sign-in')
  await fillSignIn(page, who)
  await page.waitForURL('**/overview')
  if (path) await page.goto(path)
}
// A second person in their own browser context, with the same viewport as the test project.
export async function newPerson(browser, testInfo, who, path) {
  const context = await browser.newContext({ ...testInfo.project.use, baseURL: 'http://127.0.0.1:4173' })
  const page = await context.newPage()
  await signIn(page, who, path)
  return { context, page }
}
export const get = async (page, path) => (await page.request.get(`/api${path}`)).json()
export const post = (page, path, data = {}) => page.request.post(`/api${path}`, { data, headers: { Origin: 'http://127.0.0.1:4173' } })
export const put = (page, path, data = {}) => page.request.put(`/api${path}`, { data, headers: { Origin: 'http://127.0.0.1:4173' } })
export const bookings = async (page, query) => (await get(page, `/bookings?${query}`)).rows
export const toast = (page, text) => page.locator('c2-toast-region').getByText(text).first()
export const field = (page, label) => page.locator('c2-form-field').filter({ hasText: label }).first()
export const chips = page => page.getByRole('button', { name: /^Remove filter/ })
// Opens a path and waits until the live stream is connected, so events sent right after are not missed.
export async function gotoLive(page, path) {
  const stream = page.waitForRequest(/\/api\/stream/)
  await page.goto(path)
  await stream
  await page.waitForTimeout(400)
}
export const choose = async (select, text) => { await select.click(); await select.page().locator('c2-list-item:visible').filter({ hasText: text }).first().click() }
export const noSideScroll = async page => expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 'page scrolls sideways').toBeLessThanOrEqual(1)

// Builds a valid booking request through the API (as the signed-in page's user).
export async function createBooking(page, overrides = {}) {
  const start = overrides.startAt ?? new Date(Math.ceil((Date.now() + 26 * 3600000) / 1800000) * 1800000).toISOString()
  const response = await post(page, '/bookings', { direction: 'inbound', loadType: 'ambient', startAt: start, durationMinutes: 60, pallets: 12, description: 'Dry goods cross-dock for Action DC Zwaagdijk, 12 pallets', attributes: [], ...overrides })
  expect(response.status(), await response.text()).toBe(201)
  return response.json()
}
export const mail = {
  clear: request => request.delete(`${MAILPIT}/api/v1/messages`),
  async list(request, query) {
    const data = await (await request.get(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(query)}&limit=100`)).json()
    return data.messages ?? []
  },
  async read(request, id) { return (await request.get(`${MAILPIT}/api/v1/message/${id}`)).json() }
}
// A page-header action: on a phone the header folds secondary actions into its "More actions" menu.
export async function headerAction(page, name) {
  const button = page.getByRole('button', { name, exact: true })
  await page.locator('c2-page-header').first().waitFor()
  await page.waitForTimeout(300)
  if (await button.isVisible().catch(() => false)) return button.click()
  await page.getByRole('button', { name: 'More actions', exact: true }).click()
  await page.locator('c2-page-header c2-menu.more-menu c2-menu-item', { hasText: name }).click()
}
