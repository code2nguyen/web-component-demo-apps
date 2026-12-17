import { chromium } from '@playwright/test'
import { preparePerf, measureInteraction } from './perf-helpers.js'
import { login } from './journeys.js'
const browser = await chromium.launch({
  executablePath: process.env.C2N_CHROMIUM_PATH,
})
try {
  const viewport = { width: 1280, height: 720 }
  const p = await browser.newPage({
    baseURL: 'http://127.0.0.1:4173',
    viewport,
  })
  p.setDefaultTimeout(7500)
  await login(p)
  await preparePerf(p)
  await p.reload()
  await p.locator('c2-table').waitFor()
  const info = { project: { name: 'desktop', use: { viewport } } }
  await measureInteraction(p, info, 'P4', {
    action: () => p.getByRole('gridcell').nth(1).click(),
    until: { selector: 'c2-textarea', visible: true },
    reset: async () => {
      if (!(await p.locator('c2-textarea').isVisible())) return
      await p.getByRole('button', { name: 'Discard', exact: true }).click()
      await p.getByText('Discard edits', { exact: true }).first().click()
      await p.waitForTimeout(300)
    },
    samples: 15,
    warmup: 1,
    settleMs: 250,
  })
} finally {
  await browser.close()
}
