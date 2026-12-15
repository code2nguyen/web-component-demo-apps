// Permit type settings: details form with a save bar, and the ranked list of required documents
// (c2-reorder-list: drag, touch and keyboard with announced moves; c2-inline-edit renames).
import '@c2n/components/page-header'
import '@c2n/components/breadcrumb'
import '@c2n/components/link-button'
import '@c2n/components/form'
import '@c2n/components/form-field'
import '@c2n/components/text-field'
import '@c2n/components/textarea'
import '@c2n/components/save-bar'
import '@c2n/components/card'
import '@c2n/components/reorder-list'
import '@c2n/components/inline-edit'
import '@c2n/components/icon-button'
import '@c2n/components/popconfirm'
import '@c2n/components/button'
import '@c2n/components/skeleton'
import '@c2n/components/status-panel'
import '@c2n/components/badge'
import { html, render, nothing } from 'lit-html'
import { repeat } from 'lit-html/directives/repeat.js'
import { api, newKey } from '../lib/api.js'
import { session } from '../lib/session.js'
import { icons } from '../lib/icons.js'
import { toast, toastError, errorPanel, guardUnsaved } from '../lib/ui.js'

// With <form novalidate>, c2-form only re-checks every field's constraints (required, length) before
// valid-submit when a validator is set, so each form passes one that adds no errors of its own.
const checkFields = () => ({})

export default function permitTypeSettings(root, params) {
  const s = { pt: null, docs: null, error: null, draft: null, saving: false, adding: false, busy: false }
  let destroyed = false
  const dirty = () => !!(s.pt && s.draft && (s.draft.name !== s.pt.name || (s.draft.description ?? '') !== (s.pt.description ?? '')))
  const removeGuard = guardUnsaved(dirty, 'the permit type details')

  async function load() {
    s.error = null
    draw()
    try {
      if (!session.isDesigner) throw Object.assign(new Error('Only designers change permit types and their required documents.'), { status: 403 })
      const [pt, docs] = await Promise.all([api(`/api/permit-types/${params.id}`), api(`/api/permit-types/${params.id}/documents`)])
      s.pt = pt
      s.docs = docs
      s.draft = { name: pt.name, description: pt.description ?? '' }
      document.title = `${pt.name} – Settings`
    } catch (error) { s.error = error }
    draw()
  }

  async function saveDetails() {
    if (!s.draft.name.trim()) { root.querySelector('c2-form')?.setErrors({ name: 'Give the permit type a name.' }); return }
    s.saving = true
    draw()
    try {
      const r = await api(`/api/permit-types/${params.id}`, { method: 'PATCH', body: { name: s.draft.name.trim(), description: s.draft.description.trim() || null } })
      s.pt = { ...s.pt, ...r }
      s.draft = { name: r.name, description: r.description ?? '' }
      toast('Permit type details saved.', { heading: 'Saved' })
    } catch (error) { toastError(error, 'The details were not saved') } finally { s.saving = false; draw() }
  }
  function discard() {
    s.draft = { name: s.pt.name, description: s.pt.description ?? '' }
    draw()
    root.querySelector('[name="name"]')?.focus?.()
  }

  // ---------- documents ----------
  async function reorder(e) {
    const ids = e.detail.order.map(o => Number(o.key ?? o.element.dataset.reorderKey))
    const before = s.docs
    s.docs = ids.map(id => before.find(d => d.id === id)).filter(Boolean)
    try { s.docs = await api(`/api/permit-types/${params.id}/documents/order`, { method: 'PUT', body: { ids } }) } catch (error) {
      s.docs = before
      toastError(error, 'The new order was not saved')
    }
    draw()
  }
  async function rename(doc, e) {
    const name = String(e.detail?.value ?? e.target.draftValue ?? '').trim()
    if (!name) { e.preventDefault(); return }
    if (name === doc.name) return
    try { s.docs = await api(`/api/permit-types/${params.id}/documents/${doc.id}`, { method: 'PATCH', body: { name } }); toast(`Renamed to “${name}”.`) } catch (error) { e.preventDefault(); toastError(error, 'The document was not renamed') }
    draw()
  }
  // Confirmed through the c2-popconfirm anchored to the row's remove button: its confirm event is
  // held open (preventDefault + pending) while the request runs.
  async function remove(doc, e) {
    const pop = e?.currentTarget
    e?.preventDefault?.()
    if (pop) pop.pending = true
    try { s.docs = await api(`/api/permit-types/${params.id}/documents/${doc.id}`, { method: 'DELETE' }); toast(`“${doc.name}” removed.`) } catch (error) { toastError(error, 'The document was not removed') }
    if (pop) { pop.pending = false; pop.open = false }
    draw()
    root.querySelector('[data-testid="new-doc"]')?.focus?.()
  }
  async function add(e) {
    e.preventDefault?.()
    const field = root.querySelector('[data-testid="new-doc"]')
    const name = String(field.value ?? '').trim()
    if (!name) { field.setCustomValidity?.('Name the document first.'); field.reportValidity?.(); return }
    if (s.adding) return
    s.adding = true
    draw()
    try {
      s.docs = await api(`/api/permit-types/${params.id}/documents`, { method: 'POST', body: { name, key: newKey() } })
      field.value = ''
      toast(`“${name}” added at the end of the list.`)
    } catch (error) { toastError(error, 'The document was not added') } finally { s.adding = false; draw(); field.focus?.() }
  }

  function docsCard() {
    if (!s.docs) return html`<c2-skeleton variant="text" lines="4"></c2-skeleton>`
    return html`
      ${s.docs.length ? html`<c2-reorder-list editable ranked aria-label="Required documents, in the order applicants provide them" @reorder=${reorder} data-testid="doc-list">
        ${repeat(s.docs, d => d.id, d => html`<div class="doc-row" data-reorder-key=${String(d.id)} data-reorder-label=${d.name} data-testid="doc-row">
          <c2-inline-edit class="doc-name" .value=${d.name} label=${`Rename ${d.name}`} maxlength="200" required @edit-commit=${e => rename(d, e)}></c2-inline-edit>
          <c2-popconfirm heading="Remove this document?" confirm-label="Remove" cancel-label="Keep" placement="top-end" @confirm=${e => remove(d, e)} data-testid="remove-doc-confirm">
            <c2-icon-button slot="trigger" aria-label=${`Remove ${d.name}`} tooltip="Remove" data-testid="remove-doc">${icons.trash}</c2-icon-button>
            “${d.name}” leaves the list applicants must provide and the checklists of open applications.
          </c2-popconfirm>
        </div>`)}
      </c2-reorder-list>
      <p class="muted small">Drag a row, or focus it and use the keyboard to move it; each move is announced. Click a name to rename it.</p>`
        : html`<c2-status-panel heading="No required documents yet" description="Add the documents applicants must provide, such as a site plan or a proof of ownership." heading-level="3" status="neutral" data-testid="docs-empty"></c2-status-panel>`}
      <form class="add-doc row" @submit=${add}>
        <c2-text-field aria-label="New document name" placeholder="New document, e.g. Structural calculations" maxlength="200" data-testid="new-doc"
          @input=${e => e.target.setCustomValidity?.('')}></c2-text-field>
        <c2-button type="submit" ?running=${s.adding} @click=${add} data-testid="add-doc">Add document</c2-button>
      </form>`
  }

  function draw() {
    if (destroyed) return
    if (s.error) { render(errorPanel(s.error, load, { href: `/routing/${params.id}`, label: 'Back to the routing' }), root); return }
    const pt = s.pt
    render(html`<c2-page-header>
        <c2-breadcrumb slot="breadcrumb" aria-label="Location">
          <c2-link-button href="/routing">Routing</c2-link-button>
          <c2-link-button href=${`/routing/${params.id}/edit`} title=${pt?.name ?? ''}>${pt?.name ?? '…'}</c2-link-button>
          <c2-link-button>Settings</c2-link-button>
        </c2-breadcrumb>
        <h1 class="title-trunc" title=${pt?.name ?? ''}>${pt ? `Settings: ${pt.name}` : 'Settings'}</h1>
        ${pt ? html`<span slot="title-suffix"><c2-badge tone="neutral">${pt.code}</c2-badge></span>` : nothing}
      </c2-page-header>
      <div class="settings-cards">
        <c2-card>
          <h2 slot="header">Details</h2>
          ${!pt ? html`<c2-skeleton variant="text" lines="3"></c2-skeleton>` : html`<c2-form .validator=${checkFields} @valid-submit=${e => { e.detail.waitUntil?.(saveDetails()) }}>
            <form novalidate>
              <c2-form-field label="Name" counter>
                <c2-text-field name="name" required maxlength="200" .value=${s.draft.name} @input=${e => { s.draft.name = e.target.value; draw() }}></c2-text-field>
              </c2-form-field>
              <c2-form-field label="Description" hint="Optional. Shown to designers only.">
                <c2-textarea name="description" rows="3" maxlength="2000" .value=${s.draft.description} @input=${e => { s.draft.description = e.target.value; draw() }}></c2-textarea>
              </c2-form-field>
            </form>
          </c2-form>`}
        </c2-card>
        <c2-card>
          <h2 slot="header">Required documents</h2>
          <p class="muted">Reviewers see this order in every application's document checklist.</p>
          ${docsCard()}
        </c2-card>
      </div>
      <c2-save-bar ?open=${dirty()} ?saving=${s.saving} warn-on-leave shortcut @save=${saveDetails} @discard=${discard}></c2-save-bar>`, root)
  }

  load()
  return () => { destroyed = true; removeGuard(); render(nothing, root) }
}
