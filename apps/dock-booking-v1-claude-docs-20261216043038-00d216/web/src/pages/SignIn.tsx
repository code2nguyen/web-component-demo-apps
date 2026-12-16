import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { applyScheme } from '../lib/session'
import { on } from '../lib/ui'

export function SignIn() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const client = useQueryClient()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const emailRef = useRef<HTMLElement>(null)
  const next = params.get('next')?.startsWith('/') ? params.get('next')! : '/overview'
  useEffect(() => { document.title = 'Sign in · Bayline'; if (!document.documentElement.dataset.theme) applyScheme('system'); emailRef.current?.focus() }, [])

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    if (!email.trim() || !password) { setError('Enter your email and your password.'); return }
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/api/auth/sign-in/email', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: email.trim(), password }) })
      const data = await response.json().catch(() => ({}))
      if (response.ok) { client.clear(); navigate(next, { replace: true }); return }
      setError(response.status === 429 ? data.error ?? 'Too many attempts. Try again in a minute.' : response.status >= 500 ? 'The site server cannot be reached. Try again in a moment.' : 'Email or password is not right. Check both and try again.')
    } catch {
      setError('The site server cannot be reached. Try again in a moment.')
    } finally { setBusy(false) }
  }

  return (
    <main className="sign-in">
      <div className="sign-in-panel">
        <div className="wordmark sign-in-mark">
          <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><rect width="32" height="32" rx="2" fill="var(--c2-theme--color-primary)" /><path d="M7 8h4v16H7zM14 8h4v16h-4zM21 8h4v16h-4z" fill="var(--c2-theme--color-on-primary)" /></svg>
          <span>Bayline</span>
        </div>
        <h1>Sign in</h1>
        <p className="muted">Dock bookings for Waalhaven Cold Store, Rotterdam. Twelve doors, site time Europe/Amsterdam.</p>
        {params.get('reason') === 'ended' && !error && <c2-banner variant="warning" heading="Your session ended" message="Sign in again to continue where you were. What you typed is kept on this device." />}
        {error && <c2-banner variant="error" message={error} role="alert" />}
        <c2-form error-summary="none" validate-on="submit"><form className="col" onSubmit={submit} noValidate>
          <c2-form-field label="Email">
            <c2-text-field ref={on({ input: e => setEmail(e.target.value) }, emailRef)} type="email" name="email" autocomplete="username" value={email} required />
          </c2-form-field>
          <c2-form-field label="Password">
            <c2-password-field ref={on({ input: e => setPassword(e.target.value) })} name="password" autocomplete="current-password" value={password} required toggle-label="Show password" />
          </c2-form-field>
          <c2-button type="submit" running={busy}>Sign in</c2-button>
        </form></c2-form>
        <p className="small muted">No account? Carriers are added by the dock office: +31 10 555 01 42.</p>
      </div>
    </main>
  )
}
