// E5 rapid-repeat: double submits record one write each.
import { expect, test } from '@playwright/test'
import { snap } from './helpers.js'
import { countRequests, watchErrors } from './chaos.js'
import { signIn, apiJson, apiWrite, clearMails, mails, mailTo, note, LOGIN } from './app.js'

test('E5 double register, double Enter on a move and double publish write once', async ({ page, browser }, testInfo) => {
  test.setTimeout(120000)
  const errors = watchErrors(page)
  await signIn(page, 'reviewer')
  // 1. Double-click Register on a valid application.
  await page.goto('/applications/new')
  await page.locator('c2-select[name="permitTypeId"]').click()
  await page.locator('c2-select[name="permitTypeId"] c2-list-item', { hasText: 'Building permit – single-family house' }).first().click()
  const name = `E5 double ${testInfo.project.name} ${Date.now()}`
  await page.locator('c2-text-field[name="applicantName"] input').fill(name)
  const addr = page.locator('c2-address-field')
  await addr.locator('c2-text-field[data-part="line1"] input').fill('Hauptstraße 5')
  await addr.locator('c2-text-field[data-part="postalCode"] input').fill('75001')
  await addr.locator('c2-text-field[data-part="city"] input').fill('Paris')
  const d = page.locator('c2-autocomplete[name="district"] input')
  await d.click(); await d.pressSequentially('Par', { delay: 40 })
  await expect(page.locator('c2-autocomplete[name="district"] c2-list-item').first()).toBeVisible()
  await page.keyboard.press('Enter')
  const df = page.locator('c2-date-fields')
  await df.locator('input[data-part="d"]').fill('03'); await df.locator('input[data-part="m"]').fill('01'); await df.locator('input[data-part="y"]').fill('2000')
  const posts = countRequests(page, '**/api/applications', 'POST')
  await page.getByRole('button', { name: 'Register application' }).dblclick()
  await expect(page).toHaveURL(/open=\d+/, { timeout: 10000 })
  await page.waitForTimeout(1000)
  const found = (await apiJson(page, `/api/applications?q=${encodeURIComponent(name)}`)).rows
  await note(testInfo, { step: 'double register', posts: posts.count, created: found.length })
  expect(found.length).toBe(1)
  expect(posts.count).toBe(1)

  // 2. Enter twice on a routing action in the drawer.
  const id = found[0].id
  await page.goto(`/queue?open=${id}`)
  const action = page.locator('#drawer-host').getByTestId('route-action').first()
  await expect(action).toBeVisible()
  const moves = countRequests(page, '**/api/applications/move', 'POST')
  await action.focus()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Enter')
  await page.waitForTimeout(1500)
  const act = (await apiJson(page, `/api/applications/${id}`)).activity.filter(a => a.action === 'routed')
  await note(testInfo, { step: 'double enter move', requests: moves.count, routed: act.length })
  expect(act.length).toBe(1)
  expect(moves.count).toBe(1)

  // 3. Double-click Publish on a valid routing: one version, one email per reviewer.
  const dctx = await browser.newContext({ baseURL: testInfo.project.use.baseURL, viewport: page.viewportSize() })
  const dp = await dctx.newPage()
  await signIn(dp, 'designer')
  const pt = (await apiJson(dp, '/api/permit-types')).find(t => t.name === 'Building permit – multi-family residential building')
  // Make sure the draft is the valid published graph.
  const cur = await apiJson(dp, `/api/permit-types/${pt.id}/versions/${pt.published_version}`)
  await apiWrite(dp, 'PUT', `/api/permit-types/${pt.id}/draft`, { graph: cur.graph })
  await clearMails()
  await dp.goto(`/routing/${pt.id}/edit`)
  const pubs = countRequests(dp, '**/publish', 'POST')
  await dp.getByTestId('publish').dblclick()
  await expect.poll(async () => (await apiJson(dp, `/api/permit-types/${pt.id}`)).publishedVersion).toBe(pt.published_version + 1)
  await dp.waitForTimeout(2000)
  expect((await apiJson(dp, `/api/permit-types/${pt.id}`)).publishedVersion).toBe(pt.published_version + 1)
  const box = await mails()
  await note(testInfo, { step: 'double publish', requests: pubs.count, mailsToReviewer: mailTo(box, LOGIN.reviewer).length })
  expect(mailTo(box, LOGIN.reviewer).length).toBe(1)
  expect(mailTo(box, LOGIN.reviewer2).length).toBe(1)
  expect(pubs.count).toBe(1)
  await snap(dp, testInfo, 'E5', 'published-once')
  await dctx.close()
  await errors.expectNone()
})
