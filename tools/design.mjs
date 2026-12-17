// Visual design: each case freezes a design direction (the look of this one
// product), the runner renders it into the developer prompt and DESIGN.md, and
// a pinned anti-pattern detector records what it finds in the finished app.
// Screens: an app of each level has a minimum number of screens with a URL of
// their own, so a product is not squeezed into one page.
import { spawnSync } from 'node:child_process'
import { existsSync, statSync } from 'node:fs'
import { join } from 'node:path'

const fail = message => { throw new Error(message) }
const text = value => typeof value === 'string' && value.trim().length > 0
const hex = /^#[0-9a-fA-F]{6}$/

// Cases written before these rules stay usable for paired comparisons.
export const designApplies = (caseData, config) => Boolean(config?.design) && !(config.design.legacyCases ?? []).includes(caseData.id)

export function validateScreens(caseData, config) {
  if (!designApplies(caseData, config)) return
  const screens = caseData.ui?.screens ?? []
  const routes = new Set()
  for (const screen of screens) {
    if (screen.route === undefined) {
      if (!text(screen.within)) fail(`Screen ${screen.id} needs route (its own URL path, such as "/orders/:id") or within (the screen an overlay opens on)`)
      if (!screens.some(other => other.id === screen.within && other.route)) fail(`Screen ${screen.id} opens within ${screen.within}, which is not a screen with a route`)
      continue
    }
    if (!text(screen.route) || !screen.route.startsWith('/')) fail(`Screen ${screen.id} route must be a URL path starting with /`)
    if (routes.has(screen.route)) fail(`Screens share the route ${screen.route}; each routed screen has its own URL`)
    routes.add(screen.route)
  }
  const minimum = config.complexity?.[caseData.complexity]?.minScreens ?? 0
  if (routes.size < minimum) fail(`A ${caseData.complexity} case needs at least ${minimum} screens with their own route; it has ${routes.size}. Tabs, drawers and dialogs inside one page do not count`)
}

export function validateDesign(caseData, config) {
  if (!designApplies(caseData, config)) return
  const settings = config.design
  const design = caseData.design ?? fail('Case needs design: the visual direction of this product (brand, references, color, typography, density, shape, voice, principles)')
  if (!text(design.brand?.name) || !text(design.brand?.personality)) fail('design.brand needs name (the product name shown in the app) and personality (how it should feel, in a sentence)')
  if (!Array.isArray(design.references) || !design.references.length || design.references.some(r => !text(r?.product) || !text(r?.take))) fail('design.references needs at least one { product, take }: a real product of this kind and what to take from its look')
  const color = design.color ?? {}
  for (const key of ['primary', 'neutral']) if (!hex.test(color[key] ?? '')) fail(`design.color.${key} must be a hex color such as #1F5F8B`)
  if (color.accent !== undefined && !hex.test(color.accent)) fail('design.color.accent must be a hex color')
  if (!settings.schemes.includes(color.scheme)) fail(`design.color.scheme must be one of: ${settings.schemes.join(', ')}`)
  if (!text(color.usage)) fail('design.color.usage says where color is spent (for example "primary only on the main action and the active navigation item")')
  validateStatusColors(caseData, settings)
  if (!text(design.typography?.ui) || !text(design.typography?.scale)) fail('design.typography needs ui (the interface typeface with fallbacks) and scale (sizes and weights for titles, body and data)')
  if (!settings.densities.includes(design.density)) fail(`design.density must be one of: ${settings.densities.join(', ')}`)
  if (!text(design.shape)) fail('design.shape describes corner radius, borders and elevation')
  if (!text(design.voice)) fail('design.voice describes the tone of interface copy, with an example')
  if (!Array.isArray(design.principles) || design.principles.length < settings.minPrinciples || design.principles.some(p => !text(p))) fail(`design.principles needs at least ${settings.minPrinciples} concrete rules for this product`)
  if (/\bc2-[a-z]/.test(JSON.stringify(design))) fail('design must not name c2- tags; describe the look, not the components')
}

// A status palette keeps a product from reading as grey with one accent: each
// workflow state gets its own hue. Cases frozen before this rule are exempt.
function validateStatusColors(caseData, settings) {
  const status = caseData.design.color.status
  // A trial validated against the config it froze, from before this rule, has no minimum.
  const exempt = settings.minStatusColors === undefined || (settings.statusColorExempt ?? []).includes(caseData.id)
  if (status === undefined && exempt) return
  const minimum = settings.minStatusColors ?? 0
  if (!Array.isArray(status) || status.length < minimum) fail(`design.color.status needs at least ${minimum} { state, color } entries: a distinct hue for each workflow state (for example waiting, in progress, done, late), so the product is not grey with one accent`)
  if (status.some(entry => !text(entry?.state) || !hex.test(entry?.color ?? ''))) fail('design.color.status entries need state (the word shown) and color (a hex color such as #2F7D4F)')
  const colors = status.map(entry => entry.color.toLowerCase())
  if (new Set(colors).size !== colors.length) fail('design.color.status gives each state its own color')
  if (colors.includes(caseData.design.color.primary.toLowerCase())) fail('design.color.status must not reuse the primary color; the primary marks action and selection, not a state')
}

const list = values => values.map(value => `- ${value}`).join('\n')

// The direction itself, in the DESIGN.md shape design tools read.
function direction(design) {
  const color = design.color
  return `### Brand\n\n**${design.brand.name}** — ${design.brand.personality}\n\nReferences:\n${list(design.references.map(r => `${r.product}: ${r.take}`))}\n\n### Colors\n\n- Primary: ${color.primary}\n- Neutral: ${color.neutral}${color.accent ? `\n- Accent: ${color.accent}` : ''}${color.status ? `\n- Status: ${color.status.map(s => `${s.state} ${s.color}`).join(', ')}` : ''}\n- Scheme: ${color.scheme}\n- Usage: ${color.usage}\n\n### Typography\n\n- Interface: ${design.typography.ui}${design.typography.display ? `\n- Display: ${design.typography.display}` : ''}\n- Scale: ${design.typography.scale}\n\n### Density and shape\n\n- Density: ${design.density}\n- Shape: ${design.shape}\n\n### Voice\n\n${design.voice}\n\n### Principles\n\n${list(design.principles)}\n`
}

export function renderDesign(caseData, config) {
  if (!designApplies(caseData, config) || !caseData.design) return ''
  const settings = config.design
  const screens = caseData.ui.screens
  const routed = screens.filter(screen => screen.route).map(screen => `- **${screen.id}** at \`${screen.route}\``).join('\n')
  const overlays = screens.filter(screen => !screen.route).map(screen => `- **${screen.id}** opens within ${screen.within}`).join('\n')
  return `## Screens and navigation\n\n${settings.screensRule}\n\n${routed}${overlays ? `\n\nOverlays:\n${overlays}` : ''}\n\n## Design direction\n\n${settings.rule}\n\n${direction(caseData.design)}\n### Craft rules for every screen\n\n${list(settings.craft)}\n\n${settings.reporting}\n\n`
}

export const renderDesignFile = caseData => `# ${caseData.design.brand.name} design direction\n\nFrozen with the case. Apply it through the c2n theme; do not edit this file.\n\n${direction(caseData.design).replace(/^### /gm, '## ')}`

// Screenshots of every screen are a trial output beside REPORT.md. The app's
// e2e/screens.spec.js saves screenshots/<screen>-<project>.png on each check.
export const screenProjects = ['desktop', 'mobile-375']
const shot = (id, project) => `screenshots/${id}-${project}.png`

export function screenshotErrors(app, caseData) {
  const errors = []
  for (const screen of caseData.ui.screens) for (const project of screenProjects) {
    const file = join(app, shot(screen.id, project))
    if (!existsSync(file) || statSync(file).size === 0) errors.push(`Missing ${shot(screen.id, project)}; capture every screen in e2e/screens.spec.js and run check --phase final`)
  }
  return errors
}

export function renderScreens(caseData, trialId) {
  const sections = caseData.ui.screens.map(screen => `## ${screen.id}\n\n${screen.purpose}${screen.route ? ` Route: \`${screen.route}\`.` : ` Opens within ${screen.within}.`}\n\n| Desktop | 375px |\n| --- | --- |\n| ![${screen.id} on desktop](${shot(screen.id, 'desktop')}) | ![${screen.id} at 375px](${shot(screen.id, 'mobile-375')}) |`).join('\n\n')
  return `# ${caseData.design?.brand?.name ?? caseData.title} — screens\n\nTrial: \`${trialId}\`. Every screen of the app with the seeded data, captured by \`e2e/screens.spec.js\` during the final check. See [SUMMARY.md](SUMMARY.md) and [REPORT.md](REPORT.md).\n\n${sections}\n`
}

// Runs the pinned detector on the app source and, when given, on running URLs
// at desktop and phone widths. Findings are recorded, never fatal: the detector
// cannot see inside every custom element, so the Product Owner judges the look.
export async function detectDesign(app, config, { urls = [], timeoutMs = 300000 } = {}) {
  const detector = config.design.detector
  const [command, ...prefix] = (process.env.C2N_DESIGN_DETECTOR ?? `npx --yes ${detector.package}@${detector.version}`).split(' ')
  const scan = (label, args) => {
    const result = spawnSync(command, [...prefix, 'detect', ...args, '--json'], { cwd: app, encoding: 'utf8', timeout: timeoutMs, maxBuffer: 16 * 1024 * 1024 })
    let findings = null
    try { findings = JSON.parse(result.stdout) } catch { /* no JSON: the scan did not run */ }
    if (!Array.isArray(findings)) return { label, findings: null, byRule: null, error: (result.error?.message ?? result.stderr?.trim().split('\n').filter(line => !line.includes('WARNING')).pop() ?? `exit ${result.status}`).slice(0, 400) }
    const byRule = {}
    for (const finding of findings) { const rule = finding.antipattern ?? finding.rule ?? finding.id ?? 'unknown'; byRule[rule] = (byRule[rule] ?? 0) + 1 }
    return { label, findings: findings.length, byRule, error: null, raw: findings }
  }
  const targets = detector.sourceTargets.filter(target => existsSync(join(app, target)))
  const scans = [targets.length ? scan(`source ${targets.join(' ')}`, targets) : { label: 'source', findings: null, byRule: null, error: `none of ${detector.sourceTargets.join(', ')} exists` }]
  for (const url of urls) for (const viewport of detector.viewports) scans.push(scan(`${url} ${viewport}`, [url, '--viewport', viewport]))
  return { detector: `${detector.package}@${detector.version}`, scans }
}
