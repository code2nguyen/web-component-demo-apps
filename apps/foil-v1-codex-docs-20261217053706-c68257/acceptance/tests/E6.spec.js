import { run } from './desk.js'
run('E6', async ({ click, wait, photo, login, p, expect, holdResponses }) => {
  await login()
  const pattern = '**/api/holds**'
  let h = await holdResponses(p, pattern)
  await click('Refresh holds')
  await wait(400)
  await photo('loading')
  expect(h.held).toBeTruthy()
  await expect(
    p.locator('c2-skeleton:visible,c2-spinner:visible,c2-working-indicator:visible').first(),
  ).toBeVisible({ timeout: 600 })
  h.release()
  await wait()
  await expect(p.getByRole('row').nth(1)).toBeVisible()
})
