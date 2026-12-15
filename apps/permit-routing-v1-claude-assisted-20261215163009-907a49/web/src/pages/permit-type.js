// Permit type settings: details and the ordered list of required documents (c2-reorder-list: drag, touch and
// keyboard with announced moves; c2-inline-edit to rename; removal confirmed). Every change persists at once.
import '@c2n/components/page-header'
import '@c2n/components/breadcrumb'
import '@c2n/components/link-button'
import '@c2n/components/reorder-list'
import '@c2n/components/inline-edit'
import '@c2n/components/icon-button'
import '@c2n/components/button'
import '@c2n/components/text-field'
import '@c2n/components/textarea'
import '@c2n/components/form'
import '@c2n/components/form-field'
import '@c2n/components/card'
import '@c2n/components/status-panel'
import '@c2n/components/skeleton'
import '@c2n/feather-icons/icons/trash-2.js'
import '@c2n/feather-icons/icons/plus.js'
import { html, nothing } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { AppElement, isDesigner, toast, confirmDialog, navigate } from '../lib/app.js'
import { api, isAbort } from '../lib/api.js'
import { forgetPermitTypes } from '../lib/ref.js'

class PermitType extends AppElement {
  static properties = { params: { attribute: false }, type: { state: true }, docs: { state: true }, error: { state: true }, saving: { state: true }, newDoc: { state: true }, newDocError: { state: true } }
  constructor() { super(); this.type = null; this.docs = []; this.error = null; this.saving = false; this.newDoc = ''; this.newDocError = '' }
  connectedCallback() { super.connectedCallback(); this.load() }

  async load() {
    this.error = null
    try {
      if (!isDesigner()) { this.error = { status: 403, message: 'Only process designers can change permit types and their required documents.' }; return }
      this.type = await api(`/api/permit-types/${this.params.id}`)
      this.docs = this.type.required_docs ?? []
    } catch (error) { if (!isAbort(error)) this.error = error }
  }

  async persist(docs, message) {
    const previous = this.docs
    this.docs = docs
    this.saving = true
    try {
      const result = await api(`/api/permit-types/${this.params.id}/documents`, { method: 'PUT', body: { documents: docs } })
      this.docs = result.documents
      if (message) toast({ variant: 'success', message })
    } catch (error) {
      this.docs = previous
      toast({ variant: 'error', heading: 'The document list was not saved', message: error.message })
    } finally { this.saving = false }
  }

  onReorder(e) {
    const keys = e.detail.order.map(r => r.key)
    const docs = keys.map(k => this.docs.find(d => d.id === k)).filter(Boolean)
    this.persist(docs)
  }

  add() {
    const label = this.newDoc.trim()
    if (!label) { this.newDocError = 'Enter the name of the document.'; return }
    if (this.docs.some(d => d.label.toLocaleLowerCase() === label.toLocaleLowerCase())) { this.newDocError = 'This document is already in the list.'; return }
    this.newDocError = ''
    this.newDoc = ''
    this.persist([...this.docs, { id: `doc-${crypto.randomUUID().slice(0, 8)}`, label: label.slice(0, 200) }], `“${label}” added to the required documents.`)
  }

  rename(doc, value) {
    const label = value.trim()
    if (!label || label === doc.label) return
    this.persist(this.docs.map(d => d.id === doc.id ? { ...d, label } : d), `Renamed to “${label}”.`)
  }

  async remove(doc) {
    const ok = await confirmDialog({ heading: `Remove “${doc.label}”?`, message: 'Applicants will no longer have to provide it, and it leaves the checklist of every application of this type.', confirmLabel: 'Remove document', destructive: true })
    if (ok) this.persist(this.docs.filter(d => d.id !== doc.id), `“${doc.label}” removed.`)
  }

  async saveDetails(e) {
    const { values } = e.detail
    e.detail.waitUntil((async () => {
      try {
        this.type = { ...this.type, ...(await api(`/api/permit-types/${this.params.id}`, { method: 'PUT', body: { name: values.name.trim(), description: values.description?.trim() || null } })) }
        forgetPermitTypes()
        e.target.markPristine?.()
        toast({ variant: 'success', message: 'Permit type details saved.' })
      } catch (error) {
        if (error.fields) e.target.setErrors(error.fields)
        toast({ variant: 'error', message: error.message })
      }
    })())
  }

  render() {
    if (this.error) {
      const forbidden = this.error.status === 403
      return html`<c2-status-panel status=${forbidden ? 'warning' : 'error'} heading=${forbidden ? 'You cannot change permit types' : 'The permit type could not be loaded'} description=${this.error.message}>
        ${!forbidden && this.error.status !== 404 ? html`<c2-button slot="actions" @click=${() => this.load()}>Retry</c2-button>` : nothing}
        <c2-button slot="actions" class="secondary" @click=${() => navigate('/permit-types')}>Back to permit types</c2-button></c2-status-panel>`
    }
    const t = this.type
    const name = t?.name ?? 'Permit type'
    return html`<div class="page narrow">
      <c2-page-header>
        <c2-breadcrumb slot="breadcrumb" aria-label="Location">
          <c2-link-button href="/permit-types">Routing</c2-link-button>
          <c2-link-button href=${`/permit-types/${this.params.id}/routing`}><span class="crumb-current" title=${name}>${name}</span></c2-link-button>
          <span>Settings</span>
        </c2-breadcrumb>
        <h1 class="title-clamp" title=${name}>${t ? name : html`<c2-skeleton variant="text" style="width: 18ch"></c2-skeleton>`}</h1>
        <span slot="description">Details and the documents an applicant must provide, in the order reviewers check them.</span>
      </c2-page-header>
      ${!t ? html`<c2-skeleton variant="rect" style="height: 320px" label="Loading the permit type"></c2-skeleton>` : html`
      <c2-card>
        <h2 slot="header">Required documents</h2>
        <div class="stack">
          <p class="muted" id="docs-help">Drag a row, or focus it and press Space then the arrow keys, to change the order. Reviewers see this order in each application's checklist.</p>
          ${this.docs.length ? html`<c2-reorder-list class="doc-list-editor" editable ranked aria-label="Required documents" aria-describedby="docs-help" .value=${this.docs.map(d => d.id)} @reorder=${e => this.onReorder(e)}>
            ${repeat(this.docs, d => d.id, d => html`<div class="doc-row" data-reorder-key=${d.id} data-reorder-label=${d.label}>
              <c2-inline-edit class="label" label=${`Rename ${d.label}`} .value=${d.label} required maxlength="200" @edit-commit=${e => this.rename(d, e.detail?.value ?? e.target.value)}></c2-inline-edit>
              <c2-icon-button tooltip=${`Remove ${d.label}`} aria-label=${`Remove ${d.label}`} @click=${() => this.remove(d)}><c2-feather-trash-2></c2-feather-trash-2></c2-icon-button>
            </div>`)}
          </c2-reorder-list>` : html`<c2-status-panel status="empty" heading="No required documents" description="Applicants of this type do not have to provide any document. Add the first one below."></c2-status-panel>`}
          <div class="row add-doc">
            <c2-form-field class="grow" label="New document" error-text=${this.newDocError}>
              <c2-text-field placeholder="e.g. Structural calculations" maxlength="200" .value=${this.newDoc} @input=${e => { this.newDoc = e.target.value; this.newDocError = '' }}
                @keydown=${e => { if (e.key === 'Enter') { e.preventDefault(); this.add() } }}></c2-text-field>
            </c2-form-field>
            <c2-button ?disabled=${this.saving} @click=${() => this.add()}><c2-feather-plus slot="prefix-icon"></c2-feather-plus>Add document</c2-button>
          </div>
        </div>
      </c2-card>
      <c2-card>
        <h2 slot="header">Details</h2>
        <c2-form warn-unsaved @valid-submit=${e => this.saveDetails(e)}>
          <form class="stack">
            <c2-form-field label="Name" hint="Up to 90 characters.">
              <c2-text-field name="name" required maxlength="90" value=${t.name}></c2-text-field>
            </c2-form-field>
            <c2-form-field label="Description" necessity="optional">
              <c2-textarea name="description" maxlength="2000" rows="3" value=${t.description ?? ''}></c2-textarea>
            </c2-form-field>
            <div class="row end"><c2-button type="submit">Save details</c2-button></div>
          </form>
        </c2-form>
      </c2-card>`}
    </div>`
  }
}
customElements.define('app-permit-type', PermitType)
