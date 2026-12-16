// Outstanding detention per carrier by age, with totals. A cell opens the charges behind it; schedulers settle them.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import { Page, usePhone } from '../Frame'
import { useFmt, useMe } from '../lib/session'
import { Cut, EmptyState, ErrorState, Money, on, SkeletonRows, toast } from '../lib/ui'

type Charge = { id: number; bookingId: number | null; bookingRef: string; carrierId: number; carrier: string; raisedAt: string; hoursOver: number; amount: number; note: string | null }
type Data = { rows: Charge[]; asOf: string; ratePerHour: number; freeMinutes: number }
// Age columns by days since the charge was raised: key in the URL, header, words in the sheet title, first and last day.
const BUCKETS: [string, string, string, number, number][] = [['0-30', '0–30', '0–30 days', -1e9, 30], ['31-60', '31–60', '31–60 days', 31, 60], ['61-90', '61–90', '61–90 days', 61, 90], ['91+', 'Over 90', 'over 90 days', 91, 1e9]]
type Order = { field: string; direction: 'asc' | 'desc' }

const KEEP_ORDER = () => 0

export default function Detention() {
  const me = useMe()
  const fmt = useFmt()
  const phone = usePhone()
  const client = useQueryClient()
  const [params, setParams] = useSearchParams()
  const scheduler = me.user.role === 'scheduler'
  const query = useQuery({ queryKey: ['detention'], queryFn: ({ signal }) => api<Data>('/detention', { signal }) })
  const [selected, setSelected] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  // The sheet is modal, so what follows a settlement (undo, or the failure) is said inside it; a toast behind it could not be reached.
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; text: string; label: string; run: () => void } | null>(null)
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const say = (next: typeof notice, ms = 6000) => { clearTimeout(noticeTimer.current); setNotice(next); if (next) noticeTimer.current = setTimeout(() => setNotice(null), ms) }
  const table = useRef<any>(null)
  const urlChanged = useRef(0)
  // See Planner: close events just after a history step never clear the URL.
  useEffect(() => { const step = () => { urlChanged.current = performance.now() }; window.addEventListener('popstate', step); return () => window.removeEventListener('popstate', step) }, [])
  const all = useMemo(() => query.data?.rows ?? [], [query.data])
  const asOf = query.data?.asOf ?? ''
  const age = (c: Charge) => Math.round((Date.parse(asOf) - Date.parse(c.raisedAt.slice(0, 10))) / 86400000)
  // One row per carrier: what it owes in each age column and in total. The table opens sorted by total, largest first.
  const [order, setOrder] = useState<Order>({ field: 'total', direction: 'desc' })
  const carriers = useMemo(() => {
    const byCarrier = new Map<number, { id: number; carrier: string; cells: number[]; total: number }>()
    for (const c of all) {
      const row = byCarrier.get(c.carrierId) ?? { id: c.carrierId, carrier: c.carrier, cells: BUCKETS.map(() => 0), total: 0 }
      const at = BUCKETS.findIndex(b => age(c) >= b[3] && age(c) <= b[4])
      row.cells[at] = Math.round((row.cells[at] + c.amount) * 100) / 100
      row.total = Math.round((row.total + c.amount) * 100) / 100
      byCarrier.set(c.carrierId, row)
    }
    const value = (row: { carrier: string; cells: number[]; total: number }) => (order.field === 'total' ? row.total : row.cells[Number(order.field.slice(1))])
    const sign = order.direction === 'asc' ? 1 : -1
    return [...byCarrier.values()].sort((x, y) => (order.field === 'carrier' ? sign * x.carrier.localeCompare(y.carrier) : sign * (value(x) - value(y))) || y.total - x.total || x.carrier.localeCompare(y.carrier))
  }, [all, asOf, order])
  // The same arrays while nothing changed: opening the sheet must not make the table behind it lay itself out again.
  const agingRows = useMemo(() => carriers.map(row => ({ id: String(row.id), carrier: row.carrier, a0: row.cells[0], a1: row.cells[1], a2: row.cells[2], a3: row.cells[3], total: row.total })), [carriers])
  const sortModel = useMemo(() => [order], [order])
  const total = all.reduce((sum, c) => sum + c.amount, 0)
  const carrierId = Number(params.get('carrier') ?? 0), bucket = params.get('bucket') ?? ''
  const range = BUCKETS.find(b => b[0] === bucket)
  const inCell = carrierId ? all.filter(c => c.carrierId === carrierId && (!range || (age(c) >= range[3] && age(c) <= range[4]))) : []
  const carrierName = all.find(c => c.carrierId === carrierId)?.carrier ?? ''
  const openCell = (carrier: number, key: string) => setParams(prev => { const next = new URLSearchParams(prev); next.set('carrier', String(carrier)); if (key) next.set('bucket', key); else next.delete('bucket'); return next })
  const close = () => { setSelected([]); setParams(prev => { const next = new URLSearchParams(prev); next.delete('carrier'); next.delete('bucket'); return next }) }
  // The charges are drawn when the sheet has slid in (its transition takes 280 ms), so the slide never waits for the table.
  const [drawn, setDrawn] = useState(0)
  useEffect(() => {
    if (!carrierId) { setDrawn(0); return }
    const timer = setTimeout(() => setDrawn(carrierId), drawn ? 0 : 300)
    return () => clearTimeout(timer)
  }, [carrierId])
  const selectedSum = inCell.filter(c => selected.includes(String(c.id))).reduce((sum, c) => sum + c.amount, 0)

  async function settle(ids: number[], undo = false) {
    if (busy) return
    setBusy(true)
    const before = client.getQueryData<Data>(['detention'])
    const removed = (before?.rows ?? []).filter(c => ids.includes(c.id))
    if (!undo) client.setQueryData<Data>(['detention'], old => (old ? { ...old, rows: old.rows.filter(c => !ids.includes(c.id)) } : old))
    setSelected([])
    table.current?.clearSelection?.()
    try {
      await api(undo ? '/detention/unsettle' : '/detention/settle', { body: { ids } })
      if (!undo) say({ kind: 'success', text: `${ids.length} ${ids.length === 1 ? 'charge' : 'charges'} settled, ${fmt.money(removed.reduce((s, c) => s + c.amount, 0))}.`, label: 'Undo', run: () => settle(ids, true) })
      else { say(null); toast(`${ids.length} ${ids.length === 1 ? 'charge is' : 'charges are'} outstanding again.`) }
    } catch (error) {
      client.setQueryData(['detention'], before)
      say({ kind: 'error', text: `${undo ? 'Undo failed' : 'The charges are back in the list'}. ${error instanceof Error ? error.message : 'Settling failed.'}`, label: 'Try again', run: () => settle(ids, undo) }, 9000)
    } finally { setBusy(false); client.invalidateQueries({ queryKey: ['detention'] }) }
  }

  return (
    <Page title="Detention" flush description={<span className="row gap-1 wrap">{scheduler ? 'Outstanding per carrier, by days since the charge was raised, in euro' : `Outstanding charges of ${me.user.carrierName}, in euro`}
      <c2-toggletip label="How free time and detention are calculated">A truck has two hours of free time from the later of its booked start and its arrival. Completed later than that, each started hour beyond the free time costs 60.00 euro. Age counts the days since the charge was raised.</c2-toggletip></span>}>
      {query.isPending ? <div className="page-pad"><SkeletonRows rows={10} /></div>
        : query.error && !query.data ? <div className="page-pad"><ErrorState what="Detention" error={query.error} retry={() => query.refetch()} /></div>
        : all.length === 0 ? <div className="page-pad"><EmptyState heading="Nothing outstanding" description={scheduler ? 'Every detention charge is settled.' : `${me.user.carrierName} owes no detention. A charge appears here when a truck stays more than two hours past its booked start or arrival.`} /></div>
        : <>
          <div className="bar"><span className="caption">Outstanding in total</span><span className="mono-big" style={{ fontWeight: 600 }} data-testid="grand-total"><Money value={total} /></span><span className="muted small">{all.length} charges · {new Set(all.map(c => c.carrierId)).size} {scheduler ? 'carriers' : 'carrier'} · as of {fmt.day(`${asOf}T12:00:00Z`)}</span></div>
          {phone && (
            <c2-list className="owed" aria-label="Outstanding per carrier, largest first">
              {[...carriers].sort((x, y) => y.total - x.total).map(row => (
                <c2-list-item key={row.id} href={`/detention?carrier=${row.id}`}><span className="row gap-2"><span className="grow"><Cut text={row.carrier} /></span><span className="mono" style={{ fontWeight: 600 }}><Money value={row.total} /></span></span></c2-list-item>
              ))}
            </c2-list>
          )}
          {phone && <div className="stage-head"><h2>By age</h2><span className="muted small">scroll sideways for every column</span></div>}
          <div className="aging-wrap" data-allow-overflow>
            <p className="muted small as-of">Aged to {fmt.day(`${asOf}T12:00:00Z`)} by days since the charge was raised. {phone ? 'Tap an amount for its charges.' : 'Choose an amount to see the charges behind it.'}</p>
            <c2-table className="aging" row-key="id" resizable={false} aria-label="Outstanding detention per carrier by age" sortModel={sortModel as any}
              rows={agingRows}
              ref={on({
                'sort-change': e => { const next = e.detail.sort?.[0]; setOrder(next ? { field: next.field, direction: next.direction } : { field: 'total', direction: 'desc' }) },
                'row-activate': e => openCell(Number(e.detail.row.id), '')
              })}>
              <c2-table-column field="carrier" header="Carrier" width="minmax(200px, 2fr)" sortable cell-slot comparator={KEEP_ORDER} summary-label="Total" />
              {BUCKETS.map((b, i) => <c2-table-column key={b[0]} field={`a${i}`} header={b[1]} width="minmax(112px, 1fr)" align="end" sortable cell-slot comparator={KEEP_ORDER} format="currency" currency="EUR" locale={fmt.locale} summary="sum" />)}
              <c2-table-column field="total" header="Total" width="minmax(124px, 1fr)" align="end" sortable cell-slot comparator={KEEP_ORDER} format="currency" currency="EUR" locale={fmt.locale} summary="sum" />
              {carriers.flatMap((row, line) => [
                <span key={`c${row.id}`} slot={`cell:${line}:carrier`} className="cell-wrap"><Cut text={row.carrier} /></span>,
                ...BUCKETS.map((b, i) => (row.cells[i]
                  ? <c2-link-button key={`${row.id}-${b[0]}`} slot={`cell:${line}:a${i}`} className={i === 3 ? 'amount oldest' : 'amount'} href={`/detention?carrier=${row.id}&bucket=${encodeURIComponent(b[0])}`} aria-label={`${fmt.money(row.cells[i])}, ${row.carrier}, ${b[2]}`}>{fmt.money(row.cells[i])}</c2-link-button>
                  : <span key={`${row.id}-${b[0]}`} slot={`cell:${line}:a${i}`} className="muted">—</span>)),
                <c2-link-button key={`t${row.id}`} slot={`cell:${line}:total`} className="amount total" href={`/detention?carrier=${row.id}`} aria-label={`${fmt.money(row.total)}, ${row.carrier}, all ages`}>{fmt.money(row.total)}</c2-link-button>
              ])}
            </c2-table>
          </div>
        </>}
      <c2-sheet open={carrierId > 0} side={phone ? 'bottom' : 'right'} label={`Charges of ${carrierName}`} className="charges-sheet" ref={on({ close: () => { if (performance.now() - urlChanged.current < 700) return; if (new URLSearchParams(window.location.search).has('carrier')) close() } })}>
        <span slot="title" className="sheet-title" title={carrierName}>{`${carrierName || 'Charges'}${range ? ` · ${range[2]}` : ' · all ages'}`}</span>
        {notice && <c2-banner className="sheet-notice" variant={notice.kind} message={notice.text}><c2-button slot="actions" className="quiet" onClick={() => { const run = notice.run; say(null); run() }}>{notice.label}</c2-button></c2-banner>}
        {carrierId > 0 && drawn !== carrierId && <div className="sheet-body"><SkeletonRows rows={6} /></div>}
        {carrierId > 0 && drawn === carrierId && (inCell.length === 0 ? <EmptyState heading="No charges left here" description="Everything in this cell is settled. Close the sheet to return to the table." /> : (
          <div className="col gap-3 sheet-body">
            <p className="muted small">{inCell.length} {inCell.length === 1 ? 'charge' : 'charges'}, <Money value={inCell.reduce((s, c) => s + c.amount, 0)} /> in total.{scheduler ? ' Select charges to mark them settled.' : ''}</p>
            <c2-table ref={on({ 'selection-change': e => setSelected(e.detail.value) }, table)} className="charges" row-key="id" selection={scheduler ? 'multiple' : 'none'} checkbox-selection={scheduler} resizable={false} aria-label="Charges"
              rows={inCell.map(c => ({ id: String(c.id), ref: c.bookingRef, date: phone ? fmt.day(c.raisedAt).replace(/^\S+\s/, '') : fmt.day(c.raisedAt), hours: c.hoursOver, amount: c.amount, note: c.note ?? '' }))}>
              <c2-table-column field="ref" header="Booking" width="104px" cell-class="mono" />
              <c2-table-column field="date" header="Raised" width={phone ? 'minmax(56px, 1fr)' : 'minmax(96px, 1fr)'} />
              <c2-table-column field="hours" header="Hours over" width="88px" align="end" format="number" locale={fmt.locale} hidden={phone} />
               <c2-table-column field="amount" header="Amount" width={phone ? '108px' : '124px'} align="end" format="currency" currency="EUR" locale={fmt.locale} />
            </c2-table>
            {inCell.some(c => c.note) && <ul className="small muted notes">{inCell.filter(c => c.note).map(c => <li key={c.id}>{c.bookingRef}: {c.note}</li>)}</ul>}
            {scheduler && (
              <c2-action-bar className={selected.length > 0 ? 'bar-open' : undefined} open={selected.length > 0} count={selected.length} ref={on({ clear: () => { setSelected([]); table.current?.clearSelection?.() } })}>
                <span slot="label">{selected.length} selected · {fmt.money(selectedSum)}</span>
                <c2-button running={busy} disabled={busy} onClick={() => settle(selected.map(Number))}>Mark settled</c2-button>
              </c2-action-bar>
            )}
          </div>
        ))}
      </c2-sheet>
    </Page>
  )
}
