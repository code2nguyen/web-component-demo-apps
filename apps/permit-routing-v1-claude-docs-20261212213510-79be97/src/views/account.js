// Account: profile with an editable c2-avatar, password change (c2-password-field with reveal) through
// better-auth, and the active sessions with last-seen time and a confirmed revoke.
import '@c2n/components/page-header'
import '@c2n/components/card'
import '@c2n/components/avatar'
import '@c2n/components/form'
import '@c2n/components/form-field'
import '@c2n/components/text-field'
import '@c2n/components/password-field'
import '@c2n/components/button'
import '@c2n/components/relative-time'
import '@c2n/components/badge'
import '@c2n/components/skeleton'
import '@c2n/components/banner'
import { html, render, nothing } from 'lit-html'
import { api } from '../lib/api.js'
import { session } from '../lib/session.js'
import { toast, toastError, ask } from '../lib/ui.js'

// With <form novalidate>, c2-form only re-checks every field's constraints (required, length) before
// valid-submit when a validator is set, so each form passes one that adds no errors of its own.
const checkFields = () => ({})

const device = ua => {
  const s = String(ua ?? '')
  if (!s) return 'Unknown device'
  const browser = /Edg\//.test(s) ? 'Edge' : /Firefox\//.test(s) ? 'Firefox' : /Chrome\//.test(s) ? 'Chrome' : /Safari\//.test(s) ? 'Safari' : 'Browser'
  const os = /Android/.test(s) ? 'Android' : /iPhone|iPad/.test(s) ? 'iOS' : /Windows/.test(s) ? 'Windows' : /Mac OS X/.test(s) ? 'macOS' : /Linux/.test(s) ? 'Linux' : 'unknown system'
  return `${browser} on ${os}`
}

export default function accountView(root) {
  const s = { sessions: null, sessionsError: null, currentId: null, nameSaving: false, avatarSaving: false }
  let destroyed = false
  document.title = 'Account – Permit routing studio'

  async function loadSessions() {
    s.sessionsError = null
    try {
      const r = await api('/api/me/sessions')
      s.currentId = r.currentId
      s.sessions = r.sessions
      s.total = r.total
    } catch (error) { s.sessionsError = error }
    draw()
  }

  async function saveProfile(body, what) {
    const r = await api('/api/me/profile', { method: 'PATCH', body })
    session.setUser(r.user)
    toast(`${what} saved.`, { heading: 'Saved' })
    draw()
  }
  async function onAvatar(e) {
    const file = e.detail.file
    if (file.size > 1_400_000) { toastError(new Error('Choose an image under 1.4 MB.'), 'Image too large'); return }
    const dataUrl = await new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = reject; r.readAsDataURL(file) })
    try { await saveProfile({ image: dataUrl }, 'Profile picture') } catch (error) { toastError(error, 'The picture was not saved'); draw() }
  }
  async function onAvatarRemove() {
    try { await saveProfile({ image: null }, 'Profile picture removal') } catch (error) { toastError(error, 'The picture was not removed') }
  }

  async function changePassword(e) {
    const { values } = e.detail
    const work = (async () => {
      if (values.newPassword !== values.confirmPassword) throw { confirmPassword: 'The two new passwords differ.' }
      try {
        await api('/api/auth/change-password', { method: 'POST', body: { currentPassword: values.currentPassword, newPassword: values.newPassword, revokeOtherSessions: false } })
      } catch (error) {
        if (error.status === 400 || error.status === 401) throw { currentPassword: 'The current password is not correct.' }
        toastError(error, 'The password was not changed')
        throw {}
      }
      e.target.reset?.()
      toast('Password changed. Use the new one next time you sign in.', { heading: 'Password changed' })
    })()
    e.detail.waitUntil ? e.detail.waitUntil(work) : await work
  }

  async function revoke(sess) {
    const ok = await ask({ heading: 'Revoke this session?', message: `${device(sess.userAgent)} will be signed out at its next request.`, confirmLabel: 'Revoke', cancelLabel: 'Keep', destructive: true })
    if (!ok) return
    try {
      await api('/api/auth/revoke-session', { method: 'POST', body: { token: sess.token } })
      toast(`Session on ${device(sess.userAgent)} revoked.`)
    } catch (error) { toastError(error, 'The session was not revoked') }
    loadSessions()
  }

  function sessionsList() {
    if (s.sessionsError) return html`<c2-banner variant="error" heading="Sessions could not be loaded" message=${s.sessionsError.message}><c2-button slot="actions" @click=${loadSessions}>Retry</c2-button></c2-banner>`
    if (!s.sessions) return html`<c2-skeleton variant="text" lines="3" label="Loading sessions"></c2-skeleton>`
    return html`<div role="list" aria-label="Active sessions" class="session-list">
      ${s.sessions.map(x => html`<div role="listitem" class="session-row" data-testid="session-row">
        <div class="session-row__text"><span class="session-row__device">${device(x.userAgent)}</span>
        <span class="session-row__meta muted">Last active <c2-relative-time .date=${x.updatedAt}></c2-relative-time>${x.ipAddress ? ` · ${x.ipAddress}` : ''} · signed in <c2-relative-time .date=${x.createdAt}></c2-relative-time></span></div>
        ${x.id === s.currentId ? html`<c2-badge tone="info">This device</c2-badge>`
          : html`<c2-button class="danger" @click=${() => revoke(x)} data-testid="revoke-session">Revoke</c2-button>`}
      </div>`)}
    </div>
    ${s.total > s.sessions.length ? html`<p class="muted small" data-testid="sessions-more">Showing the ${s.sessions.length} most recently active of ${s.total} sessions.</p>` : nothing}`
  }

  function draw() {
    if (destroyed) return
    const u = session.user
    render(html`<c2-page-header>
        <h1>Account</h1>
        <p slot="description" class="muted">${u.email} · ${u.role === 'designer' ? 'Process designer' : 'Reviewer'}</p>
      </c2-page-header>
      <div class="settings-cards">
        <c2-card>
          <h2 slot="header">Profile</h2>
          <div class="profile-row">
            <c2-avatar class="profile-avatar" editable name=${u.name} src=${u.image || nothing} auto-color initial-count="2" accept="image/png,image/jpeg,image/webp"
              alt=${`Profile picture of ${u.name}`} @avatar-change=${onAvatar} @avatar-remove=${onAvatarRemove} data-testid="avatar"></c2-avatar>
            <c2-form .validator=${checkFields} class="grow" @valid-submit=${e => e.detail.waitUntil?.(saveProfile({ name: String(e.detail.values.name).trim() }, 'Name').catch(err => { toastError(err, 'The name was not saved'); throw {} }))}>
              <form novalidate>
                <c2-form-field label="Name" counter>
                  <c2-text-field name="name" required maxlength="200" .value=${u.name}></c2-text-field>
                </c2-form-field>
                <div class="row"><c2-button type="submit" class="secondary">Save name</c2-button></div>
              </form>
            </c2-form>
          </div>
        </c2-card>
        <c2-card>
          <h2 slot="header">Password</h2>
          <c2-form .validator=${checkFields} @valid-submit=${changePassword} data-testid="password-form">
            <form novalidate>
              <c2-form-field label="Current password">
                <c2-password-field name="currentPassword" autocomplete="current-password" required></c2-password-field>
              </c2-form-field>
              <c2-form-field label="New password" hint="At least 10 characters.">
                <c2-password-field name="newPassword" autocomplete="new-password" required minlength="10" maxlength="128" meter></c2-password-field>
              </c2-form-field>
              <c2-form-field label="Repeat the new password">
                <c2-password-field name="confirmPassword" autocomplete="new-password" required minlength="10" maxlength="128"></c2-password-field>
              </c2-form-field>
              <div class="row"><c2-button type="submit" data-testid="change-password">Change password</c2-button></div>
            </form>
          </c2-form>
        </c2-card>
        <c2-card>
          <h2 slot="header">Active sessions</h2>
          <p class="muted">Revoking a session signs that device out at its next request.</p>
          ${sessionsList()}
        </c2-card>
      </div>`, root)
  }
  draw()
  loadSessions()
  return () => { destroyed = true; render(nothing, root) }
}
