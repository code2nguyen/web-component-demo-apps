import { expect, test } from '@playwright/test'
import { apiAs, createType, signIn, registerApp, uniq } from './helpers.js'
import { watchErrors } from './chaos.js'

const order = async api => (await api.get(`/api/permit-types/${api.typeId}/documents`)).body.map(d => d.name)
const items = page => page.getByTestId('doc-list').locator('[part="item"]')

async function touchDrag(page, from, to) {
  const a = await from.boundingBox()
  const b = await to.boundingBox()
  const cdp = await page.context().newCDPSession(page)
  const x = a.x + 14
  const y = a.y + a.height / 2
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
  await page.waitForTimeout(350)
  const ty = b.y + 4
  for (let i = 1; i <= 12; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y + ((ty - y) * i) / 12 }] })
    await page.waitForTimeout(20)
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
}

test('S4 designer maintains the ordered list of required documents by mouse, keyboard and touch', async ({ page, browser }) => {
  test.setTimeout(120000)
  const errors = watchErrors(page)
  const designer = await apiAs('designer')
  const reviewerApi = await apiAs('reviewer')
  const type = await createType(designer, { name: uniq('S4 documents'), docs: ['Site plan', 'Proof of ownership', 'Floor plans', 'Elevation drawings'] })
  designer.typeId = type.id
  await signIn(page, 'designer', `/permit-types/${type.id}/settings`)

  // 1. add "Structural calculations"
  await page.getByTestId('new-doc').locator('input').fill('Structural calculations')
  await page.getByTestId('add-doc').click()
  await expect(page.getByTestId('doc-row').last()).toContainText('Structural calculations')
  await expect.poll(() => order(designer)).toEqual(['Site plan', 'Proof of ownership', 'Floor plans', 'Elevation drawings', 'Structural calculations'])

  // 2. drag it to the top by mouse (by its rank badge, outside the rename and remove controls)
  // keep the whole list on screen so both the grabbed row and the drop target are under the pointer
  const centerList = p => p.getByTestId('doc-list').evaluate(el => el.scrollIntoView({ block: 'center' }))
  await centerList(page)
  const rank = items(page).last().locator('[part="rank"]')
  const top = items(page).first()
  const rb = await rank.boundingBox()
  const tb = await top.boundingBox()
  await page.mouse.move(rb.x + rb.width / 2, rb.y + rb.height / 2)
  await page.mouse.down()
  await page.mouse.move(rb.x + rb.width / 2, tb.y + 2, { steps: 20 })
  await page.mouse.up()
  await expect.poll(() => order(designer)).toEqual(['Structural calculations', 'Site plan', 'Proof of ownership', 'Floor plans', 'Elevation drawings'])

  // move "Proof of ownership" (3rd) down two places with the keyboard, with announcements
  await items(page).nth(2).focus()
  await page.keyboard.press('Space')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Space')
  await expect(page.getByTestId('doc-list').locator('[aria-live], [role="status"]').first()).toContainText(/Proof of ownership/)
  await expect.poll(() => order(designer)).toEqual(['Structural calculations', 'Site plan', 'Floor plans', 'Elevation drawings', 'Proof of ownership'])

  // 3. remove one item after confirming; reload
  // c2-popconfirm anchored to the row's remove button: Cancel first, then Remove
  await page.getByRole('button', { name: 'Remove Floor plans' }).click()
  const pop = page.locator('c2-popconfirm[open]')
  await expect(pop.getByRole('alertdialog')).toBeVisible()
  await expect(pop).toContainText('Remove this document?')
  await pop.getByRole('button', { name: 'Keep' }).click()
  await expect(page.locator('c2-popconfirm[open]')).toHaveCount(0)
  await expect(page.getByTestId('doc-row')).toHaveCount(5)
  await page.getByRole('button', { name: 'Remove Floor plans' }).click()
  await page.locator('c2-popconfirm[open]').getByRole('button', { name: 'Remove', exact: true }).click()
  await expect(page.getByTestId('doc-row')).toHaveCount(4)
  await page.reload()
  await expect(page.getByTestId('doc-row')).toHaveCount(4)
  await expect(page.getByTestId('doc-row').first()).toContainText('Structural calculations')
  expect(await order(designer)).toEqual(['Structural calculations', 'Site plan', 'Elevation drawings', 'Proof of ownership'])

  // 4. at 375px reorder an item by touch
  const mctx = await browser.newContext({ viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true })
  const mpage = await mctx.newPage()
  await signIn(mpage, 'designer', `/permit-types/${type.id}/settings`)
  await expect(mpage.getByTestId('doc-row')).toHaveCount(4)
  await mpage.getByTestId('doc-list').evaluate(el => el.scrollIntoView({ block: 'center' }))
  await touchDrag(mpage, items(mpage).nth(3), items(mpage).nth(1))
  await expect.poll(() => order(designer), { timeout: 10000 }).toEqual(['Structural calculations', 'Proof of ownership', 'Site plan', 'Elevation drawings'])
  await mctx.close()

  // 5. the reviewer's checklist follows the same order
  const app = await registerApp(reviewerApi, type.id)
  const rctx = await browser.newContext({ viewport: page.viewportSize() })
  const rpage = await rctx.newPage()
  await signIn(rpage, 'reviewer', `/queue?type=${type.id}&open=${app.id}`)
  await expect(rpage.getByTestId('drawer')).toBeVisible()
  await rpage.locator('c2-tab', { hasText: 'Documents' }).click()
  const checks = rpage.getByTestId('doc-check')
  await expect(checks).toHaveCount(4)
  expect((await checks.allTextContents()).map(t => t.trim())).toEqual(['Structural calculations', 'Proof of ownership', 'Site plan', 'Elevation drawings'])
  await rctx.close()
  errors.expectNone()
  await designer.dispose(); await reviewerApi.dispose()
})
