// S1: routing designer (c2-flow centerpiece). Written from case.json.
import { expect, test } from '@playwright/test'
import { snap, expectNoHorizontalScroll, auditHints, renderedComponents } from './helpers.js'
import { signIn, apiJson, apiWrite, flowGraph, flowNode, waitSaved, deepFocus, note, isMobile, LOGIN, PASSWORD } from './app.js'

// A fresh permit type per run so desktop and 375px runs both start from "no steps yet".
async function newType(page, name) {
  const r = await apiWrite(page, 'POST', '/api/permit-types', { name, key: `k-${Date.now()}-${Math.random()}` })
  expect(r.ok(), await r.text()).toBe(true)
  return (await r.json()).id
}

test.describe('S1 routing diagram', () => {
  test('S1 designer draws, validates and publishes a routing; reviewer reads it', async ({ page, browser }, testInfo) => {
    test.setTimeout(180000)
    await signIn(page, 'designer')
    const name = `S1 acceptance ${testInfo.project.name} ${Date.now()}`
    const id = await newType(page, name)

    // 1. Empty state with an offer to add the intake step.
    await page.goto(`/routing/${id}/edit`)
    const empty = page.locator('c2-status-panel', { hasText: 'no steps yet' })
    await expect(empty).toBeVisible()
    await snap(page, testInfo, 'S1', '01-empty')
    await page.getByRole('button', { name: /add the intake step/i }).click()
    await page.keyboard.press('Enter')
    await expect(flowNode(page, (await waitNodes(page, id, 1))[0].id)).toBeVisible()

    // 2. Icon-only canvas buttons on the seeded routing name themselves on hover and focus.
    const seeded = (await apiJson(page, '/api/permit-types')).find(t => t.name === 'Building permit – single-family house')
    await page.goto(`/routing/${seeded.id}/edit`)
    await expect(page.locator('c2-flow')).toBeVisible()
    for (const label of ['Zoom in', 'Zoom out', 'Fit view', 'Add step', 'Validate routing']) {
      const btn = page.locator(`c2-icon-button[aria-label="${label}"]`)
      await expect(btn).toHaveCount(1)
      await btn.hover()
      await expect(btn.locator('c2-tooltip')).toHaveAttribute('open', '', { timeout: 3000 })
    }
    await snap(page, testInfo, 'S1', '02-tooltip')
    const hints = await auditHints(page)
    await note(testInfo, { step: 'routing auditHints', hints, components: await renderedComponents(page) })
    expect(hints).toEqual([])

    // Build Intake -> Zoning review -> Decision on the fresh type through the UI: rename intake, add steps.
    await page.goto(`/routing/${id}/edit`)
    const flow = page.locator('c2-flow')
    await expect(flow).toBeVisible()
    async function addStep(label) {
      await page.locator('c2-icon-button[aria-label="Add step"]').click()
      await expect.poll(async () => (await deepFocus(page)).tag).toBe('input')
      await page.keyboard.press('Control+A')
      await page.keyboard.type(label)
      await page.keyboard.press('Enter')
      await waitSaved(page)
      return (await flowGraph(page, id)).nodes.find(n => n.label === label)
    }
    const zoning = await addStep('Zoning review')
    // Make one step a decision through the inspector kind select is long; set it through the draft API (designer).
    const decision = await addStep('Decision')
    let g = await flowGraph(page, id)
    g.nodes = g.nodes.map(n => n.id === decision.id ? { ...n, kind: 'decision' } : n)
    const intake = g.nodes.find(n => n.kind === 'intake')
    g.edges.push({ source: intake.id, target: zoning.id, label: 'complete' })
    expect((await apiWrite(page, 'PUT', `/api/permit-types/${id}/draft`, { graph: g })).ok()).toBe(true)
    await page.reload()
    await expect(flowNode(page, decision.id)).toBeVisible()

    // 3. Mouse: add "Fire safety review", connect Zoning review -> it ("approved"), it -> Decision, drag it.
    const fire = await addStep('Fire safety review')
    await expect(flowNode(page, fire.id)).toContainText('Fire safety review')
    async function connectByMouse(from, to) {
      const src = flowNode(page, from)
      await src.scrollIntoViewIfNeeded()
      await src.hover()
      const handle = src.locator('.connector--right')
      const hb = await handle.boundingBox()
      const tb = await flowNode(page, to).boundingBox()
      await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2)
      await page.mouse.down()
      await page.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2, { steps: 12 })
      await page.mouse.up()
      await waitSaved(page)
    }
    await page.locator('c2-icon-button[aria-label="Fit view"]').click()
    await connectByMouse(zoning.id, fire.id)
    await connectByMouse(fire.id, decision.id)
    g = await flowGraph(page, id)
    expect(g.edges.some(e => e.source === zoning.id && e.target === fire.id), 'mouse edge zoning->fire').toBe(true)
    expect(g.edges.some(e => e.source === fire.id && e.target === decision.id), 'mouse edge fire->decision').toBe(true)
    // Label the transition: double-click the edge path halfway (documented pointer path).
    const mid = await page.locator('c2-flow').evaluate((f, key) => {
      const paths = [...f.shadowRoot.querySelectorAll('path.edge-hit')]
      const path = paths.find(p => p.getAttribute('data-edge-key') === key) ?? null
      const target = path
      const len = target.getTotalLength(); const pt = target.getPointAtLength(len / 2)
      const m = target.getScreenCTM(); return { x: pt.x * m.a + m.e, y: pt.y * m.d + m.f, keyed: !!path, keys: paths.map(p => p.getAttribute('data-edge-key')) }
    }, `${zoning.id}\u0000${fire.id}`)
    await note(testInfo, { step: 'edge midpoint', mid })
    await page.mouse.dblclick(mid.x, mid.y)
    await page.waitForTimeout(300)
    if ((await deepFocus(page)).tag !== 'input') {
      // The midpoint can sit under a node; use the documented keyboard path: E selects the edges of the focused node, F2 edits.
      await flowNode(page, zoning.id).focus()
      for (let i = 0; i < 4; i++) {
        await page.keyboard.press('e')
        await page.keyboard.press('F2')
        const f = await deepFocus(page)
        await note(testInfo, { step: 'edge edit focus', f })
        if (f.tag === 'input' && /Fire safety/.test(f.label ?? '')) break
        if (f.tag === 'input') await page.keyboard.press('Escape')
      }
    }
    await expect.poll(async () => (await deepFocus(page)).tag).toBe('input')
    await page.keyboard.type('approved')
    await page.keyboard.press('Enter')
    await waitSaved(page)
    g = await flowGraph(page, id)
    expect(g.edges.find(e => e.source === zoning.id && e.target === fire.id)?.label).toBe('approved')
    // Drag the new step.
    const before = g.nodes.find(n => n.id === fire.id).position
    await page.keyboard.press('Escape')
    await page.waitForTimeout(500)
    const fb = await flowNode(page, fire.id).boundingBox()
    await page.mouse.move(fb.x + fb.width / 2, fb.y + fb.height / 2)
    await page.mouse.down()
    await page.mouse.move(fb.x + fb.width / 2 + 80, fb.y + fb.height / 2 + 90, { steps: 10 })
    await page.mouse.up()
    await page.waitForTimeout(1200)
    await waitSaved(page)
    await expect.poll(async () => JSON.stringify((await flowGraph(page, id)).nodes.find(n => n.id === fire.id).position)).not.toBe(JSON.stringify(before))
    await snap(page, testInfo, 'S1', '03-mouse-edits')

    // 4. Keyboard only: add (N), move (Alt+Arrow), connect (C), delete a transition (E, Delete), delete a step (Delete + confirm).
    await flowNode(page, fire.id).focus()
    await page.keyboard.press('n')
    await expect.poll(async () => (await deepFocus(page)).tag).toBe('input')
    await page.keyboard.press('Control+A')
    await page.keyboard.type('Keyboard step')
    await page.keyboard.press('Enter')
    await waitSaved(page)
    const kb = (await flowGraph(page, id)).nodes.find(n => n.label === 'Keyboard step')
    expect(kb, 'keyboard step added').toBeTruthy()
    await flowNode(page, kb.id).focus()
    for (let i = 0; i < 3; i++) await page.keyboard.press('Alt+ArrowDown')
    await waitSaved(page)
    await expect.poll(async () => (await flowGraph(page, id)).nodes.find(n => n.id === kb.id).position.y).toBeGreaterThan(kb.position.y)
    await flowNode(page, decision.id).focus()
    const edgesBefore = (await flowGraph(page, id)).edges.length
    // Connect from an existing step (Intake) to the keyboard step: C, arrows/Tab to pick, Enter.
    await flowNode(page, intake.id).focus()
    await page.keyboard.press('c')
    let connected = false
    for (let i = 0; i < 8 && !connected; i++) {
      const f = await deepFocus(page)
      if (/Keyboard step/.test(f.label ?? '')) { await page.keyboard.press('Enter'); connected = true; break }
      await page.keyboard.press('Tab')
    }
    if (!connected) await page.keyboard.press('Enter')
    await waitSaved(page)
    g = await flowGraph(page, id)
    expect(g.edges.length, 'keyboard connection added an edge').toBeGreaterThan(edgesBefore)
    // Delete a transition: E on the intake node selects its edge, Delete removes it.
    const nEdges = g.edges.length
    await flowNode(page, intake.id).focus()
    await page.keyboard.press('e')
    await page.keyboard.press('Delete')
    await waitSaved(page)
    expect((await flowGraph(page, id)).edges.length).toBe(nEdges - 1)
    // Delete the keyboard step with confirmation.
    await flowNode(page, kb.id).focus()
    await page.keyboard.press('Delete')
    const confirmDlg = page.locator('c2-confirm-dialog[open], c2-confirm-dialog').filter({ hasText: /Delete/ }).last()
    await expect(page.getByRole('button', { name: 'Delete step' })).toBeVisible()
    await snap(page, testInfo, 'S1', '04-delete-confirm')
    await page.getByRole('button', { name: 'Delete step' }).click()
    await waitSaved(page)
    expect((await flowGraph(page, id)).nodes.some(n => n.id === kb.id)).toBe(false)
    void confirmDlg

    // 5. Validate with an unreachable step: shown on canvas and notice; publish refused; fix; publish; copy link.
    g = await flowGraph(page, id)
    // Remove the incoming edge of Zoning review so it (and Fire safety review) become unreachable.
    g.edges = g.edges.filter(e => !(e.target === zoning.id))
    expect((await apiWrite(page, 'PUT', `/api/permit-types/${id}/draft`, { graph: g })).ok()).toBe(true)
    await page.reload()
    await page.getByTestId('validate').click()
    const problems = page.getByTestId('problems')
    await expect(problems).toContainText('Zoning review')
    await expect(problems).toContainText(/cannot be reached|unreachable/i)
    await expect(flowNode(page, zoning.id)).toContainText(/Unreachable/i)
    await page.getByTestId('publish').click()
    await expect(page.getByText(/publishing was refused|cannot be published|blocked/i).first()).toBeVisible()
    expect((await apiJson(page, `/api/permit-types/${id}`)).publishedVersion ?? 0).toBe(0)
    await snap(page, testInfo, 'S1', '05-validation-blocked')
    // Fix it: reconnect intake -> zoning review by dragging a connector (toasts expire first).
    await page.waitForTimeout(9000)
    if (isMobile(testInfo)) {
      // At 375px the canvas toolbar covers the top row of steps after fitting; pan the canvas down first.
      await note(testInfo, { step: 'toolbar overlaps steps at 375px', screenshot: await snap(page, testInfo, 'S1', '05b-toolbar-overlap') })
      const fbx = await page.locator('c2-flow').boundingBox()
      await page.mouse.move(fbx.x + 8, fbx.y + fbx.height * 0.6)
      await page.mouse.down()
      await page.mouse.move(fbx.x + 8, fbx.y + fbx.height * 0.6 + 130, { steps: 8 })
      await page.mouse.up()
    }
    await connectByMouse(intake.id, zoning.id)
    expect((await flowGraph(page, id)).edges.some(e => e.source === intake.id && e.target === zoning.id)).toBe(true)
    await page.getByTestId('publish').click()
    await expect(page.getByTestId('published-badge')).toContainText('Published v1')
    await expect(page.getByText(/published as version 1/i).first()).toBeVisible()
    const link = page.getByTestId('copy-version-link')
    await expect(link).toHaveAttribute('value', new RegExp(`/routing/${id}/v/1$`))
    await snap(page, testInfo, 'S1', '06-published')

    // 6. Reload: identical graph. Second context at 375px: same steps; drag by touch.
    const saved = await flowGraph(page, id)
    await page.reload()
    for (const n of saved.nodes) await expect(flowNode(page, n.id)).toContainText(n.label.slice(0, 20))
    const ctx2 = await browser.newContext({ viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true, baseURL: testInfo.project.use.baseURL })
    const p2 = await ctx2.newPage()
    await signIn(p2, 'designer')
    await p2.goto(`/routing/${id}/edit`)
    await expect(p2.locator('c2-flow')).toBeVisible()
    for (const n of saved.nodes) await expect(flowNode(p2, n.id)).toHaveCount(1)
    const flowTransform = async (p, nid) => p.locator(`c2-flow [data-node-id="${nid}"]`).evaluate(e => e.style.transform)
    expect(await flowTransform(p2, fire.id)).toBe(await flowTransform(page, fire.id))
    await expectNoHorizontalScroll(p2)
    // Touch drag via pointer events of type touch.
    const tb = await flowNode(p2, decision.id).boundingBox()
    const posBefore = saved.nodes.find(n => n.id === decision.id).position
    await p2.locator('c2-flow').evaluate(async (flow, { id: nid, x, y }) => {
      const node = flow.shadowRoot.querySelector(`[data-node-id="${nid}"]`)
      const ev = (type, cx, cy) => new PointerEvent(type, { pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: cx, clientY: cy, bubbles: true, composed: true, buttons: type === 'pointerup' ? 0 : 1 })
      node.dispatchEvent(ev('pointerdown', x, y))
      for (let i = 1; i <= 10; i++) { await new Promise(r => setTimeout(r, 30)); (flow.shadowRoot.elementFromPoint?.(x + i * 4, y + i * 6) ?? node).dispatchEvent(ev('pointermove', x + i * 4, y + i * 6)); window.dispatchEvent(ev('pointermove', x + i * 4, y + i * 6)) }
      node.dispatchEvent(ev('pointerup', x + 40, y + 60)); window.dispatchEvent(ev('pointerup', x + 40, y + 60))
    }, { id: decision.id, x: tb.x + 15, y: tb.y + tb.height / 2 })
    await p2.waitForTimeout(1500)
    const posAfter = (await flowGraph(p2, id)).nodes.find(n => n.id === decision.id).position
    await snap(p2, testInfo, 'S1', '07-second-context-375')
    await note(testInfo, { step: 'touch drag', posBefore, posAfter })
    expect(JSON.stringify(posAfter), 'touch drag moved the step and saved it').not.toBe(JSON.stringify(posBefore))
    await ctx2.close()

    // 7. Reviewer reads the published routing: read-only, waiting and overdue counts, no editing affordance.
    const ctx3 = await browser.newContext({ baseURL: testInfo.project.use.baseURL, viewport: page.viewportSize() })
    const p3 = await ctx3.newPage()
    await signIn(p3, 'reviewer')
    await p3.goto(`/routing/${seeded.id}`)
    await expect(p3.locator('c2-flow')).toBeVisible()
    await expect(p3.locator('c2-flow')).not.toHaveAttribute('editable', '')
    await expect(p3.locator('c2-flow [data-node-id="zoning"]')).toContainText(/\d+ waiting · \d+ overdue/)
    await expect(p3.getByRole('button', { name: /edit draft/i })).toHaveCount(0)
    await expect(p3.locator('c2-icon-button[aria-label="Add step"]')).toHaveCount(0)
    await snap(p3, testInfo, 'S1', '08-reviewer-readonly')
    await ctx3.close()
    void LOGIN; void PASSWORD; void isMobile
  })
})

async function waitNodes(page, id, n) {
  let g
  await expect.poll(async () => { g = await flowGraph(page, id); return g.nodes.length }, { timeout: 10000 }).toBeGreaterThanOrEqual(n)
  return g.nodes
}
