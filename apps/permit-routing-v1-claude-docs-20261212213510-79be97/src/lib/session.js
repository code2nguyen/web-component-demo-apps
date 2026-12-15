// The signed-in user, their preferences and their inbox, shared by every screen.
import { api } from './api.js'

export const session = {
  user: null,
  expiresAt: null,
  notifications: { items: [], unread: 0 },
  onChange: () => {},
  async load() {
    const me = await api('/api/me')
    this.user = me.user
    this.expiresAt = me.session.expiresAt
    this.onChange()
    this.loadNotifications()
    return this.user
  },
  async refresh() { await this.load() },
  setUser(user) { this.user = user; this.onChange() },
  async loadNotifications() {
    try { this.notifications = await api('/api/notifications'); this.onChange() } catch {}
  },
  expiringInMinutes() {
    if (!this.expiresAt) return null
    const minutes = Math.round((new Date(this.expiresAt).getTime() - Date.now()) / 60000)
    return minutes <= 10 ? Math.max(0, minutes) : null
  },
  get isDesigner() { return this.user?.role === 'designer' },
  get isReviewer() { return this.user?.role === 'reviewer' }
}
