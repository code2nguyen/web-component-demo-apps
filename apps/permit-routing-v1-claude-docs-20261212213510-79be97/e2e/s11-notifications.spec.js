import { expect, test } from '@playwright/test'
import { apiAs, signIn, createType, registerApp, simpleGraph, uniq, key, mailbox, clearMailbox, USERS } from './helpers.js'
import { watchErrors } from './chaos.js'

const PUB_EMAIL = 'A routing version or a handbook is published Email'
const mailsTo = (mails, email) => mails.filter(m => m.to.some(t => t.address === email))
const unreadOf = async api => (await api.get('/api/notifications')).body.unread

test('S11 publications and assignments reach reviewers by email (MailDev) and in the inbox, following their settings', async ({ page, browser }) => {
  test.setTimeout(180000)
  const errors = watchErrors(page)
  const designer = await apiAs('designer')
  const reviewer = await apiAs('reviewer')
  const reviewer2 = await apiAs('reviewer2')
  const name = uniq('S11 notices – Façade')
  const type = await createType(designer, { name, publish: false })
  try {
    // 1. empty mailbox
    await clearMailbox()
    expect(await mailbox()).toHaveLength(0)
    const unreadBefore = await unreadOf(reviewer2)

    // 2. the designer publishes a routing version and a handbook through the UI
    await signIn(page, 'designer', `/routing/${type.id}/edit`)
    await page.getByTestId('publish').click()
    await expect(page.getByTestId('published-badge')).toContainText('v1')
    await page.goto(`/handbook/${type.id}/edit`)
    await page.getByTestId('publish').click()
    await expect(page.getByTestId('published-badge')).toContainText('v1')

    // 3. a reviewer assigns an application to reviewer2
    const app = await registerApp(reviewer, type.id, { applicantName: 'Trần Thị Mai <b>&amp;</b>' })
    const r2 = (await reviewer.get('/api/reviewers?q=nguy')).body.find(u => u.email === USERS.reviewer2.email)
    expect((await reviewer.patch(`/api/applications/${app.id}/assignee`, { assigneeId: r2.id })).status).toBe(200)

    // 4. MailDev: one email per publication per reviewer, one assignment email for reviewer2
    await expect.poll(async () => (await mailbox()).length, { timeout: 15000 }).toBe(5)
    const mails = await mailbox()
    for (const who of [USERS.reviewer.email, USERS.reviewer2.email]) {
      const mine = mailsTo(mails, who)
      const routing = mine.filter(m => m.subject === `Routing published: ${name} – version 1`)
      const handbook = mine.filter(m => m.subject === `Handbook published: ${name} – version 1`)
      expect(routing, who).toHaveLength(1)
      expect(handbook, who).toHaveLength(1)
      expect(routing[0].text).toContain(`/routing/${type.id}/v/1`)
      expect(routing[0].text).toContain(name)
      expect(handbook[0].text).toContain(`/handbook/${type.id}`)
    }
    const assigned = mailsTo(mails, USERS.reviewer2.email).filter(m => m.subject === `Application assigned to you: ${app.reference}`)
    expect(assigned).toHaveLength(1)
    expect(assigned[0].text).toContain('Applicant: Trần Thị Mai <b>&amp;</b>')
    expect(assigned[0].text).toContain('Current step: Intake')
    expect(assigned[0].text).toContain(`/queue?open=${app.id}`)
    expect(mailsTo(mails, USERS.reviewer.email).filter(m => /assigned/i.test(m.subject))).toHaveLength(0)

    // 5. reviewer2's inbox: the unread count matches the three new events; opening an entry marks it read and opens it
    const ctx2 = await browser.newContext({ baseURL: 'http://127.0.0.1:4173', viewport: page.viewportSize() })
    const p2 = await ctx2.newPage()
    await signIn(p2, 'reviewer2', '/queue')
    const unread = unreadBefore + 3
    expect(await unreadOf(reviewer2)).toBe(unread)
    const trigger = p2.getByTestId('inbox-trigger')
    await expect(trigger).toHaveAttribute('aria-label', `Notifications, ${unread} unread`)
    await trigger.click()
    const center = p2.locator('c2-notification-center')
    await expect(center.getByText(`Assigned: ${app.reference} – Trần Thị Mai <b>&amp;</b>`)).toBeVisible()
    await expect(center.getByText(`Routing v1 published: ${name}`)).toBeVisible()
    await expect(center.getByText(`Handbook v1 published: ${name}`)).toBeVisible()
    await center.getByText(`Assigned: ${app.reference} – Trần Thị Mai <b>&amp;</b>`).click()
    await expect(p2).toHaveURL(new RegExp(`/queue\\?open=${app.id}`))
    await expect(p2.getByTestId('drawer').locator('#drawer-ref')).toHaveText(app.reference)
    await expect(trigger).toHaveAttribute('aria-label', `Notifications, ${unread - 1} unread`)
    expect(await unreadOf(reviewer2)).toBe(unread - 1)

    // 6. reviewer2 turns off publication emails in settings; the next publication emails only the other reviewer
    await p2.keyboard.press('Escape')
    await p2.goto('/settings')
    const box = p2.getByTestId('notify-matrix').getByRole('checkbox', { name: PUB_EMAIL })
    await box.click()
    await expect(box).not.toBeChecked()
    await p2.getByTestId('save-bar').getByRole('button', { name: 'Save' }).click()
    await expect(p2.getByText('Settings saved.')).toBeVisible()
    await clearMailbox()
    const g = simpleGraph()
    g.nodes[1].label = 'Zoning and heritage review'
    expect((await designer.put(`/api/permit-types/${type.id}/draft`, { graph: g })).status).toBe(200)
    expect((await designer.post(`/api/permit-types/${type.id}/publish`, { key: key() })).status).toBe(200)
    await expect.poll(async () => (await mailbox()).length, { timeout: 15000 }).toBe(1)
    const after = await mailbox()
    expect(mailsTo(after, USERS.reviewer.email).map(m => m.subject)).toEqual([`Routing published: ${name} – version 2`])
    expect(mailsTo(after, USERS.reviewer2.email)).toHaveLength(0)
    const inbox = (await reviewer2.get('/api/notifications')).body
    expect(inbox.items.some(n => n.title === `Routing v2 published: ${name}`)).toBe(true)
    await p2.reload()
    await expect(trigger).toHaveAttribute('aria-label', `Notifications, ${unread} unread`)
    await ctx2.close()
    errors.expectNone()
  } finally {
    await reviewer2.patch('/api/me/preferences', { notify: { publication: { email: true, inbox: true }, assignment: { email: true, inbox: true } } })
    await designer.dispose(); await reviewer.dispose(); await reviewer2.dispose()
  }
})
