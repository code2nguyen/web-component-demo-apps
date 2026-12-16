import { chromium } from '@playwright/test'
import { preparePerf, measureScroll } from './perf-helpers.js'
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
  p.setDefaultTimeout(25000)
  await login(p)
  await preparePerf(p)
  await p.goto('/?list=1')
  await p.locator('c2-virtual-list').waitFor({ state: 'attached' })
  await p.waitForTimeout(1000)
  const target = await p.locator('c2-virtual-list').evaluate((el) => {
    const visit = (e) => [
      e,
      ...[...e.children, ...(e.shadowRoot?.children ?? [])].flatMap(visit),
    ]
    const matches = visit(el).filter(
      (e) => e.scrollHeight > e.clientHeight + 1500 && e.clientHeight > 0,
    )
    const scroll =
      matches.find((e) =>
        ['auto', 'scroll'].includes(getComputedStyle(e).overflowY),
      ) || matches[0]
    if (scroll) scroll.dataset.scroller = 'true'
    return matches.map((e) => [
      e.localName,
      e.clientHeight,
      e.scrollHeight,
      getComputedStyle(e).overflowY,
    ])
  })
  console.log(target)
  await measureScroll(
    p,
    { project: { name: 'desktop', use: { viewport } } },
    'P9',
    '[data-scroller]',
    { durationMs: 3000, repeats: 2, distance: 7000 },
  )
} finally {
  await browser.close()
}
