// Headings of a Markdown handbook (outline, step sections) and the slice of one section.
const headingRe = /^(#{1,6})\s+(.+?)\s*#*\s*$/

export function headings(markdown = '') {
  const out = []
  let fenced = false
  for (const line of markdown.split('\n')) {
    if (/^```/.test(line)) fenced = !fenced
    if (fenced) continue
    const m = headingRe.exec(line)
    if (m) out.push({ level: m[1].length, text: m[2] })
  }
  return out
}

export function sectionOf(markdown = '', title) {
  if (!title) return null
  const lines = markdown.split('\n')
  let start = -1
  let level = 0
  let fenced = false
  for (let i = 0; i < lines.length; i++) {
    if (/^```/.test(lines[i])) fenced = !fenced
    if (fenced) continue
    const m = headingRe.exec(lines[i])
    if (!m) continue
    if (start < 0 && m[2].trim().toLowerCase() === title.trim().toLowerCase()) { start = i; level = m[1].length; continue }
    if (start >= 0 && m[1].length <= level) return lines.slice(start, i).join('\n').trim()
  }
  return start >= 0 ? lines.slice(start).join('\n').trim() : null
}
