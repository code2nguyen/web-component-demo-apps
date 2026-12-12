// c2n component coverage: which of the library's components a case declares and
// an app really uses, measured against the catalog in benchmark.config.json.
// Without it, even complex trials settle on a dozen basic controls and never
// exercise most of the library.
import { readFile, readdir, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { uiSources } from './patterns.mjs'

const fail = message => { throw new Error(message) }

// Countable components by family, and sub-elements that credit their parent.
export function componentCatalog(config) {
  const settings = config?.components
  if (!settings) return null
  const familyOf = new Map()
  for (const [family, entry] of Object.entries(settings.families)) for (const tag of entry.tags) familyOf.set(tag, family)
  const parts = new Map(Object.entries(settings.parts ?? {}))
  const tier = tag => settings.families[familyOf.get(tag)]?.tier
  return { settings, familyOf, parts, tier, size: familyOf.size }
}

// Components a case commits to: its feature components and the ones serving its experience moments.
export function declaredComponents(caseData) {
  const declared = new Map()
  for (const entry of caseData.ui?.components ?? []) declared.set(entry.tag, { tag: entry.tag, where: entry.requirementIds?.join(', ') ?? '' })
  for (const moment of caseData.ui?.experience ?? []) for (const tag of moment.components ?? []) if (!declared.has(tag)) declared.set(tag, { tag, where: `experience ${moment.moment}` })
  return [...declared.values()]
}

function validateExperience(caseData, config, catalog) {
  const settings = config.components.experience
  if (!settings) return
  const required = levelOf(caseData, config)?.requiredMoments ?? []
  const moments = caseData.ui?.experience
  if (!Array.isArray(moments)) fail(`Case needs ui.experience: for each experience moment (${required.join(', ')}), { moment, where, components } naming where it happens and the c2n component that serves it; see benchmark.config.json components.experience`)
  const ids = new Set(caseData.requirements.map(r => r.id))
  const seen = new Set()
  for (const entry of moments) {
    const moment = settings.moments[entry?.moment]
    if (!moment) fail(`ui.experience moment ${entry?.moment} is unknown; use one of ${Object.keys(settings.moments).join(', ')}`)
    if (seen.has(entry.moment)) fail(`ui.experience declares ${entry.moment} twice`)
    seen.add(entry.moment)
    if (!entry.where?.trim()) fail(`ui.experience ${entry.moment} needs where: the screens and situations where it happens in this product`)
    if (!Array.isArray(entry.components) || !entry.components.length) fail(`ui.experience ${entry.moment} needs components from ${moment.components.join(', ')}`)
    for (const tag of entry.components) if (!moment.components.includes(tag) && !catalog.familyOf.has(tag)) fail(`ui.experience ${entry.moment} names ${tag}, which is not a c2n component`)
    if (!entry.components.some(tag => moment.components.includes(tag))) fail(`ui.experience ${entry.moment} needs one of ${moment.components.join(', ')}`)
    if (entry.requirementIds !== undefined && (!Array.isArray(entry.requirementIds) || entry.requirementIds.some(id => !ids.has(id)))) fail(`ui.experience ${entry.moment} requirementIds must name existing requirements`)
  }
  const missing = required.filter(id => !seen.has(id))
  if (missing.length) fail(`A ${caseData.complexity} case needs ui.experience moments: ${missing.join(', ')}`)
}

export const componentRulesApply = (caseData, config) => Boolean(config?.components) && !(config.components.exemptCases ?? []).includes(caseData.id)
const levelOf = (caseData, config) => config.complexity?.[caseData.complexity]?.components ?? null

// Families a level requires, with the number of components each family contributes.
function summarize(tags, catalog) {
  const byFamily = {}
  for (const tag of tags) byFamily[catalog.familyOf.get(tag)] = (byFamily[catalog.familyOf.get(tag)] ?? 0) + 1
  return { distinct: tags.length, families: Object.keys(byFamily).length, advanced: tags.filter(tag => catalog.tier(tag) === 'advanced').length, byFamily }
}

function thresholdErrors(summary, level, what) {
  const errors = []
  if (summary.distinct < level.minDistinct) errors.push(`${what} ${summary.distinct} distinct c2n components; the level needs at least ${level.minDistinct}`)
  if (summary.families < level.minFamilies) errors.push(`${what} components from ${summary.families} families; the level needs at least ${level.minFamilies}`)
  if (summary.advanced < level.minAdvanced) errors.push(`${what} ${summary.advanced} advanced components; the level needs at least ${level.minAdvanced}`)
  const missing = (level.requiredFamilies ?? []).filter(family => !summary.byFamily[family])
  if (missing.length) errors.push(`${what} no component from required families: ${missing.join(', ')}`)
  return errors
}

export function validateComponents(caseData, config) {
  if (!componentRulesApply(caseData, config)) return
  const catalog = componentCatalog(config)
  const level = levelOf(caseData, config)
  const declared = caseData.ui?.components
  if (!Array.isArray(declared) || !declared.length) fail('Case needs ui.components: the c2n components the product is built from, each { tag, requirementIds, use }; choose them from benchmark.config.json components.families (node tools/trial.mjs plan prints the catalog)')
  const ids = new Set(caseData.requirements.map(r => r.id))
  const seen = new Set()
  for (const entry of declared) {
    const tag = entry?.tag
    if (catalog.parts.has(tag)) fail(`${tag} is part of ${catalog.parts.get(tag)}; declare ${catalog.parts.get(tag)} instead`)
    if (!catalog.familyOf.has(tag)) fail(`ui.components names ${tag ?? 'an entry without tag'}, which is not in the c2n catalog of benchmark.config.json components.families`)
    if (seen.has(tag)) fail(`ui.components declares ${tag} twice`)
    seen.add(tag)
    if (!entry.use?.trim()) fail(`ui.components ${tag} needs use: the job it does in this product`)
    if (!entry.requirementIds?.length || entry.requirementIds.some(id => !ids.has(id))) fail(`ui.components ${tag} needs requirementIds naming existing requirements`)
    if (entry.source !== undefined && !['rotation', 'ai'].includes(entry.source)) fail(`ui.components ${tag} source must be "rotation" or "ai"`)
  }
  validateExperience(caseData, config, catalog)
  if (level) {
    const errors = thresholdErrors(summarize(declaredComponents(caseData).map(d => d.tag), catalog), level, `A ${caseData.complexity} case declares`)
    if (errors.length) fail(errors.join('; '))
  }
  // Components the plan rotated in must be built, unless swapped for one of the same family.
  const focus = caseData.origin?.componentFocus ?? []
  const swaps = caseData.origin?.componentFocusSwaps ?? []
  if (!Array.isArray(focus) || !Array.isArray(swaps)) fail('origin.componentFocus and origin.componentFocusSwaps must be lists')
  if (swaps.length > Math.floor(focus.length / 3)) fail(`At most ${Math.floor(focus.length / 3)} of ${focus.length} focus components may be swapped`)
  for (const swap of swaps) {
    if (!focus.includes(swap?.from) || !catalog.familyOf.has(swap?.to) || catalog.familyOf.get(swap.from) !== catalog.familyOf.get(swap.to) || !swap.rationale?.trim()) fail('Each componentFocusSwaps entry needs from (a focus component), to (a component of the same family) and rationale')
    if (focus.includes(swap.to)) fail(`componentFocusSwaps ${swap.from} → ${swap.to}: ${swap.to} is already a focus component`)
  }
  for (const tag of focus) {
    const required = swaps.find(swap => swap.from === tag)?.to ?? tag
    const entry = declared.find(item => item.tag === required)
    if (!entry || entry.source !== 'rotation') fail(`The plan rotated in ${required}${required !== tag ? ` (swapped for ${tag})` : ''}; declare it in ui.components with source "rotation" and requirements that exercise its specialized behaviour`)
  }
}

export function renderComponents(caseData, config) {
  const declared = caseData.ui?.components
  if (!Array.isArray(declared) || !declared.length) return ''
  const catalog = componentCatalog(config)
  const groups = new Map()
  for (const entry of declared) {
    const family = catalog?.familyOf.get(entry.tag) ?? 'other'
    groups.set(family, [...(groups.get(family) ?? []), entry])
  }
  const lines = [...groups].map(([family, entries]) => `- ${catalog?.settings.families[family]?.label ?? family}: ${entries.map(e => `\`${e.tag}\`${e.source === 'rotation' ? ' (focus)' : ''} — ${e.use} (${e.requirementIds.join(', ')})`).join('; ')}`).join('\n')
  const settings = config.components?.experience
  const experience = (caseData.ui?.experience ?? []).map(e => `- **${e.moment}** — ${settings?.moments[e.moment]?.when ?? ''}. Here: ${e.where} Use ${e.components.map(tag => `\`${tag}\``).join(', ')}.`).join('\n')
  const experienceSection = experience ? `\n### Experience moments\n\nThese moments are part of the requirements even where a requirement does not name them. Build each with its c2n component wherever it occurs, not only in the first place listed, and test it in the workflow that reaches it (force slow, empty and failing responses where needed).\n\n${experience}\n` : ''
  return `## c2n components to build with\n\nThe product is specified around these c2n components. Build each one into the workflow that names it and exercise its specialized behaviour (not only render it). A component marked focus was rotated in so the benchmark covers the whole library; give it a real role. Use any other suitable c2n component as well. If a declared component cannot meet the requirement, keep a working alternative and record \`{ tag, reason, alternative, evidence }\` in ai.json.componentFallbacks with the reproducible limitation; that gap is a benchmark finding. Do not replace a declared component with hand-written markup to save time.\n\n${lines}\n${experienceSection}\n`
}

// Static usage: c2- tags written in UI source (markup, JSX, templates, createElement).
export async function scanComponents(app, config) {
  const catalog = componentCatalog(config)
  if (!catalog) return null
  const files = await uiSources(app)
  const found = new Map()
  for (const file of files) {
    for (const match of file.text.matchAll(/(?:<|createElement\(\s*['"`])(c2-[a-z0-9]+(?:-[a-z0-9]+)*)/g)) {
      const tag = catalog.parts.get(match[1]) ?? match[1]
      if (!catalog.familyOf.has(tag)) continue
      const places = found.get(tag) ?? new Set()
      places.add(file.rel)
      found.set(tag, places)
    }
  }
  const used = [...found.keys()].sort()
  return { catalogSize: catalog.size, used, files: Object.fromEntries(used.map(tag => [tag, [...found.get(tag)].sort()])), ...summarize(used, catalog), coverage: Math.round(1000 * used.length / catalog.size) / 1000 }
}

export async function componentErrors(app, spec, ai, config) {
  if (!componentRulesApply(spec, config)) return { errors: [], warnings: [] }
  const errors = []
  const warnings = []
  const usage = await scanComponents(app, config)
  const used = new Set(usage.used)
  const fallbacks = Array.isArray(ai.componentFallbacks) ? ai.componentFallbacks : []
  if (!Array.isArray(ai.componentFallbacks)) errors.push('ai.json componentFallbacks must be a list (empty when every declared component is used)')
  for (const fallback of fallbacks) {
    if (!fallback?.tag || !fallback.reason?.trim() || !fallback.alternative?.trim() || !fallback.evidence?.trim()) { errors.push(`componentFallbacks ${fallback?.tag ?? 'entry'} needs tag, reason, alternative and evidence`); continue }
    if (!await stat(join(app, fallback.evidence)).then(() => true, () => false)) errors.push(`componentFallbacks ${fallback.tag} evidence ${fallback.evidence} does not exist`)
  }
  for (const entry of declaredComponents(spec)) {
    if (used.has(entry.tag) || fallbacks.some(f => f.tag === entry.tag)) continue
    errors.push(`Declared component ${entry.tag} (${entry.where}) is not used in the UI source; build it or record a componentFallbacks entry`)
  }
  const level = levelOf(spec, config)
  if (level) {
    // Documented fallbacks count: they were attempted and the gap is a finding.
    const credited = [...new Set([...used, ...fallbacks.map(f => f.tag).filter(tag => componentCatalog(config).familyOf.has(tag))])]
    errors.push(...thresholdErrors(summarize(credited, componentCatalog(config)), level, 'The app uses'))
  }
  const drift = await catalogDrift(app, config)
  if (drift.length) warnings.push(`The installed @c2n/components ships ${drift.length} tag(s) missing from benchmark.config.json components (${drift.slice(0, 5).join(', ')}${drift.length > 5 ? ', …' : ''}); update the catalog`)
  return { errors, warnings, usage }
}

// Tags in the installed manifest that the configured catalog does not know.
export async function catalogDrift(app, config) {
  const catalog = componentCatalog(config)
  const roots = [app]
  for (const entry of await readdir(app, { withFileTypes: true }).catch(() => [])) if (entry.isDirectory() && entry.name !== 'node_modules' && !entry.name.startsWith('.')) roots.push(join(app, entry.name))
  for (const base of roots) {
    const manifest = await readFile(join(base, 'node_modules', '@c2n', 'components', 'custom-elements.json'), 'utf8').then(JSON.parse, () => null)
    if (!manifest) continue
    return [...new Set((manifest.modules ?? []).flatMap(m => m.declarations ?? []).map(d => d.tagName).filter(Boolean))].filter(tag => !catalog.familyOf.has(tag) && !catalog.parts.has(tag)).sort()
  }
  return []
}

// Tags each earlier trial declared or used, so the plan rotates in the least-tested ones.
export async function componentCounts(appsDir, config) {
  const catalog = componentCatalog(config)
  const counts = Object.fromEntries([...catalog.familyOf.keys()].map(tag => [tag, 0]))
  for (const entry of await readdir(appsDir, { withFileTypes: true }).catch(() => [])) {
    if (!entry.isDirectory()) continue
    const tags = new Set()
    const spec = await readFile(join(appsDir, entry.name, 'case.json'), 'utf8').then(JSON.parse, () => null)
    for (const item of spec?.ui?.components ?? []) tags.add(item.tag)
    const ai = await readFile(join(appsDir, entry.name, 'ai.json'), 'utf8').then(JSON.parse, () => null)
    // Trials recorded before usage was measured are scanned now.
    const used = ai?.componentUsage?.used ?? (await scanComponents(join(appsDir, entry.name), config).catch(() => null))?.used ?? []
    for (const tag of used) tags.add(tag)
    for (const tag of tags) if (tag in counts) counts[tag]++
  }
  return counts
}

// The least-tested advanced components, one family at a time, so successive trials sweep the catalog.
export function pickFocus(counts, config, size) {
  const catalog = componentCatalog(config)
  const order = [...catalog.familyOf.keys()]
  const byFamily = new Map()
  for (const tag of order) {
    if (catalog.tier(tag) !== 'advanced' || (catalog.settings.focusExclude ?? []).includes(tag)) continue
    const family = catalog.familyOf.get(tag)
    byFamily.set(family, [...(byFamily.get(family) ?? []), tag])
  }
  for (const tags of byFamily.values()) tags.sort((a, b) => counts[a] - counts[b] || order.indexOf(a) - order.indexOf(b))
  const families = [...byFamily.keys()].sort((a, b) => Math.min(...byFamily.get(a).map(t => counts[t])) - Math.min(...byFamily.get(b).map(t => counts[t])) || 0)
  const picked = []
  while (picked.length < size && families.some(f => byFamily.get(f).length)) {
    const round = families.filter(f => byFamily.get(f).length).map(f => byFamily.get(f)[0]).sort((a, b) => counts[a] - counts[b])
    for (const tag of round) {
      if (picked.length >= size) break
      picked.push(tag)
      byFamily.get(catalog.familyOf.get(tag)).shift()
    }
  }
  return picked
}

export async function planComponents(complexity, config, appsDir) {
  const catalog = componentCatalog(config)
  if (!catalog) return null
  const level = config.complexity?.[complexity]?.components ?? null
  const counts = await componentCounts(appsDir, config)
  const focus = pickFocus(counts, config, level?.focusComponents ?? 0)
  const untested = Object.entries(counts).filter(([, n]) => !n).length
  return {
    rule: catalog.settings.rule,
    level,
    focus,
    focusNote: 'Copy focus into case origin.componentFocus and declare each in ui.components with source "rotation"; design requirements that exercise its specialized behaviour. At most a third may be swapped for a component of the same family through origin.componentFocusSwaps [{ from, to, rationale }].',
    libraryCoverage: { catalogSize: catalog.size, testedInEarlierTrials: catalog.size - untested, untested },
    families: Object.fromEntries(Object.entries(catalog.settings.families).map(([family, entry]) => [family, { tier: entry.tier, label: entry.label, tags: entry.tags }])),
    parts: catalog.settings.parts,
    patternCandidates: catalog.settings.patternCandidates,
    experience: catalog.settings.experience ? { rule: catalog.settings.experience.rule, required: level?.requiredMoments ?? [], moments: catalog.settings.experience.moments } : null
  }
}
