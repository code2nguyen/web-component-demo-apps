// Routing designer: c2-flow (editable for designers, read-only with waiting/overdue counts for reviewers),
// autosaved drafts, validation, publishing, and the step inspector in a resizable c2-split-panel.
import '@c2n/components/flow'
import '@c2n/components/split-panel'
import '@c2n/components/page-header'
import '@c2n/components/breadcrumb'
import '@c2n/components/link-button'
import '@c2n/components/badge'
import '@c2n/components/banner'
import '@c2n/components/button'
import '@c2n/components/icon-button'
import '@c2n/components/copy-button'
import '@c2n/components/status-panel'
import '@c2n/components/skeleton'
import '@c2n/components/spinner'
import '@c2n/components/relative-time'
import '@c2n/feather-icons/icons/zoom-in.js'
import '@c2n/feather-icons/icons/zoom-out.js'
import '@c2n/feather-icons/icons/maximize.js'
import '@c2n/feather-icons/icons/plus-square.js'
import '@c2n/feather-icons/icons/check-circle.js'
import '@c2n/feather-icons/icons/upload-cloud.js'
import './step-inspector.js'
import { html, nothing } from 'lit'
import { AppElement, isDesigner, toast, confirmDialog, locale, navigate } from '../lib/app.js'
import { api, isAbort } from '../lib/api.js'
import { teams, stepKinds, kindLabels } from '../lib/ref.js'
import { headings } from '../lib/markdown.js'

const SAVE_DELAY = 500
const newId = () => `step-${crypto.randomUUID().slice(0, 8)}`

class Routing extends AppElement {
  static properties = {
    params: { attribute: false }, data: { state: true }, error: { state: true }, graph: { state: true }, selected: { state: true },
    save: { state: true }, validation: { state: true }, publishing: { state: true }, kinds: { state: true }, teamList: { state: true },
    sections: { state: true }, phone: { state: true }, showProblems: { state: true }
  }
  constructor() {
    super()
    this.data = null; this.error = null; this.graph = null; this.selected = null; this.save = { state: 'saved', at: null }
    this.validation = null; this.publishing = false; this.kinds = []; this.teamList = []; this.sections = []; this.showProblems = false
    this.media = matchMedia('(max-width: 599px)'); this.phone = this.media.matches
    this.onMedia = () => { this.phone = this.media.matches }
    this.onOnline = () => { if (this.save.state === 'error' || this.save.state === 'offline') this.flush() }
    this.onOffline = () => { if (this.pending) this.save = { ...this.save, state: 'offline' } }
  }

  get editMode() { return location.pathname.endsWith('/edit') || isDesigner() }
  get editable() { return isDesigner() && !!this.graph }

  connectedCallback() {
    super.connectedCallback()
    this.media.addEventListener('change', this.onMedia)
    addEventListener('online', this.onOnline); addEventListener('offline', this.onOffline)
    this.guard = async () => {
      if (this.pending || this.save.state === 'saving') await this.flush()
      if (this.save.state === 'error' || this.save.state === 'offline') return confirmDialog({ heading: 'Leave without saving the draft?', message: 'The last changes to the routing could not be saved yet.', confirmLabel: 'Leave', cancelLabel: 'Stay', destructive: true })
      return this.querySelector('app-step-inspector')?.confirmLeave() ?? true
    }
    import('../lib/app.js').then(({ router }) => router.guards.add(this.guard))
    this.load()
  }
  disconnectedCallback() {
    super.disconnectedCallback()
    this.media.removeEventListener('change', this.onMedia)
    removeEventListener('online', this.onOnline); removeEventListener('offline', this.onOffline)
    import('../lib/app.js').then(({ router }) => router.guards.delete(this.guard))
    this.controller?.abort()
    clearTimeout(this.saveTimer)
  }

  async load() {
    this.controller?.abort()
    this.controller = new AbortController()
    this.error = null
    const id = this.params.id
    try {
      if (location.pathname.endsWith('/edit') && !isDesigner()) { this.error = { status: 403, message: 'Only process designers can edit a routing. You can read the published routing instead.' }; return }
      const [data, kinds, teamList, handbook] = await Promise.all([
        api(`/api/permit-types/${id}/routing`, { signal: this.controller.signal }),
        isDesigner() ? stepKinds() : [],
        teams(),
        api(`/api/permit-types/${id}/handbook`, { signal: this.controller.signal }).catch(() => null)
      ])
      this.data = data; this.kinds = kinds; this.teamList = teamList
      this.sections = headings((isDesigner() ? handbook?.draft : handbook?.published) ?? '').map(h => h.text)
      if (isDesigner()) {
        this.graph = structuredClone(data.draft.draft ?? { nodes: [], edges: [] })
        this.revision = data.draft.revision
        this.save = { state: 'saved', at: data.draft.updated_at }
        this.validation = null
      } else this.graph = null
    } catch (error) { if (!isAbort(error)) this.error = error }
  }

  // ---- draft editing --------------------------------------------------------------------------
  commit(graph, { immediate = false } = {}) {
    this.graph = graph
    this.pending = true
    if (this.validation) this.validation = null
    this.save = { ...this.save, state: navigator.onLine ? 'pending' : 'offline' }
    clearTimeout(this.saveTimer)
    this.saveTimer = setTimeout(() => this.flush(), immediate ? 0 : SAVE_DELAY)
  }

  async flush() {
    clearTimeout(this.saveTimer)
    if (this.inflight) { await this.inflight; if (!this.pending) return }
    if (!this.pending) return
    this.pending = false
    const graph = this.graph
    this.save = { ...this.save, state: 'saving' }
    this.inflight = api(`/api/permit-types/${this.params.id}/routing/draft`, { method: 'PUT', body: { graph, revision: this.revision + 1 } })
      .then(saved => {
        this.revision = saved.revision
        this.data = { ...this.data, draft: { ...this.data.draft, revision: saved.revision, published_revision: saved.published_revision, updated_at: saved.updated_at } }
        if (!this.pending) this.save = { state: 'saved', at: saved.updated_at }
      })
      .catch(error => {
        this.pending = true
        this.save = { ...this.save, state: navigator.onLine ? 'error' : 'offline', message: error.message }
      })
      .finally(() => { this.inflight = null })
    await this.inflight
    if (this.pending && this.save.state !== 'error' && this.save.state !== 'offline') return this.flush()
  }

  retrySave() { this.pending = true; this.flush() }

  node(id) { return this.graph.nodes.find(n => n.id === id) }

  onNodeAdd(e) {
    const { position, source, sourceSide, targetSide } = e.detail
    const id = newId()
    const first = this.graph.nodes.length === 0
    const node = { id, label: first ? 'Intake' : 'New step', kind: first ? 'intake' : 'review', teamId: null, slaDays: null, handbookSection: null, settings: {}, position }
    const edges = source ? [...this.graph.edges, { source, target: id, label: '', ...(sourceSide ? { sourceSide } : {}), ...(targetSide ? { targetSide } : {}) }] : this.graph.edges
    this.commit({ nodes: [...this.graph.nodes, node], edges })
    this.selected = id
    this.updateComplete.then(() => this.flow?.editLabel(id))
  }

  addIntake() {
    const id = 'intake'
    this.commit({ nodes: [{ id, label: 'Intake', kind: 'intake', teamId: null, slaDays: null, handbookSection: 'Intake', settings: { intakeChannel: 'paper and online', completenessCheck: true }, position: { x: 40, y: 120 } }], edges: [] }, { immediate: true })
    this.selected = id
    toast({ variant: 'success', message: 'Intake step added. Add the next step with N or the add button.' })
  }

  onNodeEdit(e) {
    const label = e.detail.label.trim()
    if (!label) return toast({ variant: 'warning', message: 'A step needs a name.' })
    this.commit({ ...this.graph, nodes: this.graph.nodes.map(n => n.id === e.detail.id ? { ...n, label: label.slice(0, 200) } : n) })
    this.querySelector('app-step-inspector')?.externalRename(e.detail.id, label)
  }

  async onNodeDelete(e) {
    const node = this.node(e.detail.id)
    if (!node) return
    const linked = this.graph.edges.filter(x => x.source === node.id || x.target === node.id).length
    const ok = await confirmDialog({ heading: `Delete the step “${node.label}”?`, message: linked ? `Its ${linked} transition${linked > 1 ? 's' : ''} will be deleted with it. Published versions are not affected.` : 'Published versions are not affected.', confirmLabel: 'Delete step', destructive: true })
    if (!ok) return
    this.commit({ nodes: this.graph.nodes.filter(n => n.id !== node.id), edges: this.graph.edges.filter(x => x.source !== node.id && x.target !== node.id) })
    if (this.selected === node.id) this.selected = null
    toast({ message: `Step “${node.label}” deleted.` })
  }

  onEdgeAdd(e) {
    const { source, target, sourceSide, targetSide } = e.detail
    if (this.graph.edges.some(x => x.source === source && x.target === target)) return
    this.commit({ ...this.graph, edges: [...this.graph.edges, { source, target, label: '', ...(sourceSide ? { sourceSide } : {}), ...(targetSide ? { targetSide } : {}) }] })
    this.updateComplete.then(() => this.flow?.editEdgeLabel(source, target))
  }
  onEdgeEdit(e) {
    const { source, target, label } = e.detail
    this.commit({ ...this.graph, edges: this.graph.edges.map(x => x.source === source && x.target === target ? { ...x, label: label.trim().slice(0, 120) } : x) })
  }
  onEdgeDelete(e) {
    const { source, target } = e.detail
    const edge = this.graph.edges.find(x => x.source === source && x.target === target)
    this.commit({ ...this.graph, edges: this.graph.edges.filter(x => x !== edge) })
    toast({ message: `Transition “${edge?.label || 'unlabelled'}” from ${this.node(source)?.label} to ${this.node(target)?.label} deleted.` })
  }
  onLayout(e) {
    const positions = e.detail.positions
    if (!positions) return
    let changed = false
    const nodes = this.graph.nodes.map(n => {
      const p = positions[n.id]
      if (!p || (n.position && n.position.x === Math.round(p.x) && n.position.y === Math.round(p.y))) return n
      changed = true
      return { ...n, position: { x: Math.round(p.x), y: Math.round(p.y) } }
    })
    if (changed) this.commit({ ...this.graph, nodes })
  }

  async onSelection(e) {
    const next = e.detail.selected
    const previous = this.selected
    if (next === previous) return
    const inspector = this.querySelector('app-step-inspector')
    if (inspector && !(await inspector.confirmLeave())) {
      this.flow.selected = previous
      return
    }
    this.selected = next
  }

  onStepSave(e) {
    const step = e.detail.step
    this.commit({ ...this.graph, nodes: this.graph.nodes.map(n => n.id === step.id ? { ...n, ...step } : n) }, { immediate: true })
    toast({ variant: 'success', message: `Step “${step.label}” saved.` })
  }

  // ---- validate and publish -------------------------------------------------------------------
  async validate() {
    await this.flush()
    if (this.save.state !== 'saved') return toast({ variant: 'error', message: 'The draft is not saved yet, so it cannot be validated. Retry saving first.' })
    try {
      this.validation = await api(`/api/permit-types/${this.params.id}/routing/validate`, { method: 'POST', body: {} })
      this.showProblems = true
      if (this.validation.ok) toast({ variant: 'success', message: 'The routing is valid and can be published.' })
    } catch (error) { toast({ variant: 'error', message: error.message }) }
  }

  async publish() {
    if (this.publishing) return
    this.publishing = true
    try {
      await this.flush()
      if (this.save.state !== 'saved') throw new Error('The draft is not saved yet. Retry saving, then publish.')
      const result = await api(`/api/permit-types/${this.params.id}/routing/publish`, { method: 'POST', body: { revision: this.revision } })
      this.validation = null
      await this.load()
      toast({ variant: 'success', heading: `Version ${result.version} published`, message: `Reviewers now route “${this.data.permitType.name}” applications with version ${result.version}.` })
    } catch (error) {
      if (error.code === 'invalid_routing') { this.validation = error.details.validation; this.showProblems = true; toast({ variant: 'error', message: 'Publishing is blocked until the routing problems are fixed.' }) }
      else toast({ variant: 'error', message: error.message })
    } finally { this.publishing = false }
  }

  // ---- rendering ------------------------------------------------------------------------------
  get flow() { return this.querySelector('c2-flow') }

  flowNodes() {
    const counts = this.data.counts ?? {}
    const graph = this.graph ?? this.data.published?.graph ?? { nodes: [], edges: [] }
    const unreachable = new Set(this.validation?.unreachable ?? [])
    const deadEnds = new Set(this.validation?.deadEnds ?? [])
    const teamName = id => this.teamList.find(t => t.id === id)?.name
    return graph.nodes.map(n => {
      const c = counts[n.id] ?? { waiting: 0, overdue: 0 }
      const problem = unreachable.has(n.id) ? 'Unreachable from intake' : deadEnds.has(n.id) ? 'No path to a decision' : null
      const details = [['Kind', kindLabels[n.kind] ?? n.kind], ['Team', teamName(n.teamId) ?? 'No team'], ['Service-level target', n.slaDays === null || n.slaDays === undefined ? 'Not set' : `${n.slaDays} days`]]
      if (!this.editable) details.push(['Waiting', String(c.waiting)], ['Overdue', String(c.overdue)])
      if (problem) details.push(['Problem', problem])
      return {
        id: n.id, label: n.label, position: n.position ?? undefined,
        shape: n.kind === 'decision' ? 'pill' : 'rect',
        status: problem ? 'error' : this.editable ? (n.kind === 'intake' ? 'current' : 'pending') : c.overdue ? 'warning' : c.waiting ? 'current' : 'pending',
        description: problem ? `⚠ ${problem}` : kindLabels[n.kind] ?? n.kind,
        meta: this.editable ? (n.slaDays === null || n.slaDays === undefined ? '' : `${n.slaDays} d`) : `${c.waiting} waiting · ${c.overdue} overdue`,
        details
      }
    })
  }

  saveStatus() {
    const s = this.save
    if (s.state === 'saving' || s.state === 'pending') return html`<span class="status-line" role="status"><c2-spinner label="Saving"></c2-spinner>Saving draft…</span>`
    if (s.state === 'error') return html`<span class="status-line" role="status">Draft not saved</span>`
    if (s.state === 'offline') return html`<span class="status-line" role="status">Offline – draft not saved</span>`
    return html`<span class="status-line" role="status">Draft saved ${s.at ? html`<c2-relative-time date=${s.at} locale=${locale()}></c2-relative-time>` : nothing}</span>`
  }

  renderNotices() {
    const notices = []
    if (this.save.state === 'error' || this.save.state === 'offline') notices.push(html`<c2-banner variant="error" heading="The draft is not saved"
      message=${this.save.state === 'offline' ? 'You are offline. Your edits stay on screen and are saved when the connection returns.' : `Your edits stay on screen. ${this.save.message ?? ''}`}>
      <c2-button slot="actions" @click=${() => this.retrySave()}>Retry saving</c2-button></c2-banner>`)
    const v = this.validation
    if (v && this.showProblems) {
      notices.push(v.ok
        ? html`<c2-banner variant="success" heading="The routing is valid" message="Every step is reachable from intake and leads to a decision." dismissible @banner-close=${() => { this.showProblems = false }}></c2-banner>`
        : html`<c2-banner variant="error" heading=${`Publishing is blocked: ${v.problems.length} problem${v.problems.length > 1 ? 's' : ''}`} dismissible @banner-close=${() => { this.showProblems = false }}>
          <ul class="problems">${v.problems.map(p => html`<li class="anywhere">${p.step ? html`<c2-link-button @click=${() => { this.selected = p.step; this.flow.selected = p.step }}>${p.message}</c2-link-button>` : p.message}</li>`)}</ul>
        </c2-banner>`)
    }
    const d = this.data.draft
    if (this.editable && d && this.graph.nodes.length && d.revision !== d.published_revision) notices.push(html`<c2-banner variant="info" heading="Unpublished changes" message=${this.data.published ? `This draft differs from published version ${this.data.published.version}. Reviewers keep using that version until you publish.` : 'This routing has never been published: applications cannot enter it yet.'}></c2-banner>`)
    return notices
  }

  renderFlow() {
    const editable = this.editable
    return html`<c2-flow class="flow-canvas" aria-label=${`Routing of ${this.data.permitType.name}`} .nodes=${this.flowNodes()} .edges=${(this.graph ?? this.data.published.graph).edges}
      ?editable=${editable} ?locked=${!editable} no-double-click-add .selected=${this.selected} actions-placement=${this.phone ? 'bottom' : 'top'}
      @selection-change=${e => this.onSelection(e)} @node-add=${e => this.onNodeAdd(e)} @node-edit=${e => this.onNodeEdit(e)} @node-delete=${e => this.onNodeDelete(e)}
      @edge-add=${e => this.onEdgeAdd(e)} @edge-edit=${e => this.onEdgeEdit(e)} @edge-delete=${e => this.onEdgeDelete(e)} @layout-change=${e => this.onLayout(e)}>
      <div slot="actions" class="flow-actions">
        <c2-icon-button tooltip="Zoom in" aria-label="Zoom in" @click=${() => this.flow.zoomIn()}><c2-feather-zoom-in></c2-feather-zoom-in></c2-icon-button>
        <c2-icon-button tooltip="Zoom out" aria-label="Zoom out" @click=${() => this.flow.zoomOut()}><c2-feather-zoom-out></c2-feather-zoom-out></c2-icon-button>
        <c2-icon-button tooltip="Fit the whole routing in view" aria-label="Fit view" @click=${() => this.flow.fitView()}><c2-feather-maximize></c2-feather-maximize></c2-icon-button>
        ${editable ? html`
          <c2-icon-button class="add-step" tooltip="Add a step (N), or drag onto the canvas" aria-label="Add step" @pointerdown=${e => this.flow.dragNewNode(e)} @click=${() => this.flow.addNode()}><c2-feather-plus-square></c2-feather-plus-square></c2-icon-button>
          <c2-icon-button tooltip="Validate: find unreachable steps and steps with no path to a decision" aria-label="Validate routing" @click=${() => this.validate()}><c2-feather-check-circle></c2-feather-check-circle></c2-icon-button>` : nothing}
      </div>
    </c2-flow>`
  }

  renderWorkspace() {
    const graph = this.graph
    if (this.editable && !graph.nodes.length) return html`<c2-status-panel status="empty" heading="This routing has no steps yet"
      description="Every routing starts with an intake step where new applications arrive. Add it, then add and connect the review steps.">
      <c2-button slot="actions" @click=${() => this.addIntake()}><c2-feather-plus-square slot="prefix-icon"></c2-feather-plus-square>Add the intake step</c2-button></c2-status-panel>`
    if (!this.editable && !this.data.published) return html`<c2-status-panel status="empty" heading="No published routing yet" description="A process designer has not published the routing of this permit type, so applications cannot be routed yet.">
      <c2-button slot="actions" class="secondary" @click=${() => navigate(`/permit-types`)}>Back to permit types</c2-button></c2-status-panel>`
    if (!this.editable) return html`<div class="workspace readonly">${this.renderFlow()}</div>`
    const node = this.selected ? this.node(this.selected) : null
    return html`<c2-split-panel class="workspace" position=${this.phone ? 55 : 66} min="30" max="85" label="Resize the canvas and the inspector" orientation=${this.phone ? 'vertical' : 'horizontal'}>
      <div slot="start" class="pane">${this.renderFlow()}</div>
      <div slot="end" class="pane inspector">
        ${node ? html`<app-step-inspector .step=${node} .kinds=${this.kinds} .teams=${this.teamList} .sections=${this.sections} @step-save=${e => this.onStepSave(e)}
            @step-delete=${() => this.onNodeDelete({ detail: { id: node.id } })}></app-step-inspector>`
          : html`<c2-status-panel status="info" heading="Select a step" description="Select a step on the canvas to edit its name, team, service-level target, handbook section and settings."></c2-status-panel>`}
      </div>
    </c2-split-panel>`
  }

  render() {
    if (this.error) {
      const forbidden = this.error.status === 403
      return html`<c2-status-panel status=${forbidden ? 'warning' : 'error'} heading=${forbidden ? 'You cannot edit this routing' : this.error.status === 404 ? 'Permit type not found' : 'The routing could not be loaded'} description=${this.error.message}>
        ${forbidden ? html`<c2-button slot="actions" @click=${() => navigate(`/permit-types/${this.params.id}/routing`)}>Open the published routing</c2-button>` : nothing}
        ${!forbidden && this.error.status !== 404 ? html`<c2-button slot="actions" @click=${() => this.load()}>Retry</c2-button>` : nothing}
        <c2-button slot="actions" class="secondary" @click=${() => navigate(`/permit-types`)}>Back to permit types</c2-button></c2-status-panel>`
    }
    const d = this.data
    const name = d?.permitType.name ?? 'Routing'
    const link = d?.published ? `${location.origin}/permit-types/${this.params.id}/routing?version=${d.published.version}` : ''
    return html`<div class="page">
      <c2-page-header>
        <c2-breadcrumb slot="breadcrumb" aria-label="Location">
          <c2-link-button href="/permit-types">Routing</c2-link-button>
          <span class="crumb-current" title=${name}>${name}</span>
        </c2-breadcrumb>
        <h1 class="title-clamp" title=${name}>${d ? name : html`<c2-skeleton variant="text" style="width: 18ch"></c2-skeleton>`}</h1>
        ${d ? html`<span slot="title-suffix" class="row">
          ${d.published ? html`<c2-badge tone="success">Published v${d.published.version}</c2-badge>` : html`<c2-badge tone="neutral">Not published</c2-badge>`}
          ${this.editable && d.draft && d.draft.revision !== d.draft.published_revision && this.graph.nodes.length ? html`<c2-badge tone="warning">Draft changes</c2-badge>` : nothing}
        </span>` : nothing}
        <span slot="description">${!d ? 'Loading the routing…' : this.editable ? this.saveStatus() : 'Read-only: the published routing with the applications waiting and overdue at each step.'}</span>
        ${link ? html`<c2-copy-button slot="actions" value=${link} label="Copy link to the published version" copied-label="Link copied">Copy version link</c2-copy-button>` : nothing}
        ${this.editable ? html`
          <c2-button slot="actions" class="secondary" overflow-priority="1" @click=${() => navigate(`/permit-types/${this.params.id}/settings`)}>Required documents</c2-button>
          <c2-button slot="actions" primary ?running=${this.publishing} ?disabled=${this.publishing || !this.graph.nodes.length} @click=${() => this.publish()}><c2-feather-upload-cloud slot="prefix-icon"></c2-feather-upload-cloud>Publish</c2-button>` : nothing}
      </c2-page-header>
      ${d ? this.renderNotices() : nothing}
      ${d ? this.renderWorkspace() : html`<div class="workspace" aria-busy="true"><c2-skeleton variant="rect" class="fill" label="Loading the routing diagram"></c2-skeleton></div>`}
    </div>`
  }
}
customElements.define('app-routing', Routing)
