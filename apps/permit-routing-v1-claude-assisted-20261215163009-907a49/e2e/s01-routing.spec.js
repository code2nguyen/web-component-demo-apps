import { expect, test } from '@playwright/test'
import { signIn, call, isPhone, flowNode } from './helpers.js'

// Puts the draft of a permit type back to its published routing so the journey starts from the seed.
// Keyboard connection: C on the focused step, Tab through candidates until the target is chosen, Enter.
async function connectByKeyboard(page, targetId) {
  const flow = page.locator('c2-flow')
  await page.keyboard.press('c')
  for (let i = 0; i < 40; i++) {
    const current = await flow.evaluate(el => el.shadowRoot.querySelector('.is-connect-target')?.dataset.nodeId ?? null)
    if (current === targetId) break
    await page.keyboard.press('Tab')
  }
  await page.keyboard.press('Enter')
}

async function resetDraft(page, id) {
  const { json } = await call(page, 'GET', `/api/permit-types/${id}/routing`)
  const extra = new Set(json.published.graph.nodes.filter(n => /Fire safety review|Keyboard step|New step/.test(n.label)).map(n => n.id))
  const graph = { nodes: json.published.graph.nodes.filter(n => !extra.has(n.id)), edges: json.published.graph.edges.filter(e => !extra.has(e.source) && !extra.has(e.target)) }
  await call(page, 'PUT', `/api/permit-types/${id}/routing/draft`, { graph, revision: json.draft.revision + 1 })
}

test('S1 designer draws, validates and publishes a routing; reviewer reads it', async ({ page, browser }) => {
  await signIn(page, 'designer')
  // 1. Empty routing offers the intake step.
  await page.goto('/permit-types/14/routing')
  await expect(page.getByText('This routing has no steps yet')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Add the intake step' })).toBeVisible()

  await resetDraft(page, 1)
  await page.goto('/permit-types/1/routing')
  await expect(flowNode(page, 'Zoning review')).toBeVisible()
  // 2. Icon-only canvas buttons name themselves.
  for (const name of ['Zoom in', 'Zoom out', 'Fit view', 'Add step', 'Validate routing']) {
    const button = page.getByRole('button', { name, exact: true })
    await expect(button).toBeVisible()
    await button.hover()
  }
  await page.getByRole('button', { name: 'Fit view', exact: true }).focus()
  await expect(page.getByText('Fit the whole routing in view')).toBeVisible()

  // 3. Add a step by mouse, rename it, connect it.
  // Nothing selected: the new step is not connected yet.
  const canvas = await page.locator('c2-flow').boundingBox()
  await page.mouse.click(canvas.x + 30, canvas.y + canvas.height - 30)
  await page.getByRole('button', { name: 'Add step', exact: true }).click()
  const editor = page.locator('c2-flow').getByRole('textbox')
  await editor.fill('Fire safety review')
  await editor.press('Enter')
  await expect(flowNode(page, 'Fire safety review')).toBeVisible()
  await expect(page.getByText(/Draft saved/)).toBeVisible()
  const graph = async () => (await call(page, 'GET', '/api/permit-types/1/routing')).json.draft.draft
  await expect.poll(async () => (await graph()).nodes.some(n => n.label === 'Fire safety review')).toBe(true)
  // Connect Zoning review → Fire safety review ("approved") and Fire safety review → Decision through the keyboard path of the flow.
  const fire = (await graph()).nodes.find(n => n.label === 'Fire safety review')
  await flowNode(page, 'Zoning review').click()
  await connectByKeyboard(page, fire.id)
  await page.keyboard.type('approved')
  await page.keyboard.press('Enter')
  await expect.poll(async () => (await graph()).edges.some(e => e.source === 'zoning' && e.target === fire.id)).toBe(true)
  // Drag the new step to a new position.
  const node = page.locator('c2-flow').locator(`[data-node-id="${fire.id}"]`)
  await node.scrollIntoViewIfNeeded()
  await page.waitForTimeout(300)
  const y0 = (await graph()).nodes.find(n => n.id === fire.id).position?.y
  const box = await node.boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2 + 40, { steps: 10 })
  await page.mouse.up()
  expect((await node.boundingBox()).y).not.toBeCloseTo(box.y, 0)

  // 5. Validate while the step has no path to a decision; publishing is refused and names the step.
  await page.getByRole('button', { name: 'Validate routing', exact: true }).click()
  await expect(page.getByText(/Publishing is blocked/)).toBeVisible()
  await expect(page.getByText('“Fire safety review” has no path to a decision.').first()).toBeVisible()
  await page.getByRole('button', { name: 'Publish', exact: true }).click()
  await expect(page.getByText(/Publishing is blocked/)).toBeVisible()
  // Fix: connect Fire safety review → Decision, then publish.
  await flowNode(page, 'Fire safety review').click()
  await connectByKeyboard(page, 'decision')
  await page.keyboard.type('fire safe')
  await page.keyboard.press('Enter')
  await expect.poll(async () => (await graph()).edges.some(e => e.source === fire.id && e.target === 'decision')).toBe(true)
  const before = (await call(page, 'GET', '/api/permit-types/1/routing')).json.published.version
  await page.getByRole('button', { name: 'Publish', exact: true }).click()
  await expect(page.getByText(`Version ${before + 1} published`)).toBeVisible()
  await expect(page.getByText(`Published v${before + 1}`)).toBeVisible()
  await expect(page.getByRole('button', { name: /Copy link to the published version|Copy version link/ })).toBeVisible()

  // 6. Reload: same steps, labels, positions. Second context at 375px.
  const saved = await graph()
  await page.reload()
  await expect(flowNode(page, 'Fire safety review')).toBeVisible()
  expect(await graph()).toEqual(saved)
  const phone = await browser.newContext({ viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true })
  const p2 = await phone.newPage()
  await signIn(p2, 'designer')
  await p2.goto('/permit-types/1/routing')
  await expect(flowNode(p2, 'Fire safety review')).toBeVisible()
  await phone.close()

  // 7. Reviewer: read-only, waiting and overdue counts, no editing affordance.
  const ctx = await browser.newContext()
  const r = await ctx.newPage()
  await signIn(r, 'reviewer')
  await r.goto('/permit-types/1/routing')
  await expect(flowNode(r, 'Zoning review')).toBeVisible()
  await expect(r.locator('c2-flow').getByText(/\d+ waiting · \d+ overdue/).first()).toBeVisible()
  await expect(r.getByRole('button', { name: 'Add step' })).toHaveCount(0)
  await expect(r.getByRole('button', { name: 'Publish', exact: true })).toHaveCount(0)
  await ctx.close()
  if (isPhone(page)) await expect(page.locator('c2-bottom-nav')).toBeVisible()
})

test('S1 keyboard path: add, move, connect, delete a transition and a step', async ({ page }) => {
  await signIn(page, 'designer')
  await resetDraft(page, 1)
  await page.goto('/permit-types/1/routing')
  await expect(flowNode(page, 'Intake')).toBeVisible()
  const graph = async () => (await call(page, 'GET', '/api/permit-types/1/routing')).json.draft.draft
  const start = await graph()
  // Focus a step with the keyboard and add a connected step with N.
  await flowNode(page, 'Public notice').focus()
  await flowNode(page, 'Public notice').click()
  await page.keyboard.press('n')
  const editor = page.locator('c2-flow').getByRole('textbox')
  await editor.fill('Keyboard step')
  await editor.press('Enter')
  await expect.poll(async () => (await graph()).nodes.length).toBe(start.nodes.length + 1)
  const added = (await graph()).nodes.find(n => n.label === 'Keyboard step')
  expect((await graph()).edges.some(e => e.source === 'notice' && e.target === added.id)).toBe(true)
  // Move it with Alt+arrows.
  await page.keyboard.press('Alt+ArrowDown')
  await page.keyboard.press('Alt+ArrowDown')
  await expect.poll(async () => (await graph()).nodes.find(n => n.id === added.id).position?.y).toBeGreaterThan((added.position?.y ?? 0))
  // Select its transition with E and delete it.
  await page.keyboard.press('e')
  await page.keyboard.press('Delete')
  await expect.poll(async () => (await graph()).edges.some(e => e.target === added.id)).toBe(false)
  // Delete the step: a confirmation names its transitions.
  await flowNode(page, 'Keyboard step').click()
  await page.keyboard.press('Delete')
  await expect(page.getByText('Delete the step “Keyboard step”?')).toBeVisible()
  await page.getByRole('button', { name: 'Delete step' }).last().click()
  await expect.poll(async () => (await graph()).nodes.some(n => n.id === added.id)).toBe(false)
})
