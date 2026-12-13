// Review handbook (c2-page-editor): designers write with Markdown shortcuts, the slash menu and
// the toolbar, with autosave and publish; reviewers read the published version. The outline is
// a c2-table-of-contents fed with the editor's headings.
import '@c2n/components/page-editor'
import '@c2n/components/table-of-contents'
import '@c2n/components/split-panel'
import '@c2n/components/page-header'
import '@c2n/components/breadcrumb'
import '@c2n/components/link-button'
import '@c2n/components/button'
import '@c2n/components/banner'
import '@c2n/components/badge'
import '@c2n/components/status-panel'
import '@c2n/components/skeleton'
import '@c2n/components/relative-time'
import '@c2n/components/spinner'
import '@c2n/components/details'
import { html, render, nothing } from 'lit-html'
import { api, newKey } from '../lib/api.js'
import { session } from '../lib/session.js'
import { navigate } from '../lib/router.js'
import { headings, slugify } from '../lib/markdown.js'
import { toast, toastError, errorPanel, debounce, guardUnsaved } from '../lib/ui.js'

export default function handbookView(root, params, { pattern }) {
  const edit = pattern.endsWith('/edit')
  const s = { hb: null, loading: true, error: null, content: null, saveState: 'idle', savedAt: null, saveError: null, publishing: false, outline: [], narrow: matchMedia('(max-width: 720px)').matches, started: false }
  let destroyed = false
  let saving = null
  let again = false
  const removeGuard = edit ? guardUnsaved(() => s.saveState === 'pending' || s.saveState === 'error', 'the handbook') : () => {}

  async function load() {
    s.error = null
    s.loading = true
    draw()
    try {
      if (edit && !session.isDesigner) throw Object.assign(new Error('Only designers can edit handbooks. You can read the published handbook instead.'), { status: 403 })
      s.hb = await api(`/api/permit-types/${params.id}/handbook`)
      s.content = edit ? s.hb.draft : s.hb.published
      s.savedAt = s.hb.savedAt
      s.outline = headings(s.content ?? '')
      document.title = `${s.hb.name} – Handbook`
    } catch (error) { s.error = error } finally {
      s.loading = false
      draw()
      requestAnimationFrame(() => { placeAnchors(); if (location.hash) jumpTo(decodeURIComponent(location.hash.slice(1))) })
    }
  }

  const editor = () => root.querySelector('c2-page-editor')
  const readValue = () => editor()?.value ?? s.content ?? ''

  // ---------- autosave ----------
  const scheduleSave = debounce(() => save(), 800)
  const refreshOutline = debounce(() => { s.outline = headings(readValue()); draw(); requestAnimationFrame(placeAnchors) }, 400)
  function onInput() {
    if (!edit) return
    s.saveState = 'pending'
    drawStatus()
    scheduleSave()
    refreshOutline()
  }
  async function save() {
    if (saving) { again = true; return saving }
    const content = readValue()
    s.saveState = 'saving'
    drawStatus()
    saving = api(`/api/permit-types/${params.id}/handbook`, { method: 'PUT', body: { content } })
      .then(r => { s.savedAt = r.savedAt; s.content = content; s.saveState = again ? 'pending' : 'saved'; s.saveError = null; s.hb.draft = content })
      .catch(error => { s.saveState = 'error'; s.saveError = error })
      .finally(() => { saving = null; if (!destroyed) draw(); if (again) { again = false; save() } })
    return saving
  }
  async function flush() {
    scheduleSave.cancel()
    if (s.saveState === 'pending' || s.saveState === 'error') await save()
    while (saving) await saving
    return s.saveState !== 'error'
  }
  async function publish() {
    if (s.publishing) return
    s.publishing = true
    draw()
    try {
      if (!(await flush())) throw new Error('The draft could not be saved. Retry saving before publishing.')
      const r = await api(`/api/permit-types/${params.id}/handbook/publish`, { method: 'POST', body: { key: newKey() } })
      s.hb.version = r.version
      s.hb.published = readValue()
      toast(`Handbook published as version ${r.version}. Reviewers were notified.`, { heading: 'Published' })
    } catch (error) { toastError(error, 'Publishing failed') } finally { s.publishing = false; draw() }
  }

  // ---------- outline: light-DOM anchors aligned with the editor's headings ----------
  function placeAnchors() {
    const wrap = root.querySelector('.editor-wrap')
    const layer = root.querySelector('.anchor-layer')
    const ed = editor()
    if (!wrap || !layer || !ed?.shadowRoot) return
    const hs = [...ed.shadowRoot.querySelectorAll('h1, h2, h3')]
    const top = wrap.getBoundingClientRect().top
    const anchors = layer.children
    s.outline.forEach((item, i) => {
      const el = anchors[i]
      const h = hs[i]
      if (el && h) el.style.top = `${Math.max(0, h.getBoundingClientRect().top - top)}px`
    })
  }
  function jumpTo(id) {
    const toc = root.querySelector('c2-table-of-contents')
    if (toc && s.outline.some(o => o.id === id)) toc.scrollToSection(id, { focus: false })
  }

  // ---------- rendering ----------
  function statusLine() {
    if (!edit) return s.hb?.version ? html`<span class="muted">Published version ${s.hb.version}</span>` : nothing
    const st = s.saveState
    return html`<span class="save-status" role="status" data-testid="save-status">
      ${st === 'saving' || st === 'pending' ? html`<c2-spinner style="--c2-spinner--size:14px"></c2-spinner> Saving…`
        : st === 'error' ? html`<c2-badge tone="danger">Not saved</c2-badge>`
        : s.savedAt ? html`Saved <c2-relative-time date=${s.savedAt}></c2-relative-time>` : 'Not saved yet'}
    </span>`
  }
  const drawStatus = () => { const el = root.querySelector('[data-testid="status-slot"]'); if (el) render(statusLine(), el) }

  function header() {
    const hb = s.hb
    const unpublished = edit && hb && (hb.draft ?? '') !== (hb.published ?? '') && hb.draft
    return html`<c2-page-header>
      <c2-breadcrumb slot="breadcrumb" aria-label="Location">
        <c2-link-button href="/handbook">Handbooks</c2-link-button>
        <c2-link-button href=${`/handbook/${params.id}`} title=${hb?.name ?? ''}>${hb?.name ?? '…'}</c2-link-button>
        ${edit ? html`<c2-link-button>Edit draft</c2-link-button>` : nothing}
      </c2-breadcrumb>
      <h1 class="title-trunc" title=${hb?.name ?? ''}>${hb ? `Handbook: ${hb.name}` : html`<c2-skeleton variant="text" style="width: 280px"></c2-skeleton>`}</h1>
      <span slot="title-suffix" class="row">
        ${hb?.version ? html`<c2-badge tone="success" data-testid="published-badge">Published v${hb.version}</c2-badge>` : html`<c2-badge tone="neutral">Not published</c2-badge>`}
        ${unpublished ? html`<c2-badge tone="warning" data-testid="draft-badge">Draft with unpublished changes</c2-badge>` : nothing}
      </span>
      <div slot="meta" data-testid="status-slot"></div>
      ${edit && (s.content !== null || s.started) ? html`<c2-button slot="actions" primary @click=${publish} ?running=${s.publishing} ?disabled=${s.publishing} data-testid="publish">Publish</c2-button>`
        : !edit && session.isDesigner ? html`<c2-button slot="actions" primary @click=${() => navigate(`/handbook/${params.id}/edit`)}>Edit draft</c2-button>` : nothing}
    </c2-page-header>`
  }

  function outline() {
    return html`<c2-table-of-contents label="Outline" .items=${s.outline.map(o => ({ id: `hb-${o.id}`, label: o.text, level: o.level }))} offset="80" data-testid="outline"></c2-table-of-contents>
      ${!s.outline.length ? html`<p class="muted">Headings appear here as you write them.</p>` : nothing}`
  }

  function body() {
    if (s.loading) return html`<div aria-busy="true" class="stack"><c2-skeleton variant="text" lines="2" label="Loading the handbook"></c2-skeleton><c2-skeleton style="height: 50vh"></c2-skeleton></div>`
    if (s.content === null && !s.started) {
      return html`<c2-status-panel heading=${edit ? 'This handbook is not written yet' : 'No published handbook yet'} heading-level="2" data-testid="handbook-empty"
          description=${edit ? 'Write what reviewers must check at each step. Type # for a heading, - for a list, [] for a to-do and / for every block.' : 'The designers have not published the review handbook of this permit type yet.'}>
        ${edit ? html`<c2-button slot="actions" @click=${() => { s.started = true; s.content = `# ${s.hb.name}\n\n`; draw(); onInput(); requestAnimationFrame(() => editor()?.focus()) }} data-testid="start-writing">Start writing</c2-button>` : nothing}
      </c2-status-panel>`
    }
    const doc = html`<div class="editor-wrap">
      <div class="anchor-layer" aria-hidden="true">${s.outline.map(o => html`<span class="hb-anchor" id=${`hb-${o.id}`} tabindex="-1"></span>`)}</div>
      <c2-page-editor class="handbook-editor" label=${edit ? 'Handbook draft' : 'Published handbook'} .value=${s.content ?? ''} ?readonly=${!edit}
        placeholder="Write, or type / for blocks" @input=${onInput} data-testid="page-editor"></c2-page-editor>
    </div>`
    if (s.narrow) return html`<c2-details label="Outline" class="outline-mobile">${outline()}</c2-details>${doc}`
    return html`<c2-split-panel class="handbook-split" position="76" min="50" max="88" label="Resize the editor and the outline" primary="end">
      <div slot="start" class="editor-pane">${doc}</div>
      <aside slot="end" class="outline-pane" aria-label="Outline of the handbook"><div class="outline-sticky">${outline()}</div></aside>
    </c2-split-panel>`
  }

  let lastContentRendered = undefined
  function draw() {
    if (destroyed) return
    if (s.error) { render(html`${errorPanel(s.error, load, { href: s.error.status === 403 ? `/handbook/${params.id}` : '/handbook', label: s.error.status === 403 ? 'Read the published handbook' : 'Back to the handbooks' })}`, root); return }
    const notices = []
    if (edit && s.saveState === 'error') notices.push(html`<c2-banner variant="error" heading="The handbook is not saved" message=${`${s.saveError?.message ?? 'Saving failed.'} Your text stays in the editor.`} data-testid="save-error"><c2-button slot="actions" @click=${() => save()}>Retry saving</c2-button></c2-banner>`)
    if (edit && s.hb && s.hb.draft && s.hb.draft !== s.hb.published) notices.push(html`<c2-banner variant="info" message="This draft has changes reviewers do not see yet. Publish to make it the version they read." data-testid="draft-notice"></c2-banner>`)
    if (!edit && session.isReviewer && s.hb?.published) notices.push(html`<c2-banner variant="neutral" message="Read-only: this is the published handbook."></c2-banner>`)
    void lastContentRendered
    render(html`${header()}<div class="notices">${notices}</div>${body()}`, root)
    drawStatus()
  }

  const mq = matchMedia('(max-width: 720px)')
  const onMq = () => { s.narrow = mq.matches; if (edit && editor()) s.content = readValue(); draw(); requestAnimationFrame(placeAnchors) }
  mq.addEventListener('change', onMq)
  const onResize = debounce(placeAnchors, 150)
  window.addEventListener('resize', onResize)
  load()
  void slugify
  return () => {
    destroyed = true
    if (s.saveState === 'pending') { scheduleSave.cancel(); save() }
    removeGuard()
    mq.removeEventListener('change', onMq)
    window.removeEventListener('resize', onResize)
    render(nothing, root)
  }
}
