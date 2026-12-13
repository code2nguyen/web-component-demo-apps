// Step inspector beside the routing diagram: name, kind, team, service-level target, handbook
// section and the step-kind settings form generated from the kind's JSON Schema.
import '@c2n/components/form'
import '@c2n/components/form-field'
import '@c2n/components/text-field'
import '@c2n/components/select'
import '@c2n/components/list-item'
import '@c2n/components/autocomplete'
import '@c2n/components/number-input'
import '@c2n/components/toggletip'
import '@c2n/components/json-form'
import '@c2n/components/json-form/json-field'
import '@c2n/components/save-bar'
import '@c2n/components/scroll-area'
import '@c2n/components/separator'
import { html, nothing } from 'lit-html'
import { api } from '../lib/api.js'
import { headings } from '../lib/markdown.js'

const KINDS = [['intake', 'Intake'], ['review', 'Review'], ['inspection', 'Inspection'], ['public_notice', 'Public notice'], ['decision', 'Decision']]

// The key settings of each kind, placed in the inspector's own two-column layout; every other schema
// property (including ones added to the schema later) renders below them through c2-json-field scope="*".
const KEY_FIELDS = {
  intake: ['checklistComplete', 'acceptOnline'],
  review: ['reviewFocus', 'secondOpinion'],
  inspection: ['inspectionType', 'requiredCertification'],
  public_notice: ['noticeDays', 'publicationChannel'],
  decision: ['outcome', 'letterTemplate']
}

export function createInspector({ getNode, getKinds, getTypeId, onApply, onChange }) {
  let selected = null
  let draft = null
  let base = null // the node as it was when the user started editing; canvas edits made since then flow into untouched fields
  let teamName = ''
  let sections = null
  let errors = {}
  let settingsValid = true

  const node = () => (selected ? getNode(selected) : null)
  const fromNode = n => n ? { label: n.label, kind: n.kind, teamId: n.teamId ?? null, slaDays: n.slaDays ?? null, handbookSection: n.handbookSection ?? null, settings: structuredClone(n.settings ?? {}) } : null
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
  // Keeps the draft in step with changes made on the canvas (rename, kind…) for every field the user has not edited.
  function sync() {
    const current = fromNode(node())
    if (!current || !draft || !base || same(current, base)) return
    for (const k of Object.keys(current)) if (same(draft[k], base[k])) draft[k] = structuredClone(current[k])
    base = current
  }
  const dirty = () => { sync(); return !!(draft && node() && !same(draft, fromNode(node()))) }

  async function loadTeamName(id) {
    teamName = ''
    if (!id) return
    try { const [t] = await api(`/api/teams?ids=${id}`); if (draft?.teamId === id) { teamName = t?.name ?? ''; onChange() } } catch {}
  }
  async function loadSections() {
    if (sections) return
    try {
      const hb = await api(`/api/permit-types/${getTypeId()}/handbook`)
      sections = headings(hb.draft ?? hb.published ?? '').filter(h => h.level <= 3)
      onChange()
    } catch { sections = [] }
  }

  function select(id) {
    selected = id
    draft = fromNode(node())
    base = fromNode(node())
    errors = {}
    settingsValid = true
    loadTeamName(draft?.teamId)
    loadSections()
    onChange()
  }

  function set(patch) { draft = { ...draft, ...patch }; onChange() }

  function validate(root) {
    errors = {}
    if (!draft.label?.trim()) errors.label = 'Give the step a name.'
    if (draft.slaDays !== null && draft.slaDays !== undefined && (!Number.isInteger(draft.slaDays) || draft.slaDays < 0 || draft.slaDays > 365)) errors.slaDays = 'Enter a whole number of days from 0 to 365.'
    const jf = root?.querySelector('c2-json-form')
    settingsValid = jf ? jf.reportValidity() : true
    onChange()
    return !Object.keys(errors).length && settingsValid
  }

  function save(e) {
    const root = e.target.closest('.inspector')
    if (!validate(root)) {
      root.querySelector('c2-form-field:state(user-invalid), [data-invalid]')?.scrollIntoView?.({ block: 'center' })
      return
    }
    onApply(selected, { ...draft, label: draft.label.trim() })
    draft = fromNode({ ...node(), ...draft, label: draft.label.trim() })
    base = structuredClone(draft)
    onChange()
  }
  function discard() { draft = fromNode(node()); base = fromNode(node()); errors = {}; onChange() }

  function render() {
    sync()
    const n = node()
    if (!n || !draft) {
      return html`<div class="inspector empty-inspector"><c2-status-panel heading="Select a step" heading-level="2" description="Select a step on the diagram to edit its name, team, service-level target, handbook section and settings. With the keyboard: Tab to the diagram, arrow keys to move between steps and Enter to select."></c2-status-panel></div>`
    }
    const kind = getKinds().find(k => k.kind === draft.kind)
    const props = Object.keys(kind?.schema?.properties ?? {})
    const placed = (KEY_FIELDS[draft.kind] ?? []).filter(p => props.includes(p))
    if (!placed.length) placed.push(...props.slice(0, 2))
    const slaError = errors.slaDays
    return html`<div class="inspector" data-testid="inspector">
      <c2-scroll-area class="inspector-scroll" label="Step settings">
        <h2 class="inspector-title" title=${n.label}>Step: ${n.label}</h2>
        <c2-form class="inspector-form" @dirty-change=${() => {}}>
          <form novalidate @submit=${e => e.preventDefault()}>
            <c2-form-field label="Step name" error-text=${errors.label ?? ''} counter>
              <c2-text-field name="label" required maxlength="200" .value=${draft.label} @input=${e => set({ label: e.target.value })} data-testid="step-name"></c2-text-field>
            </c2-form-field>
            <c2-form-field label="Step kind" hint="Each kind has its own settings.">
              <c2-select name="kind" .value=${[draft.kind]} @change=${e => set({ kind: e.target.selectedValue || e.target.value?.[0], settings: {} })} data-testid="step-kind">
                ${KINDS.map(([v, l]) => html`<c2-list-item value=${v}>${l}</c2-list-item>`)}
              </c2-select>
            </c2-form-field>
            <c2-form-field label="Responsible review team" hint=${draft.teamId ? `Current: ${teamName || '…'}` : 'No team yet. Type part of a team name.'}>
              <c2-autocomplete name="team" placeholder=${teamName || 'Search 620 review teams'} label-field="name" item-key="id" max-results="50" min-query-length="1"
                .dataSource=${(q, signal) => api(`/api/teams?q=${encodeURIComponent(q)}&limit=50`, { signal })}
                .renderItem=${({ item }) => html`<span class="option-text" title=${item.name}>${item.name}</span>`}
                @suggestion-select=${e => { const t = e.detail.item ?? e.detail.suggestion; teamName = t.name; set({ teamId: t.id }); e.target.value = '' }} data-testid="team-picker"></c2-autocomplete>
            </c2-form-field>
            <c2-form-field label="Service-level target (days)" error-text=${slaError ?? ''} hint="0 to 365 days. Leave empty for no target.">
              <c2-toggletip slot="label-action" label="How the service-level target counts days" data-testid="sla-help">
                The target counts calendar days from the moment an application enters this step, weekends and holidays included. An application still waiting after the target is overdue. 0 means it is due the day it arrives.
              </c2-toggletip>
              <c2-number-input name="slaDays" min="0" max="365" step="1" .value=${draft.slaDays === null || draft.slaDays === undefined ? '' : String(draft.slaDays)}
                @input=${e => { const v = e.target.value; set({ slaDays: v === '' ? null : Number(v) }); if (errors.slaDays) validate(e.target.closest('.inspector')) }} data-testid="sla-days"></c2-number-input>
            </c2-form-field>
            <c2-form-field label="Handbook section" hint="Reviewers read this section beside applications at this step.">
              <c2-select name="handbookSection" placeholder="No section" .value=${draft.handbookSection ? [draft.handbookSection] : []} @change=${e => set({ handbookSection: e.target.selectedValue || e.target.value?.[0] || null })} data-testid="handbook-section">
                <c2-list-item value="">No section</c2-list-item>
                ${(sections ?? []).map(h => html`<c2-list-item value=${h.id} title=${h.text}>${'· '.repeat(h.level - 1)}${h.text}</c2-list-item>`)}
                ${draft.handbookSection && sections && !sections.some(h => h.id === draft.handbookSection) ? html`<c2-list-item value=${draft.handbookSection}>${draft.handbookSection} (not in the handbook)</c2-list-item>` : nothing}
              </c2-select>
            </c2-form-field>
          </form>
        </c2-form>
        <c2-separator>${kind?.label ?? 'Step'} settings</c2-separator>
        <p class="muted">Generated from the settings schema of this step kind. Hover or focus a setting’s help to learn what it does.</p>
        ${kind ? html`<c2-json-form class="settings-form" .schema=${kind.schema} .value=${draft.settings}
            @input=${e => set({ settings: e.target.value ?? {} })} @change=${e => set({ settings: e.target.value ?? {} })} data-testid="settings-form">
          <div class="settings-grid">${placed.map(p => html`<c2-json-field scope=${`#/properties/${p}`}></c2-json-field>`)}</div>
          <div class="settings-rest"><c2-json-field scope="*"></c2-json-field></div>
        </c2-json-form>` : html`<c2-skeleton variant="text" lines="3"></c2-skeleton>`}
        ${!settingsValid ? html`<p class="error-text" role="alert">Fix the highlighted settings before saving.</p>` : nothing}
        <div class="inspector-spacer"></div>
        <c2-save-bar ?open=${dirty()} ?invalid=${!!Object.keys(errors).length} @save=${save} @discard=${discard} data-testid="inspector-save-bar"></c2-save-bar>
      </c2-scroll-area>
    </div>`
  }

  return { render, select, dirty, destroy() {} }
}
