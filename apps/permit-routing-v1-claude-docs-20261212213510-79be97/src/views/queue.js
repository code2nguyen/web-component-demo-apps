import '@c2n/components/table/group-table'
import '@c2n/components/table/table-column'
import '@c2n/components/search-field'
import '@c2n/components/select'
import '@c2n/components/list-item'
import '@c2n/components/autocomplete'
import '@c2n/components/switch'
import '@c2n/components/chip'
import '@c2n/components/chip-group'
import '@c2n/components/action-bar'
import '@c2n/components/page-header'
import '@c2n/components/badge'
import '@c2n/components/status-light'
import '@c2n/components/format-date'
import '@c2n/components/format-number'
import '@c2n/components/relative-time'
import '@c2n/components/truncate'
import '@c2n/components/status-panel'
import '@c2n/components/icon-button'
import '@c2n/components/tooltip'
import '@c2n/components/button'
import '@c2n/components/link-button'
import '@c2n/components/skeleton'
import '@c2n/components/confirm-dialog'
import '@c2n/components/textarea'
import { html, render, nothing } from 'lit-html'
import { api, latest, isAbort, newKey } from '../lib/api.js'
import { query, setQuery, navigate } from '../lib/router.js'
import { session } from '../lib/session.js'
import { icons } from '../lib/icons.js'
import { toast, toastError, toastWithAction, progress } from '../lib/ui.js'
import { openDrawer, closeDrawer } from './drawer.js'

const REFRESH_MS = 30000
const DAY = 86400000

export default function queueView(root) {
  const state = {
    rows: [], transitions: {}, ranks: {}, loading: true, error: null, refreshedAt: null, refreshing: false,
    selected: [], types: [], districtName: '', inFlight: false
  }
  const run = latest()
  let seq = 0
  let timer = null
  let destroyed = false

  const params = () => {
    const p = query()
    return { q: p.q ?? '', type: p.type ?? '', district: p.district ?? '', overdue: p.overdue === '1', sort: p.sort ?? '', closed: p.closed ? p.closed.split('|') : [], open: p.open ?? '', from: p.from ?? '', to: p.to ?? '' }
  }

  async function load({ background = false } = {}) {
    const p = params()
    const mine = ++seq
    if (!background) { state.loading = !state.rows.length || state.error !== null || state.loading; state.error = null }
    state.refreshing = true
    draw()
    const search = new URLSearchParams()
    for (const k of ['q', 'type', 'district', 'from', 'to']) if (p[k]) search.set(k, p[k])
    if (p.overdue) search.set('overdue', '1')
    try {
      const data = await run(signal => api(`/api/applications?${search}`, { signal }))
      if (mine !== seq || destroyed) return
      state.rows = data.rows
      state.transitions = data.transitions
      state.ranks = data.ranks
      state.refreshedAt = new Date()
      state.error = null
      const keys = new Set(state.rows.map(r => String(r.id)))
      state.selected = state.selected.filter(k => keys.has(k))
    } catch (error) {
      if (isAbort(error) || mine !== seq) return
      if (!background || !state.rows.length) state.error = error
      else toastError(error, 'Background refresh failed')
    } finally {
      if (mine === seq) { state.loading = false; state.refreshing = false; draw() }
    }
  }

  async function loadTypes() {
    try { state.types = await api('/api/permit-types'); draw() } catch {}
  }
  async function resolveDistrict() {
    const id = params().district
    if (!id) { state.districtName = ''; return }
    try { const [d] = await api(`/api/districts?ids=${id}`); state.districtName = d?.name ?? `District ${id}`; draw() } catch {}
  }

  // ---------- filters (URL state) ----------
  const setFilter = patch => { setQuery(patch); }
  const onQueryChange = () => {
    const p = params()
    if (JSON.stringify(filterKey(p)) !== JSON.stringify(lastFilter)) { lastFilter = filterKey(p); resolveDistrict(); load() } // the selection keeps the rows still listed (load filters it)
    syncDrawer()
    draw()
  }
  const filterKey = p => [p.q, p.type, p.district, p.overdue, p.from, p.to]
  let lastFilter = filterKey(params())
  window.addEventListener('querychange', onQueryChange)

  // ---------- drawer ----------
  let drawerFor = null
  function syncDrawer() {
    const id = params().open
    if (id && id !== drawerFor) { drawerFor = id; openDrawer({ id: Number(id), onClose: () => { drawerFor = null; setQuery({ open: null }, { replace: false }) }, onMove: moveOptimistic, onChanged: () => load({ background: true }) }) }
    else if (!id && drawerFor) { drawerFor = null; closeDrawer() }
  }

  // ---------- routing moves (optimistic with undo and rollback) ----------
  async function moveOptimistic(ids, transition, { reason } = {}) {
    if (state.inFlight) return null
    state.inFlight = true
    const before = new Map(state.rows.filter(r => ids.includes(r.id)).map(r => [r.id, r]))
    const target = transition.target
    state.rows = state.rows.map(r => before.has(r.id) ? { ...r, step_label: target, step_id: `pending:${target}` } : r)
    draw()
    try {
      const result = await api('/api/applications/move', { method: 'POST', body: { ids, transition: transition.label, reason, key: newKey() } })
      state.inFlight = false
      const moved = new Map(result.moves.map(m => [m.id, m]))
      state.rows = state.rows.map(r => moved.has(r.id) ? { ...r, step_id: moved.get(r.id).to.stepId, step_label: moved.get(r.id).to.step, updated_at: new Date().toISOString() } : r)
      state.selected = state.selected.filter(k => !moved.has(Number(k)))
      draw()
      const label = ids.length === 1 ? `${before.get(ids[0])?.reference ?? 'Application'} moved to ${target}` : `${ids.length} applications moved to ${target}`
      toastWithAction(label, 'Undo', { duration: 5000 }).then(async outcome => {
        if (outcome !== 'action') return
        try {
          await api('/api/applications/undo', { method: 'POST', body: { activityIds: result.moves.map(m => m.activityId) } })
          state.rows = state.rows.map(r => before.has(r.id) ? { ...r, step_id: before.get(r.id).step_id, step_label: before.get(r.id).step_label } : r)
          draw()
          toast(ids.length === 1 ? 'Move undone' : `${ids.length} moves undone`, { variant: 'info' })
          load({ background: true })
          window.dispatchEvent(new CustomEvent('application-changed'))
        } catch (error) { toastError(error, 'Undo failed') }
      })
      return result
    } catch (error) {
      state.inFlight = false
      state.rows = state.rows.map(r => before.get(r.id) ?? r)
      draw()
      toastError(error, ids.length === 1 ? 'The move was rolled back' : 'The bulk move was rolled back')
      throw error
    }
  }

  async function bulkMove(transition) {
    const ids = state.selected.map(Number)
    let reason
    if (transition.refusal) {
      reason = await askReason(`Refuse ${ids.length} applications`)
      if (reason === null) return
    }
    try { await moveOptimistic(ids, transition, { reason }) } catch {}
  }

  // ---------- rendering ----------
  const rank = label => state.ranks[label] ?? 500
  const groupBy = [{ field: 'step_label', sort: (a, b) => rank(a) - rank(b) || String(a).localeCompare(String(b)) }]
  const now = () => Date.now()
  const isOverdue = r => r.due_at && !r.decided_at && new Date(r.due_at).getTime() < now()
  // The table re-sorts and regroups its 5,000 rows whenever sortModel or expandedGroups receive a new array,
  // so both are memoised: each draw hands the table the same array until the URL or the rows change.
  let sortMemo = { key: null, value: [] }
  const sortModel = () => {
    const s = params().sort
    if (s === sortMemo.key) return sortMemo.value
    const [field, direction] = s.split(':')
    sortMemo = { key: s, value: s && field ? [{ field, direction: direction === 'desc' ? 'desc' : 'asc' }] : [] }
    return sortMemo.value
  }
  let expandedMemo = { closed: null, rows: null, value: [] }
  const expanded = () => {
    const closedKey = params().closed.join('|')
    if (expandedMemo.closed === closedKey && expandedMemo.rows === state.rows) return expandedMemo.value
    const closed = new Set(params().closed)
    const labels = [...new Set(state.rows.map(r => r.step_label))]
    const value = labels.filter(l => !closed.has(l)).map(l => `step_label=${l}`)
    const same = value.length === expandedMemo.value.length && value.every((v, i) => v === expandedMemo.value[i])
    expandedMemo = { closed: closedKey, rows: state.rows, value: same ? expandedMemo.value : value }
    return expandedMemo.value
  }
  const onToggle = e => {
    const label = e.detail.group?.value ?? e.detail.key.replace(/^step_label=/, '')
    const closed = new Set(params().closed)
    if (e.detail.expanded) closed.delete(label)
    else closed.add(label)
    setQuery({ closed: [...closed].join('|') })
  }
  // Renderer output lives in the table's shadow root, so it carries inline styles (page CSS cannot reach it).
  const ELLIPSIS = 'display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;max-width:100%'
  const renderGroup = g => {
    const overdue = g.rows.filter(isOverdue).length
    return html`<span class="group-label" style="display:inline-flex;gap:8px;align-items:center;min-width:0;max-width:100%" data-testid="group-label" data-step=${g.value}>
      <span class="group-name" style=${`${ELLIPSIS};font-weight:600;max-width:min(60ch, 60vw)`} data-tooltip=${g.value}>${g.value}<c2-tooltip placement="top-start"></c2-tooltip></span>
      <c2-badge tone="neutral" data-testid="group-count" aria-label=${`${g.rows.length} applications`}>${g.rows.length}</c2-badge>
      ${overdue ? html`<c2-badge tone="danger" data-testid="group-overdue">${overdue} overdue</c2-badge>` : html`<span class="muted" style="color:#5f6368" data-testid="group-overdue">0 overdue</span>`}
    </span>`
  }
  // The full value of a clipped cell is shown by a c2-tooltip; its text comes from data-tooltip so the cell's own text stays the value alone.
  const cellText = ({ value }) => value ? html`<span class="cell" style=${ELLIPSIS} data-tooltip=${value} dir="auto">${value}<c2-tooltip placement="top-start" data-testid="cell-tooltip"></c2-tooltip></span>` : html`<span class="muted" style="color:#5f6368">—</span>`
  const cellRef = ({ value }) => html`<span class="cell mono" style=${`${ELLIPSIS};font-variant-numeric:tabular-nums;font-family:ui-monospace,Menlo,monospace;font-size:0.85em`}>${value}</span>`
  const cellDate = ({ value }) => value ? html`<c2-format-date date=${value} date-style="medium"></c2-format-date>` : html`<span class="muted" style="color:#5f6368">—</span>`
  const cellDue = ({ row }) => {
    if (row.decided_at) return html`<c2-status-light tone="neutral">Decided</c2-status-light>`
    if (!row.due_at) return html`<span class="muted" style="color:#5f6368">No target</span>`
    const late = isOverdue(row)
    const days = Math.round(Math.abs(new Date(row.due_at).getTime() - now()) / DAY)
    return html`<span class="due" style="display:inline-flex;gap:6px;align-items:center;white-space:nowrap"><c2-status-light tone=${late ? 'danger' : 'success'}>${late ? `Overdue ${days} d` : 'On time'}</c2-status-light>
      <c2-format-date date=${row.due_at} date-style="short"></c2-format-date></span>`
  }
  const cellValue = ({ value }) => value === null || value === undefined ? html`<span class="muted" style="color:#5f6368">—</span>` : html`<c2-format-number type="currency" currency="EUR" value=${value / 100}></c2-format-number>`

  const p0 = params()
  const activeChips = () => {
    const p = params()
    const chips = []
    if (p.type) chips.push({ key: 'type', label: `Permit type: ${state.types.find(t => String(t.id) === p.type)?.name ?? '…'}` })
    if (p.district) chips.push({ key: 'district', label: `District: ${state.districtName || '…'}` })
    if (p.overdue) chips.push({ key: 'overdue', label: 'Overdue only' })
    if (p.from || p.to) chips.push({ key: 'week', label: `Received ${p.from}${p.to && p.to !== p.from ? ` – ${p.to}` : ''}` })
    return chips
  }
  const removeChip = key => key === 'week' ? setFilter({ from: null, to: null }) : setFilter({ [key]: null })
  const clearAll = () => { setFilter({ q: null, type: null, district: null, overdue: null, from: null, to: null }); const sf = root.querySelector('c2-search-field'); if (sf) sf.value = '' }

  const selectedRows = () => { const keys = new Set(state.selected); return state.rows.filter(r => keys.has(String(r.id))) }
  const sharedTransitions = () => {
    const rows = selectedRows()
    if (!rows.length) return { sameStep: false, list: [] }
    const steps = new Set(rows.map(r => r.step_label))
    if (steps.size !== 1) return { sameStep: false, list: [] }
    const lists = rows.map(r => state.transitions[`${r.permit_type_id}:${r.step_id}`] ?? [])
    const list = lists[0].filter(t => lists.every(l => l.some(x => x.label === t.label && x.target === t.target)))
    return { sameStep: true, list }
  }

  const draw = () => {
    if (destroyed) return
    const p = params()
    const chips = activeChips()
    const shared = sharedTransitions()
    const filtered = p.q || chips.length
    render(html`
    <c2-page-header>
      <h1>Application queue</h1>
      <span slot="description">Applications grouped by their current routing step.</span>
      ${session.isReviewer ? html`<c2-button slot="actions" primary href="/applications/new" @click=${() => navigate('/applications/new')} data-testid="new-application">New application</c2-button>` : nothing}
      <div slot="meta" class="row muted" aria-live="polite">
        ${state.refreshing && !state.loading ? html`<span data-testid="refreshing">Refreshing…</span>` : state.refreshedAt ? html`<span>Updated <c2-relative-time .date=${state.refreshedAt}></c2-relative-time></span>` : nothing}
        ${state.loading ? html`<span class="muted">Loading applications…</span>` : html`<span data-testid="row-total">${state.rows.length} applications</span>`}
      </div>
    </c2-page-header>
    <div class="toolbar" role="search">
      <c2-search-field class="grow" aria-label="Search reference, applicant or address" placeholder="Search reference, applicant or address" .value=${p.q} debounce="250" ?loading=${state.refreshing && !!p.q}
        @search=${e => setFilter({ q: e.detail.query ?? e.detail.value ?? e.target.value })} data-testid="queue-search"></c2-search-field>
      <c2-select class="filter" aria-label="Permit type" placeholder="Permit type" searchable .value=${p.type ? [p.type] : []} @change=${e => setFilter({ type: e.target.selectedValue || e.target.value?.[0] || null })} data-testid="type-filter">
        ${state.types.map(t => html`<c2-list-item value=${String(t.id)} title=${t.name}>${t.name}</c2-list-item>`)}
      </c2-select>
      <c2-autocomplete class="filter" aria-label="District" placeholder=${state.districtName || 'District'} label-field="name" item-key="id" min-query-length="1"
        .dataSource=${(q, signal) => api(`/api/districts?q=${encodeURIComponent(q)}`, { signal })}
        @suggestion-select=${e => { const d = e.detail.item ?? e.detail.suggestion; state.districtName = d.name; setFilter({ district: d.id }); e.target.value = '' }} data-testid="district-filter"></c2-autocomplete>
      <c2-switch ?checked=${p.overdue} @change=${e => setFilter({ overdue: e.target.checked ? '1' : null })} data-testid="overdue-filter">Overdue only</c2-switch>
      <c2-icon-button aria-label="Refresh the queue" tooltip="Refresh the queue" @click=${() => load({ background: true })} data-testid="refresh">${icons.refresh}</c2-icon-button>
    </div>
    ${chips.length ? html`<c2-chip-group class="chips" expandable aria-label="Active filters">
      ${chips.map(c => html`<c2-chip removable remove-label=${`Remove filter ${c.label}`} @remove=${() => removeChip(c.key)} title=${c.label} data-testid="filter-chip">${c.label}</c2-chip>`)}
    </c2-chip-group>` : nothing}
    <div class="queue-wrap">
      <c2-group-table class="queue-table" group-display="band" aria-label="Application queue" row-key="id" selection="multiple" checkbox-selection
        .groupBy=${groupBy} .rows=${state.rows} .value=${state.selected} .sortModel=${sortModel()} .expandedGroups=${expanded()} .renderGroup=${renderGroup}
        ?loading=${state.loading} error=${state.error ? state.error.message : ''} row-height="44"
        @group-toggle=${onToggle}
        @sort-change=${e => { const s = e.detail.sort?.[0] ?? e.detail.model?.[0]; setQuery({ sort: s ? `${s.field}:${s.direction}` : null }) }}
        @selection-change=${e => { state.selected = (e.detail.value ?? e.detail.keys ?? e.target.value ?? []).map(String); draw() }}
        @row-activate=${e => setQuery({ open: e.detail.row.id }, { replace: false })}
        @row-click=${e => { if (!e.detail.originalEvent?.target?.closest?.('c2-checkbox')) setQuery({ open: e.detail.row.id }, { replace: false }) }}
        data-loaded-at=${state.loading || !state.refreshedAt ? nothing : state.refreshedAt.getTime()}
        data-testid="queue-table">
        <c2-table-column field="reference" header="Reference" width="150px" pinned="start" .renderCell=${cellRef}></c2-table-column>
        <c2-table-column field="applicant_name" header="Applicant" width="2fr" min-width="140" .renderCell=${cellText}></c2-table-column>
        <c2-table-column field="permit_type" header="Permit type" width="1.6fr" min-width="120" .renderCell=${cellText}></c2-table-column>
        <c2-table-column field="district" header="District" width="1fr" min-width="100" .renderCell=${cellText}></c2-table-column>
        <c2-table-column field="received_at" header="Received" width="130px" sortable .renderCell=${cellDate}></c2-table-column>
        <c2-table-column field="due_at" header="Due" width="236px" sortable .renderCell=${cellDue}></c2-table-column>
        <c2-table-column field="project_value_cents" header="Declared value" width="150px" align="end" .renderCell=${cellValue}></c2-table-column>
        <c2-table-column field="assignee" header="Assignee" width="1fr" min-width="100" .renderCell=${cellText}></c2-table-column>
        <c2-status-panel slot="empty" status="neutral" heading=${filtered ? 'No application matches' : 'The queue is empty'} heading-level="2"
          description=${filtered ? 'No application matches the search and filters. Clear them to see the whole queue.' : 'Registered applications appear here, grouped by routing step.'} data-testid="queue-empty">
          ${filtered ? html`<c2-button slot="actions" @click=${clearAll}>Clear search and filters</c2-button>` : nothing}
        </c2-status-panel>
        <div slot="loading" class="queue-skeleton" aria-busy="true" data-testid="queue-skeleton">
          ${[5, 3, 4].map((n, g) => html`<div class="queue-skeleton__group">
            <c2-skeleton variant="text" class="queue-skeleton__band" label=${g === 0 ? 'Loading the queue' : ''}></c2-skeleton>
            ${Array.from({ length: n }, () => html`<div class="queue-skeleton__row"><c2-skeleton variant="text"></c2-skeleton><c2-skeleton variant="text"></c2-skeleton><c2-skeleton variant="text"></c2-skeleton><c2-skeleton variant="text"></c2-skeleton></div>`)}
          </div>`)}
        </div>
        <c2-status-panel slot="error" status="error" heading="The queue could not be loaded" description=${state.error?.message ?? ''} heading-level="2" data-testid="queue-error">
          <c2-button slot="actions" @click=${() => load()}>Retry</c2-button>
        </c2-status-panel>
      </c2-group-table>
      <c2-action-bar count=${state.selected.length} @clear=${() => { state.selected = []; draw() }} data-testid="action-bar">
        ${!shared.sameStep ? html`<span class="muted">Select applications in one step to route them together.</span>`
          : shared.list.length ? shared.list.map(t => html`<c2-button ?disabled=${state.inFlight || !session.isReviewer} @click=${() => bulkMove(t)} data-testid="bulk-transition">${t.label} → ${t.target}</c2-button>`)
          : html`<span class="muted">No shared transition leaves this step.</span>`}
      </c2-action-bar>
    </div>
    <c2-confirm-dialog id="bulk-reason" heading="Refuse applications" confirm-label="Refuse" destructive>
      <c2-textarea slot="input" label="Reason for the refusal" required rows="4"></c2-textarea>
    </c2-confirm-dialog>`, root)
  }

  async function askReason(heading) {
    const dlg = root.querySelector('#bulk-reason')
    dlg.heading = heading
    const ta = dlg.querySelector('c2-textarea'); ta.value = ''
    const v = await dlg.prompt({ required: true, validate: v => String(v ?? '').trim() ? null : 'Give the reason for the refusal.' })
    return v === null ? null : String(v).trim()
  }

  document.title = 'Queue – Permit routing studio'
  draw()
  progress.start()
  Promise.all([load(), loadTypes(), resolveDistrict()]).finally(() => progress.done())
  syncDrawer()
  timer = setInterval(() => { if (!document.hidden) load({ background: true }) }, REFRESH_MS)
  const onChanged = () => load({ background: true })
  window.addEventListener('application-changed', onChanged)
  window.__queueRefresh = () => load({ background: true })
  void p0
  return () => {
    destroyed = true
    clearInterval(timer)
    window.removeEventListener('querychange', onQueryChange)
    window.removeEventListener('application-changed', onChanged)
    closeDrawer()
    render(nothing, root)
  }
}
