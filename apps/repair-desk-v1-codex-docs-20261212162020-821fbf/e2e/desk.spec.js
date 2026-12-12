import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import {
  failResponses,
  holdResponses,
  delayResponses,
  countRequests,
  watchErrors,
  expectNoOverflow,
} from './chaos.js'
const queue = /\/api\/tickets\?/
const button = (p, name) => p.getByRole('button', { name, exact: true })
const click = (p, name) => button(p, name).click()
const rows = (p) => p.locator('.repair')
const search = (p, q) => p.locator('c2-search-field#search input').fill(q)
const notes = (p) => p.locator('#notes textarea')
const estimate = (p) => p.locator('#estimate input')
const open = (p, id) => p.locator('#row' + id).click()
const post = (p, path, data = {}) =>
  p.request.post('/api/tickets/' + path, { data, headers: { origin: 'http://127.0.0.1:4173' } })
const save = (p) => click(p, 'Save changes')
async function login(p, role = 'mechanic', wait = true) {
  await p.goto('/')
  await p.locator('input[type=email]').fill(role + '@example.test')
  await p.locator('c2-password-field input[type=password]').fill('Repair-local-42')
  await click(p, 'Sign in')
  if (wait) await expect(rows(p)).toHaveCount(20)
}
async function axe(p) {
  const { violations } = await new AxeBuilder({ page: p }).analyze()
  expect(
    violations
      .filter((v) => ['serious', 'critical'].includes(v.impact))
      .map((v) => [v.id, v.nodes.map((n) => n.target)]),
  ).toEqual([])
  await expectNoOverflow(p)
}
test('S1 staff session and revocation', async ({ page: p, request }) => {
  expect((await request.get('/api/tickets')).status()).toBe(401)
  await p.goto('/')
  await p.locator('input[type=email]').fill('mechanic@example.test')
  await p.locator('c2-password-field input[type=password]').fill('wrong-password')
  const password = p.locator('c2-password-field')
  const toggle = password.locator('[part~="toggle"]')
  await toggle.click()
  await expect(password.locator('input')).toHaveAttribute('type', 'text')
  await toggle.click()
  await expect(password.locator('input')).toHaveAttribute('type', 'password')
  await click(p, 'Sign in')
  await expect(p.getByRole('alert').first()).toBeVisible()
  await login(p)
  const cookie = (await p.context().cookies()).map((c) => c.name + '=' + c.value).join('; ')
  await button(p, 'Account').press('Enter')
  await expect(p.getByText('Role · mechanic')).toBeVisible()
  await click(p, 'Queue')
  await expect(rows(p)).toHaveCount(20)
  await click(p, 'Account')
  await click(p, 'Sign out')
  await expect(button(p, 'Sign in')).toBeVisible()
  expect((await request.get('/api/tickets', { headers: { cookie } })).status()).toBe(401)
})
test('S2 accents, filters, stable order and columns', async ({ page: p }) => {
  await login(p)
  const distribution = await Promise.all(
    ['Open', 'Ready', 'Approved'].map(async (status) => {
      const result = await p.request.get('/api/tickets', { params: { status } })
      return (await result.json()).count
    }),
  )
  // The desktop project may already have marked 25 ready and approved 2.
  const moved = (await (await p.request.get('/api/tickets/25')).json()).status === 'Ready'
  const approved = (await (await p.request.get('/api/tickets/2')).json()).status === 'Approved'
  expect(distribution).toEqual([80 - Number(moved), 80 + Number(moved) - Number(approved), 80 + Number(approved)])
  expect(new Set(await rows(p).evaluateAll(els => els.map(el => el.dataset.status)))).toEqual(
    new Set(['Open', 'Ready', 'Approved']),
  )
  await search(p, 'cafe velo')
  await expect(rows(p).first()).toContainText('Café Vélo')
  await p.locator('c2-search-field input').press('Escape')
  await expect(p.locator('c2-search-field input')).toHaveValue('')
  await expect(p.locator('#count')).toHaveText('240 repairs')
  await expect(p).not.toHaveURL(/[?&]q=/)
  await click(p, 'Open')
  await expect(p.locator('#count')).toHaveText(distribution[0] + ' repairs')
  for (const sign of [1, -1]) {
    await expect(rows(p)).toHaveCount(20)
    const items = await rows(p).evaluateAll((els) =>
      els.map((e) => [e.querySelector('time').textContent, +e.dataset.id]),
    )
    expect(items).toEqual([...items].sort((a, b) => sign * a[0].localeCompare(b[0]) || a[1] - b[1]))
    if (sign === 1) await p.locator('#sort').click()
  }
  await click(p, 'Next')
  await expect(p).toHaveURL(/page=2/)
  await expect(rows(p)).toHaveCount(20)
  await p.locator('.queue c2-checkbox').click()
  await expect(p.locator('.price')).toHaveCount(0)
  await p.locator('.queue c2-checkbox').click()
  await expect(p.locator('.price')).toHaveCount(20)
})
test('S3 keyboard modal, axe and overflow', async ({ page: p }) => {
  await login(p, 'lead')
  await axe(p)
  await button(p, '#4').press('Enter')
  await expect(p.locator('h2')).toContainText('X'.repeat(60))
  for (let i = 0; i < 5; i++) {
    await p.keyboard.press('Tab')
    expect(await p.evaluate(() => document.activeElement.closest('dialog') !== null)).toBeTruthy()
  }
  await expect(p.locator('dialog')).toHaveJSProperty('open', true)
  await axe(p)
  await p.keyboard.press('Escape')
  await expect(button(p, '#4')).toBeFocused()
})
test('S4 validate and persist edits then mark ready', async ({ page: p }, info) => {
  const id = info.project.name === 'desktop' ? 25 : 49
  await login(p)
  await open(p, id)
  await estimate(p).fill('-1')
  await p.locator('c2-date-input#due input').fill('')
  await save(p)
  await p.locator('#summary a').first().click()
  await expect(p.locator('c2-date-input#due input')).toBeFocused()
  expect(
    (
      await post(p, id + '/edit', {
        model: 'M001',
        notes: '',
        due: '2028-03-10',
        estimate: -1,
        ready: false,
      })
    ).status(),
  ).toBe(422)
  const picker = p.locator('#model input')
  await picker.fill('M102')
  await p.getByText(/M102/).first().waitFor()
  await p.waitForTimeout(500)
  await picker.press('ArrowDown')
  await picker.press('Enter')
  await p.locator('c2-date-input#due input').fill('2028-04-04')
  await estimate(p).fill('43.20')
  await save(p)
  await expect(p.getByText('Changes saved')).toBeVisible()
  await p.reload()
  await expect(estimate(p)).toHaveValue('43.20')
  await expect(picker).toHaveValue(/M102/)
  await notes(p).fill('')
  await p.locator('dialog c2-checkbox').click()
  await save(p)
  await expect(p.locator('#summary')).toContainText('notes')
  await notes(p).fill('Brake test passed')
  await save(p)
  await expect(p.locator('dialog .pill')).toHaveText('Ready')
})
test('S5 flag, undo and persist', async ({ page: p }, info) => {
  await login(p)
  await open(p, info.project.name === 'desktop' ? 1 : 73)
  await click(p, 'Flag for attention')
  await click(p, 'Undo')
  await expect(button(p, 'Flag for attention')).toBeEnabled()
  await p.reload()
  await click(p, 'Flag for attention')
  await expect(button(p, '⚑ Unflag')).toBeEnabled()
  await p.reload()
  await expect(button(p, '⚑ Unflag')).toBeVisible()
})
test('S6 retry, clear and refresh', async ({ page: p }) => {
  await failResponses(p, queue)
  await login(p, 'lead', false)
  await click(p, 'Retry')
  await expect(rows(p)).toHaveCount(20)
  await search(p, 'absent-user')
  await click(p, 'Clear filters')
  await click(p, '↻ Refresh')
  await expect(p.locator('#count')).toHaveText('240 repairs')
})
test('S7 lead approval and server permissions', async ({ page: p }, info) => {
  const id = info.project.name === 'desktop' ? 2 : 26
  await login(p)
  await open(p, id)
  await expect(button(p, 'Approve pickup')).toHaveCount(0)
  expect((await post(p, id + '/approve')).status()).toBe(403)
  await click(p, 'Close')
  await click(p, 'Account')
  await click(p, 'Sign out')
  await button(p, 'Sign in').waitFor()
  await login(p, 'lead')
  expect((await post(p, '1/edit')).status()).toBe(403)
  expect((await post(p, '1/approve')).status()).toBe(409)
  await open(p, id)
  await click(p, 'Approve pickup')
  await expect(p.locator('dialog .pill')).toHaveText('Approved')
  await p.reload()
  await expect(p.locator('dialog .pill')).toHaveText('Approved')
  expect((await post(p, id + '/flag', { flagged: true })).status()).toBe(409)
})
test('E1 latest search wins', async ({ page: p }) => {
  await login(p)
  const gate = await holdResponses(p, /q=cafe/)
  await search(p, 'cafe')
  await expect.poll(() => gate.held).toBe(1)
  await search(p, '東京')
  await expect(rows(p).first()).toContainText('東京')
  gate.release()
  await p.waitForTimeout(200)
  expect((await rows(p).allTextContents()).every((t) => t.includes('東京'))).toBeTruthy()
})
test('E2 churn filters', async ({ page: p }) => {
  await login(p, 'lead')
  await click(p, 'Open')
  await click(p, 'Ready')
  await p.locator('#sort').click()
  await click(p, 'Next')
  await expect(p).toHaveURL(/page=2.*desc.*Ready/)
  await expect(p.locator('.repair.Ready,.repair[data-status=Ready]')).toHaveCount(20)
  const dates = await p.locator('time').allTextContents()
  expect(dates).toEqual([...dates].sort().reverse())
})
test('E3 account while pending', async ({ page: p }) => {
  await login(p)
  const watch = watchErrors(p),
    gate = await holdResponses(p, queue)
  await click(p, 'Open')
  await expect.poll(() => gate.held).toBe(1)
  await click(p, 'Account')
  gate.release()
  await expect(button(p, 'Sign out')).toBeVisible()
  await click(p, 'Queue')
  await expect(rows(p)).toHaveCount(20)
  watch.expectNone()
})
test('E4 refresh preserves draft', async ({ page: p }) => {
  await login(p)
  const gate = await holdResponses(p, queue)
  await click(p, '↻ Refresh')
  await open(p, 1)
  await notes(p).fill('Draft')
  const y = await p.evaluate(() => scrollY)
  gate.release()
  await expect(p.locator('#refresh')).toContainText('Refresh')
  await expect(notes(p)).toBeFocused()
  await expect(notes(p)).toHaveValue('Draft')
  expect(await p.evaluate(() => scrollY)).toBe(y)
})
test('E5 one delayed save', async ({ page: p }) => {
  await login(p)
  await open(p, 1)
  const calls = countRequests(p, /\/edit$/, 'POST')
  await delayResponses(p, /\/edit$/, 800)
  await estimate(p).fill('72')
  await p.locator('#save').dblclick()
  await expect(p.locator('#save')).toContainText('Saving')
  await expect(p.getByText('Changes saved')).toBeVisible()
  expect(calls.count).toBe(1)
})
test('E6 sized placeholders', async ({ page: p }) => {
  await delayResponses(p, queue, 3000)
  await login(p, 'lead', false)
  await expect(p.locator('.skeleton')).toHaveCount(20)
  const h = await p.locator('.grid').boundingBox()
  await expect(rows(p)).toHaveCount(20)
  expect((await p.locator('.grid').boundingBox()).height).toBe(h.height)
})
test('E7 rollback and retry', async ({ page: p }) => {
  await login(p)
  await open(p, 4)
  await failResponses(p, /\/flag$/)
  await click(p, 'Flag for attention')
  await expect(p.locator('.notice')).toContainText('failed')
  await expect(button(p, 'Flag for attention')).toBeEnabled()
  await failResponses(p, /\/edit$/)
  await notes(p).fill('Retained')
  await save(p)
  await expect(p.locator('#summary')).toContainText('failed')
  await expect(notes(p)).toHaveValue('Retained')
  await save(p)
  await expect(p.getByText('Changes saved')).toBeVisible()
})
test('E8 queue history', async ({ page: p }) => {
  await login(p, 'lead')
  await click(p, 'Ready')
  await click(p, 'Next')
  await expect(rows(p)).toHaveCount(20)
  await rows(p).first().locator('c2-button').click()
  await p.waitForURL(/ticket=/)
  const title = await p.locator('h2').textContent()
  await p.goBack()
  await expect(p.locator('dialog')).not.toBeVisible()
  await expect(p).toHaveURL(/page=2.*Ready/)
  await p.goForward()
  await expect(p.locator('h2')).toHaveText(title)
  await p.reload()
  await expect(p.locator('h2')).toHaveText(title)
})
test('E9 boundaries', async ({ page: p }) => {
  await login(p)
  await search(p, '999999')
  await expect(p.locator('.empty')).toBeVisible()
  await search(p, '1')
  await expect(rows(p)).toHaveCount(1)
  await open(p, 1)
  await notes(p).fill('Z'.repeat(500))
  await estimate(p).fill('0')
  await save(p)
  await expect(p.getByText('Changes saved')).toBeVisible()
  await p.reload()
  await expect(notes(p)).toHaveValue('Z'.repeat(500))
  await expect(estimate(p)).toHaveValue('0.00')
  await p.goto('/?page=12')
  await expect(rows(p)).toHaveCount(20)
  await expect(button(p, 'Next')).toBeDisabled()
})
