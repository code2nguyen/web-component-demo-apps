import { expect, test } from '@playwright/test'
import { apiAs, signIn, createType, registerApp, uniq, noHorizontalScroll, painted, flowNode, USERS } from './helpers.js'
import { watchErrors } from './chaos.js'
import { bodyRows } from './queue-helpers.js'

const navItem = (page, key) => page.locator(`c2-bottom-nav-item[value="${key}"]`)
const PUBLICATION_EMAIL = 'A routing version or a handbook is published Email'

test('S9 at 375px the reviewer navigates everywhere, works the core screens and switches language and email settings', async ({ page, browser }) => {
  test.setTimeout(180000)
  await page.setViewportSize({ width: 375, height: 760 })
  const errors = watchErrors(page)
  const designer = await apiAs('designer')
  const reviewer = await apiAs('reviewer')
  const type = await createType(designer, { name: uniq('S9 mobile') })
  const app = await registerApp(reviewer, type.id, { applicantName: 'Nguyễn Văn An' })
  try {
    // 1. bottom navigation and breadcrumbs
    await signIn(page, 'reviewer', '/queue')
    await expect(page.locator('c2-bottom-nav')).toBeVisible()
    for (const [key, path] of [['routing', '/routing'], ['handbooks', '/handbook'], ['insights', '/insights'], ['settings', '/settings'], ['queue', '/queue']]) {
      await navItem(page, key).click()
      await expect(page).toHaveURL(new RegExp(`${path}(\\?|$)`))
      await expect(page.locator('h1').first()).toBeVisible()
      await noHorizontalScroll(page)
    }
    await page.getByTestId('account-menu').click()
    await page.locator('c2-menu-item[value="/account"]').click()
    await expect(page).toHaveURL(/\/account$/)
    await noHorizontalScroll(page)

    // routing: list → permit type → breadcrumb back; the canvas is visible and its steps reachable
    await navItem(page, 'routing').click()
    await page.locator('c2-search-field').locator('input').fill(type.name)
    await page.locator('c2-list-item', { hasText: type.name }).first().click()
    await expect(page).toHaveURL(new RegExp(`/routing/${type.id}$`))
    await expect(flowNode(page, 'Zoning review')).toBeVisible()
    await noHorizontalScroll(page)
    await page.getByRole('link', { name: 'Back to Routing' }).click()
    await expect(page).toHaveURL(/\/routing$/)

    // handbook reader with its outline
    await page.goto(`/handbook/${type.id}`)
    await expect(page.getByText('Compare the plans with the zoning rules.')).toBeVisible()
    await noHorizontalScroll(page)
    await page.getByRole('link', { name: 'Back to Handbooks' }).click()
    await expect(page).toHaveURL(/\/handbook$/)

    // queue and drawer
    await navItem(page, 'queue').click()
    await page.goto(`/queue?type=${type.id}`)
    await expect(page.getByTestId('row-total')).toHaveText('1 applications')
    await bodyRows(page).first().locator('[part~="cell"]').nth(2).click()
    await expect(page.getByTestId('drawer').locator('#drawer-ref')).toHaveText(app.reference)
    await expect(page.getByTestId('drawer').getByTestId('route-action')).toBeVisible()
    await noHorizontalScroll(page)
    await page.keyboard.press('Escape')
    await expect(page.getByTestId('drawer')).toHaveCount(0)

    // 3. settings: Vietnamese, no publication emails; leaving warns; save
    await navItem(page, 'settings').click()
    await page.getByTestId('locale-select').click()
    await page.locator('c2-list-item[value="vi"]').click()
    const pubEmail = page.getByTestId('notify-matrix').getByRole('checkbox', { name: PUBLICATION_EMAIL })
    await expect(pubEmail).toBeChecked()
    await pubEmail.click()
    await expect(pubEmail).not.toBeChecked()
    await expect.poll(() => page.getByTestId('save-bar').evaluate(e => e.open)).toBe(true)
    await navItem(page, 'queue').click()
    await expect(page.getByText('Leave without saving?')).toBeVisible()
    await page.getByRole('button', { name: 'Stay' }).click()
    await expect(page).toHaveURL(/\/settings$/)
    await page.getByTestId('save-bar').getByRole('button', { name: 'Save' }).click()
    await expect(page.getByText('Settings saved.')).toBeVisible()
    await expect.poll(() => page.getByTestId('save-bar').evaluate(e => e.open)).toBe(false)
    const me = (await reviewer.get('/api/me')).body
    expect(me.user?.locale ?? me.locale).toBe('vi')

    // dates and amounts reformat at once: navigation labels, queue dates and amounts in Vietnamese
    await expect(navItem(page, 'queue')).toHaveAttribute('label', 'Hàng đợi')
    await navItem(page, 'queue').click()
    await page.goto(`/queue?type=${type.id}`)
    const full = (await reviewer.get(`/api/applications/${app.id}`)).body
    const expectVi = async target => {
      const expected = await target.evaluate(a => ({
        value: new Intl.NumberFormat('vi', { style: 'currency', currency: 'EUR' }).format(a.cents / 100),
        date: new Intl.DateTimeFormat('vi', { dateStyle: 'medium' }).format(new Date(a.received))
      }), { cents: full.project_value_cents, received: full.received_at })
      for (const k of Object.keys(expected)) expected[k] = expected[k].replace(/\s+/g, ' ')
      const row = bodyRows(target).first()
      await expect.poll(() => painted(row)).toContain(expected.value)
      expect(await painted(row)).toContain(expected.date)
    }
    await expectVi(page)
    await page.reload()
    await expectVi(page)
    await noHorizontalScroll(page)

    // 4. the other browser context shows the same language
    const other = await browser.newContext({ viewport: { width: 375, height: 760 }, baseURL: 'http://127.0.0.1:4173' })
    const page2 = await other.newPage()
    await signIn(page2, 'reviewer', `/queue?type=${type.id}`)
    await expectVi(page2)
    await expect(navItem(page2, 'settings')).toHaveAttribute('label', 'Cài đặt')
    await page2.goto('/settings')
    await expect(page2.getByTestId('notify-matrix').getByRole('checkbox', { name: PUBLICATION_EMAIL })).not.toBeChecked()
    await other.close()
    errors.expectNone()
  } finally {
    await reviewer.patch('/api/me/preferences', { locale: 'en', notify: { publication: { email: true, inbox: true }, assignment: { email: true, inbox: true } } })
    await designer.dispose(); await reviewer.dispose()
  }
  void USERS
})
