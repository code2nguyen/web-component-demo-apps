// Intake of a paper application: c2-form with grouped c2-fieldsets, structured address, day-month-year
// date, euro amount, unsaved-changes protection through c2-save-bar and the router guard.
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
import '@c2n/components/page-header'
import '@c2n/components/breadcrumb'
import '@c2n/components/link-button'
import '@c2n/components/button'
import '@c2n/components/skeleton'
import '@c2n/components/status-panel'
import { html, render, nothing } from 'lit-html'
import { api, newKey } from '../lib/api.js'
import { session } from '../lib/session.js'
import { navigate } from '../lib/router.js'
import { toast, toastError, errorPanel, guardUnsaved } from '../lib/ui.js'

const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export default function newApplication(root) {
  const s = { types: null, error: null, dirty: false, saving: false, district: null, key: newKey(), formKey: 0 }
  let destroyed = false
  const removeGuard = guardUnsaved(() => s.dirty, 'this application')
  document.title = 'New application – Permit routing studio'

  async function load() {
    s.error = null
    draw()
    try {
      if (!session.isReviewer) throw Object.assign(new Error('Only reviewers register applications. Designers can read the queue.'), { status: 403 })
      s.types = (await api('/api/permit-types')).filter(t => t.published_version > 0)
    } catch (error) { s.error = error }
    draw()
  }

  const form = () => root.querySelector('c2-form')
  const el = sel => root.querySelector(sel)

  function validator() {
    const errors = {}
    if (!s.district) errors.district = 'Choose a district from the list.'
    const date = el('c2-date-fields')?.value
    if (date && date > today()) errors.paperDate = 'The paper form date cannot be in the future.'
    return errors
  }

  async function submit(e) {
    const valid = e.detail
    const body = {
      key: s.key,
      permitTypeId: Number(el('[name="permitTypeId"]').selectedValue ?? el('[name="permitTypeId"]').value),
      applicantName: String(el('[name="applicantName"]').value ?? '').trim(),
      applicantEmail: String(el('[name="applicantEmail"]').value ?? '').trim() || null,
      applicantPhone: el('c2-phone-input').value || null,
      address: { ...el('c2-address-field').address },
      districtId: s.district?.id,
      paperDate: el('c2-date-fields').value,
      projectValueCents: el('c2-money-input').value === '' ? null : Number(el('c2-money-input').value),
      description: String(el('[name="description"]').value ?? '').trim() || null
    }
    for (const k of Object.keys(body.address)) if (typeof body.address[k] === 'string') body.address[k] = body.address[k].trim()
    s.saving = true
    drawBar()
    const work = (async () => {
      try {
        const r = await api('/api/applications', { method: 'POST', body })
        s.dirty = false
        s.key = newKey()
        toast(`Application ${r.reference} registered in the first step of its routing.`, { heading: 'Registered' })
        navigate(`/queue?open=${r.id}`, { force: true })
      } catch (error) {
        const fields = Object.fromEntries((error.details ?? []).filter(d => d.field).map(d => [d.field, d.message]))
        if (!Object.keys(fields).length) toastError(error, 'The application was not registered')
        throw fields
      } finally { s.saving = false; drawBar() }
    })()
    valid.waitUntil ? valid.waitUntil(work) : await work
  }

  function discard() {
    form()?.reset()
    s.district = null
    s.dirty = false
    s.formKey++
    draw()
    requestAnimationFrame(() => el('[name="permitTypeId"]')?.focus?.())
  }

  function drawBar() {
    const bar = el('c2-save-bar')
    if (!bar) return
    bar.open = s.dirty
    bar.saving = s.saving
  }

  function body() {
    if (!s.types) return html`<div class="stack" aria-busy="true"><c2-skeleton variant="text" lines="3" label="Loading the form"></c2-skeleton><c2-skeleton style="height: 360px"></c2-skeleton></div>`
    if (!s.types.length) return html`<c2-status-panel heading="No permit type is published yet" description="An application enters the first step of its permit type's published routing. Ask a designer to publish one." heading-level="2"></c2-status-panel>`
    return html`<c2-form class="intake-form" error-summary="auto" necessity="optional"
        .validator=${validator}
        @valid-submit=${submit}
        @dirty-change=${e => { s.dirty = e.detail?.dirty ?? true; drawBar() }}
        @input=${() => { if (!s.dirty) { s.dirty = true; drawBar() } }}
        data-testid="intake-form">
      <form novalidate>
        <c2-fieldset legend="Applicant" class="span-all">
          <div class="field-grid">
            <c2-form-field label="Permit type" class="span-all">
              <span slot="error" data-match="valueMissing">Choose the permit type.</span>
              <c2-select name="permitTypeId" required searchable placeholder="Choose a permit type" data-testid="permit-type">
                ${s.types.map(t => html`<c2-list-item value=${String(t.id)} title=${t.name}>${t.name}</c2-list-item>`)}
              </c2-select>
            </c2-form-field>
            <c2-form-field label="Applicant name" counter>
              <span slot="error" data-match="valueMissing">Enter the applicant's name.</span>
              <c2-text-field name="applicantName" required maxlength="200" autocomplete="off" data-testid="applicant-name"></c2-text-field>
            </c2-form-field>
            <c2-form-field label="Email" hint="Optional.">
              <span slot="error" data-match="typeMismatch">Enter an email address like name@example.com, or leave it empty.</span>
              <c2-text-field name="applicantEmail" type="email" maxlength="200" autocomplete="off"></c2-text-field>
            </c2-form-field>
            <c2-form-field label="Phone" hint="Optional. Pick the country code, then type the number.">
              <c2-phone-input name="applicantPhone" country="FR" preferred-countries='["FR","BE","DE","VN","JP"]' data-testid="phone"></c2-phone-input>
            </c2-form-field>
          </div>
        </c2-fieldset>
        <c2-fieldset legend="Property" class="span-all">
          <div class="field-grid">
            <c2-form-field label="Property address" class="span-all" hint="The parts and the postal-code check follow the chosen country.">
              <c2-address-field name="address" country="FR" required data-testid="address"></c2-address-field>
            </c2-form-field>
            <c2-form-field label="District" hint="Type part of the district name and pick it from the list.">
              <span slot="error" data-match="valueMissing">Choose the district from the list.</span>
              <c2-autocomplete name="district" required label-field="name" item-key="id" min-query-length="1" max-results="30" placeholder="Search 350 districts"
                .dataSource=${(q, signal) => api(`/api/districts?q=${encodeURIComponent(q)}&limit=30`, { signal })}
                .renderItem=${({ item }) => html`<span class="option-text" title=${item.name}>${item.name}</span>`}
                @suggestion-select=${e => { s.district = e.detail.item ?? e.detail.suggestion; form()?.setErrors?.({ district: null }) }}
                @input=${e => { if (s.district && ![s.district.name, String(s.district.id)].includes(String(e.target.value))) s.district = null }}
                data-testid="district"></c2-autocomplete>
            </c2-form-field>
          </div>
        </c2-fieldset>
        <c2-fieldset legend="Project" class="span-all">
          <div class="field-grid">
            <c2-form-field label="Date on the paper form" hint="Day, month and year as written on the form. Not in the future.">
              <span slot="error" data-match="valueMissing">Enter the date written on the paper form.</span>
              <c2-date-fields name="paperDate" required max=${today()} min="1900-01-01" order="dmy" data-testid="paper-date"></c2-date-fields>
            </c2-form-field>
            <c2-form-field label="Declared project value" hint="In euros, from 0.00 to 10,000,000,000.00. Optional.">
              <c2-money-input name="projectValue" currency="EUR" min="0" max="1000000000000" locale=${session.user?.locale ?? 'en'} data-testid="project-value"></c2-money-input>
            </c2-form-field>
            <c2-form-field label="Project description" class="span-all" counter hint="Optional.">
              <c2-textarea name="description" rows="5" maxlength="5000" data-testid="description"></c2-textarea>
            </c2-form-field>
          </div>
        </c2-fieldset>
        <div class="row form-actions span-all">
          <c2-button type="submit" primary data-testid="register">Register application</c2-button>
          <c2-link-button href="/queue">Cancel</c2-link-button>
        </div>
      </form>
    </c2-form>
    <c2-save-bar warn-on-leave shortcut save-label="Register" discard-label="Discard" @save=${() => form()?.submit()} @discard=${discard}></c2-save-bar>`
  }

  function draw() {
    if (destroyed) return
    if (s.error) { render(errorPanel(s.error, load), root); return }
    render(html`<c2-page-header>
        <c2-breadcrumb slot="breadcrumb" aria-label="Location">
          <c2-link-button href="/queue">Queue</c2-link-button>
          <c2-link-button>New application</c2-link-button>
        </c2-breadcrumb>
        <h1>Register a paper application</h1>
        <p slot="description" class="muted">The application enters the first step of the permit type's published routing.</p>
      </c2-page-header>
      <div class="intake-wrap" data-k=${s.formKey}>${body()}</div>`, root)
    drawBar()
  }

  load()
  return () => { destroyed = true; removeGuard(); render(nothing, root) }
}
