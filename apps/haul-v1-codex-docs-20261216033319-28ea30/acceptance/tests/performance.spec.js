import { test } from '@playwright/test'
import {
  preparePerf,
  measureLoad,
  measureInteraction,
  measureDuringLoad,
  measureAnimation,
  measureScroll,
} from './perf-helpers.js'
import { login } from './journeys.js'
test('Independent depot timings', async ({ page: p }, info) => {
  test.setTimeout(560000)
  p.setDefaultTimeout(10000)
  await login(p)
  await preparePerf(p)
  const find = (s) => p.locator(s).first(),
    btn = (name) => p.getByRole('button', { name }).first().click()
  const table = 'c2-table',
    data = {
      selector: '[data-revision]',
      changed: true,
      attribute: 'data-revision',
      timeoutMs: 5000,
    },
    open = () => p.getByRole('gridcell').nth(1).click()
  const checked = async (id, fn) => {
    try {
      await fn()
    } catch (e) {
      console.error(id, e.message)
      await p.goto('/')
      await find(table).waitFor()
    }
  }
  const run = (id, action, until, reset, during = false) =>
    checked(id, () =>
      (during ? measureDuringLoad : measureInteraction)(p, info, id, {
        action,
        until,
        reset,
        samples: during ? 8 : 15,
        warmup: 1,
        settleMs: 250,
      }),
    )
  await measureLoad(p, info, 'P1', '/', {
    until: { selector: table },
    samples: 3,
  })
  await run(
    'P5',
    () => find('c2-search-field input').press('a'),
    { selector: 'c2-search-field', changed: true, attribute: 'data-query' },
    () => find('c2-search-field input').focus(),
  )
  await p.goto('/')
  await find(table).waitFor()
  await run('P3', () => btn('Weight'), data)
  await run('P7', () => btn('Refresh'), data, null, true)
  await run(
    'P2',
    (i) =>
      find('c2-list-item[value=' + (i % 2 ? 'closed' : 'open') + ']').click(),
    data,
    () => find('c2-select').click(),
  )
  await run(
    'P12',
    () => p.keyboard.press('Control+k'),
    { selector: 'c2-command', visible: true },
    async () => {
      await p.keyboard.press('Escape')
      await p.waitForTimeout(300)
    },
  )
  await p.keyboard.press('Escape')
  await p.waitForTimeout(300)
  const discard = async () => {
    if (await find('c2-textarea').isVisible()) {
      await btn('Discard')
      await p.getByText('Discard edits', { exact: true }).first().click()
      await p.waitForTimeout(300)
    }
  }
  await run('P4', open, { selector: 'c2-textarea', visible: true }, discard)
  await checked('P8', () =>
    measureAnimation(p, info, 'P8', {
      action: open,
      reset: discard,
      samples: 3,
    }),
  )
  await run(
    'P11',
    () => find('c2-textarea textarea').press('x'),
    { selector: 'c2-textarea', attribute: 'data-note', changed: true },
    async () => {
      if (!(await find('c2-textarea').isVisible())) await open()
      await find('c2-textarea textarea').focus()
    },
  )
  await discard()
  await run(
    'P6',
    () => btn(/^Chat$/),
    { selector: 'c2-chat-message-list', visible: true },
    async () => {
      await btn(/^Loads$/)
      await find(table).waitFor()
    },
    true,
  )
  await btn(/^Loads$/)
  await find(table).waitFor()
  await run(
    'P10',
    () => btn('Flag selected'),
    { selector: '[data-flags]', changed: true, attribute: 'data-flags' },
    async (i) => {
      if (i) {
        await p.getByText('Undo', { exact: true }).first().click()
        await p.waitForTimeout(150)
      }
      for (const j of [0, 1])
        await p.getByRole('checkbox', { name: 'Select row' }).nth(j).click()
    },
  )
  await checked('P9', async () => {
    await btn(/^List$/)
    await find('c2-virtual-list').waitFor({ state: 'attached', timeout: 45000 })
    await p.waitForTimeout(400)
    await find('c2-virtual-list').evaluate((el) => {
      const scroller = [el, ...el.shadowRoot.querySelectorAll('*')].find(
        (x) => x.scrollHeight > x.clientHeight + 1500,
      )
      scroller.dataset.scroller = 'true'
    })
    await measureScroll(p, info, 'P9', '[data-scroller]', {
      durationMs: 3000,
      repeats: 5,
      distance: 7000,
    })
  })
})
