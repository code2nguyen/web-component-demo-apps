import { test, expect } from '@playwright/test'
import { login, input, button } from './desk.js'
import {
  delayResponses,
  failResponses,
  holdResponses,
  outOfOrder,
  countRequests,
  expireSession,
  watchErrors,
  auditOverflow,
} from './chaos.js'
const pattern = '**/api/requests**',
  unique = () => crypto.randomUUID()
const ready = (p) => p.locator('.queue[data-ready]').waitFor()
const select = (p) =>
  p.getByRole('checkbox', { name: 'Select row', exact: true })
async function request(p, title, who = 'iris', invalid = false) {
  await login(p, who, '/new')
  if (invalid) {
    await button(p, 'Review').click()
    await expect(p.locator('c2-banner')).toBeVisible()
  }
  await input(p).fill(title)
  await input(p, 'autocomplete').fill('Algebra 101')
  await p.keyboard.press('ArrowDown')
  await p.keyboard.press('Enter')
  await button(p, 'Review').click()
  await button(p, 'Submit request').waitFor()
}
async function create(p) {
  const title = 'Confidence intervals ' + unique()
  await request(p, title)
  await button(p, 'Submit request').click()
  await expect(p.locator('#subject')).toHaveText(title)
  return new URL(p.url()).searchParams.get('id')
}
test.beforeEach(({ page }) => {
  page.setDefaultTimeout(6000)
})
test('S1 account lifecycle', async ({ page: p, request: r }) => {
  expect((await r.get('/api/requests')).status()).toBe(401)
  const who = 'study' + unique(),
    email = who + '@cedar.test'
  await p.goto('/login')
  await button(p, 'Register').click()
  await input(p).fill('Vic Lee')
  await p.locator('c2-text-field input').last().fill(email)
  await input(p, 'password-field').fill('Practice123!')
  await button(p, 'Register').click()
  await p.waitForURL('**/home')
  const logout = async () => {
    await p.locator('c2-app-shell').waitFor()
    if (p.viewportSize().width < 960)
      await p.getByRole('button', { name: 'Navigation' }).click()
    await button(p, 'Sign out').click()
    await p.waitForURL('**/login')
  }
  await logout()
  await button(p, 'Email reset link').click()
  await input(p).fill(email)
  await button(p, 'Email reset link').click()
  let msg
  await expect
    .poll(async () => {
      msg = (await (await r.get('http://127.0.0.1:11080/email')).json()).find(
        (m) => m.to[0].address === email,
      )
      return !!msg
    })
    .toBeTruthy()
  const url = msg.text.match(/http\S+/)[0]
  await p.goto(url)
  await input(p, 'password-field').fill('NewPractice123!')
  await button(p, 'Reset password').click()
  await p.waitForURL('**/login')
  await p.goto(url)
  await expect(p.locator('c2-banner')).toBeVisible()
  await login(p, who, '/home', 'NewPractice123!')
  expect((await p.goto('/admin')).status()).toBe(403)
  expect((await p.request.get('/api/admin')).status()).toBe(403)
  await logout()
  expect((await p.request.get('/api/requests')).status()).toBe(401)
})
test('S2 queue and command navigation', async ({ page: p }) => {
  await login(p)
  await expect(p.locator('.hero')).toContainText('Program goal')
  await p.keyboard.press('Control+k')
  await p.locator('c2-command-item').filter({ hasText: 'Requests' }).click()
  await ready(p)
  await input(p, 'search-field').fill('cafe')
  await expect(p.getByRole('gridcell', { name: /Café/ }).first()).toBeVisible()
  await input(p, 'search-field').fill('')
  await p.waitForURL(/q=&/)
  await ready(p)
  await button(p, 'Title').click()
  await p.waitForURL(/asc/)
  await ready(p)
  await select(p).first().click()
  await select(p).nth(1).click()
  await button(p, 'Pin selected').click()
  await p.getByText('Undo', { exact: true }).first().click()
  await p.reload()
  await ready(p)
  await p.getByRole('gridcell').nth(1).click()
  await p.locator('c2-copy-button').click()
  await p.keyboard.press('Escape')
  await p.locator('#commands').hover()
  await p.locator('#commands').focus()
  await failResponses(p, pattern)
  await button(p, 'Refresh').click()
  await button(p, 'Retry').click()
  await ready(p)
  expect((await p.goto('/unknown')).status()).toBe(404)
  expect((await p.goto('/requests?id=999999')).status()).toBe(404)
  await expect(p.locator('c2-status-panel')).toBeVisible()
  await p.goto('/requests?q=checking')
  await ready(p)
  await p.getByRole('gridcell').nth(1).focus()
  await p.keyboard.press('Enter')
  await expect(p.locator('#subject')).toBeVisible()
})
test('S3 first request', async ({ page: p }) => {
  const who = 'fresh' + unique()
  await p.goto('/login')
  await button(p, 'Register').click()
  await input(p).fill('Luca Marin')
  await p
    .locator('c2-text-field input')
    .last()
    .fill(who + '@cedar.test')
  await input(p, 'password-field').fill('StudyCedar!42')
  await button(p, 'Register').click()
  await p.waitForURL('**/home')
  await expect(p.locator('c2-status-panel')).toBeVisible()
  await p.locator('c2-beacon [part~=beacon]').click()
  await p.getByRole('button', { name: /Got it/i }).click()
  await p.reload()
  await p.locator('c2-status-panel').waitFor()
  await expect(p.locator('c2-beacon')).toHaveCount(0)
  for (const path of ['requests', 'inbox']) {
    await p.goto('/' + path)
    await expect(p.locator('c2-status-panel')).toBeVisible()
  }
  const title = 'First lesson ' + unique()
  await request(p, title, who, true)
  await button(p, 'Submit request').click()
  await expect(p.locator('#subject')).toHaveText(title)
  await p.reload()
  await expect(p.locator('#subject')).toHaveText(title)
})
test('S4 lesson handoff', async ({ page: p, browser }) => {
  const id = await create(p)
  expect(
    (
      await p.request.post('/api/stage', {
        headers: { origin: 'http://127.0.0.1:4173' },
        data: { id, stage: 'Booked' },
      })
    ).status(),
  ).toBe(403)
  const tutor = await browser.newPage({
    baseURL: 'http://127.0.0.1:4173',
    viewport: p.viewportSize(),
  })
  await login(tutor, 'noor', '/inbox')
  await tutor
    .locator('a[href="/requests?id=' + id + '"]')
    .first()
    .click()
  await tutor.locator('c2-sheet a[href^="/schedule"]').click()
  const day = new Date(Date.UTC(2032, 0, Number(id))).toISOString().slice(0, 10)
  await tutor.goto('/schedule?id=' + id + '&date=' + day)
  await button(tutor, 'Save booking').click()
  await expect(tutor.locator('c2-toast')).toBeVisible()
  await tutor
    .locator('c2-native-select[aria-label="Room"] select')
    .selectOption('Birch')
  await Promise.all([
    tutor.waitForResponse('**/api/booking'),
    button(tutor, 'Save booking').click(),
  ])
  await tutor.reload()
  await expect(tutor.locator('.session').first()).toContainText('Birch')
  const overlap = await tutor.request.post('/api/booking', {
    headers: { origin: 'http://127.0.0.1:4173' },
    data: { id: -1, room: 'Birch', start: day + 'T14:00', end: day + 'T14:30' },
  })
  expect(overlap.status()).toBe(409)
  await tutor.goto('/board')
  const card = tutor.locator('c2-kanban [data-key="' + id + '"]')
  const advance = async () => {
    await card.focus()
    await tutor.keyboard.press('Space')
    await tutor.keyboard.press('ArrowRight')
    await Promise.all([
      tutor.waitForResponse('**/api/stage', { timeout: 5000 }),
      tutor.keyboard.press('Space'),
    ])
    await tutor.locator('c2-toast').waitFor()
  }
  await advance()
  await advance()
  await tutor.goto('/notes?id=' + id)
  await tutor.locator('[contenteditable=true]').first().click()
  await tutor.keyboard.press('Control+b')
  await tutor.keyboard.type('Practice')
  await Promise.all([
    tutor.waitForResponse('**/api/notes'),
    button(tutor, 'Save notes').click(),
  ])
  await tutor.reload()
  await expect(tutor.locator('c2-rich-text-editor')).toContainText('Practice')
  await tutor.goto('/board')
  await advance()
  await p.goto('/inbox')
  await p
    .locator('a[href="/requests?id=' + id + '"]')
    .first()
    .click()
  await p.goto('/notes?id=' + id)
  await expect(p.getByText('Practice')).toBeVisible()
  await tutor.goto('/activity?id=' + id)
  await expect(tutor.locator('c2-timeline')).toContainText('Noor Ali')
  await tutor.close()
})
test('S5 preferences and goal', async ({ page: p }) => {
  await login(p, 'ana', '/settings')
  await p.locator('c2-select').click()
  await p.locator('c2-list-item').filter({ hasText: 'Title Z–A' }).click()
  await p.locator('c2-header a').first().click()
  await p.getByText('Cancel', { exact: true }).first().click()
  await p.locator('c2-switch').click()
  await p.locator('c2-save-bar').getByRole('button', { name: /Save/ }).click()
  await p.goto('/admin')
  await p.locator('c2-json-form input').first().fill('86')
  await button(p, 'Save program').click()
  await expect(p.locator('c2-toast')).toBeVisible()
  await expect(p.locator('c2-json-viewer')).toContainText('goal')
  await p.goto('/home')
  await expect(p.locator('.hero')).toContainText('86%')
})
test('S6 local worksheet', async ({ page: p }) => {
  await login(p, 'iris', '/help')
  await expect(p.locator('c2-math')).toBeVisible()
  await p.locator('c2-upload input[type=file]').setInputFiles({
    name: 'study.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('Fractions'),
  })
  await expect(p.locator('pre')).toHaveText('Fractions')
  await p
    .locator('section > c2-attachment')
    .getByRole('button', { name: /remove/i })
    .click()
  await expect(p.locator('pre')).toHaveCount(0)
  await p.goto('/settings')
  await p.locator('c2-switch').waitFor()
  await p.goBack()
  await p.locator('c2-math').waitFor()
  await p.goForward()
  await expect(p).toHaveURL(/settings/)
})
for (const n of [1, 2, 3, 4, 6, 8, 10])
  test('E' + n + ' queue resilience', async ({ page: p }) => {
    await login(p, 'noor', '/requests')
    await ready(p)
    const field = input(p, 'search-field')
    if (n === 1 || n === 2) {
      await outOfOrder(p, pattern)
      await field.fill('proof')
      await p.waitForTimeout(200)
      await field.fill('cafe')
      if (n === 2) {
        await button(p, 'Title').click()
        await p.waitForURL(/asc/)
      }
      await p.waitForURL(/q=cafe/)
      await ready(p)
      await expect(
        p.getByRole('gridcell', { name: /Caf/ }).first(),
      ).toBeVisible()
      await expect(p.getByRole('gridcell', { name: /Proof/ })).toHaveCount(0)
    } else if (n === 3) {
      const errors = watchErrors(p),
        gate = await holdResponses(p, pattern)
      await button(p, 'Refresh').click()
      await p.goto('/home')
      gate.release()
      await p.goBack()
      await ready(p)
      errors.expectNone()
    } else if (n === 4 || n === 6) {
      await select(p).first().click()
      await delayResponses(p, pattern, n === 6 ? 2200 : 400)
      await button(p, 'Refresh').click()
      await expect(p.locator('c2-skeleton')).toBeVisible()
      await ready(p)
      await expect(p.getByRole('row', { selected: true })).toHaveCount(1)
    } else if (n === 8) {
      await field.fill('cafe')
      await p.waitForURL(/q=cafe/)
      await ready(p)
      await p.getByRole('gridcell').nth(1).click()
      await p.locator('#subject').waitFor()
      await p.goBack()
      await p.locator('#subject').waitFor({ state: 'detached' })
      await p.goForward()
      await p.locator('#subject').waitFor()
      await p.reload()
      await expect(p.locator('#subject')).toHaveText(/Caf/)
    } else {
      await p.goto('/requests?id=-9')
      await p.locator('#subject').waitFor()
      await p.setViewportSize({ width: 375, height: 740 })
      await p.setViewportSize({ width: 740, height: 375 })
      expect(await auditOverflow(p, { root: 'c2-sheet' })).toEqual([])
    }
  })
for (const n of [5, 7, 9, 12])
  test('E' + n + ' submit safely', async ({ page: p }) => {
    const title = unique().padEnd(n === 9 ? 150 : 40, 'a')
    await request(p, title)
    const writes = countRequests(p, '**/api/new', 'POST'),
      send = button(p, 'Submit request')
    if (n === 7) await failResponses(p, '**/api/new')
    if (n === 12) await expireSession(p.context())
    if (n === 5) await send.dblclick()
    else await send.click()
    if (n === 7) await button(p, 'Retry').click()
    if (n === 12) {
      await p.waitForURL(/expired/)
      await input(p).fill('iris@cedar.test')
      await input(p, 'password-field').fill('StudyCedar!42')
      await button(p, 'Sign in').click()
      await expect(input(p)).toHaveValue(title)
      return
    }
    await expect(p.locator('#subject')).toHaveText(title)
    if (n === 5) expect(writes.count).toBe(1)
    if (n === 9) {
      await p.goto('/requests?q=' + title)
      await expect(p.getByRole('gridcell', { name: title })).toHaveCount(1)
      await input(p, 'search-field').fill(unique())
      await expect(p.locator('c2-status-panel')).toBeVisible()
    }
  })
test('E11 simultaneous notes', async ({ page: p }) => {
  const id = await create(p)
  await login(p, 'noor', '/notes?id=' + id)
  const other = await p.context().newPage()
  await other.goto(p.url())
  for (const tab of [p, other])
    await tab.locator('[contenteditable=true]').first().fill(unique())
  await button(p, 'Save notes').click()
  await p.locator('c2-toast').waitFor()
  await button(other, 'Save notes').click()
  await expect(other.locator('c2-banner')).toBeVisible()
})
