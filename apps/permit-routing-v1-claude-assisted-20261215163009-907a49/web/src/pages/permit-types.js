// Permit types: the entry point to each type's routing, handbook and required documents (designers),
// or to the published routing and handbook (reviewers). The same screen serves /permit-types and /handbooks.
import '@c2n/components/page-header'
import '@c2n/components/table'
import '@c2n/components/search-field'
import '@c2n/components/badge'
import '@c2n/components/truncate'
import '@c2n/components/link-button'
import '@c2n/components/status-panel'
import '@c2n/components/button'
import { html, nothing } from 'lit'
import { AppElement, isDesigner, locale, navigate } from '../lib/app.js'
import { api, isAbort } from '../lib/api.js'
import { forgetPermitTypes } from '../lib/ref.js'

class PermitTypes extends AppElement {
  static properties = { params: { attribute: false }, rows: { state: true }, error: { state: true }, q: { state: true } }
  constructor() { super(); this.rows = null; this.error = null; this.q = '' }
  get handbooks() { return location.pathname.startsWith('/handbooks') }
  connectedCallback() { super.connectedCallback(); this.load() }
  async load() {
    this.error = null
    try { forgetPermitTypes(); this.rows = await api('/api/permit-types') } catch (error) { if (!isAbort(error)) this.error = error }
  }

  render() {
    const hb = this.handbooks
    const norm = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    const rows = (this.rows ?? []).filter(r => !this.q || norm(r.name).includes(norm(this.q)))
    const target = r => hb ? `/permit-types/${r.id}/handbook` : `/permit-types/${r.id}/routing`
    return html`<div class="page">
      <c2-page-header>
        <h1>${hb ? 'Review handbooks' : 'Routing by permit type'}</h1>
        <span slot="description">${hb ? 'The handbook tells reviewers what to check at each step.' : isDesigner() ? 'Draw, validate and publish the routing of each permit type.' : 'The published routing of each permit type, with waiting and overdue counts.'}</span>
      </c2-page-header>
      <div class="toolbar"><c2-search-field class="grow" aria-label="Find a permit type" placeholder="Find a permit type" .value=${this.q} @input=${e => { this.q = e.target.value }} @clear=${() => { this.q = '' }}></c2-search-field></div>
      ${this.error ? html`<c2-status-panel status="error" heading="Permit types could not be loaded" description=${this.error.message}><c2-button slot="actions" @click=${() => this.load()}>Retry</c2-button></c2-status-panel>` : html`
      <c2-table class="types-table" aria-label="Permit types" row-key="id" .rows=${rows} ?loading=${!this.rows} empty-message="No permit type matches this search." @row-activate=${e => navigate(target(e.detail.row))}>
        <c2-table-column field="name" header="Permit type" width="minmax(220px, 3fr)" .renderCell=${({ row }) => html`<c2-link-button href=${target(row)} class="cell-link" title=${row.name}><c2-truncate>${row.name}</c2-truncate></c2-link-button>`}></c2-table-column>
        ${hb ? html`
          <c2-table-column field="handbook_version" header="Handbook" width="220px" .renderCell=${({ row }) => html`<span class="row">${row.handbook_version ? html`<c2-badge tone="success">Published v${row.handbook_version}</c2-badge>` : html`<c2-badge tone="neutral">Not published</c2-badge>`}${isDesigner() && row.handbookDraftChanged ? html`<c2-badge tone="warning">Draft changes</c2-badge>` : nothing}${!row.handbook_length ? html`<span class="muted">Not written yet</span>` : nothing}</span>`}></c2-table-column>`
        : html`
          <c2-table-column field="step_count" header="Steps" width="90px" align="end" .renderCell=${({ row }) => (row.step_count ?? 0).toLocaleString(locale())}></c2-table-column>
          <c2-table-column field="routing_version" header="Routing" width="220px" .renderCell=${({ row }) => html`<span class="row">${row.routing_version ? html`<c2-badge tone="success">Published v${row.routing_version}</c2-badge>` : html`<c2-badge tone="neutral">Not published</c2-badge>`}${isDesigner() && row.routingDraftChanged ? html`<c2-badge tone="warning">Draft changes</c2-badge>` : nothing}</span>`}></c2-table-column>
          <c2-table-column field="doc_count" header="Required documents" width="160px" align="end" .renderCell=${({ row }) => isDesigner() ? html`<c2-link-button href=${`/permit-types/${row.id}/settings`} aria-label=${`Required documents of ${row.name}: ${row.doc_count}`}>${row.doc_count}</c2-link-button>` : String(row.doc_count)}></c2-table-column>`}
        <c2-table-column field="open_count" header="Open applications" width="150px" align="end" .renderCell=${({ row }) => row.open_count.toLocaleString(locale())}></c2-table-column>
      </c2-table>`}
    </div>`
  }
}
customElements.define('app-permit-types', PermitTypes)
