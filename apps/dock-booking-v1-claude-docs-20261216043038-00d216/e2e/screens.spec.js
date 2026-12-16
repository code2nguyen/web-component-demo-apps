// One screenshot per screen in case.json, on desktop and at 375px, with the
// seeded data. For each screen ID add a function to `open` that signs in as a
// suitable seed account and brings the page to that screen in a representative
// state: a routed screen through its own URL (a real record for routes with
// parameters), an overlay by opening it on its screen. Do not capture loading
// or empty states here; those belong to the scenario tests.
import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { captureScreen } from './screens.js'
import { bookings, get, signIn, siteDate } from './helpers.js'

const screens = JSON.parse(readFileSync(new URL('../case.json', import.meta.url), 'utf8')).ui.screens

const firstId = async (page, query) => (await bookings(page, query))[0].id
const open = {
  'sign-in': async page => { await page.goto('/sign-in'); await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible() },
  overview: async page => { await signIn(page, 'ingrid'); await expect(page.getByText('Requests waiting for an answer')).toBeVisible() },
  planner: async page => { await signIn(page, 'ingrid', '/planner?door=4'); await expect(page.locator('c2-week-planner [part~=event], c2-week-planner').first()).toBeVisible(); await page.waitForTimeout(600) },
  'booking-sheet': async page => {
    await signIn(page, 'ingrid')
    const week = (await get(page, `/planner?door=4&week=${siteDate()}`)).rows
    await page.goto(`/planner?door=4&booking=${week.find(b => b.status === 'confirmed')?.id ?? week[0].id}`)
    await expect(page.locator('c2-sheet').getByText('Open the full booking')).toBeVisible()
  },
  'day-sheet': async page => { await signIn(page, 'kwame', `/day/${siteDate()}`); await expect(page.getByRole('heading', { name: 'In the yard' })).toBeVisible() },
  bookings: async page => { await signIn(page, 'ingrid', '/bookings'); await expect(page.locator('c2-table').getByText('BK-').first()).toBeVisible() },
  'booking-new': async page => { await signIn(page, 'ingrid', '/bookings/new'); await expect(page.getByRole('heading', { name: 'New booking' })).toBeVisible() },
  'booking-detail': async page => { await signIn(page, 'ingrid'); await page.goto(`/bookings/${await firstId(page, `status=confirmed&q=WGM%205121K`)}`); await expect(page.getByRole('heading', { name: 'Dock crew checklist' })).toBeVisible(); await expect(page.locator('c2-timeline-item').first()).toBeVisible() },
  'decline-dialog': async page => {
    await signIn(page, 'ingrid')
    await page.goto(`/bookings/${await firstId(page, `status=requested&loadType=frozen&sort=start&dir=asc&from=${siteDate(1)}`)}`)
    await page.locator('c2-icon-button[aria-label^="More actions"]').click()
    await page.locator('c2-menu-item', { hasText: 'Decline request' }).click()
    await expect(page.locator('c2-modal').getByText('Reason for the carrier')).toBeVisible()
  },
  'booking-edit': async page => { await signIn(page, 'ingrid'); await page.goto(`/bookings/${await firstId(page, `status=confirmed&loadType=chilled&sort=start&dir=asc&from=${siteDate(1)}`)}/edit`); await expect(page.getByRole('heading', { name: /^Edit BK-/ })).toBeVisible() },
  messages: async page => { await signIn(page, 'ingrid', '/messages'); await expect(page.locator('c2-master-detail c2-list-item').first()).toBeVisible() },
  conversation: async page => {
    await signIn(page, 'zofia')
    const rows = (await get(page, '/conversations?limit=60')).rows
    await page.goto(`/messages/${rows.find(r => r.messageCount > 3 && r.messageCount < 40)?.id ?? rows[0].id}`)
    await expect(page.locator('c2-chat-message').first()).toBeVisible()
  },
  detention: async page => { await signIn(page, 'ingrid', '/detention'); await expect(page.locator('c2-table.aging').getByText('Noordzee Reefer Logistics B.V.').first()).toBeVisible() },
  'charges-sheet': async page => { await signIn(page, 'ingrid', '/detention?carrier=4&bucket=31-60'); await expect(page.locator('c2-sheet c2-table').getByText('BK-').first()).toBeVisible() },
  turnaround: async page => { await signIn(page, 'ingrid', '/turnaround'); await expect(page.getByText('Median time on site')).toBeVisible(); await page.waitForTimeout(1200) },
  notifications: async page => { await signIn(page, 'ingrid', '/notifications'); await expect(page.locator('c2-notification-center')).toBeVisible() },
  settings: async page => { await signIn(page, 'ingrid', '/settings'); await expect(page.getByRole('heading', { name: 'Regional format' })).toBeVisible() },
  account: async page => { await signIn(page, 'ingrid', '/account'); await expect(page.getByRole('heading', { name: 'Active sessions' })).toBeVisible(); await expect(page.getByText('This device', { exact: true })).toBeVisible() }
}

for (const screen of screens) {
  test(`screen ${screen.id}`, async ({ page }, testInfo) => {
    if (!open[screen.id]) throw new Error(`e2e/screens.spec.js: add open['${screen.id}'] to show this screen`)
    await open[screen.id](page)
    // An overlay belongs to the viewport: keep the capture to the viewport so the sheet or dialog is shown whole over its screen.
    if (['booking-sheet', 'decline-dialog', 'charges-sheet'].includes(screen.id)) { await page.addStyleTag({ content: 'html, body, #root, c2-app-shell { height: 100vh !important; max-height: 100vh !important; overflow: hidden !important; }' }); await page.waitForTimeout(400) }
    else {
      // A long screen is captured in a viewport as tall as the screen, so what sticks to the edge of the viewport (bottom navigation, the phone action bar) is drawn once, at the edge.
      const height = await page.evaluate(() => document.documentElement.scrollHeight)
      const size = page.viewportSize()
      if (height > size.height) { await page.setViewportSize({ width: size.width, height }); await page.waitForTimeout(500) }
    }
    await captureScreen(page, testInfo, screen.id)
  })
}
