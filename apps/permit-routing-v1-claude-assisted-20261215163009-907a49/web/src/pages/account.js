// Account: profile with an editable c2-avatar, password change (c2-password-field with reveal) and the active
// sessions from better-auth with last-seen time and a confirmed revoke.
import '@c2n/components/page-header'
import '@c2n/components/card'
import '@c2n/components/avatar'
import '@c2n/components/description-list'
import '@c2n/components/description-list/description-item'
import '@c2n/components/form'
import '@c2n/components/form-field'
import '@c2n/components/password-field'
import '@c2n/components/button'
import '@c2n/components/list'
import '@c2n/components/list-item'
import '@c2n/components/badge'
import '@c2n/components/relative-time'
import '@c2n/components/status-panel'
import '@c2n/components/skeleton'
import '@c2n/feather-icons/icons/monitor.js'
import { html, nothing } from 'lit'
import { AppElement, store, toast, confirmDialog, locale } from '../lib/app.js'
import { api } from '../lib/api.js'

function describeAgent(ua = '') {
  const browser = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Browser'
  const os = /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'macOS' : /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Linux/.test(ua) ? 'Linux' : 'unknown system'
  return `${browser} on ${os}`
}

async function resizeImage(file, size = 192) {
  const bitmap = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const scale = Math.max(size / bitmap.width, size / bitmap.height)
  const w = bitmap.width * scale, h = bitmap.height * scale
  canvas.getContext('2d').drawImage(bitmap, (size - w) / 2, (size - h) / 2, w, h)
  return canvas.toDataURL('image/webp', 0.85)
}

class Account extends AppElement {
  static properties = { sessions: { state: true }, current: { state: true }, sessionsError: { state: true }, revoking: { state: true } }
  constructor() { super(); this.sessions = null; this.current = null; this.sessionsError = null; this.revoking = null }
  connectedCallback() { super.connectedCallback(); this.loadSessions() }

  async loadSessions() {
    this.sessionsError = null
    try {
      const [list, current] = await Promise.all([api('/api/auth/list-sessions'), api('/api/auth/get-session')])
      this.current = current?.session?.token ?? null
      this.sessions = list.sort((a, b) => (b.token === this.current) - (a.token === this.current) || Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
    } catch (error) { this.sessionsError = error }
  }

  async revoke(s) {
    const ok = await confirmDialog({ heading: 'Sign out this session?', message: `${describeAgent(s.userAgent)} will be signed out at its next request.`, confirmLabel: 'Revoke session', destructive: true })
    if (!ok) return
    this.revoking = s.token
    try {
      await api('/api/auth/revoke-session', { method: 'POST', body: { token: s.token } })
      toast({ variant: 'success', message: 'Session revoked. That device is signed out.' })
      await this.loadSessions()
    } catch (error) { toast({ variant: 'error', message: error.message }) } finally { this.revoking = null }
  }

  async onAvatar(e) {
    try {
      const image = await resizeImage(e.detail.file)
      const saved = await api('/api/me/avatar', { method: 'PUT', body: { image } })
      store.setMe({ ...store.me, image: saved.image })
      toast({ variant: 'success', message: 'Profile picture updated.' })
    } catch (error) { toast({ variant: 'error', heading: 'The picture was not saved', message: error.message }) }
  }
  async onAvatarRemove() {
    try { await api('/api/me/avatar', { method: 'PUT', body: { image: null } }); store.setMe({ ...store.me, image: null }); toast({ message: 'Profile picture removed.' }) }
    catch (error) { toast({ variant: 'error', message: error.message }) }
  }

  changePassword(e) {
    const { values } = e.detail
    const form = e.target
    e.detail.waitUntil((async () => {
      try {
        await api('/api/auth/change-password', { method: 'POST', body: { currentPassword: values.currentPassword, newPassword: values.newPassword, revokeOtherSessions: false } })
        form.reset()
        toast({ variant: 'success', message: 'Password changed. Use the new password next time you sign in.' })
      } catch (error) {
        const wrong = error.status === 400 || error.status === 401 || /invalid password/i.test(error.message)
        form.setErrors(wrong ? { currentPassword: 'This is not your current password.' } : {})
        if (!wrong) toast({ variant: 'error', message: error.message })
      }
    })())
  }

  render() {
    const me = store.me
    return html`<div class="page narrow">
      <c2-page-header><h1>Account</h1><span slot="description">Your profile, password and the devices signed in to your account.</span></c2-page-header>
      <c2-card>
        <h2 slot="header">Profile</h2>
        <div class="row profile">
          <c2-avatar class="profile-avatar" name=${me.name} src=${me.image ?? ''} auto-color editable accept="image/png,image/jpeg,image/webp" max-size="5000000"
            alt=${`Profile picture of ${me.name}`} @avatar-change=${e => this.onAvatar(e)} @avatar-remove=${() => this.onAvatarRemove()}
            @file-reject=${() => toast({ variant: 'error', message: 'Choose a PNG, JPEG or WebP image under 5 MB.' })}></c2-avatar>
          <c2-description-list class="grow">
            <c2-description-item label="Name"><span dir="auto">${me.name}</span></c2-description-item>
            <c2-description-item label="Email">${me.email}</c2-description-item>
            <c2-description-item label="Role">${me.role === 'designer' ? 'Process designer' : 'Reviewer'}</c2-description-item>
          </c2-description-list>
        </div>
      </c2-card>
      <c2-card>
        <h2 slot="header">Password</h2>
        <c2-form .validator=${v => v.newPassword && v.confirmPassword !== v.newPassword ? { confirmPassword: 'The two new passwords differ.' } : v.newPassword === v.currentPassword ? { newPassword: 'Choose a password different from the current one.' } : {}}
          @valid-submit=${e => this.changePassword(e)}>
          <form class="stack" novalidate>
            <c2-form-field label="Current password"><c2-password-field name="currentPassword" required autocomplete="current-password"></c2-password-field></c2-form-field>
            <c2-form-field label="New password" hint="At least 10 characters."><c2-password-field name="newPassword" required minlength="10" maxlength="128" meter autocomplete="new-password"></c2-password-field></c2-form-field>
            <c2-form-field label="Repeat the new password"><c2-password-field name="confirmPassword" required autocomplete="new-password"></c2-password-field></c2-form-field>
            <div class="row end"><c2-button type="submit">Change password</c2-button></div>
          </form>
        </c2-form>
      </c2-card>
      <c2-card>
        <h2 slot="header">Active sessions</h2>
        ${this.sessionsError ? html`<c2-status-panel status="error" heading="Sessions could not be loaded" description=${this.sessionsError.message}><c2-button slot="actions" @click=${() => this.loadSessions()}>Retry</c2-button></c2-status-panel>`
          : !this.sessions ? html`<c2-skeleton variant="text" lines="3" label="Loading sessions"></c2-skeleton>`
          : html`<c2-list aria-label="Active sessions" class="sessions">
            ${this.sessions.map(s => html`<c2-list-item label=${describeAgent(s.userAgent)}>
              <c2-feather-monitor slot="prefix-icon"></c2-feather-monitor>
              <span class="row">${describeAgent(s.userAgent)} ${s.token === this.current ? html`<c2-badge tone="success">This device</c2-badge>` : nothing}</span>
              <span slot="description">Last seen <c2-relative-time date=${s.updatedAt} locale=${locale()}></c2-relative-time> · signed in <c2-relative-time date=${s.createdAt} locale=${locale()}></c2-relative-time>${s.ipAddress ? ` · ${s.ipAddress}` : ''}</span>
              ${s.token !== this.current ? html`<c2-button slot="suffix-icon" class="secondary" ?running=${this.revoking === s.token} @click=${e => { e.stopPropagation(); this.revoke(s) }}>Revoke</c2-button>` : nothing}
            </c2-list-item>`)}
          </c2-list>`}
      </c2-card>
    </div>`
  }
}
customElements.define('app-account', Account)
