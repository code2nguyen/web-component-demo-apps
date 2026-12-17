// Example only: write one measurement per interaction in case.json → performance.interactions,
// using its ID and the helper that matches its kind. Sign in and reach the screen first;
// the dataset comes from `npm run seed:perf`.
//   input, open, filter, sort, bulk, drag → measureInteraction
//   navigate, refresh                     → measureDuringLoad (also probes input delay while loading)
//   animation                             → measureAnimation (frames + animated properties)
//   scroll                                → measureScroll
//   load                                  → measureLoad
import { test } from '@playwright/test'
import { measureAnimation, measureDuringLoad, measureInteraction, measureLoad, measureScroll, preparePerf } from './helpers.js'

test('performance budgets', async ({ page }, testInfo) => {
  await preparePerf(page)
  // Mark the host ready only after the first rows render. Scope the selector to
  // the document so polling does not visit every cell and unrelated shadow root.
  await measureLoad(page, testInfo, 'LOAD', '/', { until: { selector: 'c2-table[data-ready]', shadowPath: [], visible: true } })
  // For an internal input use { shadowPath: ['c2-text-field'], selector: 'input', visible: true }.
  // A single CSS selector cannot cross a shadow boundary.

  // P2 (filter): choosing a category updates rows and totals.
  // await measureInteraction(page, testInfo, 'P2', {
  //   reset: () => page.getByLabel('Category').selectOption(''),
  //   action: i => page.getByLabel('Category').selectOption(['travel', 'meals'][i % 2]),
  //   until: { selector: '[role="row"]', changed: true }
  // })

  // P9 (refresh): a background refresh brings new data while the user keeps working.
  // await measureDuringLoad(page, testInfo, 'P9', {
  //   action: () => page.getByRole('button', { name: 'Refresh' }).click(),
  //   until: { selector: '[data-testid="last-refreshed"]', shadowPath: [], changed: true }
  // })

  // P10 (animation): the detail drawer slides in.
  // await measureAnimation(page, testInfo, 'P10', {
  //   reset: () => page.keyboard.press('Escape'),
  //   action: () => page.getByRole('row').nth(1).click(),
  //   durationMs: 800
  // })

  // P11 (scroll): the virtualized grid scrolls smoothly.
  // await measureScroll(page, testInfo, 'P11', '[role="grid"]', { distance: 40000 })
  void measureInteraction; void measureDuringLoad; void measureAnimation; void measureScroll
})
