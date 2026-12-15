// Application queue: c2-group-table grouped by current step, server search and filters kept in the URL,
// removable filter chips, background refresh that keeps selection and open groups, bulk routing with undo.
import '@c2n/components/page-header'
import '@c2n/components/table/group-table'
import '@c2n/components/table'
import '@c2n/components/search-field'
import '@c2n/components/select'
import '@c2n/components/list-item'
import '@c2n/components/autocomplete'
import '@c2n/components/switch'
import '@c2n/components/chip'
import '@c2n/components/chip-group'
import '@c2n/components/action-bar'
import '@c2n/components/badge'
import '@c2n/components/truncate'
import '@c2n/components/relative-time'
import '@c2n/components/status-panel'
import '@c2n/components/skeleton'
import '@c2n/components/icon-button'
import '@c2n/components/button'
import '@c2n/components/sheet'
import '@c2n/feather-icons/icons/refresh-cw.js'
import '@c2n/feather-icons/icons/plus.js'
import { html, nothing } from 'lit'
import { AppElement, store, navigate, setQuery, query, toast, fmtDate, fmtEuro, isReviewer, uuid, debounce, locale } from '../lib/app.js'
import { api, latest, isAbort } from '../lib/api.js'
import { moveApplications } from '../lib/moves.js'
import './drawer.js'

const REFRESH_MS = 30000
const groupKey = label => `step_label=${label}`
const sortableFields = new Set(['received_at', 'due_at'])

class Queue extends AppElement {
  static properties = { rows: { state: true }, loading: { state: true }, error: { state: true }, refreshing: { state: true }, refreshedAt: { state: true }, types: { state: true }, districts: { state: true }, selection: { state: true }, bulkOptions: { state: true }, openId: { state: true } }

  constructor() {
    super()
    this.rows = null; this.loading = true; this.error = null; this.refreshing = false; this.refreshedAt = null
    this.types = []; this.districts = []; this.selection = []; this.bulkOptions = null; this.openId = null
    this.fetchRows = latest()
    this.search = debounce(value => { this.filters.q = value; this.sync(); this.load() }, 250)
    this.readUrl()
  }

  readUrl() {
    const p = query()
    this.filters = {
      q: p.q ?? '', type: p.type ? Number(p.type) : null, district: p.district ? Number(p.district) : null, overdue: p.overdue === '1',
      receivedFrom: p.receivedFrom ?? '', receivedTo: p.receivedTo ?? '', sort: p.sort ?? '', closed: p.closed ? p.closed.split('|') : []
    }
    this.openId = p.open ? Number(p.open) : null
  }

  // Back and forward restore filters, open groups and the drawer from the URL.
  onQueryChange() {
    const before = JSON.stringify({ ...this.filters, closed: [] })
    this.readUrl()
    if (JSON.stringify({ ...this.filters, closed: [] }) !== before) this.load()
    this.requestUpdate()
  }

  connectedCallback() {
    super.connectedCallback()
    this.load()
    Promise.all([api('/api/permit-types'), api('/api/districts')]).then(([types, districts]) => { this.types = types; this.districts = districts }).catch(() => {})
    this.timer = setInterval(() => this.refresh(), REFRESH_MS)
    window.__queueRefresh = () => this.refresh()
  }
  disconnectedCallback() { super.disconnectedCallback(); clearInterval(this.timer); this.fetchRows('/api/__abort').catch(() => {}); this.search.cancel() }

  queryString() {
    const f = this.filters
    const p = new URLSearchParams()
    if (f.q.trim()) p.set('q', f.q.trim())
    if (f.type) p.set('type', f.type)
    if (f.district) p.set('district', f.district)
    if (f.overdue) p.set('overdue', 'true')
    if (f.receivedFrom) p.set('receivedFrom', f.receivedFrom)
    if (f.receivedTo) p.set('receivedTo', f.receivedTo)
    return p.toString()
  }

  sync() {
    const f = this.filters
    setQuery({ q: f.q.trim(), type: f.type, district: f.district, overdue: f.overdue ? '1' : null, receivedFrom: f.receivedFrom, receivedTo: f.receivedTo, sort: f.sort, closed: f.closed.length ? f.closed.join('|') : null })
  }

  async load({ background = false } = {}) {
    if (!background) { this.loading = true; this.error = null }
    else this.refreshing = true
    try {
      const { rows, at } = await this.fetchRows(`/api/applications?${this.queryString()}`)
      this.rows = rows.map(r => ({ ...r, overdue_n: r.overdue ? 1 : 0 }))
      this.refreshedAt = at
      this.error = null
      this.loading = false
      // Keep only selected rows that still exist.
      const keys = new Set(this.rows.map(r => String(r.id)))
      if (this.selection.some(k => !keys.has(k))) this.setSelection(this.selection.filter(k => keys.has(k)))
    } catch (error) {
      if (isAbort(error)) return
      if (!background) { this.error = error; this.loading = false }
      else toast({ variant: 'warning', message: `Background refresh failed: ${error.message}` })
    } finally { if (background) this.refreshing = false }
  }

  refresh() { if (!this.loading) return this.load({ background: true }) }

  setFilter(patch) { Object.assign(this.filters, patch); this.sync(); this.load(); this.requestUpdate() }
  clearFilters() { const q = this.querySelector('c2-search-field'); if (q) q.value = ''; this.filters = { ...this.filters, q: '', type: null, district: null, overdue: false, receivedFrom: '', receivedTo: '' }; this.sync(); this.load() }

  onGroupToggle(event) {
    const label = event.detail.group.value
    const closed = new Set(this.filters.closed)
    if (event.detail.expanded) closed.delete(String(label)); else closed.add(String(label))
    this.filters.closed = [...closed]
    this.sync()
  }
  onSort(event) {
    const s = event.detail.sort[0]
    this.filters.sort = s && sortableFields.has(s.field) ? `${s.field}:${s.direction}` : ''
    this.sync()
  }

  setSelection(keys) {
    this.selection = keys
    this.bulkOptions = null
    if (keys.length) this.loadBulkOptions(keys)
  }
  async loadBulkOptions(keys) {
    const chosen = this.rows.filter(r => keys.includes(String(r.id)))
    const steps = new Set(chosen.map(r => r.step_id))
    if (steps.size !== 1) { this.bulkOptions = { error: 'Select applications in the same step to move them together.' }; return }
    const byType = new Map(chosen.map(r => [r.permit_type_id, r.id]))
    try {
      const details = await Promise.all([...byType.values()].map(id => api(`/api/applications/${id}`)))
      if (keys !== this.selection) return
      const shared = details.map(d => d.transitions).reduce((acc, list) => acc.filter(t => list.some(o => o.to === t.to)))
      this.bulkOptions = { fromStep: [...steps][0], transitions: shared }
    } catch (error) { this.bulkOptions = { error: error.message } }
  }

  async bulkMove(transition) {
    const ids = this.selection.map(Number)
    let reason
    if (transition.refusal) {
      reason = await this.querySelector('app-application-drawer')?.askReason?.(ids.length) ?? await askRefusalReason(this, ids.length)
      if (!reason) return
    }
    this.moving = true
    await moveApplications(this, { ids, fromStep: this.bulkOptions.fromStep, transition, reason, endpoint: '/api/applications/bulk-move' })
    this.moving = false
    this.setSelection([])
  }

  // Optimistic update used by moves and undo: rows change group at once and roll back on failure.
  patchRows(ids, patch) {
    const set = new Set(ids.map(Number))
    const before = this.rows.filter(r => set.has(r.id)).map(r => ({ ...r }))
    this.rows = this.rows.map(r => set.has(r.id) ? { ...r, ...patch } : r)
    return () => { const prev = new Map(before.map(r => [r.id, r])); this.rows = this.rows.map(r => prev.get(r.id) ?? r) }
  }

  openRow(id) { this.openId = id; setQuery({ open: id }, { push: true }) }
  closeDrawer() {
    const id = this.openId
    this.openId = null
    setQuery({ open: null }, { push: true })
    // Focus goes back to the row that opened the drawer.
    requestAnimationFrame(() => { const table = this.querySelector('c2-group-table'); table?.focusRow?.(String(id)) })
  }

  get expandedGroups() {
    if (!this.rows) return undefined
    const labels = new Set(this.rows.map(r => r.step_label))
    return [...labels].filter(l => !this.filters.closed.includes(l)).map(groupKey)
  }

  chips() {
    const f = this.filters
    const chips = []
    if (f.q.trim()) chips.push({ key: 'q', label: `Search: ${f.q.trim()}`, clear: () => { const s = this.querySelector('c2-search-field'); if (s) s.value = ''; this.setFilter({ q: '' }) } })
    if (f.type) chips.push({ key: 'type', label: `Permit type: ${this.types.find(t => t.id === f.type)?.name ?? f.type}`, clear: () => this.setFilter({ type: null }) })
    if (f.district) chips.push({ key: 'district', label: `District: ${this.districts.find(d => d.id === f.district)?.name ?? f.district}`, clear: () => this.setFilter({ district: null }) })
    if (f.overdue) chips.push({ key: 'overdue', label: 'Overdue only', clear: () => this.setFilter({ overdue: false }) })
    if (f.receivedFrom || f.receivedTo) chips.push({ key: 'received', label: `Received ${f.receivedFrom ? fmtDate(f.receivedFrom + 'T12:00:00') : '…'} – ${f.receivedTo ? fmtDate(f.receivedTo + 'T12:00:00') : '…'}`, clear: () => this.setFilter({ receivedFrom: '', receivedTo: '' }) })
    return chips
  }

  columns() {
    const loc = locale()
    const cellText = (value, cls = '') => html`<c2-truncate class="cell-text ${cls}" title=${value ?? ''}>${value || '—'}</c2-truncate>`
    return html`
      <c2-table-column field="reference" header="Reference" width="150px" .renderCell=${({ row }) => html`<span class="mono">${row.reference}</span>`}></c2-table-column>
      <c2-table-column field="applicant_name" header="Applicant" width="220px" sortable .renderCell=${({ row }) => html`<span dir="auto" class="cell-wrap">${cellText(row.applicant_name)}</span>`}></c2-table-column>
      <c2-table-column field="permit_type" header="Permit type" width="200px" .renderCell=${({ row }) => cellText(row.permit_type)}></c2-table-column>
      <c2-table-column field="address_text" header="Address" width="240px" .renderCell=${({ row }) => html`<span dir="auto" class="cell-wrap">${cellText(row.address_text)}</span>`}></c2-table-column>
      <c2-table-column field="received_at" header="Received" width="130px" sortable .renderCell=${({ row }) => fmtDate(row.received_at)}></c2-table-column>
      <c2-table-column field="due_at" header="Due" width="190px" sortable .renderCell=${({ row }) => html`<span class="row">${row.due_at ? fmtDate(row.due_at) : '—'} ${row.decided_at ? html`<c2-badge tone="neutral">Decided</c2-badge>` : row.overdue ? html`<c2-badge tone="danger">Overdue</c2-badge>` : row.due_at ? html`<c2-badge tone="success">On time</c2-badge>` : nothing}</span>`}></c2-table-column>
      <c2-table-column field="overdue_n" header="Overdue" width="90px" align="end" summary="sum" .renderCell=${({ row }) => row.overdue ? 'Yes' : 'No'}></c2-table-column>
      <c2-table-column field="project_value_cents" header="Project value" width="170px" align="end" .renderCell=${({ row }) => fmtEuro(row.project_value_cents)}></c2-table-column>
      <c2-table-column field="assignee" header="Assignee" width="180px" .renderCell=${({ row }) => cellText(row.assignee ?? 'Unassigned')}></c2-table-column>
      <c2-table-column field="step_label" header="Step" hidden></c2-table-column>`
  }

  renderBody() {
    if (this.error) return html`<c2-status-panel status="error" heading="The queue could not be loaded" description=${this.error.message}>
      <c2-button slot="actions" @click=${() => this.load()}>Retry</c2-button></c2-status-panel>`
    if (this.loading && !this.rows) return html`<div class="stack" aria-busy="true" aria-label="Loading the queue">${Array.from({ length: 8 }, () => html`<c2-skeleton variant="rect" class="row-skeleton"></c2-skeleton>`)}</div>`
    const sort = this.filters.sort ? [{ field: this.filters.sort.split(':')[0], direction: this.filters.sort.split(':')[1] }] : []
    return html`<c2-group-table class="queue-table" aria-label="Applications by step" row-key="id" .groupBy=${['step_label']}
        .rows=${this.rows ?? []} .sort=${sort} .value=${this.selection} .expandedGroups=${this.expandedGroups}
        selection=${isReviewer() ? 'multiple' : 'single'} ?checkbox-selection=${isReviewer()} virtual="auto" ?loading=${this.loading}
        .renderGroup=${g => html`<span class="group-label"><c2-truncate class="cell-text" title=${String(g.value)}>${g.value}</c2-truncate><c2-badge tone="neutral">${g.rows.length.toLocaleString(locale())} applications</c2-badge>${g.summary.overdue_n ? html`<c2-badge tone="danger">${g.summary.overdue_n} overdue</c2-badge>` : html`<c2-badge tone="success">0 overdue</c2-badge>`}</span>`}
        @group-toggle=${e => this.onGroupToggle(e)} @sort-change=${e => this.onSort(e)}
        @selection-change=${e => this.setSelection(e.detail.value)} @row-activate=${e => this.openRow(Number(e.detail.key))}>
        ${this.columns()}
        <c2-status-panel slot="empty" status="empty" heading="No applications match" description="No application matches the search and filters. Clear them to see the whole queue.">
          <c2-button slot="actions" @click=${() => this.clearFilters()}>Clear search and filters</c2-button>
        </c2-status-panel>
      </c2-group-table>`
  }

  render() {
    const f = this.filters
    const chips = this.chips()
    const count = this.rows?.length ?? 0
    return html`<div class="page">
      <c2-page-header>
        <h1>Application queue</h1>
        <span slot="description">${this.rows ? html`${count.toLocaleString(locale())} applications` : 'Loading applications…'}
          ${this.refreshedAt ? html` · updated <c2-relative-time date=${this.refreshedAt} locale=${locale()}></c2-relative-time>` : nothing}</span>
        <c2-icon-button slot="actions" tooltip="Refresh the queue" aria-label="Refresh the queue" ?disabled=${this.refreshing} @click=${() => this.refresh()}><c2-feather-refresh-cw></c2-feather-refresh-cw></c2-icon-button>
        ${isReviewer() ? html`<c2-button slot="actions" @click=${() => navigate('/applications/new')}><c2-feather-plus slot="prefix-icon"></c2-feather-plus>New application</c2-button>` : nothing}
      </c2-page-header>
      <div class="toolbar" role="search" aria-label="Search and filter applications">
        <c2-search-field class="grow" aria-label="Search reference, applicant or address" placeholder="Search reference, applicant or address" .value=${f.q}
          @input=${e => this.search(e.target.value)} @clear=${() => this.search.flush('')}></c2-search-field>
        <c2-select class="fixed" aria-label="Permit type" placeholder="All permit types" searchable search-placeholder="Find a permit type" .value=${f.type ? String(f.type) : ''}
          @change=${e => this.setFilter({ type: e.target.value ? Number(e.target.value) : null })}>
          <c2-list-item value="">All permit types</c2-list-item>
          ${this.types.map(t => html`<c2-list-item value=${String(t.id)} label=${t.name}>${t.name}</c2-list-item>`)}
        </c2-select>
        <c2-autocomplete class="fixed" aria-label="District" placeholder="District" .suggestions=${this.districts} item-key="id" label-field="name" search-fields="name" max-results="30" show-empty
          .value=${f.district ? (this.districts.find(d => d.id === f.district)?.name ?? '') : ''} selection-behavior="preserve"
          @suggestion-select=${e => this.setFilter({ district: Number(e.detail.item.id) })}>
          <span slot="empty">No district matches</span>
        </c2-autocomplete>
        <c2-switch ?checked=${f.overdue} @change=${e => this.setFilter({ overdue: e.target.checked })}>Overdue only</c2-switch>
      </div>
      ${chips.length ? html`<c2-chip-group class="chips" aria-label="Active filters">
        ${chips.map(c => html`<c2-chip removable remove-label=${`Remove filter ${c.label}`} title=${c.label} @remove=${c.clear}><span class="chip-label">${c.label}</span></c2-chip>`)}
        <c2-button class="clear-all" @click=${() => this.clearFilters()}>Clear all</c2-button>
      </c2-chip-group>` : nothing}
      ${this.renderBody()}
      ${isReviewer() ? html`<c2-action-bar count=${this.selection.length} ?open=${this.selection.length > 0} @clear=${() => { this.setSelection([]) }}>
        <span slot="label">${this.selection.length} selected</span>
        ${this.bulkOptions?.error ? html`<span class="muted">${this.bulkOptions.error}</span>` : !this.bulkOptions ? html`<span class="muted">Loading routing actions…</span>`
          : this.bulkOptions.transitions.length ? this.bulkOptions.transitions.map(t => html`<c2-button ?disabled=${this.moving} @click=${() => this.bulkMove(t)}>Move to ${t.toLabel} (${t.label})</c2-button>`)
          : html`<span class="muted">No shared routing action</span>`}
      </c2-action-bar>` : nothing}
      <app-application-drawer .appId=${this.openId} .queue=${this} @drawer-close=${() => this.closeDrawer()}></app-application-drawer>
    </div>`
  }
}
customElements.define('app-queue', Queue)

async function askRefusalReason(host, count) {
  const { prompt } = await import('@c2n/components/confirm-dialog')
  return prompt({ heading: count > 1 ? `Refuse ${count} applications?` : 'Refuse the application?', message: 'Applicants receive this reason with the decision.', label: 'Reason for the refusal', required: true, confirmLabel: 'Refuse', destructive: true })
}
