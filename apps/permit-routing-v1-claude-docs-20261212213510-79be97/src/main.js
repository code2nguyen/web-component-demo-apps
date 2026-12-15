import '@c2n/components/theme.css'
import './style.css'
import '@c2n/components/app-shell'
import '@c2n/components/app-shell/app-shell-toggle'
import '@c2n/components/header'
import '@c2n/components/bottom-nav'
import '@c2n/components/bottom-nav/bottom-nav-item'
import '@c2n/components/list-item'
import '@c2n/components/side-nav'
import '@c2n/components/toast'
import '@c2n/components/progress/navigation-progress'
import '@c2n/components/banner'
import '@c2n/components/button'
import '@c2n/components/icon-button'
import '@c2n/components/tooltip'
import '@c2n/components/indicator'
import '@c2n/components/overlay'
import '@c2n/components/notification-center'
import '@c2n/components/menu'
import '@c2n/components/menu/menu-item'
import '@c2n/components/avatar'
import '@c2n/components/status-panel'
import '@c2n/components/link-button'
import '@c2n/components/skeleton'
import '@c2n/components/confirm-dialog'
import { html, render, nothing } from 'lit-html'
import { api, onUnauthorized, resetCsrf } from './lib/api.js'
import { route, start, navigate, currentRoute } from './lib/router.js'
import { setLocale, t } from './lib/i18n.js'
import { icons } from './lib/icons.js'
import { progress, errorPanel } from './lib/ui.js'
import { session } from './lib/session.js'

const app = document.querySelector('#app')

route('/sign-in', () => import('./views/sign-in.js'))
route('/', async () => ({ default: () => { navigate('/queue', { replace: true, force: true }); return () => {} } }))
route('/queue', () => import('./views/queue.js'))
route('/applications/new', () => import('./views/new-application.js'))
route('/routing', () => import('./views/permit-types.js'))
route('/handbook', () => import('./views/permit-types.js'))
route('/routing/:id', () => import('./views/routing.js'))
route('/routing/:id/edit', () => import('./views/routing.js'))
route('/routing/:id/v/:version', () => import('./views/routing.js'))
route('/handbook/:id', () => import('./views/handbook.js'))
route('/handbook/:id/edit', () => import('./views/handbook.js'))
route('/permit-types/:id/settings', () => import('./views/permit-type-settings.js'))
route('/insights', () => import('./views/insights.js'))
route('/settings', () => import('./views/settings.js'))
route('/account', () => import('./views/account.js'))

let cleanup = null
let navId = 0
const NAV = [
  { key: 'queue', href: '/queue', icon: icons.inbox },
  { key: 'routing', href: '/routing', icon: icons.flow },
  { key: 'handbooks', href: '/handbook', icon: icons.book },
  { key: 'insights', href: '/insights', icon: icons.chart },
  { key: 'settings', href: '/settings', icon: icons.settings }
]
const section = () => {
  const p = location.pathname
  if (p.startsWith('/routing') || p.startsWith('/permit-types')) return 'routing'
  if (p.startsWith('/handbook')) return 'handbooks'
  if (p.startsWith('/insights')) return 'insights'
  if (p.startsWith('/settings')) return 'settings'
  if (p.startsWith('/account')) return 'account'
  return 'queue'
}

let inboxOpen = false
let inboxClosedAt = 0
// c2-icon-button has no popovertarget/commandfor, so it toggles the c2-overlay itself; a click that just
// light-dismissed the overlay (pointerdown outside it) must not reopen it.
function toggleInbox() {
  const overlay = document.querySelector('#inbox-overlay')
  if (!overlay || performance.now() - inboxClosedAt < 300) return
  overlay.togglePopover()
}
async function openNotification(e) {
  const n = e.detail.notification
  e.preventDefault()
  if (!n.read) { await api('/api/notifications/read', { method: 'POST', body: { ids: [n.id], read: true } }).catch(() => {}); await session.loadNotifications() }
  document.querySelector('#inbox-overlay')?.hidePopover?.()
  if (n.href) navigate(n.href)
}
async function readChange(e) {
  e.preventDefault()
  await api('/api/notifications/read', { method: 'POST', body: { ids: e.detail.ids, read: e.detail.read } }).catch(() => {})
  await session.loadNotifications()
}
async function signOut() {
  await api('/api/auth/sign-out', { method: 'POST', body: {} }).catch(() => {})
  resetCsrf()
  session.user = null
  navigate('/sign-in', { force: true, replace: true })
}

// The avatar shows these initials, so the button's accessible name starts with them (label in name).
const initials = name => String(name ?? '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map(w => [...w][0].toUpperCase()).join('')

function shell() {
  const user = session.user
  const current = section()
  const notifications = session.notifications.items.map(n => ({ id: n.id, title: n.title, body: n.body ?? '', time: n.created_at, read: !!n.read_at, href: n.href ?? undefined }))
  const unread = session.notifications.unread
  const expiring = session.expiringInMinutes()
  return html`
  <c2-navigation-progress label="Loading screen"></c2-navigation-progress>
  <c2-app-shell desktop-mode="side" tablet-mode="side">
    ${!navigator.onLine ? html`<c2-banner slot="banner" variant="warning" heading="You are offline" message="Changes cannot be saved until the connection is back. What you type stays on screen."></c2-banner>` : nothing}
    ${expiring !== null ? html`<c2-banner slot="banner" variant="warning" heading="Your session is about to expire" message=${`You will be signed out in about ${expiring} minute${expiring === 1 ? '' : 's'} of inactivity.`} data-testid="session-banner">
        <c2-button slot="actions" @click=${() => session.refresh()}>Stay signed in</c2-button></c2-banner>` : nothing}
    <c2-header slot="header" sticky>
      <a slot="brand" class="brand" href="/queue" aria-label="Permit routing studio"><span class="brand-mark" aria-hidden="true">▚</span><span class="brand-name">Permit routing studio</span></a>
      <div slot="actions" class="header-actions">
        <c2-indicator count=${unread} accessible-label=${`${unread} unread notifications`} ?invisible=${!unread}>
          <c2-icon-button id="inbox-trigger" aria-label=${`${t('inbox')}, ${unread} unread`} tooltip=${t('inbox')} @click=${toggleInbox} data-testid="inbox-trigger">${icons.bell}</c2-icon-button>
        </c2-indicator>
        <c2-overlay id="inbox-overlay" anchor="inbox-trigger" placement="bottom-end" @toggle=${e => { inboxOpen = e.newState === 'open'; if (!inboxOpen) inboxClosedAt = performance.now(); if (inboxOpen) session.loadNotifications() }}>
          <div class="inbox-panel">
            <c2-notification-center data-own-links label=${t('inbox')} .notifications=${notifications} @notification-click=${openNotification} @read-change=${readChange}>
              <c2-status-panel slot="empty" heading="No notifications yet" description="Publications and assignments will show up here." status="neutral" heading-level="3"></c2-status-panel>
            </c2-notification-center>
          </div>
        </c2-overlay>
        <c2-menu placement="bottom-end" @menu-select=${e => { const v = e.detail.value ?? e.detail.item?.value; if (v === 'signout') signOut(); else if (v) navigate(v) }}>
          <c2-icon-button slot="trigger" aria-label=${`${initials(user.name)}, account menu for ${user.name}`} tooltip="Account" data-testid="account-menu">
            <c2-avatar name=${user.name} src=${user.image || nothing} auto-color initial-count="2"></c2-avatar>
          </c2-icon-button>
          <c2-menu-item value="/account">${t('account')}</c2-menu-item>
          <c2-menu-item value="/settings">${t('settings')}</c2-menu-item>
          <c2-menu-item value="signout">${t('signOut')}</c2-menu-item>
        </c2-menu>
      </div>
    </c2-header>
    <c2-side-nav class="frame-nav" opened desktop-mode="side" tablet-mode="side">
      <div slot="side-nav-content" class="side-nav" role="navigation" aria-label="Main navigation">
        ${NAV.map(item => html`<c2-list-item href=${item.href} ?current=${current === item.key}>
          <span slot="prefix-icon">${item.icon}</span>${t(item.key)}</c2-list-item>`)}
        <div class="nav-role">Signed in as ${user.role}</div>
      </div>
      <div id="outlet" class="outlet"></div>
    </c2-side-nav>
    <c2-bottom-nav slot="footer" class="bottom-nav" value=${current} aria-label="Main">
      ${NAV.map(item => html`<c2-bottom-nav-item value=${item.key} href=${item.href} label=${t(item.key)}><span slot="icon">${item.icon}</span></c2-bottom-nav-item>`)}
    </c2-bottom-nav>
  </c2-app-shell>
  <c2-toast-region position="bottom-center" max-visible="3"></c2-toast-region>`
}

export function renderShell() {
  if (!session.user) return
  render(shell(), app)
}
session.onChange = () => { setLocale(session.user?.locale ?? 'en'); renderShell() }
window.addEventListener('online', renderShell)
window.addEventListener('offline', renderShell)
onUnauthorized(() => {
  if (location.pathname === '/sign-in') return
  session.user = null
  navigate(`/sign-in?next=${encodeURIComponent(location.pathname + location.search)}`, { force: true, replace: true })
})

async function show(match) {
  const id = ++navId
  cleanup?.()
  cleanup = null
  if (!match) {
    renderShell()
    const view = document.createElement('div')
    document.querySelector('#outlet')?.replaceChildren(view)
    render(errorPanel({ status: 404, message: 'This address does not exist.' }), view)
    return
  }
  if (match.pattern === '/sign-in') {
    session.user = null
    render(nothing, app)
    const mod = await match.load()
    if (id !== navId) return
    cleanup = mod.default(app, match.params)
    return
  }
  if (!session.user) {
    try { await session.load() } catch {
      if (location.pathname === '/sign-in') return
      navigate(`/sign-in?next=${encodeURIComponent(location.pathname + location.search)}`, { force: true, replace: true })
      return
    }
  }
  if (id !== navId) return
  renderShell()
  progress.start()
  const outlet = document.querySelector('#outlet')
  try {
    const mod = await match.load()
    if (id !== navId) return
    const view = document.createElement('div')
    view.className = 'view'
    outlet.replaceChildren(view)
    cleanup = mod.default(view, match.params, { pattern: match.pattern })
    window.scrollTo(0, 0)
  } catch (error) {
    console.warn(error)
    const view = document.createElement('div')
    outlet.replaceChildren(view)
    render(errorPanel(error, () => show(currentRoute())), view)
  } finally { progress.done() }
}

setInterval(() => { if (session.user) renderShell() }, 60000)
start(show)
