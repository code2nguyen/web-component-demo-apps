// How long trucks spend on site: the spread of turnaround minutes per door, carrier or weekday, and punctuality.
import { lazy, Suspense, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { ArrowDown, ArrowUp } from 'lucide-react'
import { DateTime } from 'luxon'
import { api, qs } from '../lib/api'
import { Page, SchedulerOnly, usePhone } from '../Frame'
import { useFmt, useMe } from '../lib/session'
import { ErrorState, Mono, on, SkeletonRows } from '../lib/ui'

const Boxplot = lazy(() => import('./TurnaroundChart'))
export type Group = { key: string; label: string; count: number; min: number; q1: number; median: number; q3: number; max: number; outliers: number[]; worst: { ref: string; id: number; minutes: number } }
type Data = { group: string; groups: Group[]; total: number; median: number | null; previousMedian: number | null; punctuality: { onTime: number; late: number; noShow: number } }

export default function Turnaround() { return <SchedulerOnly><Screen /></SchedulerOnly> }

function Screen() {
  const me = useMe()
  const fmt = useFmt()
  const phone = usePhone()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [picking, setPicking] = useState(false)
  const today = DateTime.now().setZone(me.siteTz).startOf('day')
  const to = params.get('to') ?? today.toISODate()!
  const from = params.get('from') ?? today.minus({ days: 29 }).toISODate()!
  const group = (['door', 'carrier', 'weekday'].includes(params.get('group') ?? '') ? params.get('group') : 'door') as string
  const view = params.get('view') === 'table' ? 'table' : 'chart'
  const set = (patch: Record<string, string>) => setParams(prev => { const next = new URLSearchParams(prev); for (const [k, v] of Object.entries(patch)) next.set(k, v); return next }, { replace: true })
  const query = useQuery({ queryKey: ['turnaround', from, to, group], queryFn: ({ signal }) => api<Data>(`/turnaround${qs({ from, to, group })}`, { signal }) })
  const data = query.data
  const days = Math.round(DateTime.fromISO(to).diff(DateTime.fromISO(from), 'days').days) + 1
  const preset = to === today.toISODate() && [7, 30, 90].includes(days) ? String(days) : 'custom'
  const openGroup = (g: Group) => navigate(`/bookings${qs({ status: 'completed', from, to, ...(group === 'door' ? { door: g.key === '0' ? 'none' : g.key } : group === 'carrier' ? { carrierId: g.key } : {}) })}`)
  const p = data?.punctuality
  const judged = p ? p.onTime + p.late + p.noShow : 0
  // Outliers far beyond the whiskers are listed in words instead of flattening every box.
  const cap = data?.groups.length ? Math.max(...data.groups.map(g => g.max)) * 1.6 + 30 : 0
  // One sentence per group: its longest stay by reference, and how many more lie beyond the scale.
  const beyond = (data?.groups ?? []).map(g => ({ g, far: g.outliers.filter(v => v > cap) })).filter(x => x.far.length > 0)
  const span = (minutes: number) => (minutes >= 2880 ? `${fmt.number(Math.round(minutes / 1440))} days` : minutes >= 120 ? `${fmt.number(Math.round(minutes / 60))} hours` : '')

  return (
    <Page title="Turnaround" description={`Minutes on site from arrival at the gate to completion · ${fmt.day(`${from}T12:00:00Z`)} to ${fmt.day(`${to}T12:00:00Z`)} · site time ${me.siteTz}`}>
      <div className="row gap-2 wrap">
        <c2-select aria-label="Period" value={[preset]} ref={on({ change: e => { const v = e.target.value?.[0]; if (v === 'custom') setPicking(true); else if (v) set({ from: today.minus({ days: Number(v) - 1 }).toISODate()!, to: today.toISODate()! }) } })}>
          <c2-list-item value="7">Last 7 days</c2-list-item><c2-list-item value="30">Last 30 days</c2-list-item><c2-list-item value="90">Last 90 days</c2-list-item><c2-list-item value="custom">Custom period…</c2-list-item>
        </c2-select>
        <c2-button className="quiet" onClick={() => setPicking(true)}>Change period</c2-button>
        <c2-button-group selection="single" aria-label="Group by" value={group} ref={on({ change: e => e.detail?.value && set({ group: e.detail.value }) })}>
          <c2-button className="quiet" value="door">Per door</c2-button><c2-button className="quiet" value="carrier">Per carrier</c2-button><c2-button className="quiet" value="weekday">Per weekday</c2-button>
        </c2-button-group>
        <c2-button-group className="end" selection="single" aria-label="View" value={view} ref={on({ change: e => e.detail?.value && set({ view: e.detail.value }) })}>
          <c2-button className="quiet" value="chart">Chart</c2-button><c2-button className="quiet" value="table">Table</c2-button>
        </c2-button-group>
      </div>
      {query.isPending ? <SkeletonRows rows={8} height={44} /> : query.error && !data ? <ErrorState what="Turnaround" error={query.error} retry={() => query.refetch()} />
        : !data || data.total === 0 ? (
          <c2-status-panel status="neutral" align="start" heading="No completed bookings in this period" description={`Nothing was completed between ${fmt.day(`${from}T12:00:00Z`)} and ${fmt.day(`${to}T12:00:00Z`)}, so there is no time on site to show.`}>
            <div slot="actions" className="row gap-2"><c2-button className="quiet" onClick={() => setPicking(true)}>Change the period</c2-button><c2-button className="quiet" onClick={() => set({ from: today.minus({ days: 29 }).toISODate()!, to: today.toISODate()! })}>Last 30 days</c2-button></div>
          </c2-status-panel>
        ) : <>
          <section className="stats turn-stats">
            <c2-stat label="Median time on site"><span slot="value"><span className="mono mono-big">{fmt.number(Math.round(data.median ?? 0))}</span> min</span>
              <span slot="description">{data.previousMedian === null ? 'No completed bookings in the period before.' : <><c2-delta value={Math.round((data.median ?? 0) - data.previousMedian)} better="lower" unit="minute" type={'unit' as any} locale={fmt.locale}><ArrowUp slot="increase-icon" size={14} aria-hidden="true" /><ArrowDown slot="decrease-icon" size={14} aria-hidden="true" /></c2-delta> against the {days} days before ({fmt.number(Math.round(data.previousMedian))} min)</>}</span></c2-stat>
            <c2-stat label="Completed bookings"><span slot="value" className="mono mono-big">{fmt.number(data.total)}</span><span slot="description">{data.groups.length} {group === 'door' ? 'doors' : group === 'carrier' ? 'busiest carriers' : 'weekdays'} shown</span></c2-stat>
            <div className="punctuality">
              <c2-distribution-bar label={`Punctuality of ${fmt.number(judged)} bookings due in the period`} legend-content="both" precision={0}
                items={[{ label: 'On time', value: p!.onTime, color: 'var(--c2-theme--color-outline-strong)' }, { label: 'More than 15 min late', value: p!.late, color: 'var(--c2-theme--color-error)' }, { label: 'No-show', value: p!.noShow, color: 'var(--c2-theme--color-on-surface)' }]} />
            </div>
          </section>
          <section className="section">
            <div className="section-head"><h2>Spread of time on site {group === 'door' ? 'per door' : group === 'carrier' ? 'for the ten busiest carriers' : 'per weekday'}</h2>
              <c2-toggletip label="How to read the box and whiskers">Each box holds the middle half of the trucks: its left edge is the first quartile, the line inside is the median and the right edge the third quartile. The whiskers reach the shortest and longest stay within one and a half box lengths; stays beyond that are drawn as single points, the outliers.</c2-toggletip></div>
            {view === 'chart' ? <Suspense fallback={<SkeletonRows rows={8} height={40} />}><Boxplot groups={data.groups} cap={cap} locale={fmt.locale} onSelect={openGroup} phone={phone} /></Suspense> : null}
            {beyond.length > 0 && <p className="small">Beyond the scale of the chart: {beyond.map(({ g, far }, i) => <span key={g.key}>{i ? '; ' : ''}{g.label} <a href={`/bookings/${g.worst.id}`}><Mono>{g.worst.ref}</Mono></a> stayed <strong>{fmt.number(g.worst.minutes)} min</strong>{span(g.worst.minutes) ? ` (${span(g.worst.minutes)})` : ''}{far.length > 1 ? `, and ${far.length - 1} more ${far.length === 2 ? 'stay' : 'stays'} beyond the scale` : ''}</span>)}.</p>}
            <c2-table className="turn-table" row-key="key" aria-label="Turnaround minutes per group" resizable={false} hidden={view !== 'table' && !phone ? undefined : undefined}
              rows={data.groups.map(g => ({ key: g.key, label: g.label, count: g.count, min: Math.round(g.min), q1: Math.round(g.q1), median: Math.round(g.median), q3: Math.round(g.q3), max: Math.round(g.max), outliers: g.outliers.length, longest: Math.max(g.max, ...g.outliers) }))}
              ref={on({ 'row-activate': e => { const g = data.groups.find(x => x.key === e.detail.row.key); if (g) openGroup(g) } })}>
              <c2-table-column field="label" header={group === 'door' ? 'Door' : group === 'carrier' ? 'Carrier' : 'Weekday'} width="minmax(140px, 2fr)" />
              <c2-table-column field="count" header="Trucks" width="80px" align="end" format="number" locale={fmt.locale} />
              <c2-table-column field="min" header="Low whisker" width="104px" align="end" format="number" locale={fmt.locale} />
              <c2-table-column field="q1" header="Quartile 1" width="96px" align="end" format="number" locale={fmt.locale} />
              <c2-table-column field="median" header="Median" width="88px" align="end" format="number" locale={fmt.locale} />
              <c2-table-column field="q3" header="Quartile 3" width="96px" align="end" format="number" locale={fmt.locale} />
              <c2-table-column field="max" header="High whisker" width="108px" align="end" format="number" locale={fmt.locale} />
              <c2-table-column field="outliers" header="Outliers" width="88px" align="end" format="number" locale={fmt.locale} />
              <c2-table-column field="longest" header="Longest (min)" width="124px" align="end" format="number" locale={fmt.locale} />
            </c2-table>
            <p className="muted small">All figures are minutes. Choose a row or a box to open its completed bookings for the period.</p>
          </section>
        </>}
      <c2-modal open={picking} label="Choose the period" ref={on({ close: () => setPicking(false) })}>
        <span slot="title">Choose the period</span>
        <c2-date-selector months={phone ? 1 : 2} from={from} to={to} max={today.toISODate()!} locale={fmt.locale} aria-label="Period" ref={on({ change: e => { const d = e.detail ?? {}; if (d.from && d.to) { set({ from: d.from, to: d.to }); setPicking(false) } } })} />
      </c2-modal>
    </Page>
  )
}
