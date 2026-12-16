// The frame of every signed-in screen: top bar (wordmark, site clock, bell, account menu), role-dependent side
// navigation, bottom navigation at 375px, route progress, connectivity notice and the system pages.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Navigate, Outlet, useBlocker, useLocation, useNavigate, useRouteError } from 'react-router'
import { useIsFetching, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bell, CalendarRange, ClipboardList, Gauge, LayoutDashboard, MessagesSquare, ReceiptEuro, Settings as SettingsIcon, Table2, Timer, UserRound } from 'lucide-react'
import { api, ApiError, onConnectivity, setUnauthenticatedHandler } from './lib/api'
import { LiveConnection, useLive } from './lib/live'
import { SessionProvider, useApplySettings, useFmt, useMe, useMeQuery } from './lib/session'
import { confirm, on, SkeletonRows, toast, ToastHost, useInterval } from './lib/ui'

export const usePhone = () => {
  const [phone, setPhone] = useState(() => matchMedia('(max-width: 599px)').matches)
  useEffect(() => {
    const media = matchMedia('(max-width: 599px)')
    const update = () => setPhone(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  return phone
}
// Marks the one main action of a page header (c2-page-header keeps it visible and draws it last).
export const PRIMARY = { primary: '' } as unknown as {}
export const todayIso = (tz: string) => new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())

const Wordmark = () => (
  <a href="/overview" className="wordmark" aria-label="Bayline, Waalhaven Cold Store: overview">
    <svg viewBox="0 0 32 32" width="20" height="20" aria-hidden="true"><rect width="32" height="32" rx="2" fill="var(--c2-theme--color-primary)" /><path d="M7 8h4v16H7zM14 8h4v16h-4zM21 8h4v16h-4z" fill="var(--c2-theme--color-on-primary)" /></svg>
    <span>Bayline</span>
  </a>
)

function SiteClock() {
  const fmt = useFmt()
  const [now, setNow] = useState(() => new Date())
  useInterval(() => setNow(new Date()), 5000)
  return (
    <span className="site-clock" title="Every time in Bayline is site time">
      <c2-format-date className="mono" date={now} hour="2-digit" minute="2-digit" time-zone={fmt.siteTz} hour-format={fmt.hour12 ? '12' : '24'} locale={fmt.locale} />
      <span className="muted tz">{fmt.siteTz}</span>
    </span>
  )
}

export function Frame() {
  const location = useLocation()
  const navigate = useNavigate()
  const client = useQueryClient()
  const me = useMeQuery()
  useApplySettings(me.data?.settings)

  useEffect(() => {
    setUnauthenticatedHandler(() => {
      const here = `${window.location.pathname}${window.location.search}`
      if (window.location.pathname === '/sign-in') return
      client.clear()
      navigate(`/sign-in?reason=ended&next=${encodeURIComponent(here)}`, { replace: true })
    })
  }, [client, navigate])

  if (me.isPending) return <div className="boot"><SkeletonRows rows={6} /></div>
  if (me.error) {
    if (me.error instanceof ApiError && me.error.status === 401) return <Navigate to={`/sign-in?next=${encodeURIComponent(location.pathname + location.search)}`} replace />
    return (
      <div className="boot">
        <c2-status-panel status="error" heading="The site server cannot be reached" description="Bayline could not load your session. Check the connection to the site network, then try again.">
          <c2-button slot="actions" onClick={() => me.refetch()}>Try again</c2-button>
        </c2-status-panel>
      </div>
    )
  }
  return <SessionProvider value={me.data}><Shell /></SessionProvider>
}

function Shell() {
  const me = useMe()
  const location = useLocation()
  const navigate = useNavigate()
  const phone = usePhone()
  // Back at desktop width after a narrow one: the navigation is a side panel again, so show it.
  const wasPhone = useRef(phone)
  useEffect(() => { if (wasPhone.current && !phone) shell.current?.toggleNavigation?.(true); wasPhone.current = phone }, [phone])
  useEffect(() => {
    const el = shell.current
    if (!el) return
    const reopen = () => requestAnimationFrame(() => { if (window.innerWidth >= 1024) el.toggleNavigation?.(true) })
    el.addEventListener('mode-change', reopen)
    return () => el.removeEventListener('mode-change', reopen)
  }, [])
  const fetching = useIsFetching()
  // The progress line is for moving to another screen. A change of the query string alone (a sheet, a filter, a page of the
  // grid) loads inside the screen, which shows its own state.
  const [moving, setMoving] = useState(false)
  const path = location.pathname
  useEffect(() => { setMoving(true) }, [path])
  useEffect(() => { if (moving && fetching === 0) { const timer = setTimeout(() => setMoving(false), 150); return () => clearTimeout(timer) } }, [moving, fetching])
  const shell = useRef<any>(null)
  const scheduler = me.user.role === 'scheduler'
  const unread = useQuery({ queryKey: ['unread'], queryFn: ({ signal }) => api<{ messages: number; notifications: number }>('/unread', { signal }), initialData: me.unread, refetchInterval: 60_000 }).data
  const [offline, setOffline] = useState(false)
  useEffect(() => onConnectivity(state => setOffline(state.offline)), [])

  // Links rendered by c2n components (navigation rows, breadcrumbs, notifications) are real anchors: route them in the app.
  useEffect(() => {
    const click = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const anchor = event.composedPath().find(node => node instanceof HTMLAnchorElement) as HTMLAnchorElement | undefined
      if (!anchor || anchor.target === '_blank' || anchor.origin !== window.location.origin || anchor.hasAttribute('download')) return
      event.preventDefault()
      navigate(`${anchor.pathname}${anchor.search}${anchor.hash}`)
    }
    // Capture phase: some components stop a link's click before it reaches the document, and the browser then loads the page anew.
    window.addEventListener('click', click, true)
    return () => window.removeEventListener('click', click, true)
  }, [navigate])

  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    // Only the phone drawer closes on a route change; the desktop side navigation stays.
    if (window.innerWidth < 1024) shell.current?.toggleNavigation?.(false)
    window.scrollTo(0, 0)
    document.querySelector<HTMLElement>('main h1, c2-page-header h1')?.focus?.()
  }, [location.pathname])

  useLive(event => {
    if (event.type !== 'notification' || !event.notification) return
    const n = event.notification
    toast(n.body, { heading: n.title, variant: 'info', action: { label: 'Open', run: () => navigate(n.href) }, duration: 7000 })
  })

  const day = `/day/${todayIso(me.siteTz)}`
  const entries = [
    { href: '/overview', label: 'Overview', icon: <LayoutDashboard />, match: '/overview' },
    ...(scheduler ? [{ href: '/planner', label: 'Planner', icon: <CalendarRange />, match: '/planner' }, { href: day, label: 'Day sheet', icon: <ClipboardList />, match: '/day' }] : []),
    { href: '/bookings', label: 'Bookings', icon: <Table2 />, match: '/bookings' },
    { href: '/messages', label: 'Messages', icon: <MessagesSquare />, match: '/messages', count: unread.messages },
    { href: '/detention', label: 'Detention', icon: <ReceiptEuro />, match: '/detention' },
    ...(scheduler ? [{ href: '/turnaround', label: 'Turnaround', icon: <Timer />, match: '/turnaround' }] : []),
    { href: '/notifications', label: 'Notifications', icon: <Bell />, match: '/notifications', count: unread.notifications }
  ]
  const current = entries.find(entry => location.pathname.startsWith(entry.match))
  const bottom = scheduler ? ['/overview', '/planner', '/day', '/bookings', '/messages'] : ['/overview', '/bookings', '/messages', '/detention', '/notifications']

  return (
    <c2-app-shell ref={shell} layout="header-first" desktop-mode="side" tablet-mode="rail" navigation-opened close-on-navigate navigation-label="Bayline" storage-key="bayline-nav">
      <c2-skip-link slot="skip-link" href="#main-content">Skip to main content</c2-skip-link>
      {offline && (
        <c2-banner slot="banner" variant="error" heading="The site server cannot be reached" message="What you see is kept and nothing you typed is lost. Bayline keeps trying.">
          <c2-button slot="actions" className="quiet" onClick={() => api('/unread').then(() => window.dispatchEvent(new Event('bayline:retry'))).catch(() => {})}>Try again</c2-button>
        </c2-banner>
      )}
      <c2-header slot="header" navigation-label="Top bar">
        <span slot="brand" className="row gap-2">
          <c2-app-shell-toggle />
          <Wordmark />
        </span>
        <span slot="actions" className="row gap-2">
          <SiteClock />
          <c2-indicator count={unread.notifications} tone="danger" accessible-label={`${unread.notifications} unread notifications`}>
            <c2-icon-button aria-label={`Notifications, ${unread.notifications} unread`} onClick={() => navigate('/notifications')}><Bell size={18} /><c2-tooltip>Notifications</c2-tooltip></c2-icon-button>
          </c2-indicator>
          <c2-menu placement="bottom-end" ref={on({ 'menu-select': event => {
            const value = event.detail?.value ?? event.detail?.item?.value
            if (value === 'sign-out') fetch('/api/auth/sign-out', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).finally(() => { window.location.assign('/sign-in') })
            else if (value) navigate(value)
          } })}>
            <c2-icon-button slot="trigger" aria-label={`${me.user.name.split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase()}, account menu of ${me.user.name}`}><c2-avatar name={me.user.name} initial-count={2} /><c2-tooltip>Account: {me.user.name}</c2-tooltip></c2-icon-button>
            <h6>{me.user.name}{me.user.carrierName ? ` · ${me.user.carrierName}` : ' · Waalhaven Cold Store'}</h6>
            <c2-menu-item value="/account">Account</c2-menu-item>
            <c2-menu-item value="/settings">Settings</c2-menu-item>
            <c2-separator />
            <c2-menu-item value="sign-out">Sign out</c2-menu-item>
          </c2-menu>
        </span>
      </c2-header>
      <c2-visually-hidden slot="navigation" id="announcer" role="status" aria-live="polite" />
      <c2-list slot="navigation" className="nav" aria-label="Screens">
        {entries.map(entry => (
          <c2-list-item key={entry.href} href={entry.href} current={current === entry} label={entry.label}>
            <span slot="prefix-icon" className="nav-icon">{entry.icon}</span>
            {entry.label}
            {entry.count ? <c2-badge slot="suffix-icon" tone="danger" count={entry.count} aria-label={`${entry.count} unread`} /> : null}
          </c2-list-item>
        ))}
      </c2-list>
      <c2-list slot="navigation-footer" className="nav" aria-label="You">
        <c2-list-item href="/settings" current={location.pathname === '/settings'}><span slot="prefix-icon" className="nav-icon"><SettingsIcon /></span>Settings</c2-list-item>
        <c2-list-item href="/account" current={location.pathname === '/account'}><span slot="prefix-icon" className="nav-icon"><UserRound /></span>Account</c2-list-item>
      </c2-list>
      <c2-navigation-progress active={moving && fetching > 0} label="Loading" />
      <LiveConnection />
      <Outlet />
      <ToastHost />
      {phone && (
        <c2-bottom-nav slot="footer" value={current?.href ?? ''} aria-label="Screens">
          {entries.filter(entry => bottom.includes(entry.match)).map(entry => (
            <c2-bottom-nav-item key={entry.href} href={entry.href} value={entry.href} count={entry.count || undefined}>
              <span slot="icon" className="nav-icon">{entry.icon}</span>
              {entry.label === 'Notifications' ? 'Inbox' : entry.label === 'Day sheet' ? 'Day' : entry.label}
            </c2-bottom-nav-item>
          ))}
        </c2-bottom-nav>
      )}
    </c2-app-shell>
  )
}

// ---- page scaffold ---------------------------------------------------------------------------------------
type Crumb = { label: string; href?: string }
export function Page({ title, crumbs, children, narrow, suffix, description, actions, flush, fill }: { title: string; crumbs?: Crumb[]; children: ReactNode; narrow?: boolean; suffix?: ReactNode; description?: ReactNode; actions?: ReactNode; flush?: boolean; fill?: boolean }) {
  useEffect(() => { document.title = `${title} · Bayline` }, [title])
  return (
    <div id="main-content" tabIndex={-1} className={narrow ? 'page page-narrow' : fill ? 'page fill' : 'page'}>
      <c2-page-header>
        {crumbs && (
          <c2-breadcrumb slot="breadcrumb" aria-label="You are here">
            {crumbs.map((crumb, i) => <c2-link-button key={i} href={crumb.href}>{crumb.label}</c2-link-button>)}
          </c2-breadcrumb>
        )}
        <h1 tabIndex={-1}>{title}</h1>
        {suffix && <span slot="title-suffix" className="row gap-2">{suffix}</span>}
        {description && <span slot="description">{description}</span>}
        {actions}
      </c2-page-header>
      <div className={flush ? 'page-body flush' : 'page-body'}>{children}</div>
    </div>
  )
}

// Unsaved edits: warn before leaving by navigation, link, back button or tab close.
export function useUnsavedGuard(dirty: boolean, what = 'changes') {
  // release() lets the navigation that follows a successful save through, before React has re-rendered.
  const released = useRef(false)
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && !released.current && currentLocation.pathname !== nextLocation.pathname && !nextLocation.pathname.startsWith('/sign-in'))
  useEffect(() => {
    if (blocker.state !== 'blocked') return
    confirm({ heading: `Leave without saving?`, message: `Your ${what} on this screen are not saved yet. Leaving discards them.`, confirmLabel: 'Leave and discard', cancelLabel: 'Stay here', destructive: true })
      .then(leave => (leave ? blocker.proceed() : blocker.reset()))
  }, [blocker, what])
  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault() }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  return () => { released.current = true }
}

// ---- system pages ----------------------------------------------------------------------------------------
export function NotFound({ what }: { what?: string }) {
  const location = useLocation()
  return (
    <Page title="Not found">
      <c2-status-panel status="warning" heading={what ?? `No screen at ${location.pathname}`} description="The address may be mistyped, or the record was removed. Nothing is wrong with your account." align="start">
        <div slot="actions" className="row gap-2">
          <c2-button onClick={() => history.back()} className="quiet">Go back</c2-button>
          <c2-link-button href="/bookings">Bookings</c2-link-button>
          <c2-link-button href="/overview">Overview</c2-link-button>
        </div>
      </c2-status-panel>
    </Page>
  )
}
export function Forbidden({ reason }: { reason: 'schedulers' | 'carrier' }) {
  return (
    <Page title="Not for this account">
      <c2-status-panel status="warning" align="start"
        heading={reason === 'schedulers' ? 'This part of Bayline is for site schedulers' : 'This booking belongs to another carrier'}
        description={reason === 'schedulers' ? 'The planner, the day sheet and the turnaround analysis are used by the dock schedulers at Waalhaven. Your bookings and conversations are one step away.' : 'You can open bookings and conversations of your own company only. None of this record is shown.'}>
        <div slot="actions" className="row gap-2"><c2-link-button href="/bookings">Your bookings</c2-link-button><c2-link-button href="/overview">Overview</c2-link-button></div>
      </c2-status-panel>
    </Page>
  )
}
export function SchedulerOnly({ children }: { children: ReactNode }) {
  const me = useMe()
  return me.user.role === 'scheduler' ? <>{children}</> : <Forbidden reason="schedulers" />
}
// Maps a failed record request to the matching system page; other failures fall through to the caller.
export function recordProblem(error: unknown, what: string): ReactNode | null {
  if (!(error instanceof ApiError)) return null
  if (error.status === 404) return <NotFound what={what} />
  if (error.status === 403) return <Forbidden reason={error.code === 'schedulers-only' ? 'schedulers' : 'carrier'} />
  return null
}
export function RouteError() {
  const error = useRouteError() as Error
  return (
    <div className="boot">
      <c2-status-panel status="error" heading="This screen stopped working" description={`${error?.message ?? 'Unexpected error'}. Reload to continue; nothing you saved is lost.`}>
        <c2-button slot="actions" onClick={() => window.location.reload()}>Reload</c2-button>
      </c2-status-panel>
    </div>
  )
}
