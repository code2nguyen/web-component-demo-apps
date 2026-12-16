// Carrier search for the pickers. The 640 names are loaded once and matched in the browser, so that the list
// follows the typing without a round trip; the server stays the fallback (list not loaded, or nothing matched
// after folding a character the browser folds differently from PostgreSQL's unaccent).
import { api, qs } from './api'

export type CarrierHit = { id: number; name: string; city: string | null; key?: string }

let all: Promise<CarrierHit[]> | null = null
export const loadCarriers = () => (all ??= api<CarrierHit[]>('/carriers?all=1').catch(error => { all = null; throw error }))

const LETTERS: Record<string, string> = { ł: 'l', ı: 'i', đ: 'd', ø: 'o', ß: 'ss', æ: 'ae', œ: 'oe' }
const fold = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[łıđøßæœ]/g, letter => LETTERS[letter]).trim()

export async function searchCarriers(query: string, signal?: AbortSignal): Promise<CarrierHit[]> {
  const term = fold(query)
  try {
    const rows = await loadCarriers()
    const hits = rows.filter(row => (row.key ?? '').includes(term))
    if (hits.length) return hits.sort((a, b) => Number(b.key!.startsWith(term)) - Number(a.key!.startsWith(term)) || a.key!.localeCompare(b.key!) || a.id - b.id).slice(0, 30)
  } catch { /* fall through to the server */ }
  return api<CarrierHit[]>(`/carriers${qs({ q: query })}`, { signal })
}
