// Insights: weekly applications received and decided as filled areas (c2-area-chart) over a period chosen with
// c2-time-range-picker, open/overdue/median stats (c2-stat + c2-delta) against the previous period, and an
// accessible c2-table of the same numbers. Selecting a week opens the queue filtered to that week.
import '@c2n/components/page-header'
import '@c2n/components/time-range-picker'
import '@c2n/components/select'
import '@c2n/components/list-item'
import '@c2n/components/chart/area-chart'
import '@c2n/components/chart/chart-series'
import '@c2n/components/stat'
import '@c2n/components/format-number/delta'
import '@c2n/components/toggletip'
import '@c2n/components/card'
import '@c2n/components/table'
import '@c2n/components/link-button'
import '@c2n/components/status-panel'
import '@c2n/components/skeleton'
import '@c2n/components/button'
import { html, nothing } from 'lit'
import { AppElement, locale, navigate, setQuery, query, fmtDate, fmtNumber } from '../lib/app.js'
import { api, isAbort } from '../lib/api.js'
import { permitTypes } from '../lib/ref.js'

const TZ = 'Europe/Paris'
const isoDay = date => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(date)
const addDays = (iso, n) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) }
const presets = [
  { from: 'now-12w', to: 'now', label: 'Last 12 weeks' },
  { from: 'now-26w', to: 'now', label: 'Last 26 weeks' },
  { from: 'now-52w', to: 'now', label: 'Last 52 weeks' },
  { from: 'now/y', to: 'now', label: 'This year' },
  { from: 'now-1y/y', to: 'now-1y/y', label: 'Last year' }
]

class Insights extends AppElement {
  static properties = { data: { state: true }, error: { state: true }, loading: { state: true }, types: { state: true } }
  constructor() { super(); this.data = null; this.error = null; this.loading = true; this.types = [] }

  get range() {
    const p = query()
    return { from: p.from ?? 'now-12w', to: p.to ?? 'now', type: p.type ? Number(p.type) : null }
  }
  connectedCallback() {
    super.connectedCallback()
    permitTypes().then(t => { this.types = t }).catch(() => {})
    this.load()
  }
  disconnectedCallback() { super.disconnectedCallback(); this.controller?.abort() }
  onQueryChange() { this.load() }

  resolveDays() {
    const picker = this.querySelector('c2-time-range-picker')
    const resolved = picker?.resolve?.()
    if (resolved) return { from: isoDay(resolved.from), to: isoDay(new Date(resolved.to.getTime() - 1)) }
    const { from, to } = this.range
    if (/^\d{4}-\d{2}-\d{2}/.test(from) && /^\d{4}-\d{2}-\d{2}/.test(to)) return { from: from.slice(0, 10), to: to.slice(0, 10) }
    const today = isoDay(new Date())
    return { from: addDays(today, -83), to: today }
  }

  async load() {
    await this.updateComplete
    await customElements.whenDefined('c2-time-range-picker')
    this.controller?.abort()
    this.controller = new AbortController()
    const { from, to } = this.resolveDays()
    const type = this.range.type
    this.loading = true; this.error = null
    try {
      const params = new URLSearchParams({ from, to })
      if (type) params.set('type', type)
      this.data = await api(`/api/insights?${params}`, { signal: this.controller.signal })
    } catch (error) { if (!isAbort(error)) this.error = error } finally { this.loading = false }
  }

  onRange(e) { setQuery({ from: e.detail.from, to: e.detail.to }); this.load() }
  onType(e) { const v = [].concat(e.target.value)[0]; setQuery({ type: v || null }); this.load() }

  openWeek(week) {
    const from = week.week < this.data.from ? this.data.from : week.week
    const end = addDays(week.week, 6)
    const to = end > this.data.to ? this.data.to : end
    const params = new URLSearchParams({ receivedFrom: from, receivedTo: to })
    if (this.range.type) params.set('type', this.range.type)
    navigate(`/queue?${params}`)
  }

  stat(label, key, { better = 'lower', unit = '', help = null, format = v => fmtNumber(v) } = {}) {
    const cur = this.data?.current?.[key]
    const prev = this.data?.previous?.[key]
    const delta = cur === null || cur === undefined || prev === null || prev === undefined ? null : Math.round((cur - prev) * 10) / 10
    return html`<div class="stat-card">
      <c2-stat label=${label}>
        <span slot="value">${!this.data ? html`<c2-skeleton variant="text" style="width: 6ch"></c2-skeleton>` : cur === null || cur === undefined ? 'No data' : `${format(cur)}${unit}`}</span>
        ${delta !== null ? html`<span slot="trend" class="row"><c2-delta value=${delta} better=${better} locale=${locale()}></c2-delta><span class="sr-only">compared with the previous period</span></span>` : nothing}
        <span slot="description" class="row">${this.data ? html`Previous period: ${prev === null || prev === undefined ? 'no data' : `${format(prev)}${unit}`}` : html`&nbsp;`}
          ${help ? html`<c2-toggletip label=${`How ${label.toLowerCase()} is computed`}>${help}</c2-toggletip>` : nothing}</span>
      </c2-stat>
    </div>`
  }

  render() {
    const r = this.range
    const d = this.data
    const rows = d?.weeks.map(w => ({ ...w, x: Date.parse(`${w.week}T00:00:00Z`), label: fmtDate(`${w.week}T12:00:00Z`, { dateStyle: 'medium' }) })) ?? []
    const empty = d && rows.every(w => !w.received && !w.decided)
    return html`<div class="page">
      <c2-page-header>
        <h1>Insights</h1>
        <span slot="description">${d ? html`${fmtDate(`${d.from}T12:00:00Z`)} – ${fmtDate(`${d.to}T12:00:00Z`)}, compared with ${fmtDate(`${d.previousFrom}T12:00:00Z`)} – ${fmtDate(`${d.previousTo}T12:00:00Z`)}` : 'Loading…'}</span>
      </c2-page-header>
      <div class="toolbar">
        <c2-time-range-picker aria-label="Period" from=${r.from} to=${r.to} time-zone=${TZ} week-start="monday" .presets=${presets} nav @change=${e => this.onRange(e)}></c2-time-range-picker>
        <c2-select class="fixed" aria-label="Permit type" placeholder="All permit types" searchable search-placeholder="Find a permit type" .value=${r.type ? [String(r.type)] : ['']} @change=${e => this.onType(e)}>
          <c2-list-item value="">All permit types</c2-list-item>
          ${this.types.map(t => html`<c2-list-item value=${String(t.id)} label=${t.name}>${t.name}</c2-list-item>`)}
        </c2-select>
      </div>
      ${this.error ? html`<c2-status-panel status="error" heading="Insights could not be loaded" description=${this.error.message}><c2-button slot="actions" @click=${() => this.load()}>Retry</c2-button></c2-status-panel>` : html`
      <div class="stats" aria-busy=${this.loading ? 'true' : 'false'}>
        ${this.stat('Open applications', 'open', { help: 'Applications received and not yet decided at the end of the period.' })}
        ${this.stat('Overdue', 'overdue', { help: 'Open applications past the service-level target of their step at the end of the period.' })}
        ${this.stat('Median days to decision', 'median_days', { unit: ' d', format: v => fmtNumber(v, { maximumFractionDigits: 1 }), help: 'Of the applications decided during the period, half took fewer calendar days from receipt to decision and half took more. Applications not yet decided are not counted.' })}
      </div>
      <c2-card class="chart-card">
        <h2 slot="header">Applications per week</h2>
        ${empty ? html`<c2-status-panel status="empty" heading="No applications in this period" description="No application was received or decided in these weeks. Choose a longer period or another permit type."></c2-status-panel>` : html`
        <c2-area-chart class="chart" aria-label="Applications received and decided per week" .data=${rows} x-field="x" x-type="time" label-field="label" curve="linear" fill-opacity="0.25"
          tooltip="axis" legend="bottom" locale=${locale()} ?loading=${!d} y-min="0" @point-click=${e => { const i = e.detail?.index ?? e.detail?.dataIndex; if (rows[i]) this.openWeek(rows[i]) }}>
          <c2-chart-series field="received" label="Received" .format=${v => fmtNumber(v)}></c2-chart-series>
          <c2-chart-series field="decided" label="Decided" .format=${v => fmtNumber(v)}></c2-chart-series>
        </c2-area-chart>
        <p class="muted">Select a week on the chart or in the table to open the queue filtered to the applications received that week. Weeks start on Monday.</p>`}
      </c2-card>
      <c2-card>
        <h2 slot="header">Weekly numbers</h2>
        <c2-table class="weeks-table" aria-label="Applications per week" row-key="week" .rows=${rows} ?loading=${!d} virtual="never" @row-activate=${e => this.openWeek(e.detail.row)}>
          <c2-table-column field="week" header="Week of" width="minmax(160px, 1fr)" .renderCell=${({ row }) => html`<c2-link-button @click=${() => this.openWeek(row)} aria-label=${`Open the queue for the week of ${row.label}`}>${row.label}</c2-link-button>`}></c2-table-column>
          <c2-table-column field="received" header="Received" width="120px" align="end" .renderCell=${({ row }) => fmtNumber(row.received)}></c2-table-column>
          <c2-table-column field="decided" header="Decided" width="120px" align="end" .renderCell=${({ row }) => fmtNumber(row.decided)}></c2-table-column>
        </c2-table>
      </c2-card>`}
    </div>`
  }
}
customElements.define('app-insights', Insights)
