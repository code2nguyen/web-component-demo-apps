// Routing designer (c2-flow): designers draw, validate and publish the routing of a permit
// type; reviewers read the published version with waiting and overdue counts per step.
import '@c2n/components/flow'
import '@c2n/components/split-panel'
import '@c2n/components/page-header'
import '@c2n/components/breadcrumb'
import '@c2n/components/link-button'
import '@c2n/components/button'
import '@c2n/components/icon-button'
import '@c2n/components/tooltip'
import '@c2n/components/banner'
import '@c2n/components/badge'
import '@c2n/components/copy-button'
import '@c2n/components/status-panel'
import '@c2n/components/skeleton'
import '@c2n/components/relative-time'
import '@c2n/components/spinner'
import { html, render, nothing } from 'lit-html'
import { api, newKey, latest, isAbort } from '../lib/api.js'
import { session } from '../lib/session.js'
import { navigate } from '../lib/router.js'
import { icons } from '../lib/icons.js'
import { toast, toastError, ask, errorPanel, debounce, guardUnsaved } from '../lib/ui.js'
import { createInspector } from './inspector.js'

const KIND_LABEL = { intake: 'Intake', review: 'Review', inspection: 'Inspection', public_notice: 'Public notice', decision: 'Decision' }

export default function routingView(root, params, { pattern }) {
  const edit = pattern.endsWith('/edit')
  const versionView = pattern.includes('/v/')
  const s = {
    type: null, graph: { nodes: [], edges: [] }, loading: true, error: null,
    saveState: 'idle', savedAt: null, saveError: null, problems: [], showProblems: false,
    selected: null, publishing: false, validating: false, kinds: [], narrow: matchMedia('(max-width: 720px)').matches, lastPublished: null
  }
  let destroyed = false
  let saving = null
  let pendingSave = false
  const run = latest()

  const inspector = createInspector({
    getNode: id => s.graph.nodes.find(n => n.id === id),
    getKinds: () => s.kinds,
    getTypeId: () => params.id,
    onApply: (id, patch) => { updateGraph(g => ({ ...g, nodes: g.nodes.map(n => n.id === id ? { ...n, ...patch } : n) })) },
    onChange: () => draw()
  })
  const removeGuard = edit ? guardUnsaved(() => inspector.dirty() || s.saveState === 'error', 'this routing') : () => {}

  async function load() {
    s.loading = !s.type
    s.error = null
    draw()
    try {
      if (edit && !session.isDesigner) {
        const err = new Error('Only designers can edit routings. You can read the published routing instead.')
        err.status = 403
        throw err
      }
      const url = versionView ? `/api/permit-types/${params.id}/versions/${params.version}` : `/api/permit-types/${params.id}`
      const [type, kinds] = await run(signal => Promise.all([api(url, { signal }), s.kinds.length ? s.kinds : api('/api/step-kinds', { signal })]))
      if (destroyed) return
      s.kinds = kinds
      s.type = type
      s.graph = type.graph
      s.savedAt = type.draftSavedAt
      if (edit && !session.isDesigner) throw Object.assign(new Error('Only designers can edit routings.'), { status: 403 })
      if (!edit && session.isDesigner && !versionView) { /* designers read the published version here */ }
      document.title = `${type.name} – Routing`
    } catch (error) {
      if (isAbort(error)) return
      s.error = error
    } finally { s.loading = false; draw() }
  }

  // ---------- editing ----------
  const scheduleSave = debounce(() => save(), 500)
  function updateGraph(fn) {
    s.graph = fn(s.graph)
    s.saveState = 'pending'
    if (s.showProblems) s.problems = localProblems()
    draw()
    scheduleSave()
  }
  async function save() {
    if (saving) { pendingSave = true; return saving }
    s.saveState = 'saving'
    draw()
    const graph = s.graph
    saving = api(`/api/permit-types/${params.id}/draft`, { method: 'PUT', body: { graph } })
      .then(result => {
        s.savedAt = result.draftSavedAt
        s.saveState = 'saved'
        s.saveError = null
        s.type.draftChanged = true
        if (s.showProblems) s.problems = result.problems
      })
      .catch(error => { s.saveState = 'error'; s.saveError = error })
      .finally(() => {
        saving = null
        if (!destroyed) draw()
        if (pendingSave) { pendingSave = false; save() }
      })
    return saving
  }
  async function flush() {
    scheduleSave.cancel()
    if (s.saveState === 'pending' || s.saveState === 'error') await save()
    while (saving) await saving
    return s.saveState !== 'error'
  }

  // Problems computed in the browser mirror the server rules so the canvas updates as you edit.
  function localProblems() {
    const { nodes, edges } = s.graph
    if (!nodes.length) return [{ code: 'empty', message: 'The routing has no steps yet.' }]
    const intake = nodes.filter(n => n.kind === 'intake')
    const decisions = nodes.filter(n => n.kind === 'decision')
    const out = []
    if (intake.length !== 1) out.push({ code: 'intake', message: intake.length ? 'The routing has more than one intake step.' : 'The routing has no intake step.' })
    if (!decisions.length) out.push({ code: 'decision', message: 'The routing has no decision step.' })
    const walk = (starts, dir) => { const seen = new Set(starts); const st = [...starts]; while (st.length) { const id = st.pop(); for (const e of edges) { const [a, b] = dir ? [e.source, e.target] : [e.target, e.source]; if (a === id && !seen.has(b)) { seen.add(b); st.push(b) } } } return seen }
    const reach = walk(intake.slice(0, 1).map(n => n.id), true)
    const toDecision = walk(decisions.map(n => n.id), false)
    for (const n of nodes) {
      if (intake.length && !reach.has(n.id)) out.push({ code: 'unreachable', step: n.id, label: n.label, message: `“${n.label}” cannot be reached from intake.` })
      if (decisions.length && !toDecision.has(n.id)) out.push({ code: 'dead-end', step: n.id, label: n.label, message: `“${n.label}” has no path to a decision.` })
    }
    return out
  }

  async function validate() {
    s.validating = true
    draw()
    const ok = await flush()
    try {
      if (ok) s.problems = (await api(`/api/permit-types/${params.id}/validate`, { method: 'POST', body: {} })).problems
      else s.problems = localProblems()
      s.showProblems = true
      if (!s.problems.length) toast('The routing is valid and can be published.', { variant: 'success' })
    } catch (error) { toastError(error, 'Validation failed') } finally { s.validating = false; draw() }
  }

  async function publish() {
    if (s.publishing) return
    s.publishing = true
    draw()
    try {
      if (!(await flush())) throw new Error('The draft could not be saved. Retry saving before publishing.')
      const result = await api(`/api/permit-types/${params.id}/publish`, { method: 'POST', body: { key: newKey() } })
      s.type.publishedVersion = result.version
      s.type.draftChanged = false
      s.lastPublished = result
      s.problems = []
      s.showProblems = false
      toast(`Routing published as version ${result.version}. Reviewers were notified.`, { heading: 'Published' })
    } catch (error) {
      if (error.status === 422) { s.problems = error.details ?? []; s.showProblems = true; toastError(error, 'Publishing was refused') }
      else toastError(error, 'Publishing failed')
    } finally { s.publishing = false; draw() }
  }

  const uid = () => `s-${crypto.randomUUID().slice(0, 8)}`
  function addNode(e) {
    const id = uid()
    const first = !s.graph.nodes.length
    const node = { id, label: first ? 'Intake' : 'New step', kind: first ? 'intake' : 'review', position: e?.detail?.position ?? { x: 80, y: 120 }, teamId: null, slaDays: first ? 5 : 21, handbookSection: null, settings: {} }
    updateGraph(g => ({ nodes: [...g.nodes, node], edges: e?.detail?.source ? [...g.edges, { source: e.detail.source, target: id, label: '', sourceSide: e.detail.sourceSide, targetSide: e.detail.targetSide }] : g.edges }))
    requestAnimationFrame(() => requestAnimationFrame(() => flowEl()?.editLabel?.(id)))
  }
  const flowEl = () => root.querySelector('c2-flow')
  async function deleteNode(id) {
    const node = s.graph.nodes.find(n => n.id === id)
    if (!node) return
    const count = s.graph.edges.filter(e => e.source === id || e.target === id).length
    const ok = await ask({ heading: `Delete “${node.label.slice(0, 80)}”?`, message: count ? `The step and its ${count} transition${count === 1 ? '' : 's'} will be removed from the draft.` : 'The step will be removed from the draft.', confirmLabel: 'Delete step', destructive: true })
    if (!ok) return
    if (s.selected === id) { s.selected = null; inspector.select(null) }
    updateGraph(g => ({ nodes: g.nodes.filter(n => n.id !== id), edges: g.edges.filter(e => e.source !== id && e.target !== id) }))
  }
  async function onSelection(e) {
    const next = e.detail.selected
    if (next === s.selected) return
    if (inspector.dirty()) {
      const leave = await ask({ heading: 'Discard unsaved step changes?', message: 'The step settings have unsaved changes. Stay to save them, or discard them and select the other step.', confirmLabel: 'Discard changes', cancelLabel: 'Stay', destructive: true })
      if (!leave) { const f = flowEl(); if (f) f.selected = s.selected; return }
    }
    s.selected = next
    inspector.select(next)
    draw()
  }
  const onLayout = e => {
    if (!e.detail.positions || e.detail.reason === 'api') return
    const pos = e.detail.positions
    let changed = false
    const nodes = s.graph.nodes.map(n => {
      const p = pos[n.id]
      if (!p || (n.position && Math.round(n.position.x) === Math.round(p.x) && Math.round(n.position.y) === Math.round(p.y))) return n
      changed = true
      return { ...n, position: { x: Math.round(p.x), y: Math.round(p.y) } }
    })
    if (changed) updateGraph(g => ({ ...g, nodes }))
  }

  // ---------- rendering ----------
  const problemFor = id => s.showProblems ? s.problems.filter(p => p.step === id) : []
  function flowNodes() {
    const counts = s.type?.counts ?? {}
    const teams = s.type?.teams ?? {}
    return s.graph.nodes.map(n => {
      const issues = problemFor(n.id)
      const c = counts[n.id] ?? { waiting: 0, overdue: 0 }
      const reader = !edit
      return {
        id: n.id, label: n.label, position: n.position ?? undefined,
        status: issues.length ? 'error' : n.kind === 'decision' ? 'success' : n.kind === 'intake' ? 'current' : 'pending',
        shape: n.kind === 'decision' ? 'pill' : 'rect',
        description: issues.length ? issues.map(i => i.code === 'unreachable' ? 'Unreachable from intake' : 'No path to a decision').join(' · ') : reader ? `${c.waiting} waiting · ${c.overdue} overdue` : KIND_LABEL[n.kind] ?? n.kind,
        meta: reader && c.overdue ? `${c.overdue} overdue` : undefined,
        details: { Kind: KIND_LABEL[n.kind] ?? n.kind, Team: teams[n.teamId] ?? (n.teamId ? `Team ${n.teamId}` : 'No team'), 'Service-level target': Number.isFinite(n.slaDays) ? `${n.slaDays} days` : 'None', Waiting: String(c.waiting), Overdue: String(c.overdue) }
      }
    })
  }
  const flowEdges = () => s.graph.edges.map(e => ({ source: e.source, target: e.target, label: e.label || undefined, sourceSide: e.sourceSide, targetSide: e.targetSide }))

  function saveStatus() {
    if (!edit) return nothing
    const st = s.saveState
    return html`<span class="save-status" role="status" data-testid="save-status">
      ${st === 'saving' || st === 'pending' ? html`<c2-spinner style="--c2-spinner--size:14px"></c2-spinner> Saving…`
        : st === 'error' ? html`<c2-badge tone="danger">Not saved</c2-badge>`
        : s.savedAt ? html`Saved <c2-relative-time date=${s.savedAt}></c2-relative-time>` : 'No changes yet'}
    </span>`
  }

  function header() {
    const t = s.type
    const published = t?.publishedVersion ?? t?.version
    const versionLink = published ? `${location.origin}/routing/${params.id}/v/${s.lastPublished?.version ?? published}` : ''
    return html`<c2-page-header>
      <c2-breadcrumb slot="breadcrumb" aria-label="Location">
        <c2-link-button href="/routing">Routing</c2-link-button>
        <c2-link-button href=${`/routing/${params.id}`} title=${t?.name ?? ''}>${t ? t.name : '…'}</c2-link-button>
        ${edit ? html`<c2-link-button>Edit draft</c2-link-button>` : versionView ? html`<c2-link-button>Version ${params.version}</c2-link-button>` : nothing}
      </c2-breadcrumb>
      <h1 class="title-trunc" title=${t?.name ?? ''}>${t ? t.name : html`<c2-skeleton variant="text" style="width: 280px"></c2-skeleton>`}</h1>
      <span slot="title-suffix" class="row">
        ${published ? html`<c2-badge tone="success" data-testid="published-badge">Published v${s.lastPublished?.version ?? published}</c2-badge>` : html`<c2-badge tone="neutral">Not published</c2-badge>`}
        ${edit && t?.draftChanged ? html`<c2-badge tone="warning" data-testid="draft-badge">Draft with unpublished changes</c2-badge>` : nothing}
      </span>
      <div slot="meta" class="row">${saveStatus()}</div>
      ${edit ? html`
        <c2-button slot="actions" class="secondary" @click=${validate} ?running=${s.validating} data-testid="validate">Validate</c2-button>
        <c2-button slot="actions" primary @click=${publish} ?running=${s.publishing} ?disabled=${s.publishing} data-testid="publish">Publish</c2-button>`
      : session.isDesigner && !versionView ? html`<c2-button slot="actions" primary @click=${() => navigate(`/routing/${params.id}/edit`)}>Edit draft</c2-button>` : nothing}
      <span slot="toolbar" class="row muted toolbar-line">${published ? html`Published version link <c2-copy-button value=${versionLink} reveal="always" label="Copy the link to the published version" copied-label="Link copied" data-testid="copy-version-link"></c2-copy-button>`
        : t ? 'Not published yet: reviewers do not see this routing.' : html`<c2-skeleton variant="text" style="width: 240px"></c2-skeleton>`}</span>
    </c2-page-header>`
  }

  function notices() {
    const out = []
    if (edit && s.saveState === 'error') out.push(html`<c2-banner variant="error" heading="The draft is not saved" message=${`${s.saveError?.message ?? 'Saving failed.'} Your edits stay on screen.`} data-testid="save-error">
      <c2-button slot="actions" @click=${() => save()}>Retry saving</c2-button></c2-banner>`)
    if (s.showProblems && s.problems.length) out.push(html`<c2-banner variant="error" heading="Publishing is blocked by routing problems" data-testid="problems">
      <ul class="problems">${s.problems.map(p => html`<li>${p.message}</li>`)}</ul></c2-banner>`)
    else if (s.showProblems) out.push(html`<c2-banner variant="success" heading="No problems found" message="Every step is reachable from intake and has a path to a decision." dismissible></c2-banner>`)
    if (edit && s.type?.draftChanged && s.type.publishedVersion) out.push(html`<c2-banner variant="info" message="This draft has changes reviewers do not see yet. Publish to make them the routing applications follow." data-testid="draft-notice"></c2-banner>`)
    if (!edit && !versionView && session.isDesigner) out.push(html`<c2-banner variant="info" message="You are reading the published routing. Edit the draft to change it."></c2-banner>`)
    if (versionView && s.type && s.type.latest !== s.type.version) out.push(html`<c2-banner variant="warning" message=${`This is version ${s.type.version}; the current published version is ${s.type.latest}.`}></c2-banner>`)
    return out
  }

  function canvas() {
    if (s.loading) return html`<div class="canvas-loading" aria-busy="true"><c2-skeleton style="height: 100%" label="Loading the routing diagram"></c2-skeleton></div>`
    if (!s.graph.nodes.length) {
      return html`<c2-status-panel class="canvas-empty" heading="This permit type has no steps yet" heading-level="2" data-testid="routing-empty"
          description=${edit ? 'Every routing starts with an intake step, where paper and online applications arrive.' : 'The designers have not published a routing for this permit type yet.'}>
        ${edit ? html`<c2-button slot="actions" @click=${() => addNode()} data-testid="add-intake">Add the intake step</c2-button>` : nothing}
      </c2-status-panel>`
    }
    return html`<c2-flow class="routing-flow" aria-label=${`Routing of ${s.type?.name ?? ''}`} ?editable=${edit} direction="LR" no-double-click-add
      .nodes=${flowNodes()} .edges=${flowEdges()} .selected=${s.selected}
      @node-add=${addNode}
      @edge-add=${e => updateGraph(g => ({ ...g, edges: [...g.edges, { source: e.detail.source, target: e.detail.target, label: '', sourceSide: e.detail.sourceSide, targetSide: e.detail.targetSide }] }))}
      @node-edit=${e => updateGraph(g => ({ ...g, nodes: g.nodes.map(n => n.id === e.detail.id ? { ...n, label: e.detail.label.slice(0, 200) } : n) }))}
      @edge-edit=${e => updateGraph(g => ({ ...g, edges: g.edges.map(x => x.source === e.detail.source && x.target === e.detail.target ? { ...x, label: e.detail.label.slice(0, 120) } : x) }))}
      @edge-delete=${e => updateGraph(g => ({ ...g, edges: g.edges.filter(x => !(x.source === e.detail.source && x.target === e.detail.target)) }))}
      @node-delete=${e => deleteNode(e.detail.id)}
      @layout-change=${edit ? onLayout : null}
      @selection-change=${edit ? onSelection : null}
      data-testid="flow">
      <c2-icon-button slot="actions" aria-label="Zoom in" tooltip="Zoom in" @click=${() => flowEl().zoomIn()}>${icons.zoomIn}</c2-icon-button>
      <c2-icon-button slot="actions" aria-label="Zoom out" tooltip="Zoom out" @click=${() => flowEl().zoomOut()}>${icons.zoomOut}</c2-icon-button>
      <c2-icon-button slot="actions" aria-label="Fit view" tooltip="Fit the diagram in view" @click=${() => flowEl().fitView()}>${icons.fit}</c2-icon-button>
      ${edit ? html`
        <c2-icon-button slot="actions" aria-label="Add step" tooltip="Add a step (N)" @click=${() => flowEl().addNode()} data-testid="add-step">${icons.plus}</c2-icon-button>
        <c2-icon-button slot="actions" aria-label="Validate routing" tooltip="Validate the routing" @click=${validate}>${icons.validate}</c2-icon-button>` : nothing}
    </c2-flow>`
  }

  function draw() {
    if (destroyed) return
    if (s.error) { render(html`${header()}${errorPanel(s.error, load, { href: `/routing${s.error.status === 403 ? `/${params.id}` : ''}`, label: s.error.status === 403 ? 'Read the published routing' : 'Back to the routings' })}`, root); return }
    const showInspector = edit && s.graph.nodes.length
    render(html`
      ${header()}
      <div class="notices">${notices()}</div>
      ${showInspector ? html`
        <c2-split-panel class="designer" position=${s.narrow ? 58 : 68} min="25" max="85" orientation=${s.narrow ? 'vertical' : 'horizontal'} label="Resize the canvas and the inspector">
          <div slot="start" class="canvas-pane">${canvas()}</div>
          <div slot="end" class="inspector-pane">${inspector.render()}</div>
        </c2-split-panel>`
      : html`<div class="canvas-pane solo">${canvas()}</div>`}
      ${!edit && s.graph.nodes.length ? html`<p class="muted">Read-only: each step shows how many applications wait there and how many are overdue.</p>` : nothing}`, root)
  }

  const mq = matchMedia('(max-width: 720px)')
  const onMq = () => { s.narrow = mq.matches; draw() }
  mq.addEventListener('change', onMq)
  load()
  return () => { destroyed = true; scheduleSave.cancel(); if (s.saveState === 'pending') save(); removeGuard(); inspector.destroy(); mq.removeEventListener('change', onMq); render(nothing, root) }
}
