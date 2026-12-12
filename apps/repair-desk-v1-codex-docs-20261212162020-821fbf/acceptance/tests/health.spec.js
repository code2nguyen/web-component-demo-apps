import { expect, test } from '@playwright/test'
import { expectNoHorizontalScroll, expectNoSeriousAxe, snap } from './helpers.js'

test.describe('Sign in and health', () => {
  test('anonymous visitor is sent to sign-in and the health endpoint answers', async ({
    page,
    request,
  }, testInfo) => {
    await page.goto('/')
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible()
    await expectNoSeriousAxe(page)
    await expectNoHorizontalScroll(page)
    await snap(page, testInfo, 'S0', 'sign-in')
    const response = await request.get('/api/health')
    expect(response.ok()).toBe(true)
  })
})
