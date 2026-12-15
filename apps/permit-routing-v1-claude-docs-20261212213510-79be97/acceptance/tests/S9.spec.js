// S9: responsive navigation, locale and notification settings. Written from case.json.
import { expect, test } from '@playwright/test'
import { snap, expectNoHorizontalScroll } from './helpers.js'
import { signIn, apiJson, apiWrite, note, deepText, isMobile, softAxe } from './app.js'

test.describe('S9 navigation and settings', () => {
  test('S9 navigation at every width, locale and notification settings persist', async ({ page, browser }, testInfo) => {
    test.setTimeout(150000)
    await signIn(page, 'designer')
    await apiWrite(page, 'PATCH', '/api/me/preferences', { locale: 'en', notify: { publication: { email: true, inbox: true }, assignment: { email: true, inbox: true } } })
    await page.goto('/queue')
    const mobile = isMobile(testInfo)
    const navItem = key => mobile ? page.locator(`c2-bottom-nav-item[value="${key}"]`) : page.locator(`c2-side-nav c2-list-item[href="/${key === 'handbooks' ? 'handbook' : key}"]`)
    if (mobile) { await expect(page.locator('c2-bottom-nav')).toBeVisible(); await expect(page.locator('c2-side-nav [role="navigation"]')).toBeHidden() }
    else { await expect(page.locator('c2-side-nav')).toBeVisible(); await expect(page.locator('c2-bottom-nav')).toBeHidden() }

    // 1. Navigate between the screens with the navigation and breadcrumbs.
    for (const [key, url, title] of [['routing', /\/routing$/, /Routing/i], ['handbooks', /\/handbook$/, /Handbook/i], ['insights', /\/insights/, /Insights/], ['settings', /\/settings/, /Settings/], ['queue', /\/queue/, /queue/i]]) {
      await navItem(key).click()
      await expect(page).toHaveURL(url)
      await expect(page.locator('h1').first()).toContainText(title)
      await expectNoHorizontalScroll(page)
      await snap(page, testInfo, 'S9', `01-nav-${key}`)
      await softAxe(page, testInfo, `nav ${key}`)
    }
    await page.getByTestId('account-menu').click()
    await page.locator('c2-menu-item[value="/account"]').click()
    await expect(page).toHaveURL(/\/account/)
    await expectNoHorizontalScroll(page)
    await snap(page, testInfo, 'S9', '01-nav-account')
    // Breadcrumb back from a permit type's routing.
    await page.goto('/routing/1/edit')
    const ellipsis = page.locator('c2-breadcrumb [part~="ellipsis"]')
    if (await ellipsis.isVisible()) { await ellipsis.click(); await snap(page, testInfo, 'S9', '01-breadcrumb-expanded') }
    const routingCrumb = page.getByRole('link', { name: 'Routing', exact: true }).filter({ visible: true }).first()
    await routingCrumb.click()
    await expect(page).toHaveURL(/\/routing$/)

    // 3. Settings: Vietnamese, publication emails off; leaving before saving warns; save.
    await navItem('settings').click()
    await page.locator('c2-select[data-testid="locale-select"]').click()
    await page.locator('c2-select[data-testid="locale-select"] c2-list-item[value="vi"]').click()
    const matrix = page.getByTestId('notify-matrix')
    const box = matrix.getByRole('checkbox').first()
    await box.click()
    const saveBar = page.locator('c2-save-bar')
    await expect.poll(() => saveBar.evaluate(e => e.open)).toBe(true)
    await navItem('queue').click()
    await expect(page.getByRole('button', { name: 'Stay' })).toBeVisible()
    await snap(page, testInfo, 'S9', '02-leave-warning')
    await page.getByRole('button', { name: 'Stay' }).click()
    await expect(page).toHaveURL(/\/settings/)
    await saveBar.getByRole('button', { name: /save/i }).click()
    await expect.poll(async () => (await apiJson(page, '/api/me')).user.locale).toBe('vi')
    const me = (await apiJson(page, '/api/me')).user
    await note(testInfo, { step: 'notify after save', notify: me.notify })
    expect(me.notify.publication.email).toBe(false)
    // Dates and amounts reformat immediately.
    const sample = (await deepText(page, '[data-testid="format-sample"]')) ?? ''
    await note(testInfo, { step: 'vi sample', sample })
    expect(sample).toMatch(/tháng|Th\d|₫|€/)
    expect(sample.replace(/\s/g, '')).toMatch(/4\.800\.000\.000,00/)
    await expect(navItem('queue')).toContainText(/Hàng đợi/)
    await snap(page, testInfo, 'S9', '03-vietnamese')

    // 4. Reload and another context.
    await page.reload()
    await expect(navItem('queue')).toContainText(/Hàng đợi/)
    const ctx = await browser.newContext({ baseURL: testInfo.project.use.baseURL, viewport: page.viewportSize() })
    const p2 = await ctx.newPage()
    await signIn(p2, 'designer')
    await p2.goto('/settings')
    await expect.poll(async () => ((await deepText(p2, '[data-testid="format-sample"]')) ?? '').replace(/\s/g, '')).toMatch(/4\.800\.000\.000,00/)
    await snap(p2, testInfo, 'S9', '04-other-context')
    await ctx.close()
    // Restore English for the other journeys.
    await apiWrite(page, 'PATCH', '/api/me/preferences', { locale: 'en', notify: { publication: { email: true, inbox: true }, assignment: { email: true, inbox: true } } })
  })
})
