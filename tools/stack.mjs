// Technical stack handling for c2n trials: parse the user's pins, rotate the
// frontend when none is pinned, validate a case's stack and detect the stack an
// app actually uses from its dependency manifests.
import { readFile, readdir } from 'node:fs/promises'
import { join, relative } from 'node:path'

const fail = message => { throw new Error(message) }
const key = value => value.trim().toLowerCase().replace(/\s+/g, '-')
export const skipDirs = new Set(['node_modules', 'dist', 'build', '.next', '.svelte-kit', '.nuxt', '.output', '.angular', '.venv', 'venv', '__pycache__', 'evidence', 'test-results', 'playwright-report', 'coverage', '.git'])

function catalog(config) {
  const stack = config.stack ?? fail('benchmark.config.json needs a stack catalog')
  const entries = new Map()
  for (const [name, item] of Object.entries(stack.frontends)) entries.set(name, { ...item, name, layer: 'frontend' })
  for (const [name, item] of Object.entries(stack.known)) entries.set(name, { ...item, name })
  const aliases = new Map()
  for (const entry of entries.values()) {
    aliases.set(key(entry.name), entry)
    for (const alias of entry.aliases ?? []) if (!aliases.has(key(alias))) aliases.set(key(alias), entry)
  }
  return { stack, entries, aliases }
}

// "nextjs, postgres, orm=drizzle" -> { frontend: 'nextjs', database: 'postgresql', orm: 'drizzle' }
// Known names map to their canonical choice and layer; anything else must be written layer=choice.
export function parsePins(text, config) {
  const { aliases } = catalog(config)
  const pins = {}
  const parts = (text ?? '').replace(/\s*=\s*/g, '=').split(/[\s,;+]+/).map(part => part.trim()).filter(part => part && !['and', 'with', 'stack', 'stack:'].includes(part.toLowerCase()))
  for (const raw of parts) {
    const [left, right] = raw.includes('=') ? raw.split('=').map(part => part.trim()) : [null, raw]
    const entry = aliases.get(key(right))
    const layer = left ? key(left) : entry?.layer
    if (!layer) fail(`Unknown stack item "${raw}". Write it as layer=choice (for example orm=${right}) or add it to benchmark.config.json stack.known`)
    if (entry && left && entry.layer !== layer && !(layer === 'backend' && entry.layer === 'frontend')) fail(`"${right}" is a ${entry.layer} choice, not ${layer}`)
    const choice = entry ? (layer === 'backend' && entry.layer === 'frontend' ? `${entry.name}-server` : entry.name) : key(right)
    if (pins[layer] && pins[layer] !== choice) fail(`Two choices pinned for ${layer}: ${pins[layer]} and ${choice}`)
    pins[layer] = choice
  }
  return pins
}

export async function frontendCounts(appsDir, config) {
  const counts = Object.fromEntries(config.stack.rotation.map(name => [name, 0]))
  for (const entry of await readdir(appsDir, { withFileTypes: true }).catch(() => [])) {
    if (!entry.isDirectory()) continue
    try {
      const spec = JSON.parse(await readFile(join(appsDir, entry.name, 'case.json'), 'utf8'))
      const choice = spec.stack?.frontend?.choice
      if (choice) counts[choice] = (counts[choice] ?? 0) + 1
    } catch {}
  }
  return counts
}

export async function plan({ complexity, stackText }, config, appsDir) {
  if (!['simple', 'medium', 'complex'].includes(complexity)) fail('plan needs --complexity simple|medium|complex')
  const pins = parsePins(stackText, config)
  const counts = await frontendCounts(appsDir, config)
  const rotation = config.stack.rotation
  const stack = {}
  for (const [layer, choice] of Object.entries(pins)) stack[layer] = { choice, source: 'user' }
  if (!pins.frontend) {
    const choice = [...rotation].sort((a, b) => counts[a] - counts[b] || rotation.indexOf(a) - rotation.indexOf(b))[0]
    stack.frontend = { choice, source: 'rotation' }
  }
  const { entries } = catalog(config)
  const frontend = entries.get(stack.frontend.choice)
  return {
    complexity,
    rubric: config.complexity?.[complexity] ?? null,
    realApp: config.realApp,
    services: config.services,
    auth: config.auth,
    realism: config.realism ? { rule: config.realism.rule, seedGuidance: config.realism.seedGuidance, level: config.realism.levels?.[complexity] ?? null, dataTraits: config.realism.dataTraits, edgeCases: config.realism.edgeCases } : null,
    origin: { stackRequest: stackText?.trim() || null, stackPins: pins },
    stack,
    productOwnerChooses: config.stack.requiredLayers.filter(layer => !stack[layer]),
    developerMayAdd: 'any other dependency (ORM, validation, email, styling, test tools); the runner records them',
    scaffold: frontend?.scaffold ?? null,
    frontendTrialCounts: counts
  }
}

export function validateStack(caseData, config) {
  const { stack: settings, entries } = catalog(config)
  const stack = caseData.stack
  if (!stack || typeof stack !== 'object') fail('Case needs a stack object with frontend, backend and database layers')
  for (const layer of settings.requiredLayers) if (!stack[layer]) fail(`Case stack needs a ${layer} layer; use choice "none" where appropriate`)
  for (const [layer, item] of Object.entries(stack)) {
    if (!item?.choice?.trim() || !settings.sources.includes(item.source) || !item.rationale?.trim()) fail(`Stack layer ${layer} needs choice, source (${settings.sources.join('|')}) and rationale`)
    const entry = entries.get(item.choice)
    if (entry && entry.layer !== layer && !(layer === 'backend' && entry.layer === 'frontend')) fail(`Stack layer ${layer} names ${item.choice}, which is a ${entry.layer} choice`)
  }
  const real = settings.realApp ?? {}
  for (const layer of real.forbidNone ?? []) if (stack[layer]?.choice === 'none') fail(`A real app needs a ${layer}; "none" is not allowed for ${layer}`)
  for (const layer of real.forbidClientOnly ?? []) if (entries.get(stack[layer]?.choice)?.clientOnly) fail(`${stack[layer].choice} is client-side only; a real app keeps ${layer} on the server`)
  if (!settings.frontends[stack.frontend.choice]) fail(`Unknown frontend "${stack.frontend.choice}"; use one of ${Object.keys(settings.frontends).join(', ')} or add it to benchmark.config.json stack.frontends`)
  for (const [layer, choice] of Object.entries(caseData.origin?.stackPins ?? {})) {
    if (stack[layer]?.choice !== choice || stack[layer]?.source !== 'user') fail(`The user pinned ${layer}=${choice}; the case must keep it with source "user"`)
  }
  for (const [layer, item] of Object.entries(stack)) if (item.source === 'user' && caseData.origin?.stackPins?.[layer] !== item.choice) fail(`Stack layer ${layer} has source "user" but is not in origin.stackPins`)
}

async function manifests(app) {
  const npm = new Map()
  const python = new Map()
  const add = (map, name, file) => { const id = name.toLowerCase(); if (!map.has(id)) map.set(id, file) }
  const npmDirs = new Map()
  async function visit(path) {
    for (const entry of await readdir(path, { withFileTypes: true })) {
      if (entry.isDirectory()) { if (!skipDirs.has(entry.name)) await visit(join(path, entry.name)); continue }
      const file = join(path, entry.name)
      const rel = relative(app, file)
      if (entry.name === 'package.json') {
        const pkg = JSON.parse(await readFile(file, 'utf8'))
        for (const field of ['dependencies', 'devDependencies', 'optionalDependencies']) for (const name of Object.keys(pkg[field] ?? {})) { add(npm, name, rel); if (!npmDirs.has(name)) npmDirs.set(name, path) }
      } else if (/^requirements.*\.txt$/.test(entry.name)) {
        for (const line of (await readFile(file, 'utf8')).split('\n')) {
          const name = line.trim().match(/^([A-Za-z0-9][A-Za-z0-9._-]*)/)?.[1]
          if (name && !line.trim().startsWith('-')) add(python, name, rel)
        }
      } else if (entry.name === 'pyproject.toml') {
        const text = await readFile(file, 'utf8')
        for (const block of text.matchAll(/dependencies\s*=\s*\[([\s\S]*?)\]/g)) for (const item of block[1].matchAll(/["']([A-Za-z0-9][A-Za-z0-9._-]*)/g)) add(python, item[1], rel)
        for (const block of text.matchAll(/\[tool\.poetry\.(?:group\.\w+\.)?dependencies\]([\s\S]*?)(?=\n\[|$)/g)) for (const item of block[1].matchAll(/^\s*([A-Za-z0-9][A-Za-z0-9._-]*)\s*=/gm)) if (item[1] !== 'python') add(python, item[1], rel)
      }
    }
  }
  await visit(app)
  return { npm, python, npmDirs }
}

async function licenseOf(app, dir, name) {
  for (let base = dir; base.startsWith(app); base = join(base, '..')) {
    try {
      const pkg = JSON.parse(await readFile(join(base, 'node_modules', name, 'package.json'), 'utf8'))
      return typeof pkg.license === 'string' ? pkg.license : pkg.license?.type ?? (Array.isArray(pkg.licenses) ? pkg.licenses.map(l => l.type ?? l).join(' OR ') : 'UNKNOWN')
    } catch {}
    if (base === app) break
  }
  return null
}

export const codeExtensions = /\.(m?[jt]sx?|cjs|svelte|vue|astro|py|css|scss|html)$/
export const backendPath = /(^|\/)(api|server|backend|db|database|lib\/server|services|routes\/api|app\/api|pages\/api|workers?|jobs)(\/|$)|\.server\.[^/]+$|(^|\/)\+server\.[^/]+$|(^|\/)\+page\.server\.[^/]+$|(^|\/)hooks\.server\.[^/]+$|(^|\/)(middleware|seed|schema)\.[^/]+$|\.py$/
export const testPath = /(^|\/)(tests?|__tests__|e2e|spec|perf)(\/|$)|\.(test|spec)\.[^/]+$/

// Hand-written source size, split into app code and test code, to compare how much each trial wrote itself.
export async function codeSize(app) {
  const size = { appLines: 0, uiLines: 0, backendLines: 0, testLines: 0, files: 0, uiShare: null }
  async function visit(path) {
    for (const entry of await readdir(path, { withFileTypes: true })) {
      const file = join(path, entry.name)
      if (entry.isDirectory()) { if (!skipDirs.has(entry.name) && entry.name !== 'acceptance' && entry.name !== 'review' && !entry.name.startsWith('.')) await visit(file); continue }
      if (!codeExtensions.test(entry.name) || /\.(config|d)\.[^/]+$/.test(entry.name) || /lock/.test(entry.name)) continue
      const rel = relative(app, file)
      if (rel.startsWith('migrations/') || rel.includes('/migrations/') || rel.includes('/drizzle/')) continue
      const lines = (await readFile(file, 'utf8')).split('\n').filter(line => line.trim()).length
      size.files++
      if (testPath.test(rel)) { size.testLines += lines; continue }
      size.appLines += lines
      if (backendPath.test(rel)) size.backendLines += lines
      else size.uiLines += lines
    }
  }
  await visit(app)
  size.uiShare = size.appLines ? Math.round(100 * size.uiLines / size.appLines) / 100 : null
  return size
}

function concernsFor(caseData, config) {
  const kinds = new Set((caseData.services ?? []).map(service => service.kind))
  return Object.entries(config.libraries?.concerns ?? {}).filter(([, concern]) => concern.when === 'always' || (concern.when.startsWith('service:') && kinds.has(concern.when.slice(8))))
}

const harness = new Set(['@c2n/components', '@playwright/test', '@axe-core/playwright', 'playwright'])

export async function detectStack(app, caseData, config) {
  const { stack: settings, entries } = catalog(config)
  const { npm, python, npmDirs } = await manifests(app)
  const frameworkPackages = Object.values(settings.frontends).flatMap(item => item.npm)
  const matched = new Set()
  const layers = {}
  for (const [layer, item] of Object.entries(caseData.stack ?? {})) {
    const entry = entries.get(item.choice)
    let status, evidence = null
    if (item.choice === 'none') status = 'n/a'
    else if (!entry) status = 'unverified'
    else if (layer === 'frontend' && item.choice === 'vanilla') {
      const found = frameworkPackages.filter(name => npm.has(name))
      status = found.length ? 'missing' : 'verified'
      evidence = found.length ? `framework packages present: ${found.join(', ')}` : 'no UI framework package'
    } else {
      const hits = [...(entry.npm ?? []).filter(name => npm.has(name)).map(name => `npm:${name} (${npm.get(name)})`), ...(entry.python ?? []).filter(name => python.has(name)).map(name => `python:${name} (${python.get(name)})`)]
      for (const name of entry.npm ?? []) if (npm.has(name)) matched.add(`npm:${name}`)
      for (const name of entry.python ?? []) if (python.has(name)) matched.add(`python:${name}`)
      status = hits.length ? 'verified' : entry.builtin ? 'unverified' : 'missing'
      evidence = hits.join(', ') || (entry.builtin ? 'built-in API; no package to detect' : `none of ${[...(entry.npm ?? []), ...(entry.python ?? [])].join(', ') || 'its packages'} found`)
    }
    layers[layer] = { choice: item.choice, source: item.source, status, evidence }
  }
  const additional = {
    npm: [...npm.keys()].filter(name => !harness.has(name) && !matched.has(`npm:${name}`)).sort(),
    python: [...python.keys()].filter(name => !matched.has(`python:${name}`)).sort()
  }
  const c2nManifests = [...(await manifestsWithC2n(app))]
  const stackChoices = new Set(Object.values(caseData.stack ?? {}).map(item => item.choice))
  const concerns = {}
  for (const [name, concern] of concernsFor(caseData, config)) {
    const packages = [...(concern.npm ?? []).filter(dep => npm.has(dep)).map(dep => `npm:${dep}`), ...(concern.python ?? []).filter(dep => python.has(dep)).map(dep => `python:${dep}`)]
    const framework = (concern.providedBy ?? []).filter(choice => stackChoices.has(choice) || npm.has(choice) || python.has(choice))
    concerns[name] = { status: packages.length ? 'library' : framework.length ? 'framework' : 'missing', packages, framework, examples: concern.examples }
  }
  const acceptable = new Set(config.libraries?.acceptableLicenses ?? [])
  const licenses = {}
  for (const [name, dir] of npmDirs) {
    const license = await licenseOf(app, dir, name)
    if (license) licenses[name] = { license, acceptable: license.split(/\s+(?:OR|AND)\s+|[()]/).filter(Boolean).some(part => acceptable.has(part.trim())) }
  }
  return { layers, additionalDependencies: additional, c2nManifests, compose: await composeOf(app), concerns, licenses, codeSize: await codeSize(app) }
}

async function composeOf(app) {
  for (const name of ['docker-compose.yml', 'docker-compose.yaml', 'compose.yaml', 'compose.yml']) {
    const text = await readFile(join(app, name), 'utf8').catch(() => null)
    if (text !== null) return { file: name, images: [...text.matchAll(/^\s*image:\s*["']?([^\s"'#]+)/gm)].map(match => match[1]) }
  }
  return null
}

async function manifestsWithC2n(app) {
  const found = new Map()
  async function visit(path) {
    for (const entry of await readdir(path, { withFileTypes: true })) {
      if (entry.isDirectory()) { if (!skipDirs.has(entry.name)) await visit(join(path, entry.name)); continue }
      if (entry.name !== 'package.json') continue
      const pkg = JSON.parse(await readFile(join(path, entry.name), 'utf8'))
      const version = pkg.dependencies?.['@c2n/components'] ?? pkg.devDependencies?.['@c2n/components']
      if (version) found.set(relative(app, join(path, entry.name)), version)
    }
  }
  await visit(app)
  return found
}

export function stackErrors(detected, customImplementations = [], config = {}) {
  const errors = []
  const warnings = []
  const share = detected.codeSize?.uiShare
  if (share !== null && share !== undefined && config.ui && share < config.ui.codeShareWarnBelow) warnings.push(`Only ${Math.round(share * 100)}% of hand-written app code is UI (target about ${Math.round(config.ui.codeShareTarget * 100)}%); keep the backend thin and explain the split in REPORT.md`)
  const justified = new Set()
  for (const item of customImplementations) {
    if (typeof item !== 'object' || !item?.concern?.trim() || !item.reason?.trim() || !item.files?.length || !Array.isArray(item.librariesConsidered)) { errors.push('Each ai.json customImplementations entry needs concern, reason, files and librariesConsidered'); continue }
    if (detected.concerns?.[item.concern] && !item.librariesConsidered.length) { errors.push(`Custom ${item.concern} must list the open-source libraries considered and why they did not fit`); continue }
    justified.add(item.concern)
  }
  for (const [name, concern] of Object.entries(detected.concerns ?? {})) {
    if (concern.status === 'missing' && !justified.has(name)) errors.push(`No open-source library found for ${name} (for example ${concern.examples}); use one, rely on a framework feature, or justify custom code in ai.json.customImplementations`)
  }
  for (const [name, item] of Object.entries(detected.licenses ?? {})) if (!item.acceptable) warnings.push(`Dependency ${name} has license ${item.license}; prefer an OSI-approved open-source license or explain it in REPORT.md`)
  for (const [layer, item] of Object.entries(detected.layers)) {
    if (item.status !== 'missing') continue
    const message = `Stack ${layer}=${item.choice} not found in the app (${item.evidence})`
    if (layer === 'frontend' || item.source === 'user') errors.push(message)
    else warnings.push(`${message}; explain the change in REPORT.md`)
  }
  return { errors, warnings }
}

export function renderStack(caseData) {
  const label = { user: 'pinned by the user — mandatory', rotation: 'assigned by framework rotation — mandatory', ai: 'chosen by the Product Owner' }
  const lines = Object.entries(caseData.stack).map(([layer, item]) => `- ${layer}: **${item.choice}** (${label[item.source]}). ${item.rationale}`)
  return `## Technical stack\n\n${lines.join('\n')}\n\nUser-pinned and rotation-assigned layers are fixed. You may replace a Product Owner choice only with a documented reason in REPORT.md. You may add any other dependency (ORM, validation, email, styling, test tools) that serves the requirements; the runner records every dependency it finds, and REPORT.md must say why each significant one was chosen.\n\n## App contract\n\nThe app root \`package.json\` is the only entry point the runner uses. It must provide \`build\`, \`test\` and, when browser or accessibility tests are required, \`test:e2e\` and \`serve:e2e\` (serve the whole app, backend included, at http://127.0.0.1:4173). Scaffold a framework with its official generator, preferably into \`web/\` (and a separate backend into \`api/\`), and wire the root scripts to it. Scripts must start any database or service they need without manual steps, using a \`DATABASE_URL\` that defaults to a disposable local instance. Pin \`@c2n/components\` to the exact recorded version in the package that renders the UI.\n`
}
