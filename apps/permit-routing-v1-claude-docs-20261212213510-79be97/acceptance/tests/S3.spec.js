// S3: handbook editor (c2-page-editor centerpiece). Written from case.json.
import { expect, test } from '@playwright/test'
import { snap, expectNoHorizontalScroll } from './helpers.js'
import { signIn, apiJson, apiWrite, note, isMobile, deepText } from './app.js'

const editorValue = page => page.evaluate(() => document.querySelector('c2-page-editor')?.value ?? null)

test.describe('S3 handbook', () => {
  test('S3 designer writes a handbook with shortcuts, slash menu and toolbar; reviewer reads it', async ({ page, browser }, testInfo) => {
    test.setTimeout(150000)
    await signIn(page, 'designer')
    const r = await apiWrite(page, 'POST', '/api/permit-types', { name: `S3 handbook ${testInfo.project.name} ${Date.now()}`, key: `k-${Date.now()}` })
    const { id } = await r.json()

    // 1. Empty state.
    await page.goto(`/handbook/${id}/edit`)
    await expect(page.locator('c2-status-panel', { hasText: /not written yet/i })).toBeVisible()
    await snap(page, testInfo, 'S3', '01-empty')
    await page.getByRole('button', { name: /start writing/i }).click()
    const editor = page.locator('c2-page-editor')
    await expect(editor).toBeVisible()
    await page.waitForTimeout(400)

    // 2. Markdown shortcuts and the slash menu.
    await page.keyboard.press('Control+End')
    await page.keyboard.press('Enter')
    const type = async (t, enter = 1) => { await page.keyboard.type(t, { delay: 5 }); for (let i = 0; i < enter; i++) await page.keyboard.press('Enter') }
    await type('# Zoning review')
    await page.keyboard.type('Check the zoning plan against the local rules', { delay: 5 })
    // Select the last word and make it bold from the selection toolbar.
    await page.keyboard.press('Control+Shift+ArrowLeft')
    await page.waitForTimeout(400)
    const boldBtn = editor.getByRole('button', { name: /bold/i }).filter({ visible: true }).first()
    await expect(boldBtn).toBeVisible()
    await page.screenshot({ path: `../review/screenshots/S3-${testInfo.project.name}-02-toolbar.png` })
    await boldBtn.click()
    await page.keyboard.press('End')
    await page.keyboard.press('Enter')
    await type('- first item'); await type('second item'); await type('third item', 2)
    await type('[] check the site plan'); await type('check the owner', 2)
    await type('> Quote from the city code', 2)
    await page.keyboard.type('/divider', { delay: 20 })
    await page.waitForTimeout(400)
    await page.keyboard.press('Enter')
    await page.waitForTimeout(400)
    await page.keyboard.type('/table', { delay: 20 })
    await page.waitForTimeout(400)
    await page.keyboard.press('Enter')
    await page.waitForTimeout(800)

    // 3. Saving status, reload, compare.
    await expect(page.getByTestId('save-status')).toContainText(/Saving|Saved/)
    await expect(page.getByTestId('save-status')).toContainText(/Saved/, { timeout: 10000 })
    const value = await editorValue(page)
    await note(testInfo, { step: 'handbook markdown', value })
    expect(value).toMatch(/^# Zoning review$/m)
    expect(value).toMatch(/^- first item$/m)
    expect(value).toMatch(/\[ \] check the site plan/)
    expect(value).toMatch(/^> Quote from the city code$/m)
    expect(value).toMatch(/^\|.*\|$/m)
    expect(value).toMatch(/^(---|\*\*\*|___)$/m)
    expect(value).toMatch(/\*\*rules\*\*/)
    await page.reload()
    await expect(editor).toBeVisible()
    await expect.poll(() => editorValue(page)).toBe(value)
    await snap(page, testInfo, 'S3', '03-after-reload')

    // 4. Outline lists the headings and jumps; publish.
    const toc = page.locator('c2-table-of-contents')
    if (isMobile(testInfo)) await page.locator('c2-details', { hasText: 'Outline' }).first().click()
    await expect(toc).toContainText('Zoning review')
    await toc.getByText('Zoning review').click()
    await page.getByTestId('publish').click()
    await expect(page.getByTestId('published-badge')).toContainText('Published v1')
    await snap(page, testInfo, 'S3', '04-published')

    // 6. At 375px (mobile project) edit a list item with the touch format bar.
    if (isMobile(testInfo)) {
      await page.goto(`/handbook/${id}/edit`)
      await editor.getByText('second item').first().tap()
      await page.waitForTimeout(500)
      const bar = await page.evaluate(() => {
        const ed = document.querySelector('c2-page-editor')
        const found = []
        const v = r => { for (const el of r.querySelectorAll('[part], [role="toolbar"]')) { const p = el.getAttribute('part') ?? ''; if (/format|toolbar|bar/.test(p) || el.getAttribute('role') === 'toolbar') found.push({ part: p, role: el.getAttribute('role'), visible: el.getClientRects().length > 0 }) } for (const el of r.querySelectorAll('*')) if (el.shadowRoot) v(el.shadowRoot) }
        v(ed.shadowRoot)
        return found
      })
      await note(testInfo, { step: 'touch format bar', bar })
      await snap(page, testInfo, 'S3', '06-format-bar-375')
      expect(bar.some(b => b.visible), 'a format bar is visible on a touch screen').toBe(true)
      await expectNoHorizontalScroll(page)
    }

    // 5. Reviewer: published handbook read-only, and the application handbook tab at its step section.
    const ctx = await browser.newContext({ baseURL: testInfo.project.use.baseURL, viewport: page.viewportSize(), hasTouch: isMobile(testInfo), isMobile: isMobile(testInfo) })
    const rp = await ctx.newPage()
    await signIn(rp, 'reviewer')
    await rp.goto(`/handbook/${id}`)
    await expect(rp.locator('c2-page-editor')).toHaveAttribute('readonly', '')
    await expect(rp.getByTestId('publish')).toHaveCount(0)
    await expect.poll(() => editorValue(rp)).toBe(value)
    await snap(rp, testInfo, 'S3', '05-reviewer-readonly')
    // An application of the seeded single-family routing in the zoning step.
    const types = await apiJson(rp, '/api/permit-types')
    const pt = types.find(t => t.name === 'Building permit – single-family house')
    const queue = await apiJson(rp, `/api/applications?type=${pt.id}`)
    const app = queue.rows.find(x => x.step_label === 'Zoning review')
    expect(app, 'an application in Zoning review').toBeTruthy()
    await rp.goto(`/queue?open=${app.id}`)
    await rp.locator('c2-tab', { hasText: 'Handbook' }).click()
    const section = rp.getByTestId('drawer-handbook')
    await expect(section).toBeVisible()
    const text = await deepText(rp, '[data-testid="drawer-handbook"] c2-markdown')
    await note(testInfo, { step: 'drawer handbook section', text: text?.slice(0, 300) })
    expect(text).toMatch(/zoning/i)
    expect(text).not.toMatch(/^Intake/)
    await snap(rp, testInfo, 'S3', '07-drawer-handbook-tab')
    await ctx.close()
  })
})
