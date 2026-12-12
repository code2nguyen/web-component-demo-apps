// Handbook glue: heading slugs and the section of a Markdown handbook linked to a step.
export const slugify = text => String(text ?? '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/<[^>]*>/g, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '')

export function headings(markdown) {
  const out = []
  let fence = false
  for (const line of String(markdown ?? '').split('\n')) {
    if (/^\s*```/.test(line)) fence = !fence
    if (fence) continue
    const m = /^(#{1,3})\s+(.+?)\s*#*\s*$/.exec(line)
    if (m) out.push({ level: m[1].length, text: m[2].replace(/[*_`]/g, ''), id: slugify(m[2]) })
  }
  const seen = new Map()
  for (const h of out) { const n = seen.get(h.id) ?? 0; seen.set(h.id, n + 1); if (n) h.id = `${h.id}-${n}` }
  return out
}

export function sectionOf(markdown, slug) {
  if (!slug) return null
  const lines = String(markdown ?? '').split('\n')
  let start = -1
  let level = 0
  for (let i = 0; i < lines.length; i++) {
    const m = /^(#{1,6})\s+(.+?)\s*$/.exec(lines[i])
    if (!m) continue
    if (start === -1 && slugify(m[2]).startsWith(slug)) { start = i; level = m[1].length; continue }
    if (start !== -1 && m[1].length <= level) return lines.slice(start, i).join('\n')
  }
  return start === -1 ? null : lines.slice(start).join('\n')
}
