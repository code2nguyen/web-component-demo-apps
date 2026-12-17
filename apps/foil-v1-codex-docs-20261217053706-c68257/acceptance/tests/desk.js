import { test, expect } from '@playwright/test'
import {
  snap,
  passwordFor,
  renderedComponents,
  auditHints,
  expectNoSeriousAxe,
  expectNoHorizontalScroll,
} from './helpers.js'
import {
  auditOverflow,
  watchErrors,
  outOfOrder,
  holdResponses,
  delayResponses,
  failResponses,
  countRequests,
} from './chaos.js'
export function desk(p, i, id) {
  p.setDefaultTimeout(4500)
  let go = (x) => p.goto('/' + x),
    field = (r, name) => p.getByRole(r, { name, exact: true }).first(),
    btn = (n) => field('button', n),
    click = (n) =>
      n === 'Press filter'
        ? p
            .getByRole('button', { name: /Press filter/ })
            .first()
            .click()
        : btn(n).click(),
    link = (n) => field('link', n).click(),
    txt = (n) => field('textbox', n),
    q = p.getByRole('searchbox'),
    title = 'Seal ' + crypto.randomUUID().slice(0, 10),
    wait = (n = 350) => p.waitForTimeout(n),
    photo = async (n) => {
      await wait(150)
      console.log(n, await renderedComponents(p), await auditHints(p), await auditOverflow(p))
      await snap(p, i, id, n)
    },
    login = async (user = 'noor') => {
      await go('login')
      await txt('Email').fill(user + '@foil.test')
      await txt('Password').fill(passwordFor(user === 'jo' ? 'lead' : 'operator'))
      await click('Show password')
      await p.locator('c2-password-field').getByRole('button').first().click()
      await click('Sign in')
      await btn('Menu').waitFor()
      await wait()
    },
    fill = async (n = 800) => {
      await txt('Title').fill(title)
      await field('combobox', 'Press').fill('Humber 01')
      await field('option', 'Humber 01').click()
      await p.getByRole('gridcell', { name: /^January/ }).click()
      await field('spinbutton', 'Sheets').fill(String(n))
      await field('spinbutton', 'Defects').fill('2')
    },
    create = async () => {
      await click('New hold')
      await fill()
      await click('Create hold')
      await btn('Add box').waitFor()
    },
    tree = async (n = '01') => {
      await click('Press filter')
      let tree = p.locator('c2-tree')
      await txt('Search').fill('Humber ' + n)
      await wait()
      await p
        .locator('c2-tree:visible c2-tree-item[value="Humber ' + n + '"]')
        .first()
        .click()
    },
    logout = async () => {
      await go('account')
      await click('Sign out')
      await txt('Email').waitFor()
    }
  return {
    go,
    field,
    btn,
    click,
    link,
    txt,
    q,
    title,
    wait,
    photo,
    login,
    fill,
    create,
    tree,
    logout,
  }
}
export const run = (id, fn) =>
  test(id, async ({ page: p, request }, i) => {
    test.setTimeout(80000)
    const d = desk(p, i, id)
    let errors = watchErrors(p)
    try {
      await fn({
        ...d,
        p,
        i,
        request,
        expect,
        snap,
        errors,
        outOfOrder,
        holdResponses,
        delayResponses,
        failResponses,
        countRequests,
        expectNoHorizontalScroll,
        expectNoSeriousAxe,
      })
    } finally {
      if (!p.isClosed()) await d.photo('end').catch(() => {})
    }
    if (id.startsWith('E')) errors.expectNone()
  })
