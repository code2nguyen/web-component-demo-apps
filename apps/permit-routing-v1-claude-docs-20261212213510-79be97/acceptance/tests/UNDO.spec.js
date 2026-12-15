// Undo on the routing canvas (centerpiece "undo where offered"). Written from case.json.
import { expect, test } from '@playwright/test'
import { snap } from './helpers.js'
import { signIn, apiWrite, flowGraph, flowNode, waitSaved, note } from './app.js'

test('UNDO routing canvas: delete a step, undo with Ctrl+Z, reload', async ({ page }, testInfo) => {
  await signIn(page, 'designer')
  const r = await apiWrite(page, 'POST', '/api/permit-types', { name: `Undo probe ${testInfo.project.name} ${Date.now()}`, key: `u-${Date.now()}` })
  const id = (await r.json()).id
  await page.goto(`/routing/${id}/edit`)
  await page.getByRole('button', { name: /add the intake step/i }).click()
  await page.keyboard.press('Enter')
  await expect.poll(async () => (await flowGraph(page, id)).nodes.length).toBe(1)
  await page.locator('c2-icon-button[aria-label="Add step"]').click()
  await page.keyboard.press('Control+A'); await page.keyboard.type('Undo me'); await page.keyboard.press('Enter')
  await waitSaved(page)
  const g = await flowGraph(page, id)
  const n = g.nodes.find(x => x.label === 'Undo me')
  await flowNode(page, n.id).click()
  await page.keyboard.press('Delete')
  const confirm = page.getByRole('button', { name: 'Delete step' })
  if (await confirm.isVisible().catch(() => false)) await confirm.click()
  await expect.poll(async () => (await flowGraph(page, id)).nodes.length).toBe(1)
  // Undo: keyboard shortcut, then an Undo button if one is offered (toast or toolbar).
  await page.locator('c2-flow').focus().catch(() => {})
  await page.keyboard.press('Control+z')
  let restored = await expect.poll(async () => (await flowGraph(page, id)).nodes.length, { timeout: 4000 }).toBe(2).then(() => 'ctrl+z', () => null)
  if (!restored) {
    const btn = page.getByRole('button', { name: /undo/i }).filter({ visible: true }).first()
    if (await btn.count()) { await btn.click(); restored = await expect.poll(async () => (await flowGraph(page, id)).nodes.length, { timeout: 4000 }).toBe(2).then(() => 'undo button', () => null) }
  }
  await note(testInfo, { step: 'flow undo', restored })
  await snap(page, testInfo, 'UNDO', '01-after-undo')
  // The case asks for undo only on application moves (R7); on the canvas a step deletion is confirmed first (S1). Recorded, not asserted.
  if (restored) { await page.reload(); await expect(flowNode(page, n.id)).toBeVisible() }
})
