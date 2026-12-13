// Index of permit types for the routing and the handbook sections: a searchable list of link rows,
// with the published/draft state of each one and, for designers, a "New permit type" action.
import '@c2n/components/page-header'
import '@c2n/components/list-item'
import '@c2n/components/search-field'
import '@c2n/components/badge'
import '@c2n/components/button'
import '@c2n/components/skeleton'
import '@c2n/components/status-panel'
import '@c2n/components/truncate'
import '@c2n/components/tooltip'
import '@c2n/components/confirm-dialog'
import '@c2n/components/text-field'
import { html, render, nothing } from 'lit-html'
import { api, newKey } from '../lib/api.js'
import { session } from '../lib/session.js'
import { navigate } from '../lib/router.js'
import { toast, toastError, errorPanel } from '../lib/ui.js'

export default function permitTypesView(root, params, { pattern }) {
  const handbook = pattern === '/handbook'
  const s = { rows: null, error: null, q: '' }
  let destroyed = false
  document.title = `${handbook ? 'Handbooks' : 'Routing'} – Permit routing studio`

  async function load() {
    s.error = null
    draw()
    try { s.rows = await api('/api/permit-types') } catch (error) { s.error = error }
    draw()
  }

  async function create() {
    const dlg = root.querySelector('#new-type')
    const name = await dlg.prompt({ required: true, validate: v => { const t = String(v ?? '').trim(); return !t ? 'Give the permit type a name.' : t.length > 200 ? 'Use at most 200 characters.' : null } })
    if (name === null || name === undefined || name === false) return
    try {
      const r = await api('/api/permit-types', { method: 'POST', body: { name: String(name).trim(), key: newKey() } })
      toast(`Permit type “${r.name}” created. Add its intake step to start the routing.`, { heading: 'Created' })
      navigate(handbook ? `/handbook/${r.id}/edit` : `/routing/${r.id}/edit`)
    } catch (error) { toastError(error, 'The permit type was not created') }
  }

  const norm = v => String(v ?? '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
  function list() {
    if (!s.rows) return html`<div aria-busy="true" class="stack">${Array.from({ length: 8 }, () => html`<c2-skeleton variant="text" lines="2"></c2-skeleton>`)}</div>`
    const q = norm(s.q)
    const rows = s.rows.filter(r => !q || norm(`${r.code} ${r.name}`).includes(q))
    if (!rows.length) return html`<c2-status-panel heading="No permit type matches" description=${`Nothing matches “${s.q}”. Clear the search to see every permit type.`} heading-level="2" data-testid="types-empty">
      <c2-button slot="actions" @click=${() => { s.q = ''; draw() }}>Clear the search</c2-button></c2-status-panel>`
    const designer = session.isDesigner
    return html`<div class="type-list" role="list" aria-label="Permit types">
      ${rows.map(r => {
        const href = handbook ? `/handbook/${r.id}${designer ? '/edit' : ''}` : `/routing/${r.id}${designer ? '/edit' : ''}`
        const published = handbook ? r.handbook_version : r.published_version
        const changed = handbook ? r.handbook_draft_changed : r.routing_draft_changed
        return html`<div role="listitem"><c2-list-item href=${href} data-testid="type-row" data-id=${r.id}>
          <c2-truncate style="--c2-truncate__content--line-clamp: 1"><span dir="auto">${r.name}</span><c2-tooltip placement="top-start">${r.name}</c2-tooltip></c2-truncate>
          <span slot="description" class="row wrap">
            <span class="muted">${r.code}</span>
            ${handbook ? nothing : html`<span class="muted">${r.steps} step${r.steps === 1 ? '' : 's'}</span>`}
            <span class="muted">${r.open} open application${r.open === 1 ? '' : 's'}</span>
          </span>
          <span slot="suffix-icon" class="row wrap end">
            ${published ? html`<c2-badge tone="success">Published v${published}</c2-badge>` : html`<c2-badge tone="neutral">Not published</c2-badge>`}
            ${designer && changed && (handbook ? true : r.steps > 0) ? html`<c2-badge tone="warning">Unpublished draft</c2-badge>` : nothing}
            ${designer && !handbook ? html`<c2-link-button href=${`/permit-types/${r.id}/settings`} @click=${e => e.stopPropagation()}>Settings</c2-link-button>` : nothing}
          </span>
        </c2-list-item></div>`
      })}
    </div>`
  }

  function draw() {
    if (destroyed) return
    if (s.error) { render(errorPanel(s.error, load), root); return }
    render(html`<c2-page-header>
        <h1>${handbook ? 'Review handbooks' : 'Routing of permit types'}</h1>
        <p slot="description" class="muted">${handbook ? 'What reviewers check at each step, per permit type.' : 'The review steps and transitions each permit type follows.'}</p>
        ${session.isDesigner ? html`<c2-button slot="actions" primary @click=${create} data-testid="new-type">New permit type</c2-button>` : nothing}
      </c2-page-header>
      <div class="toolbar">
        <c2-search-field aria-label="Search permit types" placeholder="Search permit types" .value=${s.q} debounce="100"
          @search=${e => { s.q = e.detail?.query ?? e.target.value; draw() }} @clear=${() => { s.q = ''; draw() }}></c2-search-field>
      </div>
      ${list()}
      <c2-confirm-dialog id="new-type" heading="New permit type" message="Name the permit type. You add its steps, documents and handbook next." confirm-label="Create" cancel-label="Cancel">
        <c2-text-field slot="input" aria-label="Permit type name" maxlength="200"></c2-text-field>
      </c2-confirm-dialog>`, root)
  }

  load()
  return () => { destroyed = true; render(nothing, root) }
}
