// S2: step inspector with schema-generated settings. Written from case.json.
import { expect, test } from '@playwright/test'
import { snap, expectNoHorizontalScroll, auditHints } from './helpers.js'
import { signIn, apiJson, apiWrite, flowGraph, flowNode, waitSaved, note, deepText, isMobile } from './app.js'

test.describe('S2 step inspector', () => {
  test('S2 inspector edits team, target, settings and renders new schema fields', async ({ page }, testInfo) => {
    test.setTimeout(150000)
    await signIn(page, 'designer')
    const types = await apiJson(page, '/api/permit-types')
    const pt = types.find(t => t.name === 'Building permit – single-family house')
    const graph = await flowGraph(page, pt.id)
    const notice = graph.nodes.find(n => n.kind === 'public_notice')
    const other = graph.nodes.find(n => n.kind === 'review')
    await page.goto(`/routing/${pt.id}/edit`)
    await expect(page.locator('c2-flow')).toBeVisible()

    // 1. Select the public-notice step.
    await flowNode(page, notice.id).click()
    const inspector = page.getByTestId('inspector')
    await expect(inspector).toBeVisible()
    for (const label of ['Step name', 'Responsible review team', 'Service-level target (days)', 'Handbook section']) {
      await expect(inspector.locator(`c2-form-field[label="${label}"]`)).toHaveCount(1)
    }
    const settings = inspector.locator('c2-json-form')
    await expect(settings).toBeVisible()
    const settingsText = await deepText(page, '[data-testid="inspector"] c2-json-form')
    expect(settingsText).toMatch(/notice/i)
    expect(settingsText).toMatch(/channel/i)
    await snap(page, testInfo, 'S2', '01-inspector')

    // 2. Team type-ahead among 620 teams: "north resid", arrow keys and Enter.
    const team = inspector.locator('c2-autocomplete[name="team"] input')
    await team.click()
    await team.pressSequentially('north resid', { delay: 30 })
    const options = inspector.locator('c2-autocomplete[name="team"] c2-list-item')
    await expect(options.first()).toBeVisible({ timeout: 8000 })
    const optionTexts = await options.allInnerTexts()
    await note(testInfo, { step: 'team options', count: optionTexts.length, first: optionTexts.slice(0, 3) })
    expect(optionTexts.every(t => /north/i.test(t) && /resid/i.test(t))).toBe(true)
    await page.screenshot({ path: `../review/screenshots/S2-${testInfo.project.name}-02-team-options.png` })
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(inspector.locator('c2-form-field[label="Responsible review team"]')).toHaveAttribute('hint', /Current: .*North.*Resid/i)

    // 3. Target -1 and 400 are refused, help opens, 0 and 365 accepted.
    const sla = inspector.locator('c2-number-input[name="slaDays"] input')
    const saveBar = inspector.locator('c2-save-bar')
    async function trySla(v) {
      await sla.fill(String(v))
      await sla.press('Tab')
      const btn = saveBar.getByRole('button', { name: /save/i })
      if (await btn.isEnabled()) await btn.click()
    }
    const slaField = inspector.locator('c2-form-field[label="Service-level target (days)"]')
    for (const bad of [-1, 400]) {
      await trySla(bad)
      const shown = await sla.inputValue()
      const err = await slaField.getAttribute('error-text')
      await note(testInfo, { step: `sla ${bad}`, shown, err })
      // Either the field clamps/refuses the value or a field message names the range; the bad value must never be saved.
      expect(Boolean(err) || Number(shown) !== bad).toBe(true)
      await expect.poll(async () => (await flowGraph(page, pt.id)).nodes.find(n => n.id === notice.id).slaDays).not.toBe(bad)
    }
    await snap(page, testInfo, 'S2', '03-sla-error')
    const help = inspector.locator('c2-toggletip')
    await help.click()
    await expect(page.getByText(/calendar days/i).first()).toBeVisible()
    await snap(page, testInfo, 'S2', '04-help')
    await page.keyboard.press('Escape')
    for (const good of [0, 365]) {
      await trySla(good)
      await waitSaved(page)
      await expect.poll(async () => (await flowGraph(page, pt.id)).nodes.find(n => n.id === notice.id).slaDays).toBe(good)
    }

    // 4. Change a setting, select another step without saving, choose to stay, then save.
    const noticeDays = settings.locator('input').first()
    const curDays = Number(await noticeDays.inputValue())
    const newDays = String(curDays >= 10 && curDays < 50 ? (curDays - 10 + 1) % 40 + 10 : 10 + Math.floor(Math.random() * 40))
    await noticeDays.fill(newDays)
    await noticeDays.press('Tab')
    await expect(saveBar).toHaveAttribute('open', '')
    await flowNode(page, other.id).click()
    await expect(page.getByRole('button', { name: 'Stay' })).toBeVisible()
    await snap(page, testInfo, 'S2', '05-unsaved-warning')
    await page.getByRole('button', { name: 'Stay' }).click()
    await expect(inspector.locator('h2')).toContainText(notice.label)
    await saveBar.getByRole('button', { name: /save/i }).click()
    await waitSaved(page)
    await page.reload()
    await expect(page.locator('c2-flow')).toBeVisible()
    const after = (await flowGraph(page, pt.id)).nodes.find(n => n.id === notice.id)
    expect(after.slaDays).toBe(365)
    expect(JSON.stringify(after.settings)).toContain(newDays)

    // 5. Add a property to the public-notice schema through the API and reload the inspector.
    const kinds = await apiJson(page, '/api/step-kinds')
    const kind = kinds.find(k => k.kind === 'public_notice')
    const prop = `acceptanceField${Date.now()}`
    const schema = structuredClone(kind.schema)
    schema.properties[prop] = { type: 'string', title: `Acceptance extra ${prop.slice(-5)}` }
    const r = await apiWrite(page, 'PUT', '/api/step-kinds/public_notice', { schema })
    expect(r.ok(), await r.text()).toBe(true)
    await page.reload()
    await flowNode(page, notice.id).click()
    await expect(page.getByRole('textbox', { name: `Acceptance extra ${prop.slice(-5)}` })).toHaveCount(1)
    // The new field renders below the hand-placed fields.
    const extra = page.getByRole('textbox', { name: `Acceptance extra ${prop.slice(-5)}` })
    await extra.scrollIntoViewIfNeeded()
    const fieldBox = await extra.boundingBox()
    const gridBox = await page.getByRole('spinbutton', { name: 'Notice days' }).boundingBox()
    await note(testInfo, { step: 'schema field positions', fieldBox, gridBox, saveBarOpenAfterReload: await saveBar.getAttribute('open') })
    const pos = { fieldTop: fieldBox.y, gridBottom: gridBox.y + gridBox.height }
    expect(pos.fieldTop).toBeGreaterThanOrEqual(pos.gridBottom - 1)
    await snap(page, testInfo, 'S2', '06-new-schema-field')
    if (isMobile(testInfo)) await expectNoHorizontalScroll(page)
    await note(testInfo, { step: 'inspector auditHints', hints: await auditHints(page) })
  })
})
