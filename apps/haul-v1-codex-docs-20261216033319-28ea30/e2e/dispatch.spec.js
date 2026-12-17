import { test, expect } from '@playwright/test'
import Axe from '@axe-core/playwright'
import { readFileSync } from 'node:fs'
import { login, click, button, row } from './session.js'
import {
  outOfOrder,
  delayResponses,
  failResponses,
  holdResponses,
  countRequests,
  expireSession,
  auditOverflow,
} from './chaos.js'
const loads = '**/api/loads?*',
  edit = '**/api/edit',
  origin = 'http://127.0.0.1:4173'
const search = (p) => p.locator('c2-search-field input')
const state = (p) => p.locator('c2-select')
const choose = async (p, v) => {
  await state(p).click()
  await p.locator('c2-select c2-list-item[value=' + v + ']').click()
}
const note = (p) => p.locator('c2-textarea textarea')
const route = async (p) => {
  await row(p).click()
  await note(p).fill('North gate')
  await click(p, 'Review')
}
const post = (p, path, data) =>
  p.request.post('/api/' + path, { data, headers: { Origin: origin } })
test('S1 guide, shortcuts, navigation and axe', async ({ page: p }) => {
  await login(p, 'dispatcher', undefined, true)
  await click(p, 'Dismiss')
  await p.reload()
  await expect(p.locator('#launch')).toBeVisible()
  await expect(button(p, 'Dismiss')).toHaveCount(0)
  await p.locator('#launch').hover()
  await click(p, 'Help')
  await p.waitForTimeout(500)
  await p.keyboard.press('Escape')
  await p.waitForTimeout(400)
  await p.keyboard.press('Control+k')
  await expect(p.locator('c2-command input')).toBeFocused()
  await p.keyboard.type('Loads')
  await p.keyboard.press('Enter')
  await expect(p.locator('c2-command input')).toBeHidden()
  await click(p, 'Insights')
  await expect(p.locator('c2-aging-table')).toBeVisible()
  for (const theme of ['light', 'dark']) {
    await p
      .locator('html')
      .evaluate((el, mode) => el.setAttribute('data-theme', mode), theme)
    const { violations } = await new Axe({ page: p }).analyze()
    const issues = violations
      .filter((v) => ['serious', 'critical'].includes(v.impact))
      .map((v) => ({
        rule: v.id,
        nodes: v.nodes.map((n) => [n.target, n.failureSummary]),
      }))
    expect(issues, theme + ' theme').toEqual([])
  }
})
test('S2 freight search, sort, list and retry', async ({ page: p }) => {
  await login(p)
  await search(p).fill('ha noi')
  await expect(
    p
      .locator('c2-table')
      .getByText(/Hà Nội/)
      .first(),
  ).toBeVisible()
  await search(p).fill('café')
  await p.waitForURL(/q=caf/)
  await choose(p, 'open')
  await click(p, 'Weight')
  await p.waitForURL(/sort=asc/)
  await expect(row(p)).toBeVisible()
  await click(p, 'List')
  await p.locator('c2-virtual-list').hover()
  await p.mouse.wheel(0, 500)
  await failResponses(p, loads)
  await search(p).fill('impossiblezz')
  await click(p, 'Retry')
  await click(p, 'Clear filters')
  await expect(p.locator('c2-virtual-list')).toBeVisible()
})
test('S3 required destination, discard, save and reload', async ({
  page: p,
}) => {
  await login(p)
  await row(p).click()
  const field = p.locator('c2-autocomplete input')
  await field.fill('')
  await expect(button(p, 'Review')).toHaveJSProperty('disabled', true)
  await field.fill('Depot 99')
  await note(p).fill('West')
  await click(p, 'Review')
  await click(p, 'Discard')
  await click(p, 'Discard edits')
  await row(p).click()
  await field.fill('Depot 98')
  await note(p).fill('West')
  await click(p, 'Review')
  await Promise.all([p.waitForResponse(edit), click(p, 'Save route')])
  await p.reload()
  await row(p).click()
  await expect(field).toHaveValue('Depot 98')
})
test('S4 flag, undo and checklist', async ({ page: p }) => {
  await login(p)
  const checks = p.locator('c2-table c2-checkbox')
  for (const i of [1, 2]) await checks.nth(i).click()
  await Promise.all([
    p.waitForResponse((r) => r.url().includes('/api/loads?')),
    click(p, 'Refresh'),
  ])
  await expect(button(p, 'Flag selected')).toHaveJSProperty('disabled', false)
  await click(p, 'Flag selected')
  await p.getByText('Undo', { exact: true }).click()
  await p.getByRole('checkbox', { name: 'Verify manifest' }).click()
  await p.waitForTimeout(350)
  const checked = await p
    .getByRole('checkbox', { name: 'Verify manifest' })
    .isChecked()
  await p.reload()
  await expect(
    p.getByRole('checkbox', { name: 'Verify manifest' }),
  ).toBeChecked({ checked })
  await expect(row(p)).toBeVisible()
  await expect(p.getByText('⚑ Flagged')).toHaveCount(0)
})
test('S5 create and move shift', async ({ page: p }) => {
  await login(p)
  await click(p, 'Shifts')
  const title = 'Gate ' + Date.now()
  await p
    .locator('c2-date-strip')
    .getByRole('option')
    .nth(p.viewportSize().width < 500 ? 2 : 3)
    .click()
  await p.locator('c2-text-field input').first().fill(title)
  await click(p, 'Add shift')
  const block = p.getByText(title, { exact: true }).first()
  await block.scrollIntoViewIfNeeded()
  await block.evaluate((el) =>
    el.scrollIntoView({ block: 'center', inline: 'center' }),
  )
  const box = await block.boundingBox()
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2
  await p.mouse.move(x, y)
  await p.mouse.down()
  await p.mouse.move(x, y + 60, { steps: 10 })
  await p.mouse.up()
  const persisted = async () =>
    (await (await p.request.get('/api/shifts')).json()).find(
      (s) => s.title === title,
    )?.start
  await expect.poll(persisted).not.toBe('09:00')
  await block.click()
  await p.locator('c2-time-input input').fill('11:00')
  await click(p, 'Update shift')
  await expect.poll(persisted).toBe('11:00')
  await p.reload()
  await click(p, 'Shifts')
  await expect(block).toBeVisible()
})
test('S6 message and reaction across sessions', async ({
  page: p,
  browser,
}) => {
  const other = await browser.newPage()
  await login(other, 'viewer')
  await click(other, 'Chat')
  await login(p)
  await click(p, 'Chat')
  const body = 'Handover ' + Date.now()
  await p.locator('c2-chat-input textarea').fill(body)
  await p.keyboard.press('Enter')
  await expect(
    other.locator('c2-notification-center').getByText(body),
  ).toBeVisible({ timeout: 6500 })
  await p
    .locator('c2-reaction-bar')
    .getByRole('button', { name: 'Add reaction' })
    .click()
  await p
    .locator('c2-reaction-bar')
    .getByRole('button', { name: '👍', exact: true })
    .click()
  await p.waitForTimeout(350)
  await p.reload()
  await click(p, 'Chat')
  await expect(p.locator('c2-reaction-bar')).toHaveJSProperty('reactions', [
    { emoji: '👍', count: 1 },
  ])
  await other.close()
})
test('S7 range paste and formula persistence', async ({ page: p }) => {
  await login(p)
  await click(p, 'Capacity')
  const sheet = p.locator('c2-spreadsheet')
  await sheet.evaluate((el) => {
    el.focus()
    el.select('A1')
    let data = new DataTransfer()
    data.setData('text/plain', '4\t6')
    el.shadowRoot.activeElement.dispatchEvent(
      new ClipboardEvent('paste', {
        clipboardData: data,
        bubbles: true,
        composed: true,
      }),
    )
    el.setInput('C1', '=SUM(A1:B1)')
    el.select('B1')
  })
  await p.keyboard.press('7')
  await p.keyboard.press('Enter')
  await p.waitForTimeout(500)
  await p.reload()
  await click(p, 'Capacity')
  await expect.poll(() => sheet.evaluate((el) => el.getValue('C1'))).toBe(11)
})
test('S8 overview export', async ({ page: p }) => {
  await login(p)
  await click(p, 'Insights')
  await p.locator('c2-details').click()
  await expect(p.locator('c2-boxplot-chart')).toBeVisible()
  const file = p.waitForEvent('download')
  await click(p, 'Export JSON')
  await expect(p.locator('c2-progress')).toBeVisible()
  expect(JSON.parse(readFileSync(await (await file).path()))).toEqual(
    await (await p.request.get('/api/insights')).json(),
  )
})
test('S9 preferences and audit', async ({ page: p }) => {
  await login(p)
  await click(p, 'Account')
  await p.locator('c2-theme-select').getByRole('button').first().click()
  await p.locator('c2-image-uploader input[type=file]').setInputFiles({
    name: 'a.png',
    mimeType: 'image/png',
    buffer: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      'base64',
    ),
  })
  await p
    .locator('c2-save-bar')
    .getByRole('button', { name: 'Save', exact: true })
    .click()
  await p.waitForTimeout(300)
  await p.reload()
  await click(p, 'Account')
  await expect(p.locator('img[alt=Profile]')).toBeVisible()
  await expect(p.locator('c2-timeline-item').first()).toBeVisible()
})
test('S10 admin integration', async ({ page: p }) => {
  await login(p, 'admin')
  await click(p, 'Admin')
  await p.locator('c2-json-form input').first().fill('Harbor')
  await p.locator('c2-mask-input input').fill('4356')
  await p.locator('c2-key-value-editor input').last().fill('West')
  await click(p, 'Save integration')
  await p.waitForTimeout(350)
  await p.reload()
  await click(p, 'Admin')
  await expect
    .poll(() => p.locator('c2-code-viewer').evaluate((el) => el.code))
    .toContain('Harbor')
  await p.locator('c2-secret-field').getByRole('button').first().click()
  await p.locator('c2-copy-button').last().click()
})
test('S11 role boundaries and revocation', async ({ page: p }) => {
  expect((await p.request.get('/api/loads')).status()).toBe(401)
  await p.goto('/')
  await p.locator('c2-text-field input').fill('viewer@example.test')
  await p.locator('c2-password-field input').fill('incorrect')
  await click(p, 'Sign in')
  await expect(p.locator('c2-banner')).toBeVisible()
  for (const role of ['viewer', 'dispatcher', 'admin']) {
    await login(p, role)
    expect(
      (await post(p, 'flag', { ids: [10], flagged: false })).status(),
    ).toBe(role === 'viewer' ? 403 : 200)
    expect(
      (
        await post(p, 'config', {
          site: '1234',
          depot: 'Central',
          labels: { area: 'North' },
        })
      ).status(),
    ).toBe(role === 'admin' ? 200 : 403)
    await click(p, 'Sign out')
    await expect(p.locator('c2-password-field')).toBeVisible()
    expect((await p.request.get('/api/me')).status()).toBe(401)
  }
})
test('S12 register and recover', async ({ page: p }) => {
  const email = Date.now() + '@example.test'
  await p.goto('/')
  await click(p, 'Register')
  await p.locator('c2-text-field input').fill(email)
  await p.locator('c2-password-field input').fill('Original123!')
  await click(p, 'Register')
  await click(p, 'Sign out')
  await click(p, 'Request code')
  await p.locator('c2-text-field input').fill(email)
  await click(p, 'Request code')
  await expect(p.locator('c2-otp-input')).toBeVisible()
  const otp = JSON.parse(
    readFileSync('web/.data/mail.jsonl', 'utf8')
      .trim()
      .split('\n')
      .findLast((line) => JSON.parse(line).to[0].address === email),
  ).text
  expect(
    (
      await post(p, 'auth/email-otp/reset-password', {
        email,
        password: 'WrongPass123!',
        otp: 'xxxxxx',
      })
    ).ok(),
  ).toBeFalsy()
  await p.locator('c2-otp-input input').first().pressSequentially(otp)
  await p.locator('c2-password-field input').fill('NewSecret123!')
  await click(p, 'Reset password')
  await expect(button(p, 'Sign in')).toBeVisible()
  await login(p, email, 'NewSecret123!')
  await expireSession(p.context())
  expect((await p.request.get('/api/me')).status()).toBe(401)
})
for (const [i, description] of [
  'race',
  'filter churn',
  'switch',
  'refresh',
  'repeat',
  'delay',
  'failure',
  'history',
  'empty',
  'overflow',
  'conflict',
  'expiry',
].entries()) {
  test('E' + (i + 1) + ' ' + description, async ({ page: p }) => {
    await login(p)
    switch (i + 1) {
      case 1:
        await outOfOrder(p, loads, { firstMs: 800, stepMs: 700 })
        await search(p).fill('zzzzz')
        await p.waitForURL(/zzzzz/)
        await search(p).fill('café')
        await p.waitForTimeout(1100)
        await expect(row(p)).toBeVisible()
        break
      case 2:
        await choose(p, 'closed')
        await choose(p, 'open')
        await expect(p).toHaveURL(/state=open/)
        await expect(row(p)).toBeVisible()
        break
      case 3: {
        const token = await holdResponses(p, loads)
        await click(p, 'Refresh')
        await click(p, 'Chat')
        token.release()
        await expect(p.locator('c2-chat-input')).toBeVisible()
        break
      }
      case 4:
        await delayResponses(p, loads, 600)
        await click(p, 'Refresh')
        await row(p).click()
        await note(p).fill('Keep')
        await p.waitForTimeout(700)
        await expect(note(p)).toHaveValue('Keep')
        break
      case 5: {
        const calls = countRequests(p, edit, 'POST')
        await route(p)
        await button(p, 'Save route').dblclick()
        await p.waitForTimeout(350)
        expect(calls.count).toBe(1)
        break
      }
      case 6:
        await delayResponses(p, loads, 900)
        await click(p, 'Refresh')
        await expect(p.locator('.results c2-skeleton')).toBeVisible()
        await expect(row(p)).toBeVisible()
        break
      case 7:
        await failResponses(p, edit)
        await route(p)
        await click(p, 'Save route')
        await expect(p.locator('c2-sheet c2-banner')).toBeVisible()
        await expect(note(p)).toHaveValue('North gate')
        break
      case 8:
        await choose(p, 'closed')
        await choose(p, 'open')
        await p.goBack()
        await expect(state(p)).toHaveJSProperty('value', ['closed'])
        await p.goForward()
        await expect(row(p)).toBeVisible()
        break
      case 9:
        await search(p).fill('zznobodyzz')
        await click(p, 'Clear filters')
        await expect(row(p)).toBeVisible()
        break
      case 10:
        await p.setViewportSize({ width: 375, height: 740 })
        await auditOverflow(p)
        expect(
          await p.evaluate(() => document.documentElement.scrollWidth),
        ).toBeLessThanOrEqual(375)
        break
      case 11:
        await route(p)
        await post(p, 'edit', {
          ...(await (await p.request.get('/api/loads')).json()).rows[0],
          note: 'Concurrent',
        })
        await click(p, 'Save route')
        await expect(p.locator('c2-sheet c2-banner')).toBeVisible()
        break
      case 12:
        await route(p)
        await expireSession(p.context())
        await click(p, 'Save route')
        await expect(p.locator('c2-password-field')).toBeVisible()
    }
  })
}
