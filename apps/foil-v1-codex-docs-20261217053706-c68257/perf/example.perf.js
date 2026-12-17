import { test } from '@playwright/test'
import { login } from '../e2e/login.js'
import {
  measureLoad,
  measureInteraction,
  measureAnimation,
  measureDuringLoad,
  preparePerf,
} from './helpers.js'
const rows = { selector: 'c2-table[data-ready]', visible: true },
  stamp = { selector: '#count', changed: true, attribute: 'data-stamp' }
const open = (p) => p.locator('#new').click()
const close = async (p) => {
  await p.keyboard.press('Escape')
  await p.waitForTimeout(350)
}
test.use({ actionTimeout: 6000 })
test.beforeEach(async ({ page: p }) => {
  await preparePerf(p)
  await login(p)
  await p.locator(rows.selector).waitFor()
})
test('P1 cold load', async ({ page: p }, info) => measureLoad(p, info, 'P1', '/holds', { until: rows }))
test('P2 press', async ({ page: p }, info) =>
  measureInteraction(p, info, 'P2', {
    reset: async (i) => {
      await p.locator('c2-tree-select').getByRole('button', { name: /Press filter/ }).click()
      await p
        .locator('c2-tree-select input')
        .first()
        .fill('Humber 0' + (1 + (i % 2)))
      await p.locator('c2-tree-select mark').first().waitFor()
    },
    action: () => p.locator('c2-tree-select mark').first().click(),
    until: stamp,
  }))
test('P3 sheet', async ({ page: p }, info) =>
  measureInteraction(p, info, 'P3', {
    reset: () => close(p),
    action: () => open(p),
    until: { selector: 'c2-sheet c2-text-field', visible: true },
  }))
test('P4 type', async ({ page: p }, info) => {
  await open(p)
  await p.locator('c2-sheet c2-text-field input').focus()
  await measureInteraction(p, info, 'P4', {
    action: () => p.keyboard.press('a'),
    until: { selector: 'c2-sheet c2-text-field', attribute: 'data-length', changed: true },
  })
})
test('P5 navigate', async ({ page: p }, info) => {
  const small = p.viewportSize().width < 800
  async function link(route) {
    if (small) await p.getByRole('button', { name: 'Menu', exact: true }).click()
    return p.getByRole('link', { name: new RegExp('^' + route + '$', 'i') }).last()
  }
  let holds
  await measureDuringLoad(p, info, 'P5', {
    reset: async () => {
      await (await link('account')).click()
      await p.locator('c2-card').waitFor()
      holds = await link('holds')
      await p.waitForTimeout(350)
    },
    action: () => holds.click(),
    until: rows,
  })
})
test('P6 refresh', async ({ page: p }, info) =>
  measureDuringLoad(p, info, 'P6', { action: () => p.locator('#refresh').click(), until: stamp }))
test('P7 motion', async ({ page: p }, info) =>
  measureAnimation(p, info, 'P7', { reset: () => close(p), action: () => open(p), durationMs: 800 }))
