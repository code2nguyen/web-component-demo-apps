// Profile, password change and active sessions with revoke.
import { useState, type FormEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Page } from '../Frame'
import { useMe } from '../lib/session'
import { Ago, ErrorState, on, SkeletonRows, toast } from '../lib/ui'

type Session = { id: string; token: string; userAgent: string | null; ipAddress: string | null; createdAt: string; updatedAt: string; expiresAt: string }
const authCall = async (path: string, body?: unknown) => {
  const response = await fetch(`/api/auth${path}`, { method: body === undefined ? 'GET' : 'POST', headers: body === undefined ? undefined : { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw Object.assign(new Error(data.message ?? data.error ?? 'That did not work.'), { status: response.status, code: data.code })
  return data
}
const device = (agent: string | null) => {
  if (!agent) return 'Unknown device'
  const browser = /Edg\//.test(agent) ? 'Edge' : /Chrome\//.test(agent) ? 'Chrome' : /Firefox\//.test(agent) ? 'Firefox' : /Safari\//.test(agent) ? 'Safari' : 'Browser'
  const system = /Android/.test(agent) ? 'Android' : /iPhone|iPad/.test(agent) ? 'iOS' : /Mac OS X/.test(agent) ? 'macOS' : /Windows/.test(agent) ? 'Windows' : /Linux/.test(agent) ? 'Linux' : 'unknown system'
  return `${browser} on ${system}`
}

export default function Account() {
  const me = useMe()
  const sessions = useQuery({ queryKey: ['sessions'], queryFn: () => authCall('/list-sessions') as Promise<Session[]> })
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [error, setError] = useState<{ current?: string; next?: string }>({})
  const [busy, setBusy] = useState(false)
  async function changePassword(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    const found: typeof error = {}
    if (!current) found.current = 'Enter your current password.'
    if (next.length < 8) found.next = 'A new password has at least 8 characters.'
    setError(found)
    if (Object.keys(found).length) return
    setBusy(true)
    try { await authCall('/change-password', { currentPassword: current, newPassword: next, revokeOtherSessions: false }); setCurrent(''); setNext(''); toast('Password changed. Use the new one at your next sign-in.', { variant: 'success' }) }
    catch (e: any) { setError(e.status === 400 || e.status === 401 ? { current: 'That is not your current password. Nothing was changed.' } : { next: e.message }) }
    finally { setBusy(false) }
  }
  const [asking, setAsking] = useState<Session | null>(null)
  const [allShown, setAllShown] = useState(false)
  async function revoke(session: Session) {
    try { await authCall('/revoke-session', { token: session.token }); toast('Session revoked. That device has to sign in again.', { variant: 'success' }); sessions.refetch() } catch (e: any) { toast(e.message, { variant: 'error' }) }
  }
  const list = [...(sessions.data ?? [])].sort((a, b) => Number(b.id === me.sessionId) - Number(a.id === me.sessionId) || b.updatedAt.localeCompare(a.updatedAt))
  return (
    <Page title="Account" narrow description="Your profile, your password and the devices that are signed in as you.">
      <c2-card>
        <h2 slot="header">Profile</h2>
        <div className="row gap-4 wrap profile">
          <c2-avatar name={me.user.name} initial-count={2} className="avatar-lg" />
          <c2-description-list className="grow">
            <c2-description-item label="Name">{me.user.name}</c2-description-item>
            <c2-description-item label="Email">{me.user.email}</c2-description-item>
            <c2-description-item label="Role">{me.user.role === 'scheduler' ? 'Dock scheduler' : 'Carrier dispatcher'}</c2-description-item>
            <c2-description-item label="Company">{me.user.carrierName ?? 'Waalhaven Cold Store'}</c2-description-item>
          </c2-description-list>
        </div>
        <p slot="footer" className="muted small">Names and companies are kept by the dock office: +31 10 555 01 42.</p>
      </c2-card>
      <c2-card>
        <h2 slot="header">Password</h2>
        <c2-form error-summary="none" validate-on="submit"><form className="col" onSubmit={changePassword} noValidate style={{ gap: 16 }}>
          <c2-form-field label="Current password" error-text={error.current ?? ''}>
            <c2-password-field name="current" autocomplete="current-password" value={current} toggle-label="Show current password" ref={on({ input: e => { setCurrent(e.target.value); setError({}) } })} />
          </c2-form-field>
          <c2-form-field label="New password" error-text={error.next ?? ''} hint="At least 8 characters.">
            <c2-password-field name="new" autocomplete="new-password" value={next} meter toggle-label="Show new password" ref={on({ input: e => { setNext(e.target.value); setError({}) } })} />
          </c2-form-field>
          <div><c2-button type="submit" className="quiet" running={busy} disabled={busy}>Change password</c2-button></div>
        </form></c2-form>
      </c2-card>
      <c2-card>
        <h2 slot="header">Active sessions</h2>
        {sessions.isPending ? <SkeletonRows rows={2} height={48} /> : sessions.error ? <ErrorState what="Your sessions" error={sessions.error} retry={() => sessions.refetch()} /> : (
          <div className="list">
            {(allShown ? list : list.slice(0, 5)).map(session => (
              <div key={session.id} className="row gap-3 session" data-current={session.id === me.sessionId}>
                <span className="grow col"><span>{device(session.userAgent)}{session.id === me.sessionId && <c2-badge tone="neutral" style={{ marginLeft: 8 }}>This device</c2-badge>}</span>
                  <span className="small muted">Last seen <Ago at={session.updatedAt} /> · signed in <Ago at={session.createdAt} />{session.ipAddress ? ` · ${session.ipAddress}` : ''}</span></span>
                {session.id !== me.sessionId && <c2-button className="danger" onClick={() => setAsking(session)}>Revoke</c2-button>}
              </div>
            ))}
            {list.length > 5 && <div className="row session"><span className="grow muted small">{allShown ? `All ${list.length} sessions shown.` : `${list.length - 5} more ${list.length - 5 === 1 ? 'session' : 'sessions'} signed in earlier.`}</span><c2-button className="quiet" onClick={() => setAllShown(!allShown)}>{allShown ? 'Show the latest five' : `Show all ${list.length}`}</c2-button></div>}
          </div>
        )}
      </c2-card>
      <c2-confirm-dialog open={asking !== null} destructive heading="Sign this device out?" confirm-label="Revoke session" cancel-label="Keep signed in"
        message={asking ? `${device(asking.userAgent)}, last seen ${new Date(asking.updatedAt).toLocaleString(me.settings.locale, { timeZone: me.siteTz })}. It is sent to sign-in on its next action; unsaved work on it is kept there.` : ''}
        ref={on({ close: e => { const target = asking; setAsking(null); if (e.detail?.confirmed && target) revoke(target) } })} />
    </Page>
  )
}
