// Each round (development, or a correction round after a Product Owner
// rejection) should iterate on targeted tests and run the full final check and
// perf run once at its end. Defaults apply to trials frozen before this rule.
const roundDefaults = { maxFullChecks: 2, maxFullPerfRuns: 1, timeboxMinutes: 90 }
const roundRules = config => ({ ...roundDefaults, ...(config.rounds ?? {}) })
// When the current round started: the last stamped review, else the reveal.
const roundStart = ai => ai.reviewer?.reviewedAt ?? ai.revealedAt ?? ai.firstAttemptAt
export function roundPace(ai, config, now = new Date()) {
  const rules = roundRules(config)
  const since = roundStart(ai)
  const after = at => since && at && at > since
  const checks = [...(ai.checks.finalHistory ?? []), ...(ai.checks.final ? [ai.checks.final] : [])].filter(c => after(c.at)).length
  const perfRuns = [...(ai.metrics.performanceHistory ?? []), ...(ai.metrics.performance ? [ai.metrics.performance] : [])].filter(p => after(p.at)).length
  const minutes = since ? Math.round((now - new Date(since)) / 60000) : 0
  const warnings = []
  if (checks > rules.maxFullChecks) warnings.push(`${checks} full final checks this round (target ${rules.maxFullChecks}); while fixing, run only the affected tests (npx playwright test --grep "S7|E5") and run check --phase final once at the end of the round`)
  if (perfRuns > rules.maxFullPerfRuns) warnings.push(`${perfRuns} full perf runs this round (target ${rules.maxFullPerfRuns}); iterate with trial.mjs perf ID --only P8,P11 --quick`)
  if (since && minutes > rules.timeboxMinutes) warnings.push(`this round has run ${minutes} min (time box ${rules.timeboxMinutes}); record what is unfixed as a failure or a logged c2n defect and send the round to review`)
  return { since, checks, perfRuns, minutes, rules, warnings }
}
