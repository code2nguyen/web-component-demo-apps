// Insights: weekly received/decided as filled areas (c2-area-chart), period chosen with c2-date-selector
// in a c2-overlay, stats in c2-card + c2-stat + c2-delta, and the same numbers in an accessible c2-table.
import '@c2n/components/page-header'
import '@c2n/components/card'
import '@c2n/components/stat'
import '@c2n/components/format-number/delta'
import '@c2n/components/format-number'
import '@c2n/components/format-date'
import '@c2n/components/chart/area-chart'
import '@c2n/components/chart/chart-series'
import '@c2n/components/date-selector'
import '@c2n/components/overlay'
import '@c2n/components/button'
import '@c2n/components/select'
import '@c2n/components/list-item'
import '@c2n/components/details'
import '@c2n/components/table'
import '@c2n/components/table/table-column'
import '@c2n/components/toggletip'
import '@c2n/components/skeleton'
import '@c2n/components/status-panel'
import { html, render, nothing } from 'lit-html'
import { api, latest, isAbort } from '../lib/api.js'
import { navigate, query, setQuery } from '../lib/router.js'
import { getLocale, fmtDate } from '../lib/i18n.js'
import { errorPanel } from '../lib/ui.js'

const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const addDays = (s, n) => { const d = new Date(`${s}T00:00:00`); d.setDate(d.getDate() + n); return iso(d) }
const defaultRange = () => { const to = iso(new Date()); return { from: addDays(to, -83), to } }

export default function insightsView(root) {
  const s = { data: null, error: null, loading: true, types: [], pending: null, cursor: null }
  let destroyed = false
  const run = latest()
  document.title = 'Insights – Permit routing studio'

  const params = () => {
    const q = query()
    const d = defaultRange()
    return { from: q.from || d.from, to: q.to || d.to, type: q.type || '' }
  }

  async function load() {
    const p = params()
    s.loading = true
    s.error = null
    draw()
    try {
      s.cursor = null
      s.data = await run(signal => api(`/api/insights?from=${p.from}&to=${p.to}${p.type ? `&type=${p.type}` : ''}`, { signal }))
    } catch (error) { if (isAbort(error)) return; s.error = error }
    s.loading = false
    draw()
  }
  api('/api/permit-types').then(t => { s.types = t; draw() }).catch(() => {})

  function openWeek(week) {
    const p = params()
    navigate(`/queue?from=${week}&to=${addDays(week, 6)}${p.type ? `&type=${p.type}` : ''}`)
  }

  const onQuery = () => load()
  window.addEventListener('querychange', onQuery)

  function applyRange() {
    const sel = root.querySelector('c2-date-selector')
    const from = sel?.from
    const to = sel?.to
    if (from && to) setQuery({ from, to })
    root.querySelector('#period-overlay')?.hidePopover?.()
  }

  function stat(label, key, { better = 'lower', unit = '', help, digits = 0 } = {}) {
    const cur = s.data?.current?.[key]
    const prev = s.data?.previous?.[key]
    const has = cur !== null && cur !== undefined
    const change = has && prev !== null && prev !== undefined ? Number(cur) - Number(prev) : null
    return html`<div class="stat-card" data-testid=${`stat-${key}`}>
      ${s.loading && !s.data ? html`<c2-skeleton variant="text" lines="2" label=${`Loading ${label}`}></c2-skeleton>` : html`
      <c2-stat label=${label}>
        <span slot="value">${has ? html`<c2-format-number .value=${Number(cur)} maximum-fraction-digits=${digits} locale=${getLocale()}></c2-format-number>${unit}` : html`<span class="muted">No data</span>`}</span>
        <span slot="trend">${change === null ? html`<span class="muted">No comparison</span>` : html`<c2-delta .value=${change} better=${better} maximum-fraction-digits=${digits} locale=${getLocale()}><span slot="comparison">vs previous ${weeksLabel()}</span></c2-delta>`}</span>
        ${help ? html`<span slot="description">${help}</span>` : nothing}
      </c2-stat>`}
    </div>`
  }
  const weeksLabel = () => { const p = params(); const days = Math.round((Date.parse(p.to) - Date.parse(p.from)) / 86400000) + 1; return `${days} days` }

  function chart() {
    const weeks = s.data?.weeks ?? []
    const total = weeks.reduce((n, w) => n + w.received + w.decided, 0)
    if (s.data && !total && !s.loading) {
      return html`<c2-status-panel heading="No applications in this period" description="No application was received or decided between these dates. Choose a longer or earlier period." heading-level="2" data-testid="insights-empty">
        <c2-button slot="actions" @click=${() => setQuery({ from: null, to: null })}>Back to the last 12 weeks</c2-button>
      </c2-status-panel>`
    }
    const data = weeks.map(w => ({ Week: Date.parse(`${w.week}T00:00:00Z`), week: w.week, received: w.received, decided: w.decided }))
    const cur = s.cursor !== null && s.cursor < data.length ? data[s.cursor] : null
    // c2-area-chart has no keyboard model of its own (only a hidden table), so the wrapper is one tab stop:
    // arrows move a week cursor drawn as a chart annotation, Enter opens the queue for that week.
    const onKey = e => {
      if (!data.length) return
      const last = data.length - 1
      const at = s.cursor ?? -1
      const next = { ArrowRight: Math.min(last, at + 1), ArrowLeft: Math.max(0, at < 0 ? last : at - 1), Home: 0, End: last }[e.key]
      if (next !== undefined) { e.preventDefault(); s.cursor = next; draw() }
      else if ((e.key === 'Enter' || e.key === ' ') && cur) { e.preventDefault(); openWeek(cur.week) }
      else if (e.key === 'Escape' && s.cursor !== null) { s.cursor = null; draw() }
    }
    const readout = w => html`<strong>Week of ${fmtDate(`${w.week}T00:00:00`)}</strong>: <c2-format-number .value=${w.received} locale=${getLocale()}></c2-format-number> received, <c2-format-number .value=${w.decided} locale=${getLocale()}></c2-format-number> decided`
    return html`<div class="chart-kbd" tabindex="0" role="group" data-testid="chart-keyboard"
        aria-label="Weekly chart. Use the left and right arrow keys to move between weeks, Enter to open the queue for the week."
        @keydown=${onKey}>
      <c2-area-chart class="insights-chart" x-type="time" x-field="Week" fill-opacity="0.25" curve="linear" points="always" tooltip="axis" legend="top"
        aria-label="Applications received and decided per week" locale=${getLocale()} ?loading=${s.loading && !s.data}
        .annotations=${cur ? [{ x: cur.Week, label: `Week of ${fmtDate(`${cur.week}T00:00:00`)}`, tone: 'primary', id: cur.week }] : []}
        .data=${data} @point-click=${e => { const w = data[e.detail.index]; if (w) openWeek(w.week) }}
        @point-hover=${e => { const i = e.detail?.index; if (i !== undefined && i !== s.cursor) { s.cursor = i; draw() } }}
        @annotation-click=${e => openWeek(e.detail.annotation.id)} data-testid="insights-chart">
        <c2-chart-series field="received" label="Received"></c2-chart-series>
        <c2-chart-series field="decided" label="Decided"></c2-chart-series>
      </c2-area-chart>
    </div>
    <p class="week-readout" aria-live="polite" data-testid="week-readout">${cur ? readout(cur) : html`<span class="muted">Hover a week or focus the chart and use the arrow keys to read a week. Select a week to open the queue filtered to the applications received that week.</span>`}</p>`
  }

  function table() {
    const weeks = s.data?.weeks ?? []
    return html`<c2-details label="Weekly numbers as a table" data-testid="insights-table">
      <c2-table aria-label="Applications received and decided per week" row-key="week" style="--c2-table--max-height: 420px" .rows=${weeks}>
        <c2-table-column field="week" header="Week of" width="2fr" .renderCell=${({ row }) => html`<a href=${`/queue?from=${row.week}&to=${addDays(row.week, 6)}`} @click=${e => { e.preventDefault(); openWeek(row.week) }}>${fmtDate(`${row.week}T00:00:00`)}</a>`}></c2-table-column>
        <c2-table-column field="received" header="Received" width="1fr" align="end" format="number" locale=${getLocale()}></c2-table-column>
        <c2-table-column field="decided" header="Decided" width="1fr" align="end" format="number" locale=${getLocale()}></c2-table-column>
      </c2-table>
    </c2-details>`
  }

  function draw() {
    if (destroyed) return
    const p = params()
    const typeName = s.types.find(t => String(t.id) === String(p.type))?.name
    render(html`<c2-page-header>
        <h1>Insights</h1>
        <p slot="description" class="muted">Applications received and decided per week, with the change against the previous period of the same length.</p>
      </c2-page-header>
      <div class="toolbar">
        <c2-button id="period-trigger" class="secondary" commandfor="period-overlay" command="toggle-popover" aria-haspopup="dialog" data-testid="period-trigger" aria-label=${`Period: ${fmtDate(`${p.from}T00:00:00`)} to ${fmtDate(`${p.to}T00:00:00`)}. Change the period`}>
          ${fmtDate(`${p.from}T00:00:00`)} – ${fmtDate(`${p.to}T00:00:00`)}
        </c2-button>
        <c2-overlay id="period-overlay" anchor="period-trigger" placement="bottom-start">
          <div class="period-panel">
            <c2-date-selector from=${p.from} to=${p.to} max=${iso(new Date())} locale=${getLocale()} months=${matchMedia('(max-width: 720px)').matches ? 1 : 2} aria-label="Period of the insights" data-testid="date-selector"></c2-date-selector>
            <div class="row end">
              <c2-button class="secondary" @click=${() => { setQuery({ from: null, to: null }); root.querySelector('#period-overlay')?.hidePopover?.() }}>Last 12 weeks</c2-button>
              <c2-button primary @click=${applyRange} data-testid="apply-period">Apply</c2-button>
            </div>
          </div>
        </c2-overlay>
        <c2-select class="filter" aria-label="Permit type" placeholder="All permit types" searchable .value=${p.type ? [String(p.type)] : []}
          @change=${e => setQuery({ type: e.target.selectedValue || null })} data-testid="insights-type" title=${typeName ?? ''}>
          <c2-list-item value="">All permit types</c2-list-item>
          ${s.types.map(t => html`<c2-list-item value=${String(t.id)} title=${t.name}>${t.name}</c2-list-item>`)}
        </c2-select>
      </div>
      ${s.error ? errorPanel(s.error, load, { href: '/queue', label: 'Back to the queue' }) : html`
      <div class="stats-grid" aria-busy=${s.loading ? 'true' : 'false'}>
        ${stat('Open applications', 'open', { help: 'Received and not decided at the end of the period.' })}
        ${stat('Overdue', 'overdue', { help: 'Open applications past the due date of their current step.' })}
        <div class="stat-help-wrap">
          ${stat('Median days to decision', 'median_days', { digits: 1, help: html`Of applications decided in the period. <c2-toggletip label="How median days to decision is computed" data-testid="median-help">For every application decided in the period, the days from reception to decision (calendar days, with fractions). Half of them took less, half took more.</c2-toggletip>` })}
        </div>
        ${stat('Received', 'received', { better: 'higher', help: 'Applications received in the period.' })}
      </div>
      <c2-card class="chart-card">
        <h2 slot="header">Received and decided per week</h2>
        ${chart()}
      </c2-card>
      ${table()}`}`, root)
  }

  load()
  return () => { destroyed = true; window.removeEventListener('querychange', onQuery); render(nothing, root) }
}
