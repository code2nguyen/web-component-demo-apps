// Example shape only: replace with one file per case scenario (S1.spec.js, S2.spec.js, ...).
// Follow the scenario steps literally, assert the expected outcome, and save
// screenshots as evidence. Use the `request` fixture for direct API probes.
import { expect, test } from '@playwright/test'
import { expectNoHorizontalScroll, expectNoSeriousAxe, snap } from './helpers.js'

test.describe('S0 example — replace me', () => {
  test('anonymous visitor is sent to sign-in and the health endpoint answers', async ({ page, request }, testInfo) => {
    await page.goto('/')
    await expect(page.getByRole('button',{name:'Sign in'})).toBeVisible()
    await expectNoSeriousAxe(page)
    await expectNoHorizontalScroll(page)
    await snap(page, testInfo, 'S0', 'sign-in')
    const response = await request.get('/api/health')
    expect(response.ok()).toBe(true)
  })
})
