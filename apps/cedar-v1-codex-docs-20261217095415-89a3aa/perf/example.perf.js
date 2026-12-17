import { test, expect } from '@playwright/test'
import { login, input, button } from '../e2e/desk.js'
import {
  preparePerf,
  measureInteraction,
  measureLoad,
  measureScroll,
  measureAnimation,
  measureDuringLoad,
} from './helpers.js'
const visible = (selector) => ({ selector, visible: true, shadowPath: [] })
for (let n = 1; n <= 12; n++)
  test('P' + n + ' Cedar', async ({ page: p }, info) => {
    p.setDefaultTimeout(12000)
    await login(p, 'noor', '/home')
    await preparePerf(p)
    await p.goto(n === 11 ? '/new' : '/requests')
    const id = 'P' + n,
      table = p.locator('.queue[data-ready]'),
      field = input(p, n === 11 ? 'text-field' : 'search-field')
    const row = p.getByRole('gridcell').nth(1)
    if (n !== 11) await table.waitFor()
    const open = () => row.click()
    const close = async () => {
      if (await p.locator('#subject').count()) {
        await p.keyboard.press('Escape')
        await p.locator('#subject').waitFor({ state: 'detached' })
        await table.waitFor()
      }
    }
    const measure = (action, until, reset) =>
      measureInteraction(p, info, id, { samples: 15, action, until, reset })
    const load = (action, until, reset) =>
      measureDuringLoad(p, info, id, { samples: 8, action, until, reset })
    const changed = {
      ...visible('.queue[data-ready]'),
      attribute: 'data-first',
      changed: true,
    }
    if (n === 1)
      await measureLoad(p, info, id, '/requests', {
        until: visible('.queue[data-ready]'),
        samples: 3,
      })
    if (n === 2)
      await measure(
        () => field.press('e'),
        visible('.queue[data-ready][data-query="cafe"]'),
        async () => {
          await field.fill('caf')
          await p.locator('.queue[data-ready][data-query="caf"]').waitFor()
          await field.press('End')
        },
      )
    if (n === 3) await measure(() => button(p, 'Title').click(), changed)
    if (n === 4) await measure(open, visible('#subject'), close)
    if (n === 5 || n === 11)
      await measure(
        () => field.press('a'),
        {
          selector: 'input:valid:not(:placeholder-shown)',
          shadowPath: [n === 11 ? 'c2-text-field' : 'c2-search-field'],
          visible: true,
        },
        async () => {
          await field.fill('')
          await field.focus()
          await p.waitForTimeout(300)
        },
      )
    if (n === 6)
      await load(
        () => p.locator('a[href="/home"]').click(),
        visible('.hero .big'),
        async () => {
          if (!(await table.count())) {
            await p.getByRole('link', { name: /Open requests/ }).click()
            await table.waitFor()
          }
          if (!(await p.locator('a[href="/home"]').isVisible())) {
            await p.getByRole('button', { name: 'Navigation' }).click()
            await p.locator('a[href="/home"]').waitFor()
          }
        },
      )
    if (n === 7)
      await load(
        () =>
          p
            .locator('c2-pagination')
            .getByRole('button', { name: /next/i })
            .first()
            .click(),
        changed,
        async () => {
          if (await p.locator('.queue[data-page="2"]').count()) {
            await p
              .locator('c2-pagination')
              .getByRole('button', { name: /prev/i })
              .first()
              .click()
            await p.locator('.queue[data-ready][data-page="1"]').waitFor()
          }
        },
      )
    if (n === 8)
      await measureAnimation(p, info, id, {
        action: open,
        reset: close,
        durationMs: 800,
      })
    if (n === 9)
      await measureScroll(p, info, id, '[part~="viewport"]', { distance: 2900 })
    if (n === 10) {
      const available = p.getByRole('row').filter({ hasNotText: '★' })
      const checks = available.getByRole('checkbox', {
        name: 'Select row',
        exact: true,
      })
      const pins = p.locator('[part~=cell-mark]').filter({ hasText: '★' })
      const before = await pins.count()
      await checks.first().click()
      await checks.nth(1).click()
      const resetPins = async () => {
        await Promise.all([
          p.waitForResponse('**/api/pin'),
          p.locator('c2-toast').getByText('Undo').click(),
        ])
        await expect(pins).toHaveCount(before)
        await p.locator('c2-toast').waitFor()
      }
      await measure(
        async () => {
          await button(p, 'Pin selected').click()
          await expect(pins).toHaveCount(before + 2)
        },
        {
          selector: '[part~=cell-mark]',
          text: '★',
          changed: true,
          shadowPath: ['c2-table'],
        },
        async (i) => {
          if (i) await resetPins()
        },
      )
      await resetPins()
    }
    if (n === 12)
      await measure(
        () => p.locator('#commands').click(),
        visible('c2-command-item'),
        async () => {
          if (await p.locator('c2-command').isVisible()) {
            await p.keyboard.press('Escape')
            await p.locator('c2-command').waitFor({ state: 'hidden' })
          }
        },
      )
  })
