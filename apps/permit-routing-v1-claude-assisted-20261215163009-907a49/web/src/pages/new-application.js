// Intake form for a paper application: c2-form with an error summary, three c2-fieldset groups, a structured
// postal address (c2-address-field), the paper date as day/month/year (c2-date-fields), the project value in euros
// (c2-money-input), an optional phone (c2-phone-input), unsaved-changes protection and a double-submit guard.
import '@c2n/components/page-header'
import '@c2n/components/breadcrumb'
import '@c2n/components/link-button'
import '@c2n/components/form'
import '@c2n/components/form-field'
import '@c2n/components/fieldset'
import '@c2n/components/text-field'
import '@c2n/components/textarea'
import '@c2n/components/select'
import '@c2n/components/list-item'
import '@c2n/components/autocomplete'
import '@c2n/components/address-field'
import '@c2n/components/date-input/date-fields'
import '@c2n/components/money-input'
import '@c2n/components/phone-input'
import '@c2n/components/save-bar'
import '@c2n/components/button'
import '@c2n/components/status-panel'
import '@c2n/components/skeleton'
import { html, nothing } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { AppElement, isReviewer, toast, confirmDialog, navigate, router, uuid, locale } from '../lib/app.js'
import { api } from '../lib/api.js'
import { districts, permitTypes } from '../lib/ref.js'

const todayIso = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date())

class NewApplication extends AppElement {
  static properties = { types: { state: true }, districtList: { state: true }, dirty: { state: true }, submitting: { state: true }, error: { state: true }, districtId: { state: true }, districtError: { state: true }, formKey: { state: true } }
  constructor() {
    super()
    this.types = null; this.districtList = []; this.dirty = false; this.submitting = false; this.error = null; this.districtId = null; this.districtError = ''
    this.requestId = uuid()
    this.formKey = 0
    this.guard = async () => {
      if (!this.dirty) return true
      return confirmDialog({ heading: 'Leave without registering?', message: 'The application you started is not saved. Leaving discards it.', confirmLabel: 'Discard and leave', cancelLabel: 'Stay', destructive: true })
    }
  }
  connectedCallback() { super.connectedCallback(); router.guards.add(this.guard); this.load() }
  disconnectedCallback() { super.disconnectedCallback(); router.guards.delete(this.guard) }

  async load() {
    this.error = null
    try {
      const [types, list] = await Promise.all([permitTypes(), districts()])
      this.types = types; this.districtList = list
    } catch (error) { this.error = error }
  }

  get form() { return this.querySelector('c2-form') }

  validator() {
    // Cross-field rules c2-form runs once every control passes its own constraints.
    const errors = {}
    if (!this.districtId) errors.district = 'Choose the district from the list.'
    return errors
  }

  async onSubmit(e) {
    if (this.submitting) return
    const el = sel => this.querySelector(sel)
    const money = el('c2-money-input').value
    const body = {
      requestId: this.requestId,
      permitTypeId: Number([].concat(el('c2-select[name="permitTypeId"]').value)[0]),
      applicantName: el('c2-text-field[name="applicantName"]').value.trim(),
      applicantEmail: el('c2-text-field[name="applicantEmail"]').value.trim() || null,
      applicantPhone: el('c2-phone-input').value || null,
      address: Object.fromEntries(Object.entries(el('c2-address-field').value ?? {}).filter(([, v]) => v).map(([k, v]) => [k, String(v).trim()])),
      districtId: this.districtId,
      paperDate: el('c2-date-fields').value,
      projectValueCents: money === '' || money === null || money === undefined ? null : Number(money),
      description: el('c2-textarea[name="description"]').value || null
    }
    this.submitting = true
    e.detail.waitUntil((async () => {
      try {
        const created = await api('/api/applications', { method: 'POST', body })
        this.dirty = false
        this.form.markPristine()
        toast({ variant: 'success', heading: `Application ${created.reference} registered`, message: created.step ? `It is waiting at “${created.step}”.` : 'It was already registered.' })
        navigate(`/queue?open=${created.id}`, { force: true })
      } catch (error) {
        if (error.fields) this.form.setErrors(error.fields)
        if (error.fields?.permitTypeId || error.fields?.paperDate) this.querySelector(error.fields.permitTypeId ? 'c2-select[name="permitTypeId"]' : 'c2-date-fields')?.focus?.()
        toast({ variant: 'error', heading: 'The application was not registered', message: error.message })
      } finally { this.submitting = false }
    })())
  }

  discard() {
    this.dirty = false
    this.districtId = null
    this.requestId = uuid()
    this.formKey++
  }

  render() {
    if (!isReviewer()) return html`<c2-status-panel status="warning" heading="Only reviewers register applications" description="Your role can read the queue but not register applications.">
      <c2-button slot="actions" @click=${() => navigate('/queue')}>Back to the queue</c2-button></c2-status-panel>`
    if (this.error) return html`<c2-status-panel status="error" heading="The form could not be prepared" description=${this.error.message}><c2-button slot="actions" @click=${() => this.load()}>Retry</c2-button></c2-status-panel>`
    const types = this.types
    return html`<div class="page narrow">
      <c2-page-header>
        <c2-breadcrumb slot="breadcrumb" aria-label="Location"><c2-link-button href="/queue">Queue</c2-link-button><span>New application</span></c2-breadcrumb>
        <h1>Register a paper application</h1>
        <span slot="description">The application enters the first step of its permit type's published routing.</span>
      </c2-page-header>
      ${!types ? html`<c2-skeleton variant="rect" style="height: 900px" label="Loading the form"></c2-skeleton>` : this.renderForm(types)}
    </div>`
  }

  renderForm(types) {
    const today = todayIso()
    return keyed(this.formKey, html`<c2-form error-summary="always" warn-unsaved .validator=${() => this.validator()}
      @valid-submit=${e => this.onSubmit(e)} @dirty-change=${e => { this.dirty = e.detail.dirty }}>
      <form class="stack intake-form" novalidate>
        <c2-fieldset legend="Applicant" description="Who filed the paper form.">
          <div class="form-grid">
            <c2-form-field class="full" label="Permit type">
              <c2-select name="permitTypeId" required searchable search-placeholder="Find a permit type" placeholder="Choose a permit type" aria-label="Permit type">
                ${types.map(t => html`<c2-list-item value=${String(t.id)} label=${t.name} ?disabled=${!t.routing_version}>${t.name}${t.routing_version ? nothing : html`<span slot="description">No published routing yet</span>`}</c2-list-item>`)}
              </c2-select>
              <span slot="error" data-match="valueMissing">Choose the permit type.</span>
            </c2-form-field>
            <c2-form-field class="full" label="Applicant name" counter>
              <c2-text-field name="applicantName" required maxlength="200" autocomplete="name"></c2-text-field>
              <span slot="error" data-match="valueMissing">Enter the applicant's name.</span>
            </c2-form-field>
            <c2-form-field label="Email" necessity="optional" hint="Leave empty if the form gives none.">
              <c2-text-field name="applicantEmail" type="email" maxlength="200" autocomplete="email"></c2-text-field>
              <span slot="error" data-match="typeMismatch">Enter an email like name@example.org.</span>
            </c2-form-field>
            <c2-form-field label="Phone" necessity="optional" hint="With the country code.">
              <c2-phone-input name="applicantPhone" country="FR" .preferredCountries=${['FR', 'DE', 'VN', 'JP']} locale=${locale()}></c2-phone-input>
            </c2-form-field>
          </div>
        </c2-fieldset>
        <c2-fieldset legend="Property" description="Where the works take place.">
          <div class="form-grid">
            <c2-form-field class="full" label="Property address" hint="The parts and the postal-code check follow the chosen country.">
              <c2-address-field name="address" required country="FR"></c2-address-field>
              <span slot="error" data-match="valueMissing">Fill in the required parts of the address.</span>
            </c2-form-field>
            <c2-form-field class="full" label="District" error-text=${this.districtError}>
              <c2-autocomplete name="district" required aria-label="District" placeholder="Type a district (350)" .suggestions=${this.districtList} item-key="id" label-field="name" .searchFields=${['name']}
                max-results="40" show-empty selection-behavior="preserve"
                @suggestion-select=${e => { this.districtId = Number(e.detail.item.id); this.districtError = '' }}
                @input=${e => { const match = this.districtList.find(d => d.name === e.target.value); this.districtId = match?.id ?? null }}>
                <span slot="empty">No district matches</span>
              </c2-autocomplete>
              <span slot="error" data-match="valueMissing">Choose the district.</span>
            </c2-form-field>
          </div>
        </c2-fieldset>
        <c2-fieldset legend="Project" description="As written on the paper form.">
          <div class="form-grid">
            <c2-form-field label="Date on the paper form" hint="Day, month and year. Not in the future.">
              <c2-date-fields name="paperDate" required order="dmy" max=${today} min="1900-01-01"></c2-date-fields>
              <span slot="error" data-match="valueMissing">Enter the date written on the paper form.</span>
            </c2-form-field>
            <c2-form-field label="Declared project value" necessity="optional" hint="In euros, 0.00 to 10,000,000,000.00.">
              <c2-money-input name="projectValueCents" currency="EUR" min="0" max="1000000000000" locale=${locale()}></c2-money-input>
            </c2-form-field>
            <c2-form-field class="full" label="Project description" necessity="optional" counter>
              <c2-textarea name="description" maxlength="5000" rows="5" resize="vertical"></c2-textarea>
            </c2-form-field>
          </div>
        </c2-fieldset>
        <div class="row end">
          <c2-button class="secondary" ?disabled=${!this.dirty || this.submitting} @click=${() => this.discard()}>Discard</c2-button>
          <c2-button type="submit" ?running=${this.submitting} ?disabled=${this.submitting}>Register application</c2-button>
        </div>
      </form>
      <c2-save-bar ?open=${this.dirty} ?saving=${this.submitting} save-label="Register" discard-label="Discard" @save=${() => this.form.submit()} @discard=${() => this.discard()}>
        <span slot="message">Unsaved application</span>
      </c2-save-bar>
    </c2-form>`)
  }
}
customElements.define('app-new-application', NewApplication)
