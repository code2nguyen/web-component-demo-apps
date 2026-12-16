// Home after sign-in. Schedulers: the site right now. Carriers: their own next bookings, requests and conversations.
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { api, type Booking } from '../lib/api'
import { Page, PRIMARY, todayIso } from '../Frame'
import { useMe } from '../lib/session'
import { BookingLine, Clock, Cold, Cut, EmptyState, ErrorState, Mono, Money, SkeletonRows, Window } from '../lib/ui'

type SiteOverview = { role: 'scheduler'; date: string; counts: { due: number; yard: number; door: number; late: number }; doors: { door: number; cold: boolean; state: 'free' | 'occupied' | 'next'; booking: Booking | null }[]; requests: number; oldestRequests: Booking[]; detention: number; detentionCount: number }
type CarrierOverview = { role: 'carrier'; next: Booking[]; waiting: Booking[]; totalBookings: number; detention: number }

export default function Overview() {
  const me = useMe()
  const navigate = useNavigate()
  const query = useQuery({ queryKey: ['overview'], queryFn: ({ signal }) => api<SiteOverview | CarrierOverview>('/overview', { signal }), refetchInterval: 30_000 })
  const scheduler = me.user.role === 'scheduler'
  return (
    <Page title={scheduler ? 'Site now' : 'Overview'} description={scheduler ? `Waalhaven Cold Store · all times ${me.siteTz}` : `${me.user.carrierName} at Waalhaven Cold Store · all times ${me.siteTz}`}
      actions={<c2-button slot="actions" {...PRIMARY} onClick={() => navigate('/bookings/new')}>{scheduler ? 'New booking' : 'Request a booking'}</c2-button>}>
      {query.isPending ? <><div className="stats">{Array.from({ length: 5 }, (_, i) => <c2-skeleton key={i} style={{ height: 76 }} />)}</div><SkeletonRows rows={6} height={52} /></>
        : query.error ? <ErrorState what="The overview" error={query.error} retry={() => query.refetch()} />
        : query.data.role === 'scheduler' ? <Site data={query.data} /> : <Carrier data={query.data} />}
    </Page>
  )
}

function Site({ data }: { data: SiteOverview }) {
  const me = useMe()
  const day = `/day/${todayIso(me.siteTz)}`
  const figures: [string, number, string, boolean][] = [['Due today', data.counts.due, `${day}#due`, false], ['In the yard', data.counts.yard, `${day}#yard`, false], ['At a door', data.counts.door, `${day}#door`, false], ['Late', data.counts.late, '/bookings?stage=late&sort=start', data.counts.late > 0]]
  return (
    <>
      <section className="stats" aria-label="Trucks today">
        {figures.map(([label, value, href, loud]) => (
          <a key={label} href={href} className="stat-link"><c2-stat label={label}><span slot="value" className={loud ? 'mono mono-big danger' : 'mono mono-big'}>{value}</span><span slot="description">{label === 'Late' ? 'more than 15 min past start' : 'open the day sheet'}</span></c2-stat></a>
        ))}
        <a href="/detention" className="stat-link"><c2-stat label="Detention outstanding"><span slot="value" className="mono-big" style={{ fontWeight: 600 }}><Money value={data.detention} /></span><span slot="description">{data.detentionCount} open charges</span></c2-stat></a>
      </section>
      <section className="section">
        <div className="section-head"><h2>Doors</h2><span className="muted small">1–4 temperature-controlled, 5–12 ambient</span></div>
        <div className="doors">
          {data.doors.map(d => (
            <a key={d.door} className={`door-tile ${d.state}`} href={d.booking ? `/bookings/${d.booking.id}` : `/planner?door=${d.door}`}>
              <span className="row gap-2 tile-head"><Mono big>D{String(d.door).padStart(2, '0')}</Mono>{d.cold && <span className="caption cold-word">cold</span>}</span>
              <span className="row"><c2-status-light tone={d.state === 'occupied' ? 'primary' : 'neutral'}>{d.state === 'occupied' ? 'Occupied' : d.state === 'next' ? 'Next due' : 'Free'}</c2-status-light></span>
              {d.booking ? <>
                <span className="row gap-2"><Mono>{d.booking.ref}</Mono><Cold load={d.booking.loadType} /></span>
                <span className="small muted">{d.state === 'occupied' ? <>until <Clock at={d.booking.endAt} /></> : <>due <Window start={d.booking.startAt} end={d.booking.endAt} /></>}</span>
                <span className="small"><Cut text={d.booking.carrierName} /></span>
              </> : <span className="small muted">Nothing booked ahead.</span>}
            </a>
          ))}
        </div>
      </section>
      <section className="section">
        <div className="section-head"><h2>Requests waiting for an answer</h2><c2-badge tone="neutral">{data.requests}</c2-badge><c2-link-button className="end" href="/bookings?status=requested&sort=start">All requests</c2-link-button></div>
        {data.oldestRequests.length === 0 ? <EmptyState heading="No requests waiting" description="Every carrier request has an answer." />
          : <div className="list rule">{data.oldestRequests.map(b => <a key={b.id} className="list-row" href={`/bookings/${b.id}`}><BookingLine b={b} /></a>)}</div>}
      </section>
    </>
  )
}

function Carrier({ data }: { data: CarrierOverview }) {
  const me = useMe()
  const conversations = useQuery({ queryKey: ['conversations'], queryFn: ({ signal }) => api<{ rows: Booking[] }>('/conversations', { signal }) })
  const unread = (conversations.data?.rows ?? []).filter(row => (row.unread ?? 0) > 0)
  if (data.totalBookings === 0) {
    return (
      <EmptyState heading={`No bookings yet for ${me.user.carrierName}`} description="Request your first slot: say when the truck comes, what it carries and how many pallets. The dock schedulers answer with a door and a time, and you can talk to them about that booking here.">
        <c2-link-button href="/bookings/new">Request a booking</c2-link-button>
      </EmptyState>
    )
  }
  return (
    <div className="two-col">
      <div className="col gap-5">
        <section className="section">
          <div className="section-head"><h2>Next bookings</h2></div>
          {data.next.length === 0 ? <EmptyState heading="Nothing confirmed ahead" description="Confirmed bookings appear here with their door and window." />
            : <div className="list rule">{data.next.map(b => <a key={b.id} className="list-row" href={`/bookings/${b.id}`}><BookingLine b={b} /></a>)}</div>}
        </section>
        <section className="section">
          <div className="section-head"><h2>Waiting for an answer</h2><c2-badge tone="neutral">{data.waiting.length}</c2-badge></div>
          {data.waiting.length === 0 ? <EmptyState heading="No requests waiting" description="Every request of yours has an answer from the site." />
            : <div className="list rule">{data.waiting.map(b => <a key={b.id} className="list-row" href={`/bookings/${b.id}`}><BookingLine b={b} /></a>)}</div>}
        </section>
      </div>
      <div className="col gap-5">
        <section className="section">
          <div className="section-head"><h2>Unread conversations</h2><c2-badge tone={unread.length ? 'danger' : 'neutral'}>{unread.length}</c2-badge></div>
          {unread.length === 0 ? <p className="muted">Nothing unread. <a href="/messages">All conversations</a></p>
            : <div className="list rule">{unread.map(row => <a key={row.id} className="list-row" href={`/messages/${row.id}`}><span className="row gap-2"><Mono>{row.ref}</Mono><c2-badge tone="danger" count={row.unread} /></span><span className="small muted"><Cut text={row.lastMessage ?? ''} /></span></a>)}</div>}
        </section>
        <section className="section">
          <div className="section-head"><h2>Detention outstanding</h2></div>
          <p><span className="mono-big" style={{ fontWeight: 600 }}><Money value={data.detention} /></span></p>
          <c2-link-button href="/detention">Open detention</c2-link-button>
        </section>
      </div>
    </div>
  )
}
