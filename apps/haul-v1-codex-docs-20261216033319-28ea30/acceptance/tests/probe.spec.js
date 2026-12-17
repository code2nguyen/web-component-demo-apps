import { test, expect } from '@playwright/test'
import { login } from './journeys.js'
import {
  snap,
  expectNoSeriousAxe,
  auditHints,
  renderedComponents,
} from './helpers.js'
test('inspect', async ({ page: p }, info) => {
  test.setTimeout(150000)
  p.setDefaultTimeout(10000)
  const issues = []
  const axe = async (name) => {
    try {
      await expectNoSeriousAxe(p)
      console.log(name, 'axe passed')
    } catch (e) {
      issues.push([name, e.message.slice(0, 2000)])
      console.log(name, 'axe', e.message.slice(0, 900))
    }
  }
  await p.goto('/')
  await p.locator('c2-password-field').waitFor()
  await axe('access')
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
    await axe(name)
    console.log(
      name,
      await auditHints(p),
      await renderedComponents(p),
      await p.evaluate(() => document.documentElement.scrollWidth),
    )
  }
  expect(issues).toEqual([])
})
