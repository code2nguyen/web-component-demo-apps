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

// With <form novalidate>, c2-form only re-checks every field's constraints (required, length) before
// valid-submit when a validator is set, so each form passes one that adds no errors of its own.
const checkFields = () => ({})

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
  // The inputs live inside the fields' shadow roots, so the browser's implicit submission (Enter in a text
  // input) never reaches the light-DOM <form>. Enter in either field submits through c2-form instead.
  const onKeydown = e => {
    if (e.key !== 'Enter' || e.isComposing || e.shiftKey || e.altKey || e.ctrlKey || e.metaKey) return
    if (!e.target.closest?.('c2-text-field, c2-password-field') || e.composedPath()[0]?.localName !== 'input') return
    e.preventDefault()
    e.currentTarget.closest('c2-form')?.submit()
  }
  const draw = () => render(html`
    <main class="signin">
      <c2-card class="signin-card">
        <div slot="header"><span class="brand-mark" aria-hidden="true">▚</span> <h1 class="signin-title">Sign in to Permit routing studio</h1></div>
        ${error ? html`<c2-banner variant="error" heading="Sign-in failed" message=${error} data-testid="signin-error" tabindex="-1"></c2-banner>` : nothing}
        <c2-form .validator=${checkFields} error-summary="auto" @valid-submit=${submit}>
          <form novalidate @keydown=${onKeydown}>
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
