// One screenshot per screen in case.json, on desktop and at 375px, with the
// seeded data. For each screen ID add a function to `open` that signs in as a
// suitable seed account and brings the page to that screen in a representative
// state: a routed screen through its own URL (a real record for routes with
// parameters), an overlay by opening it on its screen. Do not capture loading
// or empty states here; those belong to the scenario tests.
import { readFileSync } from 'node:fs'
import { test } from '@playwright/test'
import { captureScreen } from './screens.js'

const screens = JSON.parse(readFileSync(new URL('../case.json', import.meta.url), 'utf8')).ui.screens

const open = {
  // 'sign-in': async page => { await page.goto('/sign-in') },
}

for (const screen of screens) {
  test(`screen ${screen.id}`, async ({ page }, testInfo) => {
    if (!open[screen.id]) throw new Error(`e2e/screens.spec.js: add open['${screen.id}'] to show this screen`)
    await open[screen.id](page)
    await captureScreen(page, testInfo, screen.id)
  })
}
