import { test } from '@playwright/test'
import { run } from './desk.js'
run('S2', async ({ go, link, title, photo, login, create, p, i, expect }) => {
  if (i.project.name === 'mobile-375' && !process.env.FRESH_ANA)
    test.skip(
      true,
      'First-run persona consumed by desktop. Run this project separately after fresh seed.',
    )
  await login('ana')
  await photo('empty')
  await expect(p.locator('c2-status-panel:visible').first()).toBeVisible()
  await create()
  await go('holds')
  await expect(p.getByRole('link', { name: title })).toBeVisible()
})
