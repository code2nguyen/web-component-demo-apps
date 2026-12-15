// Reference data shared by several screens (teams, districts, reviewers, step kinds, permit types),
// fetched once per session and reused.
import { api } from './api.js'

const cache = new Map()
function cached(key, path) {
  return () => {
    if (!cache.has(key)) cache.set(key, api(path).catch(error => { cache.delete(key); throw error }))
    return cache.get(key)
  }
}
export const teams = cached('teams', '/api/teams')
export const districts = cached('districts', '/api/districts')
export const reviewers = cached('reviewers', '/api/reviewers')
export const stepKinds = () => api('/api/step-kinds')
export const permitTypes = cached('permit-types', '/api/permit-types')
export const forgetPermitTypes = () => cache.delete('permit-types')

export const kindLabels = { intake: 'Intake', review: 'Review', inspection: 'Inspection', 'public-notice': 'Public notice', decision: 'Decision' }
