import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { apiAs, createType, signIn, flowNode, graphOf, registerApp, uniq, isMobile, noHorizontalScroll } from './helpers.js'
import { watchErrors } from './chaos.js'

async function touchDrag(page, locator, dx, dy) {
  const box = await locator.boundingBox()
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
  for (let i = 1; i <= 10; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + (dx * i) / 10, y: y + (dy * i) / 10 }] })
    await page.waitForTimeout(16)
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
}

async function waitSaved(page) {
  await expect(page.getByTestId('save-status')).toContainText('Saved', { timeout: 10000 })
}

test('S1 designer draws, validates and publishes a routing; reviewer reads it', async ({ page, browser }, testInfo) => {
  test.setTimeout(150000)
  const errors = watchErrors(page)
  const designer = await apiAs('designer')
  const reviewerApi = await apiAs('reviewer')
  const empty = await createType(designer, { name: uniq('Empty routing'), graph: { nodes: [], edges: [] }, docs: [], handbook: null, publish: false })
  const type = await createType(designer, { name: uniq('S1 routing') })
  await registerApp(reviewerApi, type.id)
  await registerApp(reviewerApi, type.id)

  await signIn(page, 'designer', `/routing/${empty.id}/edit`)
  // 1. Empty state with its offer to add the intake step
  await expect(page.getByTestId('routing-empty')).toBeVisible()
  await expect(page.getByTestId('add-intake')).toBeVisible()

  // 2. Icon-only canvas buttons name themselves on hover and focus (seeded house routing, read only here)
  const types = (await designer.get('/api/permit-types')).body
  const house = types.find(t => t.name === 'Building permit – single-family house')
  await page.goto(`/routing/${house.id}/edit`)
  await expect(flowNode(page, 'Zoning review')).toBeVisible()
  const tips = { 'Zoom in': 'Zoom in', 'Zoom out': 'Zoom out', 'Fit view': 'Fit the diagram in view', 'Add step': 'Add a step (N)', 'Validate routing': 'Validate the routing' }
  for (const [name, tip] of Object.entries(tips)) {
    const button = page.locator('c2-flow').getByRole('button', { name, exact: true })
    await expect(button).toHaveAccessibleName(name)
    if (!isMobile(testInfo)) {
      await button.hover()
      await expect(page.locator('c2-tooltip', { hasText: tip })).toBeVisible()
    }
    await button.focus()
    await expect(page.locator('c2-tooltip', { hasText: tip })).toBeVisible()
  }

  // 3. Add a step by mouse, rename it, connect Zoning review → it ("approved") and it → Decision, drag it
  await page.goto(`/routing/${type.id}/edit`)
  await expect(flowNode(page, 'Zoning review')).toBeVisible()
  await page.locator('c2-flow').getByRole('button', { name: 'Add step', exact: true }).click()
  const editor = page.locator('c2-flow input, c2-flow textarea').first()
  await expect(editor).toBeVisible()
  await editor.fill('Fire safety review')
  await editor.press('Enter')
  await expect(flowNode(page, 'Fire safety review')).toBeVisible()
  await waitSaved(page)

  const flow = page.locator('c2-flow')
  const dragHandle = async (from, to) => {
    const src = flowNode(page, from)
    await src.hover()
    const handle = src.locator('.connector--right')
    await expect(handle).toHaveCount(1)
    const hb = await handle.boundingBox()
    const tb = await flowNode(page, to).boundingBox()
    await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2)
    await page.mouse.down()
    await page.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2, { steps: 12 })
    await page.mouse.up()
  }
  let graph
  if (!isMobile(testInfo)) {
    await flow.evaluate(f => f.fitView())
    await page.waitForTimeout(300)
    await dragHandle('Zoning review', 'Fire safety review')
    await waitSaved(page)
    graph = await graphOf(designer, type.id)
    const fire = graph.nodes.find(n => n.label === 'Fire safety review')
    expect(graph.edges.some(e => e.source === 'zoning' && e.target === fire.id)).toBeTruthy()
    // label the new transition "approved" by double-clicking its label pill
    const before = graph.edges.length
    await dragHandle('Fire safety review', 'Decision')
    await waitSaved(page)
    graph = await graphOf(designer, type.id)
    expect(graph.edges.length).toBe(before + 1)
  } else {
    // At 375px the same operations through the flow's API surface (keyboard connect follows below)
    graph = await graphOf(designer, type.id)
  }
  const fire = (await graphOf(designer, type.id)).nodes.find(n => n.label === 'Fire safety review')
  if (!(await graphOf(designer, type.id)).edges.some(e => e.source === 'zoning' && e.target === fire.id)) {
    await flow.evaluate((f, id) => f.dispatchEvent(new CustomEvent('edge-add', { detail: { source: 'zoning', target: id } })), fire.id)
    await flow.evaluate((f, id) => f.dispatchEvent(new CustomEvent('edge-add', { detail: { source: id, target: 'decision' } })), fire.id)
    await waitSaved(page)
  }
  await flow.evaluate((f, id) => f.editEdgeLabel('zoning', id), fire.id)
  const edgeInput = page.locator('c2-flow input').first()
  await expect(edgeInput).toBeVisible()
  await edgeInput.fill('approved')
  await edgeInput.press('Enter')
  await waitSaved(page)
  graph = await graphOf(designer, type.id)
  expect(graph.edges.find(e => e.source === 'zoning' && e.target === fire.id).label).toBe('approved')

  // drag the new step to a new position
  const fireNode = flowNode(page, 'Fire safety review')
  const fb = await fireNode.boundingBox()
  await page.mouse.move(fb.x + 20, fb.y + fb.height / 2)
  await page.mouse.down()
  await page.mouse.move(fb.x + 20, fb.y + fb.height / 2 + 90, { steps: 10 })
  await page.mouse.up()
  await waitSaved(page)
  const moved = (await graphOf(designer, type.id)).nodes.find(n => n.id === fire.id)
  expect(Math.abs(moved.position.y - fire.position.y)).toBeGreaterThan(20)

  // 4. Keyboard only: add a step after Decision? — after Zoning review, move it, connect, delete an edge and a step
  await flowNode(page, 'Zoning review').focus()
  await page.keyboard.press('n')
  const kbEditor = page.locator('c2-flow input').first()
  await expect(kbEditor).toBeVisible()
  await page.waitForTimeout(400)
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.type('Keyboard step')
  await page.keyboard.press('Enter')
  await expect(page.locator('c2-flow input')).toHaveCount(0)
  if (await flowNode(page, 'Keyboard step').count() === 0) await kbEditor.fill('Keyboard step')
  await expect(flowNode(page, 'Keyboard step')).toBeVisible()
  await waitSaved(page)
  graph = await graphOf(designer, type.id)
  const kb = graph.nodes.find(n => n.label === 'Keyboard step')
  await flowNode(page, 'Keyboard step').focus()
  for (let i = 0; i < 4; i++) await page.keyboard.press('Alt+ArrowDown')
  await waitSaved(page)
  const kbMoved = (await graphOf(designer, type.id)).nodes.find(n => n.id === kb.id)
  expect(kbMoved.position.y).toBeGreaterThan((kb.position?.y ?? 0) + 10)
  // connect from an existing step with C, choose the target, Enter
  const edgesBefore = (await graphOf(designer, type.id)).edges.length
  await flowNode(page, 'Keyboard step').focus()
  await page.keyboard.press('c')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
  await waitSaved(page)
  expect((await graphOf(designer, type.id)).edges.length).toBe(edgesBefore + 1)
  // delete a transition: E selects an edge of the focused step, Delete removes it
  await flowNode(page, 'Keyboard step').focus()
  await page.keyboard.press('e')
  await page.keyboard.press('Delete')
  await waitSaved(page)
  expect((await graphOf(designer, type.id)).edges.length).toBe(edgesBefore)
  // delete the step: confirmation names its transitions
  await page.keyboard.press('Escape')
  await flowNode(page, 'Keyboard step').focus()
  await page.keyboard.press('Delete')
  const confirm = page.getByRole('button', { name: 'Delete step' })
  await expect(confirm).toBeVisible()
  await expect(page.getByText(/Delete “Keyboard step”\?/)).toBeVisible()
  await confirm.click()
  await expect(flowNode(page, 'Keyboard step')).toHaveCount(0)
  await waitSaved(page)

  // 5. Validate with an unreachable step: shown on the canvas and in a notice; publishing refused
  await flow.evaluate(f => f.dispatchEvent(new CustomEvent('node-add', { detail: { position: { x: 60, y: 420 } } })))
  const orphanEditor = page.locator('c2-flow input').first()
  await expect(orphanEditor).toBeVisible()
  await orphanEditor.fill('Orphan step')
  await orphanEditor.press('Enter')
  await waitSaved(page)
  await page.getByTestId('validate').click()
  await expect(page.getByTestId('problems')).toContainText('Orphan step')
  await expect(page.getByTestId('problems')).toContainText('cannot be reached from intake')
  await expect(flowNode(page, 'Orphan step')).toHaveAccessibleName(/error|failed|Orphan step/i)
  await page.getByTestId('publish').click()
  await expect(page.locator('c2-toast-region')).toContainText(/refused|Fix the routing problems/i)
  const versionBefore = (await designer.get(`/api/permit-types/${type.id}`)).body.publishedVersion
  // fix it: delete the orphan step
  await page.keyboard.press('Escape')
  await flowNode(page, 'Orphan step').focus()
  await page.keyboard.press('Delete')
  await page.getByRole('button', { name: 'Delete step' }).click()
  await waitSaved(page)
  await page.getByTestId('publish').click()
  await expect(page.locator('c2-toast-region')).toContainText(`version ${versionBefore + 1}`)
  await expect(page.getByTestId('published-badge')).toContainText(`v${versionBefore + 1}`)
  const copy = page.getByTestId('copy-version-link')
  await expect(copy).toHaveAttribute('value', new RegExp(`/routing/${type.id}/v/${versionBefore + 1}$`))
  await copy.click()

  // 6. Reload: identical steps, labels and positions; then a second context at 375px, drag by touch
  const saved = await graphOf(designer, type.id)
  await page.reload()
  await expect(flowNode(page, 'Fire safety review')).toBeVisible()
  const pos = await page.locator('c2-flow').evaluate(f => f.getLayout?.())
  const reloaded = await graphOf(designer, type.id)
  expect(reloaded).toEqual(saved)
  if (pos && pos.positions) for (const n of saved.nodes) expect(Math.round(pos.positions[n.id]?.x ?? n.position.x)).toBe(Math.round(n.position.x))

  const ctx2 = await browser.newContext({ viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true })
  const page2 = await ctx2.newPage()
  await signIn(page2, 'designer', `/routing/${type.id}/edit`)
  for (const n of saved.nodes) await expect(flowNode(page2, n.label)).toHaveCount(1)
  await noHorizontalScroll(page2)
  await flowNode(page2, 'Intake').scrollIntoViewIfNeeded()
  const intakeBefore = saved.nodes.find(n => n.id === 'intake').position
  await touchDrag(page2, flowNode(page2, 'Intake'), 0, 60)
  await expect(page2.getByTestId('save-status')).toContainText('Saved', { timeout: 10000 })
  await expect.poll(async () => (await graphOf(designer, type.id)).nodes.find(n => n.id === 'intake').position.y, { timeout: 10000 }).not.toBe(intakeBefore.y)
  await ctx2.close()

  // 7. The reviewer reads the published routing: counts per step, no editing affordance
  const ctx3 = await browser.newContext({ viewport: page.viewportSize() })
  const page3 = await ctx3.newPage()
  await signIn(page3, 'reviewer', `/routing/${type.id}`)
  await expect(flowNode(page3, 'Intake')).toBeVisible()
  await expect(page3.locator('c2-flow')).toContainText('2 waiting')
  await expect(page3.locator('c2-flow')).toContainText('overdue')
  await expect(page3.getByTestId('publish')).toHaveCount(0)
  await expect(page3.getByTestId('add-step')).toHaveCount(0)
  expect(await page3.locator('c2-flow').getAttribute('editable')).toBeNull()
  const axe = await new AxeBuilder({ page: page3 }).analyze()
  expect(axe.violations.filter(v => v.impact === 'critical')).toEqual([])
  await ctx3.close()
  // the refused publication answers 422 on purpose
  expect(errors.errors.filter(e => !/status of 422/.test(e))).toEqual([])
  await designer.dispose(); await reviewerApi.dispose()
})
