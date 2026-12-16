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
    p.setDefaultTimeout(4000)
    const err = watchErrors(p),
      L = (s) => p.locator('c2-' + s).first(),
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
        const code = fs
          .readFileSync(process.env.MAIL_FILE, 'utf8')
          .match(/\b\d{6}\b/g)
          .at(-1)
        for (const digits of ['000000', code]) {
          await L('otp-input input').fill(digits)
          await L('password-field input').fill('Another918!')
          await p.locator('c2-form c2-button').click()
          await p.waitForTimeout(300)
        }
        await expect(p.locator('h1')).toHaveText('Sign in')
        return
      }
      await login(
        p,
        id === 'S10' ? 'admin' : id === 'S11' ? 'viewer' : 'dispatcher',
      )
      if (await word('dismiss|skip tour').isVisible())
        await click('dismiss|skip tour')
      await search.waitFor()
      const open = /^E(4|5|7|11|12)$/.test(id)
      if (open) await edit()
      switch (id) {
        case 'S1':
          await p.reload()
          await search.waitFor()
          await shot('home')
          await L('icon-button').hover()
          await click('Help')
          await key('Escape')
          await key('Control+k')
          await L('command').waitFor()
          await click('Loads')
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
          await shot('sorted')
          await edit()
          await L('truncate').click()
          await click('Discard')
          await click('Discard edits')
          await click('list')
          await L('virtual-list').hover()
          await p.mouse.wheel(0, 800)
          await L('search-field button').click()
          await expect(search).toHaveValue('')
          await search.fill('zzz999xxx')
          await L('status-panel').waitFor()
          await failResponses(p, api)
          await search.fill('a')
          await click('retry')
          await L('virtual-list').waitFor()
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
          await L('confirm-dialog').waitFor()
          await click('Discard edits')
          await edit()
          await note.fill('Dispatch note')
          await save()
          await p.reload()
          await edit()
          await expect(note).toHaveValue('Dispatch note')
          break
        case 'S4':
          for (let i of [0, 1])
            await p.getByRole('checkbox', { name: 'Select row' }).nth(i).click()
          await click('flag')
          await click('undo')
          await p.reload()
          await expect(rows).not.toContainText('Flagged')
          await L('todo-list').click()
          await p.reload()
          await expect(L('todo-list [aria-checked=true]')).toBeVisible()
          break
        case 'S5':
          await click('week|shifts')
          await shot('week')
          await L('date-strip').click()
          await L('text-field input').fill('Depot shift')
          await click('Add shift')
          await word('Depot shift').dragTo(days, {
            targetPosition: { x: 120, y: 220 },
          })
          await word('Depot shift').click()
          await key('ArrowDown')
          await key('Enter')
          await p.reload()
          await click('Shifts')
          await expect(word('Depot shift')).toBeVisible()
          break
        case 'S6':
          await click('chat')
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
          await L('reaction-bar button').click()
          await p.reload()
          await click('Chat')
          await expect(word(msg)).toBeVisible()
          await L('notification-center').click()
          await L('relative-time').waitFor()
          await peer.close()
          break
        case 'S7':
          await click('capacity|worksheet')
          await shot('capacity')
          await L('spreadsheet').click()
          await key('Control+Home')
          await p.keyboard.type('2')
          await key('Tab')
          await p.keyboard.type('3')
          await key('Tab')
          await p.keyboard.type('=A1+B1')
          await key('Enter')
          await p.reload()
          await click('Capacity')
          await expect(L('spreadsheet')).toContainText('5')
          break
        case 'S8':
          await click('insights')
          await shot('insights')
          await L('aging-table').waitFor()
          await L('boxplot-chart').waitFor()
          await L('toggletip').click()
          const dl = p.waitForEvent('download')
          await click('export')
          await L('working-indicator').waitFor()
          expect(
            JSON.parse(fs.readFileSync(await (await dl).path())),
          ).toBeTruthy()
          break
        case 'S9':
          await click('account')
          await shot('account')
          await L('theme-select').click()
          await click('dark')
          await L('image-uploader input').setInputFiles(
            '../review/screenshots/S9-' + info.project.name + '-account.png',
          )
          await click('save')
          await p.reload()
          await click('Account')
          await expect(p.getByAltText('Profile')).toBeVisible()
          await L('timeline').waitFor()
          await L('json-viewer').waitFor()
          break
        case 'S10':
          await click('admin')
          await shot('admin')
          await L('json-form input').fill('Dock ten')
          await L('mask-input input').fill('3456')
          await L('key-value-editor input').fill('route')
          await click('save')
          await p.reload()
          await click('Admin')
          await expect(L('json-form input')).toHaveValue('Dock ten')
          await L('secret-field button').click()
          await L('copy-button').click()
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
          expect((await p.request.get('/api/loads')).status()).toBe(401)
          break
        case 'E1':
          await outOfOrder(p, api)
          await search.pressSequentially('café', { delay: 120 })
          await p.waitForTimeout(1700)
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
          await expect(note).toHaveValue('retain')
          break
        case 'E8':
          await search.fill('café')
          await expect(rows).toContainText(/café/i)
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
          const other = await p.context().newPage()
          await other.goto('/')
          await other.getByRole('gridcell').nth(1).click()
          await other.locator('c2-textarea textarea').fill('other')
          await other
            .getByText(/review|next/i)
            .first()
            .click()
          await other.getByText('Save').click()
          await note.fill('stale')
          await save()
          await L('banner').waitFor()
          break
        case 'E12':
          await p.context().clearCookies()
          await note.fill('expired')
          await save()
          await L('password-field').waitFor()
      }
      err.expectNone()
    } finally {
      await shot('end')
    }
  })
