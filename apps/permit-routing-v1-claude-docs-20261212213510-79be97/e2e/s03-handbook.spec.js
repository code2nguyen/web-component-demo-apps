import { expect, test } from '@playwright/test'
import { apiAs, createType, signIn, registerApp, moveApp, uniq } from './helpers.js'
import { watchErrors } from './chaos.js'

const editorValue = page => page.locator('c2-page-editor').evaluate(e => e.value)

test('S3 designer writes the handbook with shortcuts, slash menu and toolbar; reviewer reads the published section', async ({ page, browser }, testInfo) => {
  test.setTimeout(150000)
  const errors = watchErrors(page)
  const designer = await apiAs('designer')
  const reviewerApi = await apiAs('reviewer')
  const type = await createType(designer, { name: uniq('S3 handbook'), handbook: null })
  const app = await registerApp(reviewerApi, type.id, { applicantName: uniq('S3 applicant') })
  await moveApp(reviewerApi, app.id, 'complete')

  // 1. empty state of a handbook not written yet
  await signIn(page, 'designer', `/handbook/${type.id}/edit`)
  await expect(page.getByTestId('handbook-empty')).toBeVisible()
  await page.getByTestId('start-writing').click()
  const content = page.locator('c2-page-editor [contenteditable="true"]').first()
  await expect(content).toBeVisible()

  // 2. Markdown shortcuts, slash menu and the selection toolbar
  await content.click()
  const k = page.keyboard
  await k.press('ControlOrMeta+End')
  await k.press('Enter')
  await k.type('# Zoning review'); await k.press('Enter')
  await k.type('Check the plans against the local zoning plan.'); await k.press('Enter')
  await k.type('- Height'); await k.press('Enter'); await k.type('Setbacks'); await k.press('Enter'); await k.type('Parking'); await k.press('Enter'); await k.press('Enter')
  await k.type('[] Site plan checked'); await k.press('Enter'); await k.type('Neighbours notified'); await k.press('Enter'); await k.press('Enter')
  await k.type('> Escalate unclear cases to the head of zoning.'); await k.press('Enter'); await k.press('Enter')
  await k.type('# Public notice'); await k.press('Enter')
  await k.type('Publish the notice for the legal period.'); await k.press('Enter')
  await k.type('/divider'); await expect(page.locator('c2-page-editor [part~="slash-menu"]')).toBeVisible(); await k.press('Enter')
  await k.type('/table'); await expect(page.locator('c2-page-editor [part~="slash-menu"]')).toBeVisible(); await k.press('Enter')
  await page.waitForTimeout(500)
  await page.locator('c2-page-editor').getByText('Check the plans against the local zoning plan.').dblclick({ position: { x: 12, y: 8 } })
  await page.locator('c2-page-editor').getByRole('button', { name: /^Bold/ }).first().click()

  // the saving status shows, then the last-saved time
  await expect(page.getByTestId('save-status')).toContainText(/Saving|Saved/)
  await expect(page.getByTestId('save-status')).toContainText('Saved', { timeout: 10000 })
  const value = await editorValue(page)
  expect(value).toContain('# Zoning review')
  expect(value).toMatch(/- Height\n- Setbacks\n- Parking/)
  expect(value).toMatch(/- \[ \] Site plan checked\n- \[ \] Neighbours notified/)
  expect(value).toContain('> Escalate unclear cases to the head of zoning.')
  expect(value).toContain('\n---\n')
  expect(value).toMatch(/\| --- \|/)
  expect(value).toMatch(/\*\*Check\*\*/)

  // 3. reload: every block is identical
  await page.reload()
  await expect(page.locator('c2-page-editor')).toBeVisible()
  await expect.poll(() => editorValue(page)).toBe(value)
  await expect(page.locator('c2-page-editor').getByRole('heading', { name: 'Zoning review' })).toBeVisible()
  await expect(page.locator('c2-page-editor').locator('c2-spreadsheet')).toHaveCount(1)
  await expect(page.locator('c2-page-editor').locator('blockquote')).toHaveCount(1)
  await expect(page.locator('c2-page-editor').locator('hr')).toHaveCount(1)

  // 4. the outline lists the headings and jumps to them; publish
  const outline = page.getByTestId('outline')
  if (testInfo.project.name.includes('375')) await page.locator('.outline-mobile').click()
  await expect(outline.getByText('Public notice')).toBeVisible()
  await outline.getByText('Public notice').click()
  await expect(page.locator('c2-page-editor').getByRole('heading', { name: 'Public notice' })).toBeInViewport()
  await page.getByTestId('publish').click()
  await expect(page.locator('c2-toast-region')).toContainText('Handbook published as version 1')
  await expect(page.getByTestId('published-badge')).toContainText('v1')

  // 5. the reviewer reads the published version read-only, and beside an application at its step's section
  const rctx = await browser.newContext({ viewport: page.viewportSize(), hasTouch: testInfo.project.use.hasTouch, isMobile: testInfo.project.use.isMobile })
  const rpage = await rctx.newPage()
  await signIn(rpage, 'reviewer', `/handbook/${type.id}`)
  await expect(rpage.locator('c2-page-editor')).toHaveAttribute('readonly', '')
  await expect(rpage.locator('c2-page-editor [contenteditable="true"]')).toHaveCount(0)
  await expect(rpage.locator('c2-page-editor').getByRole('heading', { name: 'Zoning review' })).toBeVisible()
  await expect(rpage.getByTestId('publish')).toHaveCount(0)
  await rpage.goto(`/queue?type=${type.id}&open=${app.id}`)
  const drawer = rpage.getByTestId('drawer')
  await expect(drawer).toBeVisible()
  await rpage.locator('c2-tab', { hasText: 'Handbook' }).click()
  await expect(rpage.getByTestId('drawer-handbook')).toContainText('Zoning review')
  await expect(rpage.getByTestId('drawer-handbook')).toContainText('Check the plans against the local zoning plan.')
  await expect(rpage.getByTestId('drawer-handbook')).not.toContainText('Publish the notice for the legal period.')
  await rctx.close()

  // 6. at 375px the designer edits a list item with the format bar
  const mctx = await browser.newContext({ viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true })
  const mpage = await mctx.newPage()
  await signIn(mpage, 'designer', `/handbook/${type.id}/edit`)
  const item = mpage.locator('c2-page-editor').getByText('Setbacks', { exact: true })
  await item.tap()
  const bar = mpage.locator('c2-page-editor [part~="format-bar"]')
  await expect(bar).toBeVisible()
  await bar.getByRole('button', { name: 'To-do' }).tap()
  await expect.poll(() => editorValue(mpage)).toContain('- [ ] Setbacks')
  expect(await editorValue(mpage)).toContain('- Height')
  await expect(mpage.getByTestId('save-status')).toContainText('Saved', { timeout: 10000 })
  await mctx.close()
  errors.expectNone()
  await designer.dispose(); await reviewerApi.dispose()
})
