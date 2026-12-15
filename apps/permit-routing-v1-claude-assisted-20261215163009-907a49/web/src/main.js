// Application root: the c2 app frame (shell, header, side and bottom navigation, inbox, toasts),
// the route table and the session bootstrap. Screens are loaded on demand (code splitting).
import '@c2n/components/theme.css'
import './style.css'
import '@c2n/components/app-shell'
import '@c2n/components/app-shell/app-shell-toggle'
import '@c2n/components/header'
import '@c2n/components/list'
import '@c2n/components/list-item'
import '@c2n/components/bottom-nav'
import '@c2n/components/icon-button'
import '@c2n/components/button'
import '@c2n/components/indicator'
import '@c2n/components/menu'
import '@c2n/components/avatar'
import '@c2n/components/sheet'
import '@c2n/components/notification-center'
import '@c2n/components/toast'
import '@c2n/components/banner'
import '@c2n/components/progress/navigation-progress'
import '@c2n/components/status-panel'
import '@c2n/components/skeleton'
import '@c2n/feather-icons/icons/inbox.js'
import '@c2n/feather-icons/icons/bell.js'
import '@c2n/feather-icons/icons/git-branch.js'
import '@c2n/feather-icons/icons/book-open.js'
import '@c2n/feather-icons/icons/bar-chart-2.js'
import '@c2n/feather-icons/icons/settings.js'
import '@c2n/feather-icons/icons/user.js'
import '@c2n/feather-icons/icons/layers.js'
import '@c2n/feather-icons/icons/log-out.js'
import '@c2n/feather-icons/icons/file-plus.js'
import { html, nothing } from 'lit'
import { AppElement, store, router, navigate, isReviewer, toast } from './lib/app.js'
import { api, onUnauthenticated, activity } from './lib/api.js'

const routes = [
  { path: '/sign-in', tag: 'app-sign-in', load: () => import('./pages/sign-in.js'), public: true },
  { path: '/queue', tag: 'app-queue', load: () => import('./pages/queue.js'), nav: 'queue' },
  { path: '/permit-types', tag: 'app-permit-types', load: () => import('./pages/permit-types.js'), nav: 'routing' },
  { path: '/permit-types/:id/routing', tag: 'app-routing', load: () => import('./pages/routing.js'), nav: 'routing' },
  { path: '/permit-types/:id/routing/edit', tag: 'app-routing', load: () => import('./pages/routing.js'), nav: 'routing' },
  { path: '/permit-types/:id/handbook', tag: 'app-handbook', load: () => import('./pages/handbook.js'), nav: 'handbooks' },
  { path: '/permit-types/:id/settings', tag: 'app-permit-type', load: () => import('./pages/permit-type.js'), nav: 'routing' },
  { path: '/handbooks', tag: 'app-permit-types', load: () => import('./pages/permit-types.js'), nav: 'handbooks' },
  { path: '/applications/new', tag: 'app-new-application', load: () => import('./pages/new-application.js'), nav: 'queue' },
  { path: '/insights', tag: 'app-insights', load: () => import('./pages/insights.js'), nav: 'insights' },
  { path: '/settings', tag: 'app-settings', load: () => import('./pages/settings.js'), nav: 'settings' },
  { path: '/account', tag: 'app-account', load: () => import('./pages/account.js'), nav: 'account' }
].map(r => ({ ...r, pattern: new URLPattern({ pathname: r.path }) }))

const SESSION_IDLE_MS = 8 * 60 * 60 * 1000
const SESSION_WARN_MS = 10 * 60 * 1000

class AppRoot extends AppElement {
  static properties = { route: { state: true }, params: { state: true }, inbox: { state: true }, booting: { state: true }, failed: { state: true }, expiring: { state: true } }
  constructor() {
    super()
    this.route = null; this.params = {}; this.inbox = []; this.booting = true; this.failed = null; this.expiring = false
  }

  connectedCallback() {
    super.connectedCallback()
    onUnauthenticated.handler = () => { if (location.pathname !== '/sign-in') { store.setMe(null); navigate(`/sign-in?next=${encodeURIComponent(location.pathname + location.search)}`, { replace: true, force: true }) } }
    router.addEventListener('change', () => this.resolve())
    addEventListener('popstate', () => this.resolve())
    // Same-origin links (also inside c2 shadow roots) navigate without a reload.
    addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const anchor = event.composedPath().find(n => n instanceof HTMLAnchorElement && n.href)
      if (!anchor || anchor.target === '_blank' || anchor.hasAttribute('download')) return
      const url = new URL(anchor.href)
      if (url.origin !== location.origin || url.pathname.startsWith('/api/')) return
      event.preventDefault()
      navigate(url.href)
    })
    this.sessionTimer = setInterval(() => { this.expiring = !!store.me && Date.now() - activity.last > SESSION_IDLE_MS - SESSION_WARN_MS }, 30000)
    this.boot()
  }

  async boot() {
    try {
      if (location.pathname !== '/sign-in') store.setMe(await api('/api/me'))
    } catch (error) {
      if (error.status !== 401) this.failed = error
    }
    this.booting = false
    if (location.pathname === '/') navigate('/queue', { replace: true, force: true })
    else this.resolve()
    if (store.me) this.loadInbox()
    this.inboxTimer = setInterval(() => store.me && this.loadInbox(), 60000)
  }

  async loadInbox() {
    try {
      const { items, unread } = await api('/api/notifications')
      this.inbox = items
      if (store.me) { store.me.unread = unread; this.requestUpdate() }
    } catch {}
  }

  async resolve() {
    if (this.booting) return
    if (location.pathname === '/') return navigate('/queue', { replace: true, force: true })
    const route = routes.find(r => r.pattern.test({ pathname: location.pathname }))
    if (route && !route.public && !store.me) return navigate(`/sign-in?next=${encodeURIComponent(location.pathname + location.search)}`, { replace: true, force: true })
    const progress = this.querySelector('c2-navigation-progress')
    if (!route) { this.pageEl = null; this.route = { tag: 'missing' }; return }
    const params = route.pattern.exec({ pathname: location.pathname }).pathname.groups
    const same = this.route?.tag === route.tag && JSON.stringify(params) === JSON.stringify(this.params)
    if (same) { this.querySelector(route.tag)?.onQueryChange?.(); return }
    progress?.start()
    try { await route.load() } catch (error) { this.failed = error }
    this.params = params
    const el = document.createElement(route.tag)
    el.params = params
    this.pageEl = el
    this.route = route
    await this.updateComplete
    progress?.done()
    document.querySelector('#main-content')?.focus?.({ preventScroll: true })
  }

  async signOut() {
    try { await api('/api/auth/sign-out', { method: 'POST', body: {} }) } catch {}
    store.setMe(null)
    location.replace('/sign-in')
  }

  openInbox() { this.loadInbox(); this.querySelector('#inbox-sheet').show() }

  async onNotificationClick(event) {
    const n = event.detail.notification
    event.preventDefault()
    if (!n.read) await api('/api/notifications/read', { method: 'POST', body: { ids: [n.id], read: true } }).catch(() => {})
    this.querySelector('#inbox-sheet').close()
    await this.loadInbox()
    if (n.href) navigate(n.href)
  }

  async onReadChange(event) {
    const { ids, read } = event.detail
    try { await api('/api/notifications/read', { method: 'POST', body: { ids: ids.map(Number), read } }); this.loadInbox() } catch (error) { event.preventDefault(); toast({ variant: 'error', message: error.message }) }
  }

  page() {
    if (this.failed) return html`<c2-status-panel status="error" heading="The app could not start" description=${this.failed.message}><c2-button slot="actions" @click=${() => location.reload()}>Reload</c2-button></c2-status-panel>`
    if (!this.route) return html`<c2-skeleton variant="rect" label="Loading"></c2-skeleton>`
    if (this.route.tag === 'missing') return html`<c2-status-panel status="warning" heading="Page not found" description="This address does not match any screen."><c2-button slot="actions" @click=${() => navigate('/queue')}>Back to the queue</c2-button></c2-status-panel>`
    return this.pageEl
  }

  render() {
    if (this.booting) return html`<c2-navigation-progress active label="Loading the app"></c2-navigation-progress>`
    if (!store.me || this.route?.public) return html`<c2-navigation-progress label="Loading"></c2-navigation-progress>${this.route?.public ? this.page() : nothing}<c2-toast-region position="bottom-end" max-visible="3"></c2-toast-region>`
    const me = store.me
    const nav = this.route?.nav
    const items = [
      { key: 'queue', href: '/queue', label: 'Queue', icon: html`<c2-feather-inbox></c2-feather-inbox>` },
      { key: 'routing', href: '/permit-types', label: 'Routing', icon: html`<c2-feather-git-branch></c2-feather-git-branch>` },
      { key: 'handbooks', href: '/handbooks', label: 'Handbooks', icon: html`<c2-feather-book-open></c2-feather-book-open>` },
      { key: 'insights', href: '/insights', label: 'Insights', icon: html`<c2-feather-bar-chart-2></c2-feather-bar-chart-2>` },
      { key: 'settings', href: '/settings', label: 'Settings', icon: html`<c2-feather-settings></c2-feather-settings>` }
    ]
    return html`
      <c2-navigation-progress label="Loading the screen"></c2-navigation-progress>
      <c2-app-shell close-on-navigate navigation-label="Main" tablet-mode="side">
        ${this.expiring ? html`<c2-banner slot="banner" variant="warning" heading="Your session is about to expire" message="You will be signed out after 8 hours without activity.">
          <c2-button slot="actions" @click=${() => api('/api/me').then(() => { this.expiring = false })}>Stay signed in</c2-button></c2-banner>` : nothing}
        <c2-header slot="header" navigation-label="Primary">
          <c2-app-shell-toggle slot="mobile-trigger" aria-label="Open navigation"></c2-app-shell-toggle>
          <a slot="brand" class="brand" href="/queue"><c2-feather-layers></c2-feather-layers><span>Permit routing</span></a>
          <div slot="actions" class="header-actions">
            ${isReviewer() ? html`<c2-icon-button class="hide-phone" tooltip="Register a paper application" aria-label="New application" @click=${() => navigate('/applications/new')}><c2-feather-file-plus></c2-feather-file-plus></c2-icon-button>` : nothing}
            <c2-indicator count=${me.unread ?? 0} max="99" accessible-label=${`${me.unread ?? 0} unread notifications`} tone="danger">
              <c2-icon-button id="inbox-trigger" tooltip=${`Notifications, ${me.unread ?? 0} unread`} aria-label=${`Notifications, ${me.unread ?? 0} unread`} @click=${() => this.openInbox()}><c2-feather-bell></c2-feather-bell></c2-icon-button>
            </c2-indicator>
            <c2-menu placement="bottom-end" aria-label="Account">
              <c2-icon-button slot="trigger" aria-label=${`Account of ${me.name}`} tooltip="Account"><c2-avatar name=${me.name} src=${me.image ?? ''} auto-color></c2-avatar></c2-icon-button>
              <c2-menu-item value="account" @menu-select=${() => navigate('/account')}><c2-feather-user slot="prefix-icon"></c2-feather-user>${me.name}<span slot="description">${me.role === 'designer' ? 'Process designer' : 'Reviewer'} · ${me.email}</span></c2-menu-item>
              <c2-menu-item value="settings" @menu-select=${() => navigate('/settings')}><c2-feather-settings slot="prefix-icon"></c2-feather-settings>Settings</c2-menu-item>
              <c2-menu-item value="sign-out" @menu-select=${() => this.signOut()}><c2-feather-log-out slot="prefix-icon"></c2-feather-log-out>Sign out</c2-menu-item>
            </c2-menu>
          </div>
        </c2-header>
        <c2-list slot="navigation" aria-label="Sections">
          ${items.map(i => html`<c2-list-item href=${i.href} ?current=${nav === i.key} label=${i.label}><span slot="prefix-icon">${i.icon}</span>${i.label}</c2-list-item>`)}
          <c2-list-item href="/account" ?current=${nav === 'account'} label="Account"><span slot="prefix-icon"><c2-feather-user></c2-feather-user></span>Account</c2-list-item>
        </c2-list>
        <div id="main-content" tabindex="-1" class="outlet">${this.page()}</div>
        <div slot="footer" class="bottom-nav-wrap">
          <c2-bottom-nav value=${nav ?? ''} label-visibility="always">
            ${items.map(i => html`<c2-bottom-nav-item value=${i.key} href=${i.href} label=${i.label} ?current=${nav === i.key}><span slot="icon">${i.icon}</span></c2-bottom-nav-item>`)}
          </c2-bottom-nav>
        </div>
      </c2-app-shell>
      <c2-sheet id="inbox-sheet" side="right" label="Notifications">
        <span slot="title">Notifications</span>
        <c2-notification-center .notifications=${this.inbox.map(n => ({ id: n.id, title: n.title, body: n.body, time: n.time, read: n.read, href: n.href }))}
          @notification-click=${e => this.onNotificationClick(e)} @read-change=${e => this.onReadChange(e)}>
          <c2-status-panel slot="empty" status="empty" heading="No notifications" description="Publications and assignments appear here."></c2-status-panel>
        </c2-notification-center>
      </c2-sheet>
      <c2-toast-region position="bottom-end" max-visible="3"></c2-toast-region>`
  }
}
customElements.define('app-root', AppRoot)
window.__app = { store, navigate }
