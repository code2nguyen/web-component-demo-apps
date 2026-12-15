// Domain rules of a routing graph: where an application starts, which steps are unreachable,
// which have no path to a decision, and which transitions leave a step.
export function startNode(graph) {
  return graph.nodes.find(n => n.kind === 'intake') ?? null
}

export function validateGraph(graph) {
  const problems = []
  const nodes = graph.nodes ?? []
  const edges = graph.edges ?? []
  const start = startNode(graph)
  if (!nodes.length) return { ok: false, problems: [{ code: 'empty', message: 'The routing has no steps yet.' }], unreachable: [], deadEnds: [] }
  if (!start) problems.push({ code: 'no-intake', message: 'The routing needs an intake step where applications start.' })
  if (!nodes.some(n => n.kind === 'decision')) problems.push({ code: 'no-decision', message: 'The routing needs at least one decision step.' })
  const out = new Map(nodes.map(n => [n.id, []]))
  const inc = new Map(nodes.map(n => [n.id, []]))
  for (const e of edges) { out.get(e.source)?.push(e.target); inc.get(e.target)?.push(e.source) }
  const reach = (from, adj) => {
    const seen = new Set(from)
    const stack = [...from]
    while (stack.length) for (const next of adj.get(stack.pop()) ?? []) if (!seen.has(next)) { seen.add(next); stack.push(next) }
    return seen
  }
  const reachable = start ? reach([start.id], out) : new Set()
  const toDecision = reach(nodes.filter(n => n.kind === 'decision').map(n => n.id), inc)
  const unreachable = start ? nodes.filter(n => !reachable.has(n.id)).map(n => n.id) : []
  const deadEnds = nodes.filter(n => n.kind !== 'decision' && !toDecision.has(n.id)).map(n => n.id)
  const name = id => nodes.find(n => n.id === id)?.label ?? id
  for (const id of unreachable) problems.push({ code: 'unreachable', step: id, message: `“${name(id)}” cannot be reached from intake.` })
  for (const id of deadEnds) problems.push({ code: 'dead-end', step: id, message: `“${name(id)}” has no path to a decision.` })
  for (const n of nodes) if (!String(n.label ?? '').trim()) problems.push({ code: 'unnamed', step: n.id, message: 'A step has no name.' })
  return { ok: problems.length === 0, problems, unreachable, deadEnds }
}

export function transitionsFrom(graph, stepId) {
  return (graph?.edges ?? []).filter(e => e.source === stepId).map(e => {
    const target = graph.nodes.find(n => n.id === e.target)
    return { to: e.target, toLabel: target?.label ?? e.target, label: e.label || target?.label || e.target, refusal: isRefusal(e, target) }
  })
}

export function isRefusal(edge, target) {
  return /refus|reject|deny|denied/i.test(edge?.label ?? '') || (target?.kind === 'decision' && target?.settings?.outcome === 'refused')
}

export function sanitizeGraph(graph) {
  const nodes = (graph.nodes ?? []).slice(0, 400).map(n => ({
    id: String(n.id).slice(0, 64),
    label: String(n.label ?? '').slice(0, 200),
    kind: ['intake', 'review', 'inspection', 'public-notice', 'decision'].includes(n.kind) ? n.kind : 'review',
    teamId: Number.isInteger(n.teamId) ? n.teamId : null,
    slaDays: Number.isInteger(n.slaDays) && n.slaDays >= 0 && n.slaDays <= 365 ? n.slaDays : null,
    handbookSection: n.handbookSection ? String(n.handbookSection).slice(0, 200) : null,
    settings: n.settings && typeof n.settings === 'object' ? n.settings : {},
    position: n.position && Number.isFinite(n.position.x) && Number.isFinite(n.position.y) ? { x: Math.round(n.position.x), y: Math.round(n.position.y) } : null
  }))
  const ids = new Set(nodes.map(n => n.id))
  const edges = (graph.edges ?? []).filter(e => ids.has(e.source) && ids.has(e.target) && e.source !== e.target).slice(0, 1000).map(e => ({
    source: e.source, target: e.target, label: String(e.label ?? '').slice(0, 120),
    ...(e.sourceSide ? { sourceSide: e.sourceSide } : {}), ...(e.targetSide ? { targetSide: e.targetSide } : {})
  }))
  return { nodes, edges }
}
