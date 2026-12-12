import { test, expect } from '@playwright/test'
import {
  apiBase,
  passwordFor,
  expectNoHorizontalScroll,
  expectNoSeriousAxe,
  snap,
} from './helpers.js'
import { watchErrors, auditOverflow } from './chaos.js'
const cache = {}
export async function login(p, role = 'mechanic', reuse = true) {
  if (reuse && cache[role]) {
    await p.context().addCookies(cache[role])
    await p.goto('/')
  } else {
    await p.goto('/')
    await p.getByRole('textbox', { name: 'Email' }).fill(role + '@example.test')
    await p.locator('input[type=password]').fill(passwordFor(role))
    await p.getByRole('button', { name: 'Sign in' }).press('Enter')
  }
  await p.locator('.repair').first().waitFor()
  if (reuse) cache[role] = await p.context().cookies()
}
export function journey(id, role, action) {
  test(id, async ({ page: p, request }, info) => {
    p.setDefaultTimeout(4500)
    const errors = watchErrors(p),
      b = (name) => p.getByRole('button', { name, exact: typeof name === 'string' }),
      hit = (n) => b(n).press('Enter'),
      q = p.getByRole('searchbox'),
      d = p.getByRole('dialog'),
      field = (name) => p.getByRole('textbox', { name }),
      notes = field('Work notes'),
      save = () => hit('Save changes'),
      read = async (n) => (await p.request.get('/api/tickets/' + n)).json(),
      post = async (path, data) =>
        (
          await p.request.post('/api/tickets/' + path, { headers: { Origin: apiBase }, data })
        ).status(),
      rows = p.locator('.repair'),
      first = async () => Number(await rows.first().getAttribute('data-id')),
      open = async (n) => {
        await hit('#' + n)
        await expect(d).toBeVisible()
      },
      close = async () => {
        await p.keyboard.press('Escape')
        await expect(d).toBeHidden()
      },
      shot = async (name) => {
        await p.waitForTimeout(300)
        await snap(p, info, id, name)
        await expectNoHorizontalScroll(p)
        console.log(name, await auditOverflow(p))
      },
      list = /\/api\/tickets(\?|$)/,
      search = async (term) => {
        const response = p.waitForResponse(list)
        await q.fill(term)
        await response
        await p.waitForTimeout(100)
      }
    if (role) await login(p, role)
    await action({
      p,
      b,
      hit,
      q,
      d,
      field,
      notes,
      save,
      read,
      post,
      rows,
      first,
      open,
      close,
      shot,
      list,
      search,
      request,
      mobile: info.project.name !== 'desktop',
    })
    await expectNoHorizontalScroll(p)
    if (id.startsWith('E')) errors.expectNone()
  })
}
