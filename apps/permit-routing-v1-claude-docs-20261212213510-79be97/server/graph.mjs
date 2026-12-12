// Routing graph rules (domain logic): which steps are reachable, which reach a decision,
// the first step of a routing and the transitions leaving a step.

export const isRefusal = (graph, edge) => {
  const target = graph.nodes.find(n => n.id === edge.target)
  return /refus|reject/i.test(edge.label ?? '') || target?.settings?.outcome === 'refused'
}

export function firstStep(graph) {
  return graph.nodes.find(n => n.kind === 'intake') ?? null
}

export function outgoing(graph, stepId) {
  return graph.edges.filter(e => e.source === stepId).map(e => {
    const target = graph.nodes.find(n => n.id === e.target)
    return { source: e.source, target: e.target, label: e.label || `To ${target?.label ?? e.target}`, targetLabel: target?.label ?? e.target, refusal: isRefusal(graph, e), decision: target?.kind === 'decision' }
  })
}

// Problems that block publishing: no intake, steps unreachable from intake, steps with no
// path to a decision step.
export function validateGraph(graph) {
  const nodes = graph?.nodes ?? []
  const edges = graph?.edges ?? []
  const problems = []
  if (!nodes.length) return [{ code: 'empty', message: 'The routing has no steps yet.' }]
  const intakes = nodes.filter(n => n.kind === 'intake')
  if (intakes.length !== 1) problems.push({ code: 'intake', message: intakes.length ? 'The routing has more than one intake step.' : 'The routing has no intake step.' })
  const decisions = nodes.filter(n => n.kind === 'decision')
  if (!decisions.length) problems.push({ code: 'decision', message: 'The routing has no decision step.' })
  const out = new Map(nodes.map(n => [n.id, []]))
  const inn = new Map(nodes.map(n => [n.id, []]))
  for (const e of edges) { out.get(e.source)?.push(e.target); inn.get(e.target)?.push(e.source) }
  const walk = (starts, next) => {
    const seen = new Set(starts)
    const stack = [...starts]
    while (stack.length) for (const m of next.get(stack.pop()) ?? []) if (!seen.has(m)) { seen.add(m); stack.push(m) }
    return seen
  }
  const reachable = walk(intakes.slice(0, 1).map(n => n.id), out)
  const reachesDecision = walk(decisions.map(n => n.id), inn)
  for (const n of nodes) {
    if (intakes.length && !reachable.has(n.id)) problems.push({ code: 'unreachable', step: n.id, label: n.label, message: `“${n.label}” cannot be reached from intake.` })
    if (decisions.length && !reachesDecision.has(n.id)) problems.push({ code: 'dead-end', step: n.id, label: n.label, message: `“${n.label}” has no path to a decision.` })
  }
  return problems
}

export const dueFor = (node, from = new Date()) => {
  const days = Number.isFinite(node?.slaDays) ? node.slaDays : 30
  return new Date(from.getTime() + days * 86400000)
}

// Breadth-first depth of each step from intake, to order queue groups along the routing.
export function stepDepths(graph) {
  const depth = new Map()
  const start = firstStep(graph)
  if (!start) return depth
  depth.set(start.id, 0)
  const queue = [start.id]
  while (queue.length) {
    const id = queue.shift()
    for (const e of graph.edges) if (e.source === id && !depth.has(e.target)) { depth.set(e.target, depth.get(id) + 1); queue.push(e.target) }
  }
  return depth
}
