// S11: email through the local MailDev and the in-app inbox. Written from case.json.
import { expect, test } from '@playwright/test'
import { snap } from './helpers.js'
import { signIn, apiJson, apiWrite, note, clearMails, mails, mailTo, LOGIN, isMobile } from './app.js'
import { writeFile } from 'node:fs/promises'

const ON = { publication: { email: true, inbox: true }, assignment: { email: true, inbox: true } }

test.describe('S11 notifications', () => {
  test('S11 publications and assignments reach reviewers by email and inbox, honouring settings', async ({ page, browser }, testInfo) => {
    test.setTimeout(180000)
    const ctxOf = async role => { const c = await browser.newContext({ baseURL: testInfo.project.use.baseURL, viewport: page.viewportSize(), hasTouch: isMobile(testInfo), isMobile: isMobile(testInfo) }); const p = await c.newPage(); await signIn(p, role); return { c, p } }
    const r2 = await ctxOf('reviewer2')
    await apiWrite(r2.p, 'PATCH', '/api/me/preferences', { notify: ON })
    const unreadBefore = (await apiJson(r2.p, '/api/notifications')).unread

    // 1. Clear the mailbox.
    await clearMails()
    expect(await mails()).toEqual([])

    // 2. Designer publishes a routing version and a handbook.
    await signIn(page, 'designer')
    const pt = (await apiJson(page, '/api/permit-types')).find(t => t.name === 'Building permit – single-family house')
    await page.goto(`/routing/${pt.id}/edit`)
    const before = (await apiJson(page, `/api/permit-types/${pt.id}`)).publishedVersion
    await page.getByTestId('publish').click()
    await expect.poll(async () => (await apiJson(page, `/api/permit-types/${pt.id}`)).publishedVersion).toBe(before + 1)
    const routingVersion = before + 1
    await page.goto(`/handbook/${pt.id}/edit`)
    const hbBefore = (await apiJson(page, `/api/permit-types/${pt.id}/handbook`)).version
    await page.getByTestId('publish').click()
    await expect.poll(async () => (await apiJson(page, `/api/permit-types/${pt.id}/handbook`)).version).toBe(hbBefore + 1)

    // 3. Reviewer assigns an application to reviewer2.
    const rv = await ctxOf('reviewer')
    const r2name = (await apiJson(rv.p, '/api/reviewers?q=')).find(u => u.email === LOGIN.reviewer2).name
    const app = (await apiJson(rv.p, '/api/applications')).rows.find(a => a.assignee !== r2name)
    await rv.p.goto(`/queue?open=${app.id}`)
    const assignee = rv.p.locator('c2-autocomplete[data-testid="assignee"] input')
    await assignee.click()
    await assignee.pressSequentially(r2name.slice(0, 4), { delay: 50 })
    await expect(rv.p.locator('c2-autocomplete[data-testid="assignee"] c2-list-item').first()).toBeVisible()
    await rv.p.keyboard.press('Enter')
    await expect.poll(async () => (await apiJson(rv.p, `/api/applications/${app.id}`)).assignee_email).toBe(LOGIN.reviewer2)

    // 4. Read the mailbox through the MailDev API.
    let box = []
    await expect.poll(async () => { box = await mails(); return mailTo(box, LOGIN.reviewer2).length }, { timeout: 15000 }).toBeGreaterThanOrEqual(3)
    const summary = box.map(m => ({ to: m.to.map(t => t.address), subject: m.subject, text: (m.text ?? '').slice(0, 400) }))
    await writeFile(`../review/maildev-${testInfo.project.name}.json`, JSON.stringify(summary, null, 2))
    for (const who of [LOGIN.reviewer, LOGIN.reviewer2]) {
      const mine = mailTo(box, who)
      const pubs = mine.filter(m => /publish/i.test(m.subject))
      expect(pubs.length, `${who} publication emails`).toBe(2)
      for (const m of pubs) {
        expect(`${m.subject} ${m.text}`).toContain(pt.name)
        expect(m.text).toMatch(/version\s*\d+/i)
        expect(m.text).toMatch(/https?:\/\/\S+/)
      }
      expect(pubs.some(m => new RegExp(`version\\s*${routingVersion}`, 'i').test(`${m.subject} ${m.text}`))).toBe(true)
    }
    const assign = mailTo(box, LOGIN.reviewer2).filter(m => /assign/i.test(m.subject))
    expect(assign.length).toBe(1)
    expect(assign[0].text).toContain(app.reference)
    expect(assign[0].text).toContain(app.applicant_name)
    expect(assign[0].text).toContain(app.step_label)
    expect(mailTo(box, LOGIN.reviewer).filter(m => /assign/i.test(m.subject)).length).toBe(0)

    // 5. reviewer2 opens the inbox: unread count, open an entry (marked read, navigates).
    await r2.p.goto('/queue')
    const inbox = await apiJson(r2.p, '/api/notifications')
    expect(inbox.unread).toBe(unreadBefore + 3)
    await expect(r2.p.locator('c2-indicator')).toHaveAttribute('count', String(inbox.unread))
    await r2.p.getByTestId('inbox-trigger').click()
    const center = r2.p.locator('c2-notification-center')
    await expect(center).toBeVisible()
    await snap(r2.p, testInfo, 'S11', '01-inbox')
    const entry = center.getByText(new RegExp(app.reference)).first()
    await expect(entry).toBeVisible()
    await entry.click()
    await expect(r2.p).toHaveURL(new RegExp(`open=${app.id}`))
    await expect.poll(async () => (await apiJson(r2.p, '/api/notifications')).unread).toBe(inbox.unread - 1)
    await snap(r2.p, testInfo, 'S11', '02-opened-entry')

    // 6. reviewer2 turns publication emails off in settings; publish again.
    await r2.p.goto('/settings')
    const matrix = r2.p.getByTestId('notify-matrix')
    const pubEmail = matrix.getByRole('checkbox').first()
    await pubEmail.click()
    await r2.p.locator('c2-save-bar').getByRole('button', { name: /save/i }).click()
    await expect.poll(async () => (await apiJson(r2.p, '/api/me')).user.notify.publication.email).toBe(false)
    expect((await apiJson(r2.p, '/api/me')).user.notify.publication.inbox).toBe(true)
    await clearMails()
    const unread2 = (await apiJson(r2.p, '/api/notifications')).unread
    await page.goto(`/routing/${pt.id}/edit`)
    await page.getByTestId('publish').click()
    await expect.poll(async () => mailTo(await mails(), LOGIN.reviewer).length, { timeout: 15000 }).toBe(1)
    await page.waitForTimeout(1500)
    expect(mailTo(await mails(), LOGIN.reviewer2).length).toBe(0)
    await expect.poll(async () => (await apiJson(r2.p, '/api/notifications')).unread).toBe(unread2 + 1)
    await note(testInfo, { step: 'mail after opt-out', mails: (await mails()).map(m => m.to.map(t => t.address)) })
    await apiWrite(r2.p, 'PATCH', '/api/me/preferences', { notify: ON })
    await r2.c.close(); await rv.c.close()
  })
})
