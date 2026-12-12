import { test, expect } from '@playwright/test'
import { login } from './workshop.js'
import {
  preparePerf,
  measureInteraction,
  measureAnimation,
  measureLoad,
  measureDuringLoad,
} from './perf-helpers.js'
import { snap, expectNoHorizontalScroll } from './helpers.js'
test('P1–P7 5000 repairs', async ({ page: p }, info) => {
  test.skip(!process.env.C2N_PERF_JSON)
  test.setTimeout(155000)
  await preparePerf(p)
  await login(p)
  const click = (name) => p.getByRole('button', { name, exact: typeof name === 'string' }).click(),
    rows = { selector: '.repair', minCount: 20 },
    open = () => click('#1'),
    close = async () => {
      if (await p.getByRole('dialog').isVisible()) {
        await p.keyboard.press('Escape')
        await p.getByRole('dialog').waitFor({ state: 'hidden' })
      }
    }
  await expect(p.locator('#count')).toContainText('5000')
  if (info.project.name !== 'desktop') {
    await click('Open')
    await p.locator('.repair').first().waitFor()
    await click(/Refresh/)
    await open()
    await p.getByRole('textbox', { name: 'Work notes' }).fill('Checking 5000')
    await p.setViewportSize({ width: 540, height: 375 })
    await p.setViewportSize({ width: 375, height: 740 })
    await expectNoHorizontalScroll(p)
    await snap(p, info, 'P', 'large')
    return
  }
  const opts = { samples: 15, warmup: 1, settleMs: 450 },
    during = { samples: 8, settleMs: 500 }
  await measureLoad(p, info, 'P1', p.url(), { until: rows, samples: 3 })
  await measureInteraction(p, info, 'P2', {
    ...opts,
    reset: async () => {
      await click('All')
      await expect(p.locator('#count')).toContainText('5000')
    },
    action: () => click('Open'),
    until: { selector: '.repair[data-status="Open"]', count: 20 },
  })
  await measureInteraction(p, info, 'P3', {
    ...opts,
    reset: close,
    action: open,
    until: { selector: '#notes', visible: true },
  })
  await p.getByRole('textbox', { name: 'Work notes' }).focus()
  await measureInteraction(p, info, 'P4', {
    ...opts,
    action: () => p.keyboard.press('x'),
    until: { selector: '#length', changed: true },
  })
  await close()
  await measureDuringLoad(p, info, 'P5', {
    ...during,
    reset: () => click('Account'),
    action: () => click('Queue'),
    until: rows,
  })
  await measureDuringLoad(p, info, 'P6', {
    ...during,
    action: () => click(/Refresh/),
    until: { selector: '#count', changed: true, attribute: 'data-rev' },
  })
  await measureAnimation(p, info, 'P7', { action: open, reset: close, samples: 5 })
})
