import { test, expect } from '@playwright/test'
import {
  snap,
  passwordFor,
  expectNoSeriousAxe,
  auditHints,
  renderedComponents,
  expectNoHorizontalScroll,
} from './helpers.js'
import {
  watchErrors,
  failResponses,
  delayResponses,
  outOfOrder,
  auditOverflow,
  countRequests,
} from './chaos.js'
import fs from 'node:fs'
export async function login(p, role = 'dispatcher') {
  await p.goto('/')
  await p
    .locator('c2-text-field input')
    .first()
    .fill(role + '@example.test')
  const pwd = p.locator('c2-password-field')
  await pwd.locator('input').fill(passwordFor(role))
  for (const type of ['text', 'password']) {
    await pwd.locator('button').first().click()
    await expect(pwd.locator('input')).toHaveAttribute('type', type)
  }
  await p.locator('c2-form c2-button').click()
  await p.locator('c2-app-shell').waitFor()
}
export const journey = (id) =>
  test(id, async ({ page: p, request }, info) => {
    p.setDefaultTimeout(11000)
    let err
    const L = (s) => p.locator('c2-' + s).first(),
      word = (s) =>
        p.getByText(new RegExp(s, 'i')).filter({ visible: true }).first(),
      click = (s) => word(s).click(),
      key = (k) => p.keyboard.press(k)
    const shot = async (label) => {
      await snap(p, info, id, label)
      fs.appendFileSync(
        '../review/renders.jsonl',
        JSON.stringify({
          id,
          label,
          width: p.viewportSize().width,
          tags: await renderedComponents(p),
          hints: await auditHints(p),
          overflow: await auditOverflow(p),
        }) + '\n',
      )
    }
    const search = L('search-field input'),
      api = /\/api\/loads/,
      edit = () => p.getByRole('gridcell').nth(1).click(),
      note = L('textarea textarea'),
      save = async () => {
        await p.locator('c2-sheet c2-button').first().click()
        await click('Save route')
      },
      rows = L('table'),
      days = L('week-planner'),
      chat = L('chat-input textarea')
    try {
      if (id === 'S11')
        expect((await request.get('/api/loads')).status()).toBe(401)
      if (id === 'S12') {
        await p.goto('/')
        await click('register')
        const email = Date.now() + '@example.test'
        await L('text-field input').fill(email)
        await L('password-field input').fill('LongPass9384!')
        await p.locator('c2-form c2-button').click()
        await click('sign out')
        await click('Request code')
        await L('text-field input').fill(email)
        await p.locator('c2-form c2-button').click()
        await L('otp-input').waitFor()
        await shot('otp')
        const code = JSON.parse(
          fs
            .readFileSync(process.env.MAIL_FILE, 'utf8')
            .trim()
            .split('\n')
            .at(-1),
        ).text
        for (const digits of ['000000', code]) {
          await L('otp-input input').focus()
          await key('Control+a')
          await key('Backspace')
          await p.keyboard.type(digits, { delay: 40 })
          await L('password-field input').fill('Another918!')
          const req = p.waitForResponse((r) =>
            r.url().endsWith('reset-password'),
          )
          await p.locator('c2-form c2-button').click()
          expect((await req).ok()).toBe(digits === code)
          await p.waitForTimeout(500)
        }
        await expect(p.locator('h1')).toHaveText('Sign in')
        await L('password-field input').fill('Another918!')
        await key('Enter')
        await search.waitFor()
        expect((await (await p.request.get('/api/me')).json()).role).toBe(
          'viewer',
        )
        return
      }
      if (id === 'S11' || id === 'S1')
        await login(p, id === 'S11' ? 'viewer' : 'dispatcher')
      else {
        const role = id === 'S10' ? 'admin' : 'dispatcher'
        const auth = await p.request.post('/api/auth/sign-in/email', {
          headers: { origin: info.project.use.baseURL },
          data: { email: role + '@example.test', password: passwordFor(role) },
        })
        expect(auth.ok()).toBeTruthy()
        await p.goto('/')
        await search.waitFor()
      }
      if (await word('dismiss|skip tour').isVisible())
        await click('dismiss|skip tour')
      await search.waitFor()
      await rows.waitFor()
      err = watchErrors(p)
      const open = /^E(4|5|7|11|12)$/.test(id)
      if (open) await edit()
      switch (id) {
        case 'S1':
          await p.reload()
          await search.waitFor()
          await expect(p.getByRole('button', { name: 'Dismiss' })).toHaveCount(
            0,
          )
          await shot('home')
          await L('icon-button').hover()
          await click('Help')
          await key('Escape')
          await key('Control+k')
          await L('command').waitFor()
          await shot('palette')
          await p.locator('c2-command input').first().fill('Loads')
          await key('Enter')
          await p.locator('c2-command').waitFor({ state: 'hidden' })
          await click('Insights')
          await expect(L('aging-table')).toBeVisible()
          await expectNoSeriousAxe(p)
          break
        case 'S2':
          await search.fill('café')
          await expect(rows).toContainText(/café/i)
          await L('select').click()
          await p.locator('c2-list-item[value=open]').click()
          await click('weight')
          await expect(p).toHaveURL(/sort=asc/)
          await p.locator('c2-skeleton').first().waitFor({ state: 'hidden' })
          await shot('sorted')
          await edit()
          await L('truncate').click()
          await click('Discard')
          await click('Discard edits')
          await p.getByRole('button', { name: 'List', exact: true }).click()
          await L('virtual-list').hover({ timeout: 18000 })
          await shot('list')
          await p.mouse.wheel(0, 800)
          await L('search-field button').click()
          await expect(search).toHaveValue('')
          await search.fill('zzz999xxx')
          await L('status-panel').waitFor()
          await shot('empty')
          await failResponses(p, api)
          await search.fill('a')
          await p.getByRole('button', { name: 'Retry' }).waitFor()
          await shot('error')
          await click('retry')
          await L('virtual-list').waitFor({ timeout: 18000 })
          break
        case 'S3':
          await edit()
          await L('autocomplete input').fill('')
          await expect(p.locator('c2-sheet c2-button').first()).toHaveAttribute(
            'disabled',
            '',
          )
          await L('autocomplete input').fill('Depot 299')
          await key('ArrowDown')
          await key('Enter')
          await note.fill('Dispatch note')
          await p.locator('c2-sheet c2-button').first().click()
          await click('discard')
          await L('confirm-dialog[open]').waitFor({ state: 'attached' })
          await shot('confirm')
          await click('Discard edits')
          await edit()
          await note.fill('Dispatch note')
          await save()
          await note.waitFor({ state: 'detached' })
          await p.reload()
          await edit()
          await expect(note).toHaveValue('Dispatch note')
          break
        case 'S4':
          for (let i of [0, 1])
            await p.getByRole('checkbox', { name: 'Select row' }).nth(i).click()
          await p.getByRole('button', { name: 'Flag selected' }).click()
          await shot('flagged')
          await click('undo')
          await p.waitForTimeout(450)
          await p.reload()
          await expect(rows).not.toContainText('Flagged')
          await expect
            .poll(() => L('todo-list').evaluate((e) => e.tasks?.length))
            .toBeGreaterThan(0)
          const wasDone = await L('todo-list').evaluate(
            (e) => !!e.tasks[0].done,
          )
          const check = await L('todo-list').ariaSnapshot()
          console.log(check)
          const toggled = p.waitForResponse(
            (r) =>
              r.url().endsWith('/duties') && r.request().method() === 'POST',
          )
          await L('todo-list')
            .locator(
              '[role=checkbox],input[type=checkbox],button[aria-label*=complete i],button[aria-label*=done i]',
            )
            .first()
            .click()
          expect((await toggled).ok()).toBeTruthy()
          await p.reload()
          await expect
            .poll(() => L('todo-list').evaluate((e) => e.tasks[0]?.done))
            .toBe(!wasDone)
          break
        case 'S5':
          await click('week|shifts')
          await L('week-planner').waitFor()
          await shot('week')
          await L('date-strip').click()
          const title = 'Depot shift ' + Date.now()
          await L('text-field input').fill(title)
          await L('time-input input').fill('23:30')
          await expect(
            p.getByRole('button', { name: 'Add shift' }),
          ).toBeDisabled()
          await L('time-input input').fill('08:00')
          await click('Add shift')
          await word(title).dragTo(days, {
            targetPosition: { x: 120, y: 220 },
          })
          await word(title).click()
          await L('time-input input').fill('13:30')
          const shifted = p.waitForResponse(
            (r) =>
              r.url().endsWith('/shifts') && r.request().method() === 'POST',
          )
          await p.getByRole('button', { name: 'Update shift' }).press('Enter')
          expect((await shifted).ok()).toBeTruthy()
          await p.reload()
          await click('Shifts')
          await expect(word(title)).toBeVisible()
          expect(
            (await (await p.request.get('/api/shifts')).json()).find(
              (x) => x.title === title,
            ).start,
          ).toBe('13:30')
          break
        case 'S6':
          await click('chat')
          await L('chat-input').waitFor()
          await shot('chat')
          const peer = await p
            .context()
            .browser()
            .newPage({ baseURL: info.project.use.baseURL })
          await login(peer, 'viewer')
          await peer
            .locator('.tabs c2-button')
            .filter({ hasText: 'Chat' })
            .click()
          const msg = 'Freight ' + Date.now()
          await chat.fill(msg)
          await key('Enter')
          await expect(peer.getByText(msg).first()).toBeVisible({
            timeout: 10000,
          })
          await L('reaction-bar [part~=add]').click()
          await p.waitForTimeout(250)
          await p.getByRole('button', { name: '👍', exact: true }).click()
          await expect
            .poll(
              async () =>
                (await (await p.request.get('/api/chat')).json()).at(-1).likes
                  .length,
            )
            .toBeGreaterThan(0)
          await p.reload()
          await click('Chat')
          await expect(word(msg)).toBeVisible()
          await L('notification-center').waitFor()
          await L('relative-time').waitFor()
          await peer.close()
          break
        case 'S7':
          await click('capacity|worksheet')
          await L('spreadsheet').waitFor()
          await shot('capacity')
          await L('spreadsheet').click()
          await key('Control+Home')
          await p
            .context()
            .grantPermissions(['clipboard-read', 'clipboard-write'])
          await p.evaluate(() => navigator.clipboard.writeText('2\t3'))
          await key('Control+v')
          await expect
            .poll(() =>
              L('spreadsheet').evaluate((e) => String(e.getValue('B1'))),
            )
            .toBe('3')
          await key('Control+Home')
          await key('ArrowRight')
          await key('ArrowRight')
          await p.keyboard.type('=A1+B1')
          await key('Enter')
          await key('Control+Home')
          await p.keyboard.type('4')
          await key('Enter')
          await expect
            .poll(async () =>
              String((await (await p.request.get('/api/sheet')).json())[0][0]),
            )
            .toBe('4')
          await p.reload()
          await click('Capacity')
          await expect
            .poll(() =>
              L('spreadsheet').evaluate((e) => String(e.getValue('C1'))),
            )
            .toBe('7')
          break
        case 'S8':
          await click('insights')
          await L('boxplot-chart').waitFor()
          await shot('insights')
          await L('aging-table').waitFor()
          await L('boxplot-chart').waitFor()
          await L('toggletip').click()
          const dl = p.waitForEvent('download')
          await click('export')
          await L('working-indicator').waitFor()
          expect(JSON.parse(fs.readFileSync(await (await dl).path()))).toEqual(
            await (await p.request.get('/api/insights')).json(),
          )
          break
        case 'S9':
          await click('account')
          await L('theme-select').waitFor()
          await shot('account')
          await L('theme-select button').click()
          await expect
            .poll(() => L('save-bar').evaluate((e) => e.open))
            .toBe(true)
          await shot('dirty')
          await L('image-uploader input').setInputFiles({
            name: 'portrait.png',
            mimeType: 'image/png',
            buffer: await p.locator('c2-theme-select').screenshot(),
          })
          await p.waitForTimeout(400)
          const pref = p.waitForResponse(
            (r) =>
              r.url().endsWith('/account') && r.request().method() === 'POST',
          )
          await p.getByRole('button', { name: 'Save', exact: true }).click()
          expect((await pref).ok()).toBeTruthy()
          await p.reload()
          await click('Account')
          await expect(p.getByAltText('Profile')).toBeVisible()
          await L('timeline').waitFor()
          await L('json-viewer').waitFor()
          const event = (await (await p.request.get('/api/history')).json())[0]
          await expect
            .poll(() => L('timeline-item').evaluate((e) => e.label))
            .toBe(event.actor)
          break
        case 'S10':
          await p.getByRole('button', { name: 'Admin', exact: true }).click()
          await L('json-viewer').waitFor()
          await shot('admin')
          await L('json-form input').fill('Dock ten')
          await L('mask-input input').fill('3456')
          await L('key-value-editor input').fill('route')
          const cfg = p.waitForResponse(
            (r) =>
              r.url().endsWith('/config') && r.request().method() === 'POST',
          )
          await click('save')
          expect((await cfg).ok()).toBeTruthy()
          await p.reload()
          await p.getByRole('button', { name: 'Admin', exact: true }).click()
          await L('json-viewer').waitFor()
          await expect(L('json-form input')).toHaveValue('Dock ten')
          await L('secret-field button').click()
          await p
            .context()
            .grantPermissions(['clipboard-read', 'clipboard-write'])
          await L('copy-button button').click()
          await expect
            .poll(() => p.evaluate(() => navigator.clipboard.readText()))
            .toBe(await L('secret-field').evaluate((el) => el.value))
          await L('code-viewer').waitFor()
          break
        case 'S11':
          await expect(word('admin')).toBeHidden()
          expect(
            (
              await p.request.post('/api/edit', {
                headers: { origin: info.project.use.baseURL },
                data: {},
              })
            ).status(),
          ).toBe(403)
          await click('sign out')
          await L('password-field').waitFor()
          expect((await p.request.get('/api/loads')).status()).toBe(401)
          break
        case 'E1':
          await outOfOrder(p, api)
          await search.pressSequentially('café', { delay: 315 })
          await p.waitForTimeout(1700)
          await expect(p).toHaveURL(/q=caf/)
          await expect(rows).toContainText(/café/i)
          break
        case 'E2':
          for (let state of ['open', 'all', 'open']) {
            await L('select').click()
            await p.locator('c2-list-item[value=' + state + ']').click()
          }
          await expect(p).toHaveURL(/open/)
          await expect(rows).toContainText(/open/i)
          break
        case 'E3':
          await delayResponses(p, api, 700)
          await search.fill('café')
          await p.waitForRequest(api)
          await click('chat')
          await p.waitForTimeout(1100)
          await L('chat-input').waitFor()
          break
        case 'E4':
          await note.fill('draft')
          await p
            .locator('c2-button')
            .filter({ hasText: 'Refresh' })
            .evaluate((e) => e.click())
          await expect(note).toHaveValue('draft')
          break
        case 'E5':
          await note.fill('one')
          await p.locator('c2-sheet c2-button').first().click()
          const n = countRequests(p, '**/api/edit', 'POST')
          await word('save').dblclick()
          expect(n.count).toBe(1)
          break
        case 'E6':
          await delayResponses(p, api, 1200)
          await search.fill('café')
          await L('skeleton').waitFor()
          await shot('pending')
          await expect(rows).toContainText(/café/i)
          break
        case 'E7':
          await failResponses(p, '**/api/edit')
          await note.fill('retain')
          await save()
          await L('sheet c2-banner').waitFor()
          await shot('error')
          if (await word('Back').isVisible()) await click('Back')
          await expect(note).toHaveValue('retain')
          break
        case 'E8':
          await search.fill('café')
          await expect(rows).toContainText(/café/i)
          await expect(p).toHaveURL(/q=caf/)
          await p.waitForTimeout(450)
          await p.goBack()
          await expect(search).toHaveValue('')
          await p.goForward()
          await expect(search).toHaveValue('café')
          break
        case 'E9':
          await search.fill('nonsense992zz')
          await L('status-panel').waitFor()
          await L('search-field button').click()
          await expect(search).toHaveValue('')
          await rows.waitFor()
          break
        case 'E10':
          await edit()
          await L('truncate').waitFor()
          await p.setViewportSize({ width: 375, height: 740 })
          await expectNoHorizontalScroll(p)
          break
        case 'E11':
          const selected = (await (await p.request.get('/api/loads')).json())
            .rows[0]
          const winner = await p.request.post('/api/edit', {
            headers: { origin: info.project.use.baseURL },
            data: { ...selected, note: 'winner' },
          })
          expect(winner.ok()).toBeTruthy()
          await note.fill('stale')
          await save()
          await L('sheet c2-banner').waitFor()
          expect(
            (await (await p.request.get('/api/loads')).json()).rows[0].note,
          ).toBe('winner')
          break
        case 'E12':
          await p.context().clearCookies()
          await note.fill('expired')
          await save()
          await L('password-field').waitFor()
      }
      if (['E11', 'E12'].includes(id)) {
        const anticipated = id === 'E11' ? '409' : '401'
        const index = err.errors.findIndex((s) => s.includes(anticipated))
        if (index >= 0) err.errors.splice(index, 1)
      }
      err.expectNone()
    } finally {
      await shot('end')
    }
  })
