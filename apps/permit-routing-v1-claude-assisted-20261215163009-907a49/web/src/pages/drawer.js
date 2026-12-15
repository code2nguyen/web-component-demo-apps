// Application drawer: a c2-sheet over the queue with tabs for details, documents, the handbook section of the
// current step and the activity history; routing actions are the published transitions of the step.
import '@c2n/components/sheet'
import '@c2n/components/tabs'
import '@c2n/components/tabs/tab'
import '@c2n/components/description-list'
import '@c2n/components/description-list/description-item'
import '@c2n/components/copy-button'
import '@c2n/components/badge'
import '@c2n/components/button'
import '@c2n/components/checkbox'
import '@c2n/components/autocomplete'
import '@c2n/components/timeline'
import '@c2n/components/timeline/timeline-item'
import '@c2n/components/relative-time'
import '@c2n/components/markdown'
import '@c2n/components/status-panel'
import '@c2n/components/skeleton'
import '@c2n/components/truncate'
import '@c2n/components/confirm-dialog'
import '@c2n/components/textarea'
import '@c2n/components/form-field'
import { html, nothing } from 'lit'
import { AppElement, toast, fmtDate, fmtEuro, isReviewer, locale, navigate } from '../lib/app.js'
import { api, isAbort } from '../lib/api.js'
import { moveApplications } from '../lib/moves.js'
import { sectionOf } from '../lib/markdown.js'

const actionLabel = { registered: 'Registered', routed: 'Routed', assigned: 'Assigned', undone: 'Move undone' }

class Drawer extends AppElement {
  static properties = { appId: { type: Number }, data: { state: true }, error: { state: true }, reviewers: { state: true }, busy: { state: true }, tab: { state: true } }
  constructor() { super(); this.data = null; this.error = null; this.reviewers = []; this.busy = false; this.tab = 'details' }

  willUpdate(changed) {
    if (changed.has('appId')) {
      if (this.appId) { this.tab = 'details'; this.load() }
      else { this.controller?.abort(); this.data = null; this.error = null }
    }
  }
  updated(changed) {
    if (changed.has('appId')) {
      const sheet = this.querySelector('c2-sheet')
      if (this.appId && !sheet.open) sheet.show()
      if (!this.appId && sheet.open) sheet.close()
    }
  }

  async load() {
    this.controller?.abort()
    this.controller = new AbortController()
    const id = this.appId
    this.error = null
    if (this.data?.id !== id) this.data = null
    try {
      const [data, reviewers] = await Promise.all([api(`/api/applications/${id}`, { signal: this.controller.signal }), this.reviewers.length ? this.reviewers : api('/api/reviewers', { signal: this.controller.signal })])
      if (id !== this.appId) return
      this.data = data; this.reviewers = reviewers
    } catch (error) { if (!isAbort(error)) this.error = error }
  }

  async route(transition) {
    if (this.busy) return
    const d = this.data
    let reason
    if (transition.refusal) {
      reason = await this.askReason(1)
      if (!reason) return
    }
    this.busy = true
    const ok = await moveApplications(this.queue, { ids: [d.id], fromStep: d.step_id, transition, reason, onDone: () => this.appId === d.id && this.load() })
    this.busy = false
    if (ok) this.load()
  }

  // Refusal: c2-confirm-dialog prompt with a required c2-textarea in its input slot.
  async askReason(count) {
    const dialog = this.querySelector('#refusal-dialog')
    const field = dialog.querySelector('c2-textarea')
    field.value = ''
    dialog.heading = count > 1 ? `Refuse ${count} applications?` : 'Refuse this application?'
    const value = await dialog.prompt({ label: 'Reason for the refusal', required: true, validate: v => String(v ?? '').trim() ? '' : 'Give the reason for the refusal.' })
    return value ? String(value).trim() : null
  }

  async saveDocs(docId, checked) {
    const d = this.data
    const set = new Set(d.docs_checked)
    checked ? set.add(docId) : set.delete(docId)
    const next = d.required_docs.map(x => x.id).filter(x => set.has(x))
    const before = d.docs_checked
    this.data = { ...d, docs_checked: next }
    try { await api(`/api/applications/${d.id}`, { method: 'PATCH', body: { docsChecked: next } }) }
    catch (error) { this.data = { ...this.data, docs_checked: before }; toast({ variant: 'error', message: `The checklist was not saved: ${error.message}` }) }
  }

  async assign(reviewer) {
    const d = this.data
    if (reviewer.id === d.assignee_id) return
    try {
      await api(`/api/applications/${d.id}`, { method: 'PATCH', body: { assigneeId: reviewer.id } })
      toast({ variant: 'success', message: `Assigned to ${reviewer.name}` })
      this.load(); this.queue?.refresh?.()
    } catch (error) { toast({ variant: 'error', message: `Assignment failed: ${error.message}` }) }
  }

  close() { this.dispatchEvent(new CustomEvent('drawer-close')) }

  renderDetails(d) {
    const address = d.address ?? {}
    return html`
      <c2-description-list aria-label="Application details" class="details-list">
        <c2-description-item label="Reference"><span class="row"><span class="mono" id="drawer-reference">${d.reference}</span><c2-copy-button value=${d.reference} label="Copy reference" copied-label="Reference copied"></c2-copy-button></span></c2-description-item>
        <c2-description-item label="Current step"><span class="row"><span class="anywhere">${d.step_label}</span>${d.decided_at ? html`<c2-badge tone=${d.outcome === 'refused' ? 'danger' : 'success'}>${d.outcome ?? 'Decided'}</c2-badge>` : d.overdue ? html`<c2-badge tone="danger">Overdue</c2-badge>` : html`<c2-badge tone="success">On time</c2-badge>`}</span></c2-description-item>
        <c2-description-item label="Permit type"><span class="anywhere">${d.permit_type}</span></c2-description-item>
        <c2-description-item label="Applicant"><span dir="auto" class="anywhere">${d.applicant_name}</span></c2-description-item>
        <c2-description-item label="Email" empty-text="Not given">${d.applicant_email ?? ''}</c2-description-item>
        <c2-description-item label="Phone" empty-text="Not given">${d.applicant_phone ?? ''}</c2-description-item>
        <c2-description-item label="Address"><span dir="auto" class="anywhere">${[address.line1, address.line2].filter(Boolean).join(', ')}<br>${[address.postalCode, address.city, address.region, address.country].filter(Boolean).join(' ')}</span></c2-description-item>
        <c2-description-item label="District" empty-text="Not given">${d.district ?? ''}</c2-description-item>
        <c2-description-item label="Date on the paper form" empty-text="Not given">${d.paper_date ? fmtDate(`${d.paper_date}T12:00:00Z`) : ''}</c2-description-item>
        <c2-description-item label="Declared project value" empty-text="Not declared">${d.project_value_cents == null ? '' : fmtEuro(d.project_value_cents)}</c2-description-item>
        <c2-description-item label="Received">${fmtDate(d.received_at, { dateStyle: 'medium', timeStyle: 'short' })}</c2-description-item>
        <c2-description-item label="Due" empty-text="No service-level target">${d.due_at && !d.decided_at ? fmtDate(d.due_at) : ''}</c2-description-item>
        <c2-description-item label="Description" empty-text="No description">${d.description ? html`<c2-truncate expandable class="prewrap" dir="auto">${d.description}</c2-truncate>` : ''}</c2-description-item>
      </c2-description-list>
      <div class="stack assign">
        <c2-form-field label="Assignee" hint="Type a reviewer's name and pick one with the arrow keys and Enter.">
          <c2-autocomplete aria-label="Assignee" placeholder="Unassigned" ?disabled=${!isReviewer()} .suggestions=${this.reviewers} item-key="id" label-field="name" description-field="email" search-fields="name;email" min-query-length="0"
            .value=${d.assignee ?? ''} selection-behavior="replace" @suggestion-select=${e => this.assign(e.detail.item)}></c2-autocomplete>
        </c2-form-field>
      </div>`
  }

  renderDocs(d) {
    if (!d.required_docs.length) return html`<c2-status-panel status="empty" heading="No required documents" description="This permit type asks for no documents."></c2-status-panel>`
    const done = d.docs_checked.length
    return html`<div class="stack"><p class="muted">${done} of ${d.required_docs.length} documents received</p>
      <div class="doc-list" role="group" aria-label="Document checklist">
        ${d.required_docs.map(doc => html`<c2-checkbox ?checked=${d.docs_checked.includes(doc.id)} ?disabled=${!isReviewer()} @change=${e => this.saveDocs(doc.id, e.target.checked)}><span class="anywhere">${doc.label}</span></c2-checkbox>`)}
      </div></div>`
  }

  renderHandbook(d) {
    if (!d.handbook) return html`<c2-status-panel status="empty" heading="No published handbook" description="The handbook of this permit type is not published yet."></c2-status-panel>`
    const section = sectionOf(d.handbook.markdown, d.step?.handbookSection)
    return html`<div class="stack">
      <p class="muted">Handbook v${d.handbook.version} · ${d.step?.handbookSection ? html`section “${d.step.handbookSection}”` : 'no section linked to this step'}</p>
      <c2-markdown class="handbook-section" .value=${section ?? d.handbook.markdown}></c2-markdown>
      <c2-button @click=${() => navigate(`/permit-types/${d.permit_type_id}/handbook${d.step?.handbookSection ? `#${encodeURIComponent(d.step.handbookSection)}` : ''}`)}>Open the whole handbook</c2-button>
    </div>`
  }

  renderActivity(d) {
    return html`<c2-timeline aria-label="Activity history">
      ${d.activity.map(a => html`<c2-timeline-item label=${`${actionLabel[a.action] ?? a.action} by ${a.actor ?? 'system'}`} datetime=${a.at} tone=${a.action === 'routed' ? 'primary' : a.action === 'undone' ? 'warning' : 'neutral'}>
        <c2-relative-time slot="timestamp" date=${a.at} locale=${locale()}></c2-relative-time>
        <div class="stack activity-entry">
          ${a.from_step || a.to_step ? html`<span>Step: <span class="anywhere">${a.from_step ?? '—'}</span> → <span class="anywhere">${a.to_step ?? '—'}</span></span>` : nothing}
          ${a.action === 'assigned' ? html`<span>Assignee: ${a.from_assignee ?? 'Unassigned'} → ${a.to_assignee ?? 'Unassigned'}</span>` : nothing}
          ${a.note ? html`<span class="muted prewrap">${a.note}</span>` : nothing}
          <span class="muted">${fmtDate(a.at, { dateStyle: 'medium', timeStyle: 'short' })}</span>
        </div>
      </c2-timeline-item>`)}
    </c2-timeline>`
  }

  renderContent() {
    if (this.error) return html`<c2-status-panel status="error" heading=${this.error.status === 404 ? 'Application not found' : 'The application could not be loaded'} description=${this.error.message}>
      ${this.error.status !== 404 ? html`<c2-button slot="actions" @click=${() => this.load()}>Retry</c2-button>` : nothing}<c2-button slot="actions" @click=${() => this.close()}>Back to the queue</c2-button></c2-status-panel>`
    const d = this.data
    if (!d) return html`<div class="stack" aria-busy="true" aria-label="Loading the application">
      <c2-skeleton variant="text" lines="2"></c2-skeleton><c2-skeleton variant="rect" class="sk-actions"></c2-skeleton><c2-skeleton variant="text" lines="10"></c2-skeleton></div>`
    return html`
      <div class="stack">
        ${isReviewer() ? html`<div class="actions-row" role="group" aria-label="Routing actions">
          ${d.transitions.length ? d.transitions.map(t => html`<c2-button class="route-action" ?disabled=${this.busy} ?running=${this.busy} @click=${() => this.route(t)}>${t.label} → ${t.toLabel}</c2-button>`) : html`<span class="muted">${d.decided_at ? 'Decided: no further routing.' : 'No routing action from this step.'}</span>`}
        </div>` : nothing}
        <c2-tabs aria-label="Application sections" selected-tab=${`drawer-${this.tab}`} @selection-change=${e => { const id = e.detail?.selectedTab ?? e.detail?.id ?? e.target.selectedTab; if (typeof id === 'string') this.tab = id.replace('drawer-', '') }}>
          <c2-tab for="drawer-details">Details</c2-tab>
          <c2-tab for="drawer-documents">Documents</c2-tab>
          <c2-tab for="drawer-handbook">Handbook</c2-tab>
          <c2-tab for="drawer-activity">Activity</c2-tab>
          <div id="drawer-details">${this.renderDetails(d)}</div>
          <div id="drawer-documents">${this.renderDocs(d)}</div>
          <div id="drawer-handbook">${this.renderHandbook(d)}</div>
          <div id="drawer-activity">${this.renderActivity(d)}</div>
        </c2-tabs>
      </div>`
  }

  render() {
    const d = this.data
    return html`<c2-sheet class="app-drawer" side="right" label=${d ? `Application ${d.reference}` : 'Application'} @close=${() => this.appId && this.close()}>
        <div slot="title" class="drawer-title">${d ? html`<c2-truncate class="one-line" title=${d.applicant_name} dir="auto">${d.applicant_name}</c2-truncate><span class="muted">${d.reference}</span>` : html`<span>Application</span>`}</div>
        ${this.appId ? this.renderContent() : nothing}
      </c2-sheet>
      <c2-confirm-dialog id="refusal-dialog" destructive confirm-label="Refuse" heading="Refuse this application?" message="The applicant receives this reason with the decision.">
        <c2-textarea slot="input" rows="4" required maxlength="2000" aria-label="Reason for the refusal"></c2-textarea>
      </c2-confirm-dialog>`
  }
}
customElements.define('app-application-drawer', Drawer)
