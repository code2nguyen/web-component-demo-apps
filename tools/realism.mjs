// Realistic data and edge cases: validate what a case declares and render the
// developer prompt section. Real users bring messy data and keep changing their
// mind while the UI is still loading; each case names both explicitly.
const fail = message => { throw new Error(message) }

export const realismLevel = (caseData, config) => config?.realism?.levels?.[caseData.complexity] ?? null

export function validateRealism(caseData, config) {
  const settings = config?.realism
  if (!settings) return
  const level = realismLevel(caseData, config)
  const traits = caseData.data?.traits ?? fail('Case needs data.traits: the kinds of messy data the seed must contain (long-text, unicode, missing-optional, ...)')
  if (!Array.isArray(traits)) fail('data.traits must be a list')
  const seenTraits = new Set()
  for (const item of traits) {
    if (!settings.dataTraits[item?.trait]) fail(`data.traits entries need a trait from: ${Object.keys(settings.dataTraits).join(', ')}`)
    if (seenTraits.has(item.trait)) fail(`Data trait ${item.trait} appears twice`)
    seenTraits.add(item.trait)
    if (!item.where?.trim()) fail(`Data trait ${item.trait} needs where: the fields and screens that show it (for example "category names in the grid, the category select and filter chips")`)
  }
  const edges = caseData.edgeCases ?? fail('Case needs edgeCases: the unpredictable interactions the UI must survive (stale-response, switch-during-load, ...)')
  if (!Array.isArray(edges)) fail('edgeCases must be a list')
  const requirementIds = new Set(caseData.requirements.map(r => r.id))
  const scenarioIds = new Set((caseData.testScenarios ?? []).map(s => s.id))
  const ids = new Set()
  for (const edge of edges) {
    if (!/^E[1-9][0-9]*$/.test(edge?.id ?? '') || ids.has(edge.id)) fail('edgeCases need unique IDs E1, E2, ...')
    ids.add(edge.id)
    if (!settings.edgeCases[edge.kind]) fail(`Edge case ${edge.id} kind must be one of: ${Object.keys(settings.edgeCases).join(', ')}`)
    if (!edge.steps?.length || !edge.expected?.trim()) fail(`Edge case ${edge.id} needs steps and the expected outcome`)
    if (!edge.requirementIds?.length || edge.requirementIds.some(id => !requirementIds.has(id))) fail(`Edge case ${edge.id} needs requirementIds naming existing requirements`)
    if (scenarioIds.has(edge.id)) fail(`Edge case ${edge.id} reuses a scenario ID`)
  }
  if (!level) return
  if (seenTraits.size < level.minTraits) fail(`A ${caseData.complexity} case declares at least ${level.minTraits} data traits; it has ${seenTraits.size}`)
  for (const trait of level.requiredTraits) if (!seenTraits.has(trait)) fail(`A ${caseData.complexity} case needs data trait ${trait}`)
  const kinds = new Set(edges.map(edge => edge.kind))
  if (edges.length < level.minEdgeCases) fail(`A ${caseData.complexity} case declares at least ${level.minEdgeCases} edge cases; it has ${edges.length}`)
  for (const kind of level.requiredEdgeCases) if (!kinds.has(kind)) fail(`A ${caseData.complexity} case needs a ${kind} edge case`)
}

export function renderRealism(caseData, config) {
  const settings = config?.realism
  if (!settings || !caseData.data?.traits) return ''
  const traits = caseData.data.traits.map(t => `- **${t.trait}** in this app: ${t.where}.\n  General rule: ${settings.dataTraits[t.trait]}`).join('\n')
  const edges = (caseData.edgeCases ?? []).map(e => `#### ${e.id} — ${e.kind} (${e.requirementIds.join(', ')})\n${e.steps.map((step, i) => `${i + 1}. ${step}`).join('\n')}\nExpected: ${e.expected}`).join('\n\n')
  return `## Realistic data and edge cases\n\n${settings.rule}\n\n### Data the seed must contain\n\n${settings.seedGuidance}\n\n${traits}\n\n### Edge cases\n\nEach edge case is a journey like an acceptance scenario: write one Playwright workflow test titled with its ID (for example \`E2 typing over in-flight searches\`). Reproduce it deterministically with \`e2e/chaos.js\`: \`outOfOrder\` and \`delayResponses\` for slow and racing responses, \`failResponses\` for errors and timeouts, \`holdResponses\` to switch views while a request is pending, \`countRequests\` for double submits, \`watchErrors\` to fail on console errors and unhandled rejections, and \`auditOverflow\` to find text that overflows or is clipped without a way to read it. The usual fixes are libraries or platform features, not hand-written frameworks: AbortController or the data library's cancellation (TanStack Query, SWR, the framework's loaders), URL state for filters, optimistic updates with rollback.\n\n${edges}\n\n`
}
