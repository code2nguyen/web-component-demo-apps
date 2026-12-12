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
  for (const surface of caseData.ui?.surfaces ?? []) for (const tag of surface.components ?? []) if (!declared.has(tag)) declared.set(tag, { tag, where: `surface ${surface.surface}` })
  return [...declared.values()]
}

// Supporting screens most products have (frame, settings, audit, admin, integrations…).
function validateSurfaces(caseData, config, catalog) {
  const settings = config.components.surfaces
  if (!settings) return
  const required = levelOf(caseData, config)?.requiredSurfaces ?? []
  const surfaces = caseData.ui?.surfaces
  if (!Array.isArray(surfaces)) fail(`Case needs ui.surfaces: for each standard surface (${required.join(', ')}), { surface, where, components, requirementIds } naming where it lives and the c2n components it is built from; see benchmark.config.json components.surfaces`)
  const ids = new Set(caseData.requirements.map(r => r.id))
  const seen = new Set()
  for (const entry of surfaces) {
    const surface = settings.items[entry?.surface]
    if (!surface) fail(`ui.surfaces surface ${entry?.surface} is unknown; use one of ${Object.keys(settings.items).join(', ')}`)
    if (seen.has(entry.surface)) fail(`ui.surfaces declares ${entry.surface} twice`)
    seen.add(entry.surface)
    if (!entry.where?.trim()) fail(`ui.surfaces ${entry.surface} needs where: the screens it lives on in this product`)
    if (!entry.requirementIds?.length || entry.requirementIds.some(id => !ids.has(id))) fail(`ui.surfaces ${entry.surface} needs requirementIds naming the requirements it serves`)
    const tags = Array.isArray(entry.components) ? entry.components : []
    for (const tag of tags) if (!catalog.familyOf.has(tag)) fail(`ui.surfaces ${entry.surface} names ${tag}, which is not a c2n component`)
    const fromList = tags.filter(tag => surface.components.includes(tag))
    if (fromList.length < surface.min) fail(`ui.surfaces ${entry.surface} needs at least ${surface.min} of ${surface.components.join(', ')}; it has ${fromList.length}`)
    const missing = (surface.required ?? []).filter(tag => !tags.includes(tag))
    if (missing.length) fail(`ui.surfaces ${entry.surface} must include ${missing.join(', ')}`)
    for (const group of surface.requiredAny ?? []) if (!group.some(tag => tags.includes(tag))) fail(`ui.surfaces ${entry.surface} needs one of ${group.join(', ')}`)
  }
  const missing = required.filter(id => !seen.has(id))
  if (missing.length) fail(`A ${caseData.complexity} case needs ui.surfaces: ${missing.join(', ')}`)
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

// Workspace components a whole screen is built around; rotated separately from focus components.
export const centerpieceTags = config => new Set(Object.values(config.components?.centerpieces?.items ?? {}).flatMap(item => item.tags))

function validateCenterpieces(caseData, config) {
  const settings = config.components.centerpieces
  const count = levelOf(caseData, config)?.centerpieces ?? 0
  if (!settings || !count) return
  const declared = new Map((caseData.ui.components ?? []).map(entry => [entry.tag, entry]))
  const must = new Set(caseData.requirements.filter(r => r.priority === 'must').map(r => r.id))
  const screens = (caseData.ui.screens ?? []).filter(screen => screen.centerpiece !== undefined)
  const used = new Set()
  for (const screen of screens) {
    const item = settings.items[screen.centerpiece]
    if (!item) fail(`Screen ${screen.id} centerpiece ${screen.centerpiece} is unknown; use one of ${Object.keys(settings.items).join(', ')}`)
    if (used.has(screen.centerpiece)) fail(`Centerpiece ${screen.centerpiece} is the centerpiece of two screens`)
    used.add(screen.centerpiece)
    for (const tag of item.tags) {
      const entry = declared.get(tag)
      if (!entry) fail(`Screen ${screen.id} is built around ${screen.centerpiece}; declare ${tag} in ui.components`)
      if (!entry.requirementIds.some(id => must.has(id))) fail(`Centerpiece ${tag} must serve at least one must requirement, so its signature interactions are built and tested`)
    }
  }
  if (used.size < count) fail(`A ${caseData.complexity} case needs ${count} screen(s) built around a centerpiece component (ui.screens centerpiece); it has ${used.size}. Centerpieces: ${Object.keys(settings.items).join(', ')}`)
  const focus = caseData.origin?.centerpieceFocus
  const swaps = caseData.origin?.centerpieceSwaps ?? []
  if (!Array.isArray(focus) || focus.length !== count || focus.some(id => !settings.items[id])) fail(`origin.centerpieceFocus must list the ${count} centerpiece(s) from trial.mjs plan (components.centerpieces.focus)`)
  if (!Array.isArray(swaps) || swaps.length > 1) fail('origin.centerpieceSwaps may swap at most one rotated centerpiece')
  for (const swap of swaps) if (!focus.includes(swap?.from) || !settings.items[swap?.to] || focus.includes(swap.to) || !swap.rationale?.trim()) fail('A centerpieceSwaps entry needs from (a rotated centerpiece), to (another centerpiece not rotated in) and rationale')
  for (const id of focus) {
    const required = swaps.find(swap => swap.from === id)?.to ?? id
    if (!used.has(required)) fail(`The plan rotated in centerpiece ${required}${required !== id ? ` (swapped for ${id})` : ''}; build a screen around it (ui.screens centerpiece) and choose the product so it needs it`)
  }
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
  validateSurfaces(caseData, config, catalog)
  if (level) {
    const errors = thresholdErrors(summarize(declaredComponents(caseData).map(d => d.tag), catalog), level, `A ${caseData.complexity} case declares`)
    if (errors.length) fail(errors.join('; '))
  }
  validateCenterpieces(caseData, config)
  // The first-attempt prompt measures discovery, so need texts must not name tags.
  const texts = [...caseData.requirements.map(r => [`requirement ${r.id}`, r.text]), ...(caseData.testScenarios ?? []).flatMap(t => [...t.steps, t.expected].map(text => [`scenario ${t.id}`, text])), ...(caseData.ui.screens ?? []).map(screen => [`screen ${screen.id}`, screen.purpose]), ...declared.map(e => [`ui.components ${e.tag} use`, e.use]), ...(caseData.ui.surfaces ?? []).map(e => [`ui.surfaces ${e.surface} where`, e.where]), ...(caseData.ui.experience ?? []).map(e => [`ui.experience ${e.moment} where`, e.where])]
  for (const [where, text] of texts) if (/\bc2-[a-z]/.test(text ?? '')) fail(`${where} names a c2n tag; describe the need in words so the first attempt measures whether the agent finds the component (tags belong in ui.components, ui.surfaces and ui.experience)`)
  // Components the plan rotated in must be built, unless swapped for one of the same family.
  const focus = caseData.origin?.componentFocus
  const swaps = caseData.origin?.componentFocusSwaps ?? []
  const size = level?.focusComponents ?? 0
  if (!Array.isArray(focus) || focus.length !== size || !Array.isArray(swaps)) fail(`origin.componentFocus must list the ${size} focus component(s) from trial.mjs plan (components.focus); origin.componentFocusSwaps must be a list`)
  const centerpieces = centerpieceTags(config)
  for (const tag of focus) if (catalog.tier(tag) !== 'advanced' || (catalog.settings.focusExclude ?? []).includes(tag) || centerpieces.has(tag)) fail(`Focus component ${tag} is not one the plan rotates in (advanced, not excluded, not a centerpiece)`)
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

// What each declared component is expected for, and how it reached the case.
export function componentKinds(caseData, config) {
  const kinds = new Map()
  const items = config.components?.centerpieces?.items ?? {}
  for (const screen of caseData.ui?.screens ?? []) for (const tag of items[screen.centerpiece]?.tags ?? []) kinds.set(tag, { kind: 'centerpiece', need: `${screen.id}: ${screen.purpose}` })
  for (const entry of caseData.ui?.components ?? []) if (!kinds.has(entry.tag)) kinds.set(entry.tag, { kind: entry.source === 'rotation' ? 'focus' : 'feature', need: `${entry.use} (${entry.requirementIds.join(', ')})` })
  for (const surface of caseData.ui?.surfaces ?? []) for (const tag of surface.components) if (!kinds.has(tag)) kinds.set(tag, { kind: 'surface', need: `${surface.surface}: ${surface.where}` })
  for (const moment of caseData.ui?.experience ?? []) for (const tag of moment.components) if (!kinds.has(tag)) kinds.set(tag, { kind: 'experience', need: `${moment.moment}: ${moment.where}` })
  return kinds
}

// How many expected components the agent found on its own before they were revealed.
export function discoveryOf(caseData, config, usage) {
  const kinds = componentKinds(caseData, config)
  const used = new Set(usage?.used ?? [])
  const byKind = {}
  const missed = []
  for (const [tag, { kind, need }] of kinds) {
    byKind[kind] ??= { expected: 0, found: 0 }
    byKind[kind].expected++
    if (used.has(tag)) byKind[kind].found++
    else missed.push({ tag, kind, need })
  }
  const found = kinds.size - missed.length
  return { expected: kinds.size, found, rate: kinds.size ? Math.round(1000 * found / kinds.size) / 1000 : null, byKind, missed, native: usage?.native ?? {}, otherUsed: [...used].filter(tag => !kinds.has(tag)).sort() }
}

export const discoveryCauses = ['not-searched', 'not-found', 'found-rejected', 'found-misused']

export function discoveryReviewErrors(ai) {
  const errors = []
  const reviews = Array.isArray(ai.discoveryReview) ? ai.discoveryReview : []
  for (const miss of ai.discovery?.missed ?? []) {
    const entry = reviews.find(item => item?.tag === miss.tag)
    if (!entry) { errors.push(`Discovery missed ${miss.tag} (${miss.kind}); add ai.json discoveryReview { tag, cause, searched, evidence } explaining why the first attempt did not use it`); continue }
    if (!discoveryCauses.includes(entry.cause)) errors.push(`discoveryReview ${miss.tag} cause must be one of ${discoveryCauses.join(', ')}`)
    if (!entry.searched?.trim() || !entry.evidence?.trim()) errors.push(`discoveryReview ${miss.tag} needs searched (what was looked up, where, with which tool) and evidence`)
  }
  return errors
}

// The first-attempt prompt states every need without tag names, so the trial measures discovery.
function renderNeeds(caseData, config) {
  const items = config.components?.centerpieces?.items ?? {}
  const kinds = componentKinds(caseData, config)
  const centerpieces = (caseData.ui?.screens ?? []).filter(screen => items[screen.centerpiece]).map(screen => `- **${screen.id}** is built around a c2n workspace component for ${items[screen.centerpiece].label.toLowerCase()}: ${screen.purpose}`).join('\n')
  const needs = (caseData.ui?.components ?? []).filter(entry => kinds.get(entry.tag)?.kind !== 'centerpiece').map(entry => `- ${entry.use} (${entry.requirementIds.join(', ')})`).join('\n')
  const surfaces = (caseData.ui?.surfaces ?? []).map(e => `- **${e.surface}** — ${config.components.surfaces?.items[e.surface]?.when ?? ''}. Here: ${e.where} (${e.requirementIds.join(', ')}; at least ${config.components.surfaces?.items[e.surface]?.min ?? 1} c2n components)`).join('\n')
  const moments = (caseData.ui?.experience ?? []).map(e => `- **${e.moment}** — ${config.components.experience?.moments[e.moment]?.when ?? ''}. Here: ${e.where}`).join('\n')
  const section = (title, body) => body ? `### ${title}\n\n${body}\n\n` : ''
  return `## c2n components: find the right one for each need\n\nc2n has a dedicated component for every need below. Find it yourself in the documentation this trial allows (in docs mode the package README, types and custom-elements.json; in assisted mode also the c2n skill and MCP) and use it. Do not guess tag names, and do not hand-write what a c2n component does: build the frame, layouts and feedback from c2n too. A native element with a c2n equivalent needs an ai.json nativeElements entry { element, reason, files }. This trial measures how many of the expected components you find on your own: after the first-attempt checkpoint the runner reveals them in COMPONENTS.md, and the final version must use them or record a fallback.\n\n${section('Centerpiece screens', centerpieces ? `Build each screen around its component and use its signature interactions in full (create, edit, move or connect, keyboard and touch); persist its state through the backend.\n\n${centerpieces}` : '')}${section('Component needs', needs)}${section('Standard surfaces', surfaces)}${section('Experience moments', moments ? `These moments are part of the requirements even where a requirement does not name them; handle each wherever it occurs.\n\n${moments}` : '')}`
}

export function renderComponents(caseData, config, { reveal = false } = {}) {
  const declared = caseData.ui?.components
  if (!Array.isArray(declared) || !declared.length) return ''
  if (!reveal) return renderNeeds(caseData, config)
  const catalog = componentCatalog(config)
  const groups = new Map()
  for (const entry of declared) {
    const family = catalog?.familyOf.get(entry.tag) ?? 'other'
    groups.set(family, [...(groups.get(family) ?? []), entry])
  }
  const lines = [...groups].map(([family, entries]) => `- ${catalog?.settings.families[family]?.label ?? family}: ${entries.map(e => `\`${e.tag}\`${e.source === 'rotation' ? ' (focus)' : ''} — ${e.use} (${e.requirementIds.join(', ')})`).join('; ')}`).join('\n')
  const settings = config.components?.experience
  const experience = (caseData.ui?.experience ?? []).map(e => `- **${e.moment}** — ${settings?.moments[e.moment]?.when ?? ''}. Here: ${e.where} Use ${e.components.map(tag => `\`${tag}\``).join(', ')}.`).join('\n')
  const surfaceSettings = config.components?.surfaces
  const surfaces = (caseData.ui?.surfaces ?? []).map(e => `- **${e.surface}** — ${surfaceSettings?.items[e.surface]?.when ?? ''}. Here: ${e.where} Build it with ${e.components.map(tag => `\`${tag}\``).join(', ')} (${e.requirementIds.join(', ')}).`).join('\n')
  const surfaceSection = surfaces ? `\n### Standard surfaces\n\nThese supporting screens are part of the product. Build them with the c2n components listed; build the application frame and page layouts from c2n layout and navigation components, not hand-written header, nav, aside or div grids. A native element with a c2n equivalent needs an ai.json nativeElements entry { element, reason, files }.\n\n${surfaces}\n` : ''
  const experienceSection = experience ? `\n### Experience moments\n\nThese moments are part of the requirements even where a requirement does not name them. Build each with its c2n component wherever it occurs, not only in the first place listed, and test it in the workflow that reaches it (force slow, empty and failing responses where needed).\n\n${experience}\n` : ''
  const items = config.components?.centerpieces?.items ?? {}
  const centerpieceScreens = (caseData.ui?.screens ?? []).filter(screen => items[screen.centerpiece]).map(screen => `- **${screen.id}** is built around ${items[screen.centerpiece].tags.map(tag => `\`${tag}\``).join(' + ')} (${items[screen.centerpiece].label.toLowerCase()}): ${screen.purpose}`).join('\n')
  const centerpieceSection = centerpieceScreens ? `### Centerpiece screens\n\nThese screens exist to exercise c2n's workspace components. Build each screen around its component and use its signature interactions in full (create, edit, move or connect, keyboard and touch), persist its state through the backend, and do not reduce it to a read-only widget or replace it with custom markup.\n\n${centerpieceScreens}\n\n` : ''
  return `## c2n components to build with\n\nThe product is specified around these c2n components. Build each one into the workflow that names it and exercise its specialized behaviour (not only render it). A component marked focus was rotated in so the benchmark covers the whole library; give it a real role. Use any other suitable c2n component as well. If a declared component cannot meet the requirement, keep a working alternative and record \`{ tag, reason, alternative, evidence }\` in ai.json.componentFallbacks with the reproducible limitation; that gap is a benchmark finding. Do not replace a declared component with hand-written markup to save time.\n\n${centerpieceSection}${lines}\n${surfaceSection}${experienceSection}\n`
}

// Static usage: c2- tags written in UI source (markup, JSX, templates, createElement).
export async function scanComponents(app, config) {
  const catalog = componentCatalog(config)
  if (!catalog) return null
  const files = await uiSources(app)
  const found = new Map()
  const natives = Object.keys(catalog.settings.nativeSubstitutes?.elements ?? {})
  const native = {}
  const nativePattern = natives.length ? new RegExp(`<(${natives.join('|')})(?=[\\s/>])([^<>]*)`, 'g') : null
  for (const file of files) {
    if (nativePattern) for (const match of file.text.matchAll(nativePattern)) {
      if (match[1] === 'input' && /type\s*=\s*["'{]?hidden/.test(match[2])) continue
      native[match[1]] = [...new Set([...(native[match[1]] ?? []), file.rel])].sort()
    }
    for (const match of file.text.matchAll(/(?:<|createElement\(\s*['"`])(c2-[a-z0-9]+(?:-[a-z0-9]+)*)/g)) {
      const tag = catalog.parts.get(match[1]) ?? match[1]
      if (!catalog.familyOf.has(tag)) continue
      const places = found.get(tag) ?? new Set()
      places.add(file.rel)
      found.set(tag, places)
    }
  }
  const used = [...found.keys()].sort()
  return { catalogSize: catalog.size, used, files: Object.fromEntries(used.map(tag => [tag, [...found.get(tag)].sort()])), ...summarize(used, catalog), coverage: Math.round(1000 * used.length / catalog.size) / 1000, native }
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
  // Native elements with a c2n equivalent need a reason.
  const substitutes = config.components.nativeSubstitutes?.elements ?? {}
  const justified = Array.isArray(ai.nativeElements) ? ai.nativeElements : []
  for (const [element, files] of Object.entries(usage.native ?? {})) {
    const entry = justified.find(item => item?.element === element)
    if (!entry || !entry.reason?.trim()) errors.push(`<${element}> is used in ${files.join(', ')} where c2n offers ${substitutes[element].join(', ')}; use it or add ai.json nativeElements { element, reason, files } with what the c2n component could not do`)
    else for (const file of files) if (!(entry.files ?? []).includes(file)) errors.push(`nativeElements ${element} does not list ${file}`)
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
    if (catalog.tier(tag) !== 'advanced' || (catalog.settings.focusExclude ?? []).includes(tag) || centerpieceTags(config).has(tag)) continue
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

// The least-tested centerpieces (a group counts as tested once all its tags were used),
// one per kind (boards, editors, planning, conversation…) before a kind repeats.
export function pickCenterpieces(counts, config, size) {
  const items = Object.entries(config.components?.centerpieces?.items ?? {}).map(([id, item], index) => ({ id, kind: item.kind ?? id, n: Math.min(...item.tags.map(tag => counts[tag] ?? 0)), index }))
  const queues = new Map()
  for (const item of [...items].sort((a, b) => a.n - b.n || a.index - b.index)) queues.set(item.kind, [...(queues.get(item.kind) ?? []), item])
  // Kinds whose centerpieces were exercised less go first.
  const tested = kind => items.filter(item => item.kind === kind && item.n > 0).length
  const kinds = [...queues.keys()].sort((a, b) => tested(a) - tested(b) || queues.get(a)[0].index - queues.get(b)[0].index)
  const picked = []
  while (picked.length < size && kinds.some(kind => queues.get(kind).length)) {
    for (const kind of kinds) if (picked.length < size && queues.get(kind).length) picked.push(queues.get(kind).shift().id)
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
    centerpieces: catalog.settings.centerpieces ? {
      rule: catalog.settings.centerpieces.rule,
      count: level?.centerpieces ?? 0,
      focus: pickCenterpieces(counts, config, level?.centerpieces ?? 0),
      note: 'Choose the product and domain so these centerpieces are central to it. Copy focus into origin.centerpieceFocus, give one screen each a centerpiece: "<id>", declare its tags in ui.components with must requirements and scenarios that use its signature interactions. At most one may be swapped for another centerpiece through origin.centerpieceSwaps [{ from, to, rationale }].',
      items: catalog.settings.centerpieces.items
    } : null,
    surfaces: catalog.settings.surfaces ? { rule: catalog.settings.surfaces.rule, required: level?.requiredSurfaces ?? [], items: catalog.settings.surfaces.items } : null,
    nativeSubstitutes: catalog.settings.nativeSubstitutes ?? null,
    experience: catalog.settings.experience ? { rule: catalog.settings.experience.rule, required: level?.requiredMoments ?? [], moments: catalog.settings.experience.moments } : null
  }
}
