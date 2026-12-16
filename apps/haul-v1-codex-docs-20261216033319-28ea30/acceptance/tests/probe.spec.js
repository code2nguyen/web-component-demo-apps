import { test, expect } from '@playwright/test'
import { login } from './journeys.js'
import {
  snap,
  expectNoSeriousAxe,
  auditHints,
  renderedComponents,
} from './helpers.js'
test('inspect', async ({ page: p }, info) => {
  p.setDefaultTimeout(4500)
  await login(p, 'admin')
  await p.waitForTimeout(500)
  console.log(
    await p
      .locator('c2-table')
      .ariaSnapshot()
      .then((t) => t.slice(0, 600)),
  )
  for (const name of [
    'Loads',
    'Shifts',
    'Chat',
    'Capacity',
    'Insights',
    'Account',
    'Admin',
  ]) {
    await p.locator('.tabs c2-button').filter({ hasText: name }).click()
    await p.waitForTimeout(500)
    await snap(p, info, 'audit', name)
    console.log(
      name,
      await auditHints(p),
      await renderedComponents(p),
      await p.evaluate(() => document.documentElement.scrollWidth),
    )
  }
  await expectNoSeriousAxe(p)
})
