// UI language: the user's locale drives <html lang>, which c2n's format, date and number
// components follow, plus a few translated frame labels.
export const LOCALES = [
  { value: 'en', label: 'English' },
  { value: 'fr', label: 'Français' },
  { value: 'vi', label: 'Tiếng Việt' },
  { value: 'ja', label: '日本語' }
]
const STRINGS = {
  en: { queue: 'Queue', routing: 'Routing', handbooks: 'Handbooks', insights: 'Insights', settings: 'Settings', account: 'Account', signOut: 'Sign out', inbox: 'Notifications' },
  fr: { queue: 'File', routing: 'Circuits', handbooks: 'Guides', insights: 'Statistiques', settings: 'Réglages', account: 'Compte', signOut: 'Se déconnecter', inbox: 'Notifications' },
  vi: { queue: 'Hàng đợi', routing: 'Quy trình', handbooks: 'Sổ tay', insights: 'Thống kê', settings: 'Cài đặt', account: 'Tài khoản', signOut: 'Đăng xuất', inbox: 'Thông báo' },
  ja: { queue: 'キュー', routing: 'ルーティング', handbooks: 'ハンドブック', insights: '分析', settings: '設定', account: 'アカウント', signOut: 'サインアウト', inbox: '通知' }
}
let locale = 'en'
export const setLocale = l => { locale = STRINGS[l] ? l : 'en'; document.documentElement.lang = locale }
export const getLocale = () => locale
export const t = key => STRINGS[locale]?.[key] ?? STRINGS.en[key] ?? key
export const fmtDate = (value, opts = { dateStyle: 'medium' }) => value ? new Intl.DateTimeFormat(locale, opts).format(new Date(value)) : '—'
export const fmtMoney = cents => cents === null || cents === undefined ? '—' : new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR' }).format(cents / 100)
export const fmtNumber = n => new Intl.NumberFormat(locale).format(n)
