// Who is signed in, their settings (regional format, clock, scheme) and live unread counts.
import { createContext, useContext, useEffect, useMemo } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './api'

export type Settings = { locale: string; hour12: boolean; scheme: 'system' | 'light' | 'dark'; emails: { requested: boolean; confirmed: boolean; declined: boolean; moved: boolean } }
export type Me = {
  user: { id: string; name: string; email: string; image: string | null; role: 'scheduler' | 'carrier'; carrierId: number | null; carrierName: string | null }
  settings: Settings; unread: { messages: number; notifications: number }; siteTz: string; sessionId: string
}
const Ctx = createContext<Me | null>(null)
export const SessionProvider = Ctx.Provider
export const useMe = () => useContext(Ctx)!
export const useMeQuery = () => useQuery({ queryKey: ['me'], queryFn: ({ signal }) => api<Me>('/me', { signal, quiet401: true }), retry: false, staleTime: 30_000 })

export function applyScheme(scheme: Settings['scheme']) {
  const dark = scheme === 'dark' || (scheme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
}
export function applyLocale(locale: string) { document.documentElement.lang = locale }

// Preview of unsaved settings (the settings screen applies choices immediately, the save bar persists them).
export function useSetMe() {
  const client = useQueryClient()
  return (patch: Partial<Me>) => client.setQueryData<Me>(['me'], old => (old ? { ...old, ...patch } : old))
}

export function useFmt() {
  const { settings, siteTz } = useMe()
  return useMemo(() => {
    const { locale, hour12 } = settings
    const time = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', hour12, timeZone: siteTz })
    const day = new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short', timeZone: siteTz })
    // A day in another year than this one says its year, so a booking mistyped a year ahead or one from long ago is not read as this year's.
    const dayYear = new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: siteTz })
    const yearOf = new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: siteTz })
    const thisYear = yearOf.format(new Date())
    const d = (iso: string | Date) => (yearOf.format(new Date(iso)) === thisYear ? day : dayYear).format(new Date(iso))
    const dayLong = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: siteTz })
    const full = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12, timeZone: siteTz })
    const money = new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR' })
    const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 3 })
    const t = (iso: string | Date) => time.format(new Date(iso))
    return {
      locale, hour12, siteTz,
      time: t,
      day: d,
      otherYear: (iso: string | Date) => yearOf.format(new Date(iso)) !== thisYear,
      dayLong: (iso: string | Date) => dayLong.format(new Date(iso)),
      full: (iso: string | Date) => full.format(new Date(iso)),
      window: (start: string, end: string) => `${t(start)}–${t(end)}`,
      dayWindow: (start: string, end: string) => `${d(start)} ${t(start)}–${t(end)}`,
      money: (value: number) => money.format(value),
      number: (value: number) => number.format(value)
    }
  }, [settings, siteTz])
}

export function useApplySettings(settings: Settings | undefined) {
  useEffect(() => {
    if (!settings) { applyScheme('system'); return }
    applyScheme(settings.scheme)
    applyLocale(settings.locale)
    const media = matchMedia('(prefers-color-scheme: dark)')
    const follow = () => applyScheme(settings.scheme)
    media.addEventListener('change', follow)
    return () => media.removeEventListener('change', follow)
  }, [settings?.scheme, settings?.locale])
}
