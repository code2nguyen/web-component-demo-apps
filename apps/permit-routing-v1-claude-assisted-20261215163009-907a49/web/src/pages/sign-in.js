// Sign-in: c2-form with email and a c2-password-field (reveal toggle), one generic error, redirect back to `next`.
import '@c2n/components/card'
import '@c2n/components/form'
import '@c2n/components/form-field'
import '@c2n/components/text-field'
import '@c2n/components/password-field'
import '@c2n/components/button'
import '@c2n/components/banner'
import { html, nothing } from 'lit'
import { AppElement, store, navigate, query } from '../lib/app.js'
import { api, resetCsrf } from '../lib/api.js'

class SignIn extends AppElement {
  static properties = { error: { state: true } }
  async submit(event) {
    const { values } = event.detail
    event.detail.waitUntil((async () => {
      this.error = null
      try {
        await api('/api/auth/sign-in/email', { method: 'POST', body: { email: values.email.trim(), password: values.password } })
        resetCsrf()
        store.setMe(await api('/api/me'))
        const next = query().next
        navigate(next && next.startsWith('/') && !next.startsWith('//') ? next : '/queue', { replace: true, force: true })
      } catch (error) {
        this.error = error.status === 401 || error.status === 400 ? 'The email or password is not correct.' : error.status === 429 ? 'Too many attempts. Wait a minute and try again.' : error.message
        await this.updateComplete
        this.querySelector('c2-banner')?.focus?.()
      }
    })())
  }
  render() {
    return html`<div class="sign-in">
      <c2-card>
        <h1 slot="header">Permit routing studio</h1>
        <div class="stack">
          <p class="muted">Sign in with your city staff account.</p>
          ${this.error ? html`<c2-banner variant="error" role="alert" heading="Sign-in failed" message=${this.error} tabindex="-1"></c2-banner>` : nothing}
          <c2-form error-summary="none" @valid-submit=${e => this.submit(e)}>
            <form>
              <c2-form-field label="Email">
                <c2-text-field name="email" type="email" autocomplete="username" required></c2-text-field>
              </c2-form-field>
              <c2-form-field label="Password">
                <c2-password-field name="password" autocomplete="current-password" required></c2-password-field>
              </c2-form-field>
              <div class="row end"><c2-button type="submit">Sign in</c2-button></div>
            </form>
          </c2-form>
        </div>
      </c2-card>
    </div>`
  }
}
customElements.define('app-sign-in', SignIn)
