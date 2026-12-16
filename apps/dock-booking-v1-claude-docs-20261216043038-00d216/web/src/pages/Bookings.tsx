// All bookings (carriers: their own) in a data grid. Search, filters, sort, page, columns and density live in the URL.
import { loadCarriers, searchCarriers } from '../lib/carriers'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Columns3, RefreshCw, SlidersHorizontal } from 'lucide-react'
import { api, qs, type Booking } from '../lib/api'
import { Page, PRIMARY, usePhone } from '../Frame'
import { useFmt, useMe } from '../lib/session'
import { Clock, Cold, Cut, DayOf, Door, ErrorState, LOAD, Mono, on, Status, STATUS, Window } from '../lib/ui'

type Result = { rows: Booking[]; total: number; page: number; pageSize: number; pages: number }
const COLUMNS: [string, string][] = [['door', 'Door'], ['carrier', 'Carrier'], ['ref', 'Reference'], ['status', 'Status'], ['pallets', 'Pallets'], ['plate', 'Plate'], ['container', 'Container'], ['po', 'Purchase order'], ['description', 'Load']]
const FILTERS = ['q', 'status', 'direction', 'loadType', 'door', 'carrierId', 'from', 'to', 'stage'] as const

// The server sorts; the table must leave the order alone. One function for every render, so the columns do not change.
const KEEP_ORDER = () => 0

export default function Bookings() {
  const me = useMe()
  const fmt = useFmt()
  const phone = usePhone()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const scheduler = me.user.role === 'scheduler'
  useEffect(() => { if (scheduler) loadCarriers().catch(() => {}) }, [scheduler])
  const [sheet, setSheet] = useState(false)
  const get = (key: string) => params.get(key) ?? ''
  const set = (patch: Record<string, string | null>, keepPage = false) => setParams(prev => {
    const next = new URLSearchParams(prev)
    for (const [key, value] of Object.entries(patch)) { if (value) next.set(key, value); else next.delete(key) }
    if (!keepPage) next.delete('page')
    return next
  }, { replace: true })

  const filter = Object.fromEntries(FILTERS.map(key => [key, get(key)]))
  const sort = get('sort') || 'start', dir = get('dir') || (sort === 'start' ? 'desc' : 'asc'), page = Number(get('page') || 1)
  const hidden = useMemo(() => new Set((params.get('hide') ?? (phone ? 'plate,container,po,description,pallets' : 'container,po')).split(',').filter(Boolean)), [params, phone])
  const dense = get('density') === 'compact'
  // The same array while the sort is the same: a new one on every render would make the table lay itself out again.
  const sortModel = useMemo(() => [{ field: sort, direction: dir }], [sort, dir])
  const query = useQuery({
    queryKey: ['bookings', filter, sort, dir, page],
    queryFn: ({ signal }) => api<Result>(`/bookings${qs({ ...filter, sort, dir, page, pageSize: 25 })}`, { signal }),
    placeholderData: keepPreviousData, refetchInterval: 30_000
  })
  const carrier = useQuery({ queryKey: ['carrier', filter.carrierId], queryFn: () => api<{ id: number; name: string }[]>(`/carriers?ids=${filter.carrierId}`), enabled: Boolean(filter.carrierId) && scheduler })
  const data = query.data
  const rows = data?.rows ?? []

  // The search box keeps what is being typed; the URL follows after a pause.
  const search = useRef<any>(null)
  useEffect(() => { if (search.current && search.current.value !== filter.q && !search.current.matches(':focus-within')) search.current.value = filter.q }, [filter.q])

  const tableRows = useMemo(() => rows.map(b => ({ id: String(b.id), start: fmt.dayWindow(b.startAt, b.endAt), door: b.door ?? '', carrier: b.carrierName, ref: b.ref, status: b.status, pallets: b.pallets, plate: b.plate ?? '—', container: b.containerNo ?? '—', po: b.po ?? '—', description: b.description || '—' })), [rows, fmt])
  const active = FILTERS.filter(key => filter[key])
  const chipLabel = (key: string) => {
    const value = filter[key]
    if (key === 'q') return `Search: ${value}`
    if (key === 'status') return `Status: ${value.split(',').map(s => STATUS[s]?.word ?? s).join(', ')}`
    if (key === 'direction') return value === 'inbound' ? 'Inbound' : 'Outbound'
    if (key === 'loadType') return `Load: ${LOAD[value] ?? value}`
    if (key === 'door') return value === 'none' ? 'No door yet' : `Door ${value}`
    if (key === 'carrierId') return `Carrier: ${carrier.data?.[0]?.name ?? '…'}`
    if (key === 'from') return `From ${fmt.day(`${value}T12:00:00Z`)}`
    if (key === 'to') return `Until ${fmt.day(`${value}T12:00:00Z`)}`
    return 'Late: more than 15 min past start'
  }
  const clearAll = () => setParams(prev => { const next = new URLSearchParams(prev); FILTERS.forEach(key => next.delete(key)); next.delete('page'); return next }, { replace: true })
  const select = (key: string, label: string, options: [string, string][]) => (
    <c2-select aria-label={label} placeholder={label} value={filter[key] ? [filter[key]] : []} fit-size ref={on({ change: e => set({ [key]: e.target.value?.[0] ?? '' }) })}>
      <c2-list-item value="">{`Any ${label.toLowerCase()}`}</c2-list-item>
      {options.map(([value, text]) => <c2-list-item key={value} value={value}>{text}</c2-list-item>)}
    </c2-select>
  )
  const statusSelect = select('status', 'Status', Object.entries(STATUS).map(([value, s]) => [value, s.word]))
  const doorSelect = select('door', 'Door', [...Array.from({ length: 12 }, (_, i) => [String(i + 1), `Door ${i + 1}`] as [string, string]), ['none', 'No door yet']])
  const loadSelect = select('loadType', 'Load type', Object.entries(LOAD))
  const colId = (id: string) => (id === 'window' ? 'start' : id)

  return (
    <Page title="Bookings" description={data ? `${fmt.number(data.total)} ${data.total === 1 ? 'booking' : 'bookings'}${active.length ? ' match' : ''} · times in ${me.siteTz}` : `Times in ${me.siteTz}`} flush fill
      actions={<c2-button slot="actions" {...PRIMARY} onClick={() => navigate('/bookings/new')}>{scheduler ? 'New booking' : 'Request a booking'}</c2-button>}>
      <div className="bar" role="search">
        <c2-search-field ref={on({ search: e => set({ q: (e.detail?.query ?? e.detail?.value ?? e.target.value ?? '').trim() }) }, search)} className="grid-search" placeholder="Reference, carrier, plate, container, PO" aria-label="Search bookings" debounce={250} />
        {!phone && statusSelect}{!phone && doorSelect}{!phone && loadSelect}
        <c2-button className="quiet" onClick={() => setSheet(true)}><SlidersHorizontal slot="prefix-icon" size={16} />{phone ? 'Filters' : 'More filters'}</c2-button>
        <span className="end row gap-1">
          <c2-icon-button aria-label="Refresh now" onClick={() => query.refetch()}><RefreshCw size={16} /><c2-tooltip>Refresh now</c2-tooltip></c2-icon-button>
          <c2-view-options placement="bottom-end" value={{ properties: COLUMNS.map(c => c[0]).filter(id => !hidden.has(id)) }} fields={COLUMNS.map(([id, label]) => ({ id, label, property: true }))}
            ref={on({ 'view-change': e => { const shown = new Set<string>(e.detail.value.properties ?? []); set({ hide: COLUMNS.map(c => c[0]).filter(id => !shown.has(id)).join(',') || 'none' }, true) } })}>
            <c2-icon-button slot="trigger" aria-label="Columns and row density"><Columns3 size={16} /><c2-tooltip>Columns and row density</c2-tooltip></c2-icon-button>
            <div slot="extra" className="col gap-2">
              <span className="caption">Row density</span>
              <c2-button-group selection="single" aria-label="Row density" value={dense ? 'compact' : 'regular'} ref={on({ change: e => set({ density: e.detail.value === 'compact' ? 'compact' : '' }, true) })}>
                <c2-button className="quiet" value="regular">Regular</c2-button><c2-button className="quiet" value="compact">Compact</c2-button>
              </c2-button-group>
            </div>
          </c2-view-options>
        </span>
      </div>
      {/* From tablet width the row is always there, so the grid does not jump when the first filter is chosen. */}
      {(active.length > 0 || !phone) && (
        <div className="bar chips">
          {active.length === 0 && <span className="muted small">No filters: every booking is listed.</span>}
          {active.length > 0 && <c2-chip-group className="grow" aria-label="Active filters" expandable expanded={phone} more-label="more filters" collapse-label="Show fewer filters">
          {active.map(key => <c2-chip key={key} removable remove-label={`Remove filter ${chipLabel(key)}`} ref={on({ remove: () => set({ [key]: '' }) })}><span className="chip-text" title={chipLabel(key)}>{chipLabel(key)}</span></c2-chip>)}
          </c2-chip-group>}
          {active.length > 0 && <c2-link-button onClick={clearAll}>Clear all</c2-link-button>}
        </div>
      )}
      <c2-table className={dense ? 'grid dense' : 'grid'} row-key="id" rows={tableRows} loading={query.isPending} error={query.error && !data ? 'Bookings could not be loaded' : ''} sortModel={sortModel as any} row-height={phone ? (dense ? 70 : 78) : dense ? 28 : 36} resizable={false}
        aria-label="Bookings" ref={on({
          'row-activate': e => navigate(`/bookings/${e.detail.row.id}`),
          'sort-change': e => { const next = e.detail.sort?.[0]; set(next ? { sort: next.field, dir: next.direction } : { sort: '', dir: '' }) }
        })}>
        {/* On a phone a booking is two stacked cells: when and where, then who and what. Wider, one column per fact. */}
        <c2-table-column field="start" header={phone ? 'Window' : `Window (${me.siteTz.split('/')[1]})`} width={phone ? '128px' : '252px'} sortable cell-slot pinned={phone ? undefined : 'start'} comparator={KEEP_ORDER} />
        <c2-table-column field="door" header="Door" width="88px" hidden={phone || hidden.has('door')} cell-slot sortable={false} />
        <c2-table-column field="carrier" header={phone ? 'Booking' : 'Carrier'} width={phone ? 'minmax(0, 1fr)' : 'minmax(220px, 2fr)'} sortable cell-slot hidden={!phone && hidden.has('carrier')} comparator={KEEP_ORDER} />
        <c2-table-column field="ref" header="Reference" width="112px" hidden={phone || hidden.has('ref')} cell-slot sortable={false} />
        <c2-table-column field="status" header="Status" width="176px" sortable cell-slot hidden={phone || hidden.has('status')} comparator={KEEP_ORDER} />
        <c2-table-column field="pallets" header="Pallets" width="80px" align="end" format="number" locale={fmt.locale} hidden={phone || hidden.has('pallets')} sortable={false} />
        <c2-table-column field="plate" header="Plate" width="112px" hidden={phone || hidden.has('plate')} cell-slot sortable={false} />
        <c2-table-column field="container" header="Container" width="136px" hidden={phone || hidden.has('container')} cell-slot sortable={false} />
        <c2-table-column field="po" header="Purchase order" width="150px" hidden={phone || hidden.has('po')} cell-slot sortable={false} />
        <c2-table-column field="description" header="Load" width="minmax(180px, 3fr)" hidden={phone || hidden.has('description')} cell-slot sortable={false} />
        {phone ? rows.flatMap((b, i) => [
          <span key={`w${b.id}`} slot={`cell:${i}:start`} className="stack"><Window start={b.startAt} end={b.endAt} /><span className="muted small"><DayOf at={b.startAt} /></span></span>,
          <span key={`c${b.id}`} slot={`cell:${i}:carrier`} className="stack">
            <span className="row gap-1">{!hidden.has('ref') && <Mono>{b.ref}</Mono>}{!hidden.has('status') && <Status status={b.status} />}</span>
            {!hidden.has('carrier') && <span className="small cell-wrap"><Cut text={b.carrierName} /></span>}
            <span className="row gap-2 small">{!hidden.has('door') && <Door door={b.door} />}<Cold load={b.loadType} /></span>
          </span>
        ]) : rows.flatMap((b, i) => [
          <span key={`w${b.id}`} slot={`cell:${i}:start`} className="bl-time"><span className="muted"><DayOf at={b.startAt} /></span><Window start={b.startAt} end={b.endAt} /></span>,
          !hidden.has('door') && <span key={`d${b.id}`} slot={`cell:${i}:door`}><Door door={b.door} /></span>,
          !hidden.has('carrier') && <span key={`c${b.id}`} slot={`cell:${i}:carrier`} className="cell-wrap"><Cut text={b.carrierName} /></span>,
          !hidden.has('ref') && <span key={`r${b.id}`} slot={`cell:${i}:ref`}><Mono>{b.ref}</Mono></span>,
          !hidden.has('status') && <span key={`s${b.id}`} slot={`cell:${i}:status`} className="row gap-1"><Status status={b.status} /><Cold load={b.loadType} /></span>,
          !hidden.has('plate') && <span key={`p${b.id}`} slot={`cell:${i}:plate`}>{b.plate ? <Mono>{b.plate}</Mono> : <span className="muted">—</span>}</span>,
          !hidden.has('container') && <span key={`n${b.id}`} slot={`cell:${i}:container`}>{b.containerNo ? <Mono>{b.containerNo}</Mono> : <span className="muted">—</span>}</span>,
          !hidden.has('po') && (b.po ? <Cell key={`o${b.id}`} slot={`cell:${i}:po`} text={b.po} mono /> : <span key={`o${b.id}`} slot={`cell:${i}:po`} className="muted">—</span>),
          !hidden.has('description') && <Cell key={`l${b.id}`} slot={`cell:${i}:description`} text={b.description || '—'} />
        ])}
        <c2-status-panel slot="empty" status="neutral" align="start" heading={active.length ? 'No bookings match these filters' : scheduler ? 'No bookings yet' : `No bookings yet for ${me.user.carrierName}`}
          description={active.length ? 'Remove a filter or clear them all to see bookings again.' : 'Bookings appear here once a slot is requested: window, door, carrier, reference and status on one line.'}>
          <div slot="actions" className="row gap-2">
            {active.length > 0 ? <c2-button className="quiet" onClick={clearAll}>Clear filters</c2-button> : <c2-button className="quiet" onClick={() => navigate('/bookings/new')}>Request a booking</c2-button>}
          </div>
        </c2-status-panel>
        <div slot="error"><ErrorState what="Bookings" error={query.error} retry={() => query.refetch()} /></div>
      </c2-table>
      {/* Below the table, not in its footer slot: a pager slotted there is driven by the table and would count only the 25 rows of this page. */}
      <div className="bar grid-footer">
        <span className="muted small" aria-live="polite">{data ? `${fmt.number(data.total)} ${data.total === 1 ? 'booking' : 'bookings'} · page ${data.page} of ${data.pages}` : ''}{query.isFetching && data ? ' · refreshing' : ''}</span>
          {data && data.pages > 1 && <c2-pagination className="end" variant={phone ? 'simple' as any : 'numbered'} page={data.page} page-size={data.pageSize} total-items={data.total} hide-page-size hide-range aria-label="Pages of bookings" ref={on({ 'page-change': e => set({ page: String(e.detail.page) }, true) })} />}
      </div>
      {query.error && data && <div className="bar"><c2-banner variant="warning" message={`Showing the last loaded bookings. ${query.error.message}`}><c2-button slot="actions" className="quiet" onClick={() => query.refetch()}>Try again</c2-button></c2-banner></div>}

      <c2-sheet open={sheet} side={phone ? 'bottom' : 'right'} label="Filters" ref={on({ close: () => setSheet(false) })}>
        <span slot="title">Filters</span>
        <div className="col gap-4 sheet-body">
          {phone && <c2-form-field label="Sort by"><c2-select aria-label="Sort by" value={[`${sort}:${dir}`]} fit-size ref={on({ change: e => { const [field, direction] = String(e.target.value?.[0] ?? 'start:desc').split(':'); set({ sort: field, dir: direction }) } })}>
            <c2-list-item value="start:desc">Start time, latest first</c2-list-item><c2-list-item value="start:asc">Start time, earliest first</c2-list-item><c2-list-item value="carrier:asc">Carrier, A to Z</c2-list-item><c2-list-item value="carrier:desc">Carrier, Z to A</c2-list-item><c2-list-item value="status:asc">Status</c2-list-item>{!['start:desc', 'start:asc', 'carrier:asc', 'carrier:desc', 'status:asc'].includes(`${sort}:${dir}`) && <c2-list-item value={`${sort}:${dir}`}>{sort}, {dir === 'asc' ? 'ascending' : 'descending'}</c2-list-item>}
          </c2-select></c2-form-field>}
          {phone && <><c2-form-field label="Status">{statusSelect}</c2-form-field><c2-form-field label="Door">{doorSelect}</c2-form-field><c2-form-field label="Load type">{loadSelect}</c2-form-field></>}
          <c2-form-field label="Direction">{select('direction', 'Direction', [['inbound', 'Inbound'], ['outbound', 'Outbound']])}</c2-form-field>
          {scheduler && (
            <c2-form-field label="Carrier" hint="Type a few letters; accents and capitals do not matter.">
              <c2-autocomplete placeholder="Any carrier" label-field="name" description-field="city" min-query-length={1} max-results={30} debounce={0} value={carrier.data?.[0]?.name ?? ''}
                dataSource={searchCarriers}
                ref={on({ 'suggestion-select': e => set({ carrierId: String(e.detail.item.id) }), change: e => { if (!e.target.value) set({ carrierId: '' }) } })} />
            </c2-form-field>
          )}
          <c2-fieldset legend="Start date" description={filter.from || filter.to ? `${filter.from || '…'} to ${filter.to || '…'}` : 'Pick the first and the last day.'}>
            <c2-date-selector months={1} from={filter.from} to={filter.to} locale={fmt.locale} aria-label="Start date range" ref={on({ change: e => { const d = e.detail ?? {}; if (d.from && d.to) set({ from: d.from, to: d.to }); else if (!d.from && !d.to) set({ from: '', to: '' }) } })} />
          </c2-fieldset>
        </div>
        <div slot="footer" className="row gap-2"><c2-button className="quiet" onClick={clearAll}>Clear all</c2-button><c2-button onClick={() => setSheet(false)}>Show {data ? fmt.number(data.total) : ''} bookings</c2-button></div>
      </c2-sheet>
    </Page>
  )
}

const Cell = ({ slot, text, mono }: { slot: string; text: string; mono?: boolean }) => <span slot={slot} className={mono ? 'cell-cut mono' : 'cell-cut'} title={text} tabIndex={-1}>{text}</span>
