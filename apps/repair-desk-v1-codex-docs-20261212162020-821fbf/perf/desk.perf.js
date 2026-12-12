import { test, expect } from '@playwright/test'
import {
  preparePerf,
  measureLoad,
  measureInteraction,
  measureDuringLoad,
  measureAnimation,
} from './helpers.js'
test('repair queue at scale', async ({ page: p }, info) => {
  const client = await preparePerf(p)
  await client.send('Network.setCacheDisabled', { cacheDisabled: true })
  await p.goto('/')
  await p.locator('input[type=email]').fill('mechanic@example.test')
  await p.locator('input[type=password]').fill('Repair-local-42')
  const click = (name) => p.getByRole('button', { name, exact: true }).click()
  await click('Sign in')
  await expect(p.locator('#count')).toHaveText('5000 repairs')
  const rows = { selector: '.repair', count: 20 }
  await measureLoad(p, info, 'P1', '/', { until: { selector: '.repair', minCount: 20 }, samples: 3 })
  const base = { samples: 15, settleMs: 300 }
  const ready = () => p.locator('#row1').waitFor()
  await measureInteraction(p, info, 'P2', {
    ...base,
    reset: async () => {
      await click('All')
      await expect(p.locator('#count')).toHaveText('5000 repairs')
    },
    action: () => click('Open'),
    until: { selector: '.repair[data-status=Open]', count: 20 },
  })
  const open = () => p.locator('#row1').click()
  const reset = async () => {
    if (await p.locator('dialog').isVisible()) await p.keyboard.press('Escape')
    await ready()
  }
  await measureInteraction(p, info, 'P3', {
    ...base,
    reset,
    action: open,
    until: { selector: 'textarea', visible: true },
  })
  await p.locator('#notes textarea').focus()
  await measureInteraction(p, info, 'P4', {
    ...base,
    action: () => p.keyboard.press('x'),
    until: { selector: '#length', changed: true },
  })
  await reset()
  const during = { samples: 8, settleMs: 350 }
  await measureDuringLoad(p, info, 'P5', {
    ...during,
    reset: () => click('Account'),
    action: () => click('Queue'),
    until: rows,
  })
  await measureDuringLoad(p, info, 'P6', {
    ...during,
    action: () => p.locator('#refresh').click(),
    until: { selector: '#count', attribute: 'data-rev', changed: true },
  })
  await measureAnimation(p, info, 'P7', { reset, action: open, durationMs: 700, samples: 5 })
})
