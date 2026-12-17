import { test } from '@playwright/test'
import { desk } from './desk.js'
import {
  preparePerf,
  measureInteraction,
  measureDuringLoad,
  measureAnimation,
  measureLoad,
} from './perf-helpers.js'
test('Independent holds performance', async ({ page: p }, i) => {
  test.skip(!process.env.C2N_PERF_JSON || i.project.name !== 'desktop')
  test.setTimeout(360000)
  await preparePerf(p)
  let { login, click, link, go, wait, txt, btn } = desk(p, i, 'performance')
  await login()
  let grid = { selector: '#grid[data-ready]', visible: true },
    stamp = { selector: '#count', changed: true, attribute: 'data-stamp' },
    open = () => click('New hold'),
    close = async () => {
      if (await txt('Title').isVisible()) {
        await click('Close')
        await wait(400)
      }
    }
  let check = async (fn) => {
    try {
      await fn()
    } catch (e) {
      console.error(e.message.slice(0, 200))
    }
  }
  await check(() => measureLoad(p, i, 'P1', '/holds', { until: grid }))
  await check(() =>
    measureInteraction(p, i, 'P2', {
      reset: async (n) => {
        await p.locator('c2-tree-select').getByRole('button').first().click()
        await txt('Search').fill('Humber ' + (n % 2 ? '01' : '02'))
        await wait(200)
      },
      action: () =>
        p.locator('c2-tree:visible c2-tree-item[value^="Humber "]:visible').first().click(),
      until: stamp,
      settleMs: 250,
    }),
  )
  await go('holds')
  await p.locator('#grid').waitFor()
  await check(() =>
    measureInteraction(p, i, 'P3', {
      reset: close,
      action: open,
      until: { selector: 'c2-text-field[aria-label="Title"]', visible: true },
      settleMs: 350,
    }),
  )
  if (!(await txt('Title').isVisible())) await open()
  await check(() =>
    measureInteraction(p, i, 'P4', {
      reset: async () => txt('Title').focus(),
      action: () => p.keyboard.press('A'),
      until: {
        selector: 'c2-text-field[aria-label="Title"]',
        attribute: 'data-length',
        changed: true,
      },
      settleMs: 200,
    }),
  )
  await close()
  await check(() =>
    measureDuringLoad(p, i, 'P5', {
      reset: async () => {
        await go('account')
        await btn('Sign out').waitFor()
      },
      action: () => link('Holds'),
      until: grid,
      settleMs: 300,
    }),
  )
  await go('holds')
  await p.locator('#grid').waitFor()
  await check(() =>
    measureDuringLoad(p, i, 'P6', {
      action: () => click('Refresh holds'),
      until: stamp,
      settleMs: 300,
    }),
  )
  await check(() => measureAnimation(p, i, 'P7', { reset: close, action: open }))
})
