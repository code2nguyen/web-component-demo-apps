// Example only: write one measurement per interaction in case.json → performance.interactions,
// using its ID. Sign in and reach the screen first; the dataset comes from `npm run seed:perf`.
import { test } from '@playwright/test'
import { measureInteraction, measureLoad, measureScroll, preparePerf } from './helpers.js'

test('performance budgets', async ({ page }, testInfo) => {
  await preparePerf(page)
  await measureLoad(page, testInfo, 'LOAD', '/', { until: { selector: 'c2-button' } })

  // P1 (filter): typing in the filter updates the grid.
  // await measureInteraction(page, testInfo, 'P1', {
  //   reset: () => page.getByLabel('Search').fill(''),
  //   action: i => page.getByLabel('Search').fill(`note ${i}`),
  //   until: { selector: '[role="row"]', changed: true }
  // })

  // P2 (scroll): the virtualized grid scrolls smoothly through 100k rows.
  // await measureScroll(page, testInfo, 'P2', '[role="grid"]', { distance: 40000 })
  void measureInteraction; void measureScroll
})
