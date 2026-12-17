// Starter smoke test. Keep the accessibility, keyboard and overflow checks, and
// add one spec per acceptance scenario and edge case in case.json (name tests
// after their IDs, e.g. "S1 ..." or "E2 ..."). Edge-case helpers are in chaos.js.
import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { expectNoOverflow } from './chaos.js'

const c2nReady = () =>
  [...document.querySelectorAll('*')].some(
    (el) => el.localName.startsWith('c2-') && customElements.get(el.localName),
  )

test('page renders c2n components without serious accessibility violations', async ({ page }) => {
  await page.goto('/')
  await page.waitForFunction(c2nReady)
  const { violations } = await new AxeBuilder({ page }).analyze()
  const serious = violations.filter((v) => ['serious', 'critical'].includes(v.impact))
  expect(
    serious,
    JSON.stringify(
      serious.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) })),
      null,
      2,
    ),
  ).toEqual([])
})

test('a c2n control is reachable by keyboard', async ({ page }) => {
  await page.goto('/')
  await page.waitForFunction(c2nReady)
  let reached = false
  for (let i = 0; i < 25 && !reached; i++) {
    await page.keyboard.press('Tab')
    reached = await page.evaluate(() => {
      let el = document.activeElement
      while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement
      for (
        let node = el;
        node;
        node = node.parentNode instanceof ShadowRoot ? node.parentNode.host : node.parentElement
      )
        if (node.localName?.startsWith('c2-')) return true
      return false
    })
  }
  expect(reached, 'Tab should reach a c2-* control within 25 presses').toBe(true)
})

test('no text overflows or is clipped without a way to read it', async ({ page }) => {
  await page.goto('/')
  await page.waitForFunction(c2nReady)
  // SvelteKit intentionally hides its screen reader live region.
  await expectNoOverflow(page, { ignore: ['#svelte-announcer'] })
})

test('Accent matching, accessible press filter and readable evidence', async ({ page }) => {
  const { login } = await import('./login.js')
  const { watchErrors } = await import('./chaos.js')
  const browser = watchErrors(page)
  await login(page)
  const plain = await (await page.request.get('/api/holds?q=cafe')).json()
  const accented = await (await page.request.get('/api/holds?q=caf%C3%A9')).json()
  expect(plain.count).toBeGreaterThan(0)
  expect(plain.count).toBe(accented.count)
  await page.locator('c2-table').waitFor()
  const rules = ['label-content-name-mismatch', 'color-contrast']
  const audit = async (selector) =>
    (await new AxeBuilder({ page }).include(selector).withRules(rules).analyze()).violations.map((v) => v.id)
  expect(await audit('c2-tree-select')).toEqual([])
  await page.goto('/proof?id=1')
  await page.locator('c2-document-checklist').waitFor()
  expect(await audit('c2-document-checklist')).toEqual([])
  await page.getByRole('button', { name: 'Copy hold ID' }).click()
  browser.expectNone()
})
