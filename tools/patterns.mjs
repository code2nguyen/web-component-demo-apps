// Finds UI patterns an app repeats on top of c2n, as evidence for proposing new
// c2n components: the same markup composition written in several places, and
// app-level wrapper components around c2n elements reused across files.
import { readFile, readdir } from 'node:fs/promises'
import { basename, extname, join, relative } from 'node:path'
import { backendPath, skipDirs, testPath } from './stack.mjs'

const fail = message => { throw new Error(message) }
const uiFile = /\.(m?[jt]sx?|svelte|vue|astro|html)$/
const voidTags = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'])
const ignoredTags = new Set(['template', 'slot', 'script', 'style', 'svg', 'path', 'g', 'circle', 'rect', 'line', 'polyline', 'polygon', 'defs', 'use', 'html', 'head', 'body', 'fragment', 'Fragment'])

export async function uiSources(app) {
  const files = []
  async function visit(path) {
    for (const entry of await readdir(path, { withFileTypes: true })) {
      const file = join(path, entry.name)
      if (entry.isDirectory()) { if (!skipDirs.has(entry.name) && !['acceptance', 'review'].includes(entry.name) && !entry.name.startsWith('.')) await visit(file); continue }
      const rel = relative(app, file).split('\\').join('/')
      if (!uiFile.test(entry.name) || /\.(config|d)\.[^/]+$/.test(entry.name) || testPath.test(rel) || backendPath.test(rel)) continue
      files.push({ rel, text: await readFile(file, 'utf8') })
    }
  }
  await visit(app)
  return files
}

// A tolerant tag scanner for HTML, JSX, Svelte and Vue templates and template
// strings: it records each element with its direct children, not a full parse.
function elements(text) {
  const found = []
  const stack = []
  const tag = /<(\/?)([A-Za-z][\w.-]*)((?:\s(?:[^<>"'{}]|"[^"]*"|'[^']*'|\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\})*)?)(\/?)>/g
  let match
  while ((match = tag.exec(text))) {
    const [, closing, name, , selfClosing] = match
    if (ignoredTags.has(name)) continue
    if (closing) {
      const at = stack.map(n => n.name).lastIndexOf(name)
      if (at >= 0) stack.length = at
      continue
    }
    const node = { name, children: [], line: text.slice(0, match.index).split('\n').length }
    stack.at(-1)?.children.push(node)
    found.push(node)
    if (!selfClosing && !voidTags.has(name.toLowerCase())) stack.push(node)
  }
  return found
}

const isC2 = name => name.startsWith('c2-')
const shape = (node, depth = 2) => depth === 0 || !node.children.length ? node.name : `${node.name}(${node.children.map(child => shape(child, depth - 1)).join(',')})`
const tagsIn = node => [node.name, ...node.children.flatMap(tagsIn)]

export async function detectPatterns(app, { minRepeats = 3, limit = 15 } = {}) {
  const files = await uiSources(app)
  const markup = new Map()
  for (const file of files) {
    for (const node of elements(file.text)) {
      const tags = tagsIn(node)
      // A composition worth a component: at least three elements, two of them c2n.
      if (tags.length < 3 || tags.filter(isC2).length < 2 || tags.length > 40) continue
      const key = shape(node)
      const entry = markup.get(key) ?? { kind: 'repeated-markup', signature: key, c2Tags: [...new Set(tags.filter(isC2))].sort(), occurrences: [] }
      entry.occurrences.push({ file: file.rel, line: node.line })
      markup.set(key, entry)
    }
  }
  // Drop compositions that only repeat because a larger repeated one contains them.
  const repeated = [...markup.values()].filter(e => e.occurrences.length >= minRepeats)
  const kept = repeated.filter(e => !repeated.some(other => other !== e && other.signature.includes(e.signature) && other.occurrences.length >= e.occurrences.length))

  const wrappers = []
  for (const file of files) {
    const c2 = [...new Set([...file.text.matchAll(/<(c2-[\w-]+)/g)].map(m => m[1]))].sort()
    if (c2.length < 2) continue
    const defined = [...file.text.matchAll(/customElements\.define\(\s*['"]([\w-]+)['"]/g)].map(m => m[1])
    const stem = basename(file.rel, extname(file.rel))
    if (['index', 'main', 'app', 'App', 'page', '+page', '+layout', 'layout'].includes(stem)) continue
    const names = defined.length ? defined : [stem]
    for (const name of names) {
      const usage = new RegExp(`<${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[\\s/>]`)
      const users = files.filter(other => other !== file && usage.test(other.text))
      const uses = users.reduce((sum, other) => sum + other.text.split(usage).length - 1, 0)
      if (users.length >= 2 || uses >= minRepeats) wrappers.push({ kind: 'wrapper-component', signature: `${name} wraps ${c2.join(', ')}`, c2Tags: c2, definedIn: file.rel, occurrences: users.map(other => ({ file: other.rel, line: other.text.split(usage)[0].split('\n').length })), uses })
    }
  }
  const candidates = [...wrappers, ...kept]
    .sort((a, b) => (b.uses ?? b.occurrences.length) * b.c2Tags.length - (a.uses ?? a.occurrences.length) * a.c2Tags.length)
    .slice(0, limit)
  return { files: files.length, candidates }
}

// Tag names c2n already ships, from the installed package's custom-elements manifest.
export async function c2nTags(app) {
  const roots = [app]
  for (const entry of await readdir(app, { withFileTypes: true }).catch(() => [])) if (entry.isDirectory() && !skipDirs.has(entry.name) && !entry.name.startsWith('.')) roots.push(join(app, entry.name))
  for (const base of roots) {
    const manifest = await readFile(join(base, 'node_modules', '@c2n', 'components', 'custom-elements.json'), 'utf8').then(JSON.parse, () => null)
    if (!manifest) continue
    return new Set((manifest.modules ?? []).flatMap(m => m.declarations ?? []).map(d => d.tagName).filter(Boolean))
  }
  return null
}

// A proposal for a new c2n component, grounded in code the app repeated.
export async function componentProposalErrors(app, ai) {
  const errors = []
  const proposals = ai.componentProposals
  if (!Array.isArray(proposals)) return ['ai.json componentProposals must be a list (empty when nothing repeated)']
  const exists = await c2nTags(app)
  const candidates = ai.repeatedPatterns?.candidates ?? []
  if (candidates.length && !proposals.length && !ai.componentProposalsNote?.trim()) errors.push(`The app repeats ${candidates.length} c2n composition(s) (see ai.json repeatedPatterns, first: ${candidates[0].signature}); propose a new c2n component in componentProposals or explain in componentProposalsNote why none is warranted`)
  for (const p of proposals) {
    const label = p?.name ?? 'component proposal'
    if (!/^c2-[a-z0-9]+(-[a-z0-9]+)*$/.test(p?.name ?? '')) { errors.push(`Component proposal name ${label} must be a c2- tag name such as c2-filter-bar`); continue }
    if (exists?.has(p.name)) errors.push(`${p.name} already exists in c2n; record changes to it in improvementProposals instead`)
    for (const field of ['summary', 'pattern', 'whyNotComposition', 'priority']) if (!String(p[field] ?? '').trim()) errors.push(`${p.name} needs ${field}`)
    if (!Array.isArray(p.replaces) || !p.replaces.length) errors.push(`${p.name} needs replaces: the c2n components and libraries it would combine`)
    const api = p.api ?? {}
    if (!['properties', 'events', 'slots', 'parts'].some(key => Array.isArray(api[key]) && api[key].length)) errors.push(`${p.name} needs an api sketch with properties, events, slots or parts`)
    const places = Array.isArray(p.occurrences) ? p.occurrences : []
    if (places.length < 2) errors.push(`${p.name} needs at least two occurrences ({ file, line }) of the repeated pattern in this app`)
    for (const place of places) {
      if (!place?.file) { errors.push(`${p.name} occurrences need a file`); continue }
      const text = await readFile(join(app, place.file), 'utf8').catch(() => null)
      if (text === null) errors.push(`${p.name} occurrence ${place.file} does not exist`)
      else if (place.line && place.line > text.split('\n').length) errors.push(`${p.name} occurrence ${place.file}:${place.line} is past the end of the file`)
    }
  }
  return errors
}
