// S4: ordered list of required documents. Written from case.json.
import { expect, test } from '@playwright/test'
import { snap, expectNoHorizontalScroll } from './helpers.js'
import { signIn, apiJson, apiWrite, note, isMobile } from './app.js'

test.describe('S4 required documents', () => {
  test('S4 designer adds, reorders and removes documents; reviewer checklist follows the order', async ({ page, browser }, testInfo) => {
    test.setTimeout(150000)
    await signIn(page, 'designer')
    const types = await apiJson(page, '/api/permit-types')
    const pt = types.find(t => t.name === 'Building permit – multi-family residential building')
    const docs = () => apiJson(page, `/api/permit-types/${pt.id}/documents`)
    // Setup: remove leftovers of earlier acceptance runs so the list has its seeded length.
    for (const d of await docs()) if (d.name.startsWith('Structural calculations ')) await apiWrite(page, 'DELETE', `/api/permit-types/${pt.id}/documents/${d.id}`)
    await page.goto(`/permit-types/${pt.id}/settings`)
    const list = page.locator('c2-reorder-list')
    await expect(list).toBeVisible()

    // 1. Add "Structural calculations".
    const name = `Structural calculations ${testInfo.project.name === 'desktop' ? 'D' : 'M'}${Date.now() % 100000}`
    await page.locator('c2-text-field[data-testid="new-doc"] input').fill(name)
    await page.getByRole('button', { name: 'Add document' }).click()
    await expect(list).toContainText(name)
    let order = await docs()
    expect(order.at(-1).name).toBe(name)
    const row = name => list.locator('.doc-row', { hasText: name })

    // 2. Drag it to the top by mouse (desktop) or touch (375px).
    const first = order[0]
    await list.scrollIntoViewIfNeeded()
    await page.evaluate(() => window.scrollBy(0, -80))
    const src = await row(name).boundingBox()
    const dst = await row(first.name).boundingBox()
    if (isMobile(testInfo)) {
      // Touch reorder of the whole row: long press then move, with touch pointer events.
      await list.evaluate(async (el, { sx, sy, dy }) => {
        const target = el.lastElementChild
        const ev = (type, x, y) => new PointerEvent(type, { pointerId: 9, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, bubbles: true, composed: true, buttons: type === 'pointerup' ? 0 : 1 })
        const fire = (t, x, y) => { const at = document.elementFromPoint(x, y) ?? target; at.dispatchEvent(ev(t, x, y)) }
        fire('pointerdown', sx, sy)
        await new Promise(r => setTimeout(r, 700))
        for (let i = 1; i <= 15; i++) { await new Promise(r => setTimeout(r, 30)); fire('pointermove', sx, sy + (dy * i) / 15) }
        fire('pointerup', sx, sy + dy)
      }, { sx: src.x + 30, sy: src.y + src.height / 2, dy: dst.y - src.y - 4 })
    } else {
      const rank = await list.locator('[part~="rank"]').last().boundingBox()
      await page.mouse.move(rank.x + rank.width / 2, rank.y + rank.height / 2)
      await page.mouse.down()
      await page.waitForTimeout(150)
      await page.mouse.move(rank.x + rank.width / 2, dst.y + 2, { steps: 25 })
      await page.mouse.up()
    }
    await expect.poll(async () => (await docs())[0].name, { timeout: 8000 }).toBe(name)
    await snap(page, testInfo, 'S4', '02-dragged-to-top')

    // Keyboard: move another item down two places, with an announcement.
    order = await docs()
    const mover = order[0]
    const items = list.locator('[part~="item"]')
    await items.nth(0).focus()
    await page.keyboard.press('Space')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Space')
    const announcement = await list.evaluate(el => [...el.shadowRoot.querySelectorAll('[aria-live], [role="status"]')].map(n => n.textContent.trim()).join(' | '))
    await note(testInfo, { step: 'reorder announcement', announcement })
    expect(announcement.length, 'keyboard move is announced').toBeGreaterThan(0)
    await expect.poll(async () => (await docs()).findIndex(d => d.id === mover.id), { timeout: 8000 }).toBe(2)

    // 3. Remove one item after confirming; reload.
    const victim = (await docs()).at(-1)
    await row(victim.name).locator('c2-icon-button').click()
    await expect(page.getByRole('button', { name: 'Remove', exact: true })).toBeVisible()
    await snap(page, testInfo, 'S4', '03-remove-confirm')
    expect((await docs()).some(d => d.id === victim.id), 'nothing removed before confirming').toBe(true)
    await page.getByRole('button', { name: 'Remove', exact: true }).click()
    await expect.poll(async () => (await docs()).some(d => d.id === victim.id)).toBe(false)
    const finalOrder = (await docs()).map(d => d.name)
    await page.reload()
    await expect(list).toBeVisible()
    const shown = await list.locator('.doc-row').evaluateAll(rows => rows.map(r => r.dataset.reorderLabel))
    expect(shown).toEqual(finalOrder)
    if (isMobile(testInfo)) await expectNoHorizontalScroll(page)

    // 5. Reviewer: the application checklist has the same order.
    const ctx = await browser.newContext({ baseURL: testInfo.project.use.baseURL, viewport: page.viewportSize() })
    const rp = await ctx.newPage()
    await signIn(rp, 'reviewer')
    const apps = (await apiJson(rp, `/api/applications?type=${pt.id}`)).rows
    expect(apps.length).toBeGreaterThan(0)
    await rp.goto(`/queue?open=${apps[0].id}`)
    await rp.locator('c2-tab', { hasText: 'Documents' }).click()
    const checks = rp.locator('c2-sheet c2-checkbox')
    await expect(checks.first()).toBeVisible()
    expect((await checks.allInnerTexts()).map(t => t.trim())).toEqual(finalOrder)
    await snap(rp, testInfo, 'S4', '05-reviewer-checklist')
    await ctx.close()
  })
})
