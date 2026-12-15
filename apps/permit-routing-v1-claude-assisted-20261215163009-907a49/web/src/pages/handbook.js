// Review handbook: c2-page-editor (Markdown shortcuts, slash menu, toolbar and touch format bar) with autosave,
// an outline of its headings (c2-table-of-contents) in a resizable c2-split-panel, and publishing.
// Reviewers read the published version read-only.
import '@c2n/components/page-editor'
import '@c2n/components/table-of-contents'
import '@c2n/components/split-panel'
import '@c2n/components/page-header'
import '@c2n/components/breadcrumb'
import '@c2n/components/link-button'
import '@c2n/components/badge'
import '@c2n/components/banner'
import '@c2n/components/button'
import '@c2n/components/status-panel'
import '@c2n/components/skeleton'
import '@c2n/components/spinner'
import '@c2n/components/relative-time'
import '@c2n/feather-icons/icons/upload-cloud.js'
import '@c2n/feather-icons/icons/edit-3.js'
import { html, nothing } from 'lit'
import { AppElement, isDesigner, toast, confirmDialog, locale, navigate, router } from '../lib/app.js'
import { api, isAbort } from '../lib/api.js'
import { headings } from '../lib/markdown.js'

const SAVE_DELAY = 800
const slug = (text, i) => `h-${i}-${text.normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').toLowerCase().slice(0, 40)}`

class Handbook extends AppElement {
  static properties = { params: { attribute: false }, data: { state: true }, error: { state: true }, markdown: { state: true }, save: { state: true }, publishing: { state: true }, started: { state: true }, phone: { state: true }, outline: { state: true } }
  constructor() {
    super()
    this.data = null; this.error = null; this.markdown = ''; this.save = { state: 'saved', at: null }; this.publishing = false; this.started = false; this.outline = []
    this.media = matchMedia('(max-width: 599px)'); this.phone = this.media.matches
    this.onMedia = () => { this.phone = this.media.matches }
    this.onOnline = () => { if (this.pending) this.flush() }
    this.onOffline = () => { if (this.pending) this.save = { ...this.save, state: 'offline' } }
    this.guard = async () => {
      if (this.pending || this.save.state === 'saving') await this.flush()
      if (this.pending) return confirmDialog({ heading: 'Leave without saving the handbook?', message: 'The last edits could not be saved yet.', confirmLabel: 'Leave', cancelLabel: 'Stay', destructive: true })
      return true
    }
    this.beforeUnload = e => { if (this.pending) { e.preventDefault(); e.returnValue = '' } }
  }
  get editable() { return isDesigner() }

  connectedCallback() {
    super.connectedCallback()
    this.media.addEventListener('change', this.onMedia)
    addEventListener('online', this.onOnline); addEventListener('offline', this.onOffline); addEventListener('beforeunload', this.beforeUnload)
    router.guards.add(this.guard)
    this.load()
  }
  disconnectedCallback() {
    super.disconnectedCallback()
    this.media.removeEventListener('change', this.onMedia)
    removeEventListener('online', this.onOnline); removeEventListener('offline', this.onOffline); removeEventListener('beforeunload', this.beforeUnload)
    router.guards.delete(this.guard)
    this.controller?.abort(); clearTimeout(this.saveTimer); this.resizeObserver?.disconnect()
  }

  async load() {
    this.controller?.abort()
    this.controller = new AbortController()
    this.error = null
    try {
      const data = await api(`/api/permit-types/${this.params.id}/handbook`, { signal: this.controller.signal })
      this.data = data
      this.markdown = this.editable ? data.draft : (data.published ?? '')
      this.revision = data.revision ?? 0
      this.save = { state: 'saved', at: data.updatedAt ?? null }
      this.started = !!this.markdown
      this.outline = headings(this.markdown)
    } catch (error) { if (!isAbort(error)) this.error = error }
  }

  onInput(e) {
    this.markdown = e.target.value
    this.pending = true
    this.save = { ...this.save, state: navigator.onLine ? 'pending' : 'offline' }
    clearTimeout(this.saveTimer)
    this.saveTimer = setTimeout(() => this.flush(), SAVE_DELAY)
    clearTimeout(this.outlineTimer)
    this.outlineTimer = setTimeout(() => { this.outline = headings(this.markdown); requestAnimationFrame(() => this.placeAnchors()) }, 300)
  }

  async flush() {
    clearTimeout(this.saveTimer)
    if (this.inflight) { await this.inflight; if (!this.pending) return }
    if (!this.pending) return
    this.pending = false
    const markdown = this.markdown
    this.save = { ...this.save, state: 'saving' }
    this.inflight = api(`/api/permit-types/${this.params.id}/handbook/draft`, { method: 'PUT', body: { markdown, revision: this.revision + 1 } })
      .then(saved => {
        this.revision = saved.revision
        this.data = { ...this.data, revision: saved.revision, publishedRevision: saved.published_revision, updatedAt: saved.updated_at, draft: markdown }
        if (!this.pending) this.save = { state: 'saved', at: saved.updated_at }
      })
      .catch(error => { this.pending = true; this.save = { ...this.save, state: navigator.onLine ? 'error' : 'offline', message: error.message } })
      .finally(() => { this.inflight = null })
    await this.inflight
    if (this.pending && this.save.state === 'pending') return this.flush()
  }

  async publish() {
    if (this.publishing) return
    this.publishing = true
    try {
      await this.flush()
      if (this.pending) throw new Error('The draft is not saved yet. Retry saving, then publish.')
      const result = await api(`/api/permit-types/${this.params.id}/handbook/publish`, { method: 'POST', body: { revision: this.revision } })
      this.data = { ...this.data, publishedVersion: result.version, publishedRevision: this.revision, published: this.markdown, publishedAt: new Date().toISOString() }
      toast({ variant: 'success', heading: `Handbook version ${result.version} published`, message: `Reviewers now read version ${result.version} of the “${this.data.permitType.name}” handbook.` })
    } catch (error) { toast({ variant: 'error', message: error.message }) } finally { this.publishing = false }
  }

  // c2n-workaround: c2-table-of-contents resolves section ids in the document (or its own root), but
  // c2-page-editor draws its headings inside its shadow root, so the outline cannot see them. Invisible light-DOM
  // anchors are kept at the same height as each editor heading; the outline tracks and scrolls to those.
  // Reproduction: e2e/S3 (outline jumps) fails without the anchors; see REPORT.md, c2n gaps.
  placeAnchors() {
    const pane = this.querySelector('.editor-pane')
    const root = this.querySelector('c2-page-editor')?.shadowRoot
    if (!pane || !root) return
    const base = pane.getBoundingClientRect().top - pane.scrollTop
    const tops = [...root.querySelectorAll('h1, h2, h3, h4, h5, h6')].map(h => Math.round(h.getBoundingClientRect().top - base))
    if (JSON.stringify(tops) !== JSON.stringify(this.anchorTops)) { this.anchorTops = tops; this.requestUpdate() }
  }
  updated() {
    const editor = this.querySelector('c2-page-editor')
    if (editor && editor !== this.observedEditor) {
      this.resizeObserver?.disconnect()
      this.observedEditor = editor
      this.resizeObserver = new ResizeObserver(() => requestAnimationFrame(() => this.placeAnchors()))
      this.resizeObserver.observe(editor)
      editor.updateComplete?.then(() => requestAnimationFrame(() => this.placeAnchors()))
    }
  }

  saveStatus() {
    const s = this.save
    if (s.state === 'saving' || s.state === 'pending') return html`<span class="status-line" role="status"><c2-spinner label="Saving"></c2-spinner>Saving…</span>`
    if (s.state === 'error') return html`<span class="status-line" role="status">Not saved</span>`
    if (s.state === 'offline') return html`<span class="status-line" role="status">Offline – not saved</span>`
    return html`<span class="status-line" role="status">${s.at ? html`Saved <c2-relative-time date=${s.at} locale=${locale()}></c2-relative-time>` : 'Nothing to save yet'}</span>`
  }

  renderOutline() {
    const items = this.outline.map((h, i) => ({ id: slug(h.text, i), label: h.text, level: Math.min(h.level, 3) }))
    if (!items.length) return html`<p class="muted">Headings you write appear here.</p>`
    return html`<c2-table-of-contents class="outline" label="Outline" keep-url .items=${items}></c2-table-of-contents>`
  }

  renderBody() {
    const d = this.data
    if (!this.editable && !d.published) return html`<c2-status-panel status="empty" heading="No published handbook yet" description="The process designers have not published the review handbook of this permit type yet.">
      <c2-button slot="actions" class="secondary" @click=${() => navigate('/handbooks')}>Back to handbooks</c2-button></c2-status-panel>`
    if (this.editable && !this.started) return html`<c2-status-panel status="empty" heading="This handbook is not written yet"
      description="Write what reviewers check at each step. Type # for a heading, - for a list, [] for a to-do, > for a quote, or / for every block.">
      <c2-button slot="actions" @click=${() => { this.started = true; this.updateComplete.then(() => this.querySelector('c2-page-editor')?.focus()) }}><c2-feather-edit-3 slot="prefix-icon"></c2-feather-edit-3>Start writing</c2-button></c2-status-panel>`
    const editor = html`<c2-page-editor class="handbook-editor" label=${`Handbook of ${d.permitType.name}`} placeholder="Type / for blocks, # for a heading, - for a list, [] for a to-do"
      .value=${this.markdown} ?readonly=${!this.editable} @input=${e => this.onInput(e)}></c2-page-editor>`
    return html`<c2-split-panel class="workspace" position=${this.phone ? 75 : 76} min="40" max="90" orientation=${this.phone ? 'vertical' : 'horizontal'} label="Resize the editor and the outline">
      <div slot="start" class="pane editor-pane">${editor}${this.outline.map((h, i) => html`<div class="toc-anchor" aria-hidden="true" id=${slug(h.text, i)} tabindex="-1" style=${`top: ${this.anchorTops?.[i] ?? 0}px`}></div>`)}</div>
      <div slot="end" class="pane outline-pane">${this.renderOutline()}</div>
    </c2-split-panel>`
  }

  render() {
    if (this.error) return html`<c2-status-panel status="error" heading=${this.error.status === 404 ? 'Permit type not found' : 'The handbook could not be loaded'} description=${this.error.message}>
      ${this.error.status !== 404 ? html`<c2-button slot="actions" @click=${() => this.load()}>Retry</c2-button>` : nothing}
      <c2-button slot="actions" class="secondary" @click=${() => navigate('/handbooks')}>Back to handbooks</c2-button></c2-status-panel>`
    const d = this.data
    const name = d?.permitType.name ?? 'Handbook'
    const changed = d && this.editable && (d.revision ?? 0) !== (d.publishedRevision ?? -1) && !!this.markdown
    return html`<div class="page">
      <c2-page-header>
        <c2-breadcrumb slot="breadcrumb" aria-label="Location">
          <c2-link-button href="/handbooks">Handbooks</c2-link-button>
          <span class="crumb-current" title=${name}>${name}</span>
        </c2-breadcrumb>
        <h1 class="title-clamp" title=${name}>${d ? name : html`<c2-skeleton variant="text" style="width: 18ch"></c2-skeleton>`}</h1>
        ${d ? html`<span slot="title-suffix" class="row">
          ${d.publishedVersion ? html`<c2-badge tone="success">Published v${d.publishedVersion}</c2-badge>` : html`<c2-badge tone="neutral">Not published</c2-badge>`}
          ${changed ? html`<c2-badge tone="warning">Draft changes</c2-badge>` : nothing}</span>` : nothing}
        <span slot="description">${!d ? 'Loading the handbook…' : this.editable ? this.saveStatus() : html`Read-only · published ${d.publishedAt ? html`<c2-relative-time date=${d.publishedAt} locale=${locale()}></c2-relative-time>` : ''}`}</span>
        ${this.editable && d ? html`<c2-button slot="actions" primary ?running=${this.publishing} ?disabled=${this.publishing || !this.markdown.trim()} @click=${() => this.publish()}><c2-feather-upload-cloud slot="prefix-icon"></c2-feather-upload-cloud>Publish</c2-button>` : nothing}
      </c2-page-header>
      ${this.save.state === 'error' || this.save.state === 'offline' ? html`<c2-banner variant="error" heading="The handbook is not saved"
        message=${this.save.state === 'offline' ? 'You are offline. Keep writing: your text stays here and is saved when the connection returns.' : `Your text stays on screen. ${this.save.message ?? ''}`}>
        <c2-button slot="actions" @click=${() => { this.pending = true; this.flush() }}>Retry saving</c2-button></c2-banner>` : nothing}
      ${changed ? html`<c2-banner variant="info" heading="Unpublished changes" message=${d.publishedVersion ? `Reviewers read version ${d.publishedVersion} until you publish this draft.` : 'Reviewers cannot read this handbook until you publish it.'}></c2-banner>` : nothing}
      ${d ? this.renderBody() : html`<div class="workspace" aria-busy="true"><c2-skeleton variant="rect" class="fill" label="Loading the handbook"></c2-skeleton></div>`}
    </div>`
  }
}
customElements.define('app-handbook', Handbook)
