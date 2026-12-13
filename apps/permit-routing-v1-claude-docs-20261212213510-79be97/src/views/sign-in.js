import '@c2n/components/form'
import '@c2n/components/form-field'
import '@c2n/components/text-field'
import '@c2n/components/password-field'
import '@c2n/components/card'
import '@c2n/components/banner'
import '@c2n/components/button'
import { html, render, nothing } from 'lit-html'
import { api, resetCsrf } from '../lib/api.js'
import { navigate, query } from '../lib/router.js'
import { session } from '../lib/session.js'

export default function signIn(root) {
  let error = ''
  const next = () => {
    const n = query().next
    return n && n.startsWith('/') && !n.startsWith('//') && !n.startsWith('/sign-in') ? n : '/queue'
  }
  async function submit(e) {
    const { values } = e.detail
    e.detail.waitUntil?.((async () => {
      try {
        await api('/api/auth/sign-in/email', { method: 'POST', body: { email: String(values.email ?? '').trim(), password: String(values.password ?? '') } })
        resetCsrf()
        await session.load()
        navigate(next(), { force: true, replace: true })
      } catch (err) {
        error = err.status === 429 ? err.message : 'The email or password is not correct. Check both and try again.'
        draw()
        root.querySelector('c2-banner')?.focus?.()
      }
    })())
  }
  const draw = () => render(html`
    <main class="signin">
      <c2-card class="signin-card">
        <div slot="header"><span class="brand-mark" aria-hidden="true">▚</span> <h1 class="signin-title">Sign in to Permit routing studio</h1></div>
        ${error ? html`<c2-banner variant="error" heading="Sign-in failed" message=${error} data-testid="signin-error" tabindex="-1"></c2-banner>` : nothing}
        <c2-form error-summary="auto" @valid-submit=${submit}>
          <form novalidate>
            <c2-form-field label="Email">
              <c2-text-field name="email" type="email" autocomplete="username" required></c2-text-field>
            </c2-form-field>
            <c2-form-field label="Password">
              <c2-password-field name="password" autocomplete="current-password" required></c2-password-field>
            </c2-form-field>
            <div class="row"><c2-button type="submit" class="full">Sign in</c2-button></div>
          </form>
        </c2-form>
        <p class="muted">Staff accounts are created by the department; there is no self-registration.</p>
      </c2-card>
    </main>`, root)
  draw()
  document.title = 'Sign in – Permit routing studio'
  return () => render(nothing, root)
}
