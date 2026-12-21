import {
  ApiError,
  apiRequest,
  queryString,
} from './client.js'
import { DEFAULT_INCLUDE_DEMO, effectiveIncludeDemo } from '../config.js'
import {
  normalizeAllTrends,
  normalizeCampOutcome,
  normalizeCamps,
  normalizeImpactFeed,
  normalizeLocalities,
  normalizeLocalityTrend,
  normalizeRecommendations,
  normalizeResources,
  normalizeSummary,
} from './normalize.js'

export async function getSummary({ includeDemo = DEFAULT_INCLUDE_DEMO } = {}) {
  return normalizeSummary(await apiRequest(
    `/api/v2/analytics/summary${queryString({ includeDemo: effectiveIncludeDemo(includeDemo) })}`,
    { skipAuth: true },
  ))
}

export async function getLocalities({ includeDemo = DEFAULT_INCLUDE_DEMO } = {}) {
  return normalizeLocalities(await apiRequest(
    `/api/v2/analytics/localities${queryString({ includeDemo: effectiveIncludeDemo(includeDemo) })}`,
    { skipAuth: true },
  ))
}

export async function getLocalityTrend(
  name,
  weeks = 12,
  { includeDemo = DEFAULT_INCLUDE_DEMO } = {},
) {
  const path = `/api/v2/analytics/localities/${encodeURIComponent(name)}/trend`
  const payload = await apiRequest(`${path}${queryString({ weeks, includeDemo: effectiveIncludeDemo(includeDemo) })}`, { skipAuth: true })
  return normalizeLocalityTrend(payload)
}

export async function getAllTrends(weeks = 12, { includeDemo = DEFAULT_INCLUDE_DEMO } = {}) {
  try {
    const payload = await apiRequest(
      `/api/v2/analytics/trends${queryString({ weeks, includeDemo: effectiveIncludeDemo(includeDemo) })}`,
      { skipAuth: true },
    )
    return normalizeAllTrends(payload)
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 404) throw error
    const localities = await getLocalities({ includeDemo })
    const trends = await Promise.all(localities.map(async (locality) => ({
      locality: locality.name,
      ...await getLocalityTrend(locality.name, weeks, { includeDemo }),
    })))
    return normalizeAllTrends({ generatedAt: null, weeks, localities: trends })
  }
}

export async function getImpactFeed({ includeDemo = DEFAULT_INCLUDE_DEMO } = {}) {
  const payload = await apiRequest(
    `/api/v2/public/impact-feed${queryString({ includeDemo: effectiveIncludeDemo(includeDemo) })}`,
    { skipAuth: true },
  )
  return normalizeImpactFeed(payload)
}

export async function getRecommendations(
  campsAvailable = 3,
  { includeDemo = DEFAULT_INCLUDE_DEMO } = {},
) {
  const payload = await apiRequest('/api/v2/camps/recommendations', {
    method: 'POST',
    body: JSON.stringify({ campsAvailable, includeDemo: effectiveIncludeDemo(includeDemo) }),
  })
  return normalizeRecommendations(payload)
}

export async function getCampOutcome(campId) {
  try {
    const payload = await apiRequest(`/api/v2/camps/${encodeURIComponent(campId)}/outcome`)
    return normalizeCampOutcome(payload)
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null
    throw error
  }
}

export async function submitCampOutcome(campId, payload) {
  const result = await apiRequest(`/api/v2/camps/${encodeURIComponent(campId)}/outcome`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  return normalizeCampOutcome(result)
}

export async function getCampImpact(campId) {
  const payload = await apiRequest(`/api/v2/camps/${encodeURIComponent(campId)}/impact`)
  return normalizeImpactFeed([payload])[0] ?? null
}

export async function getResources({ includeDemo = DEFAULT_INCLUDE_DEMO, ...options } = {}) {
  const payload = await apiRequest(`/api/resources${queryString({ includeDemo: effectiveIncludeDemo(includeDemo) })}`, {
    ...options,
    skipAuth: options.skipAuth ?? true,
  })
  return normalizeResources(payload)
}

export async function getCamps({ includeDemo = DEFAULT_INCLUDE_DEMO } = {}) {
  const payload = await apiRequest(`/api/camps${queryString({ includeDemo: effectiveIncludeDemo(includeDemo) })}`, { skipAuth: true })
  return normalizeCamps(payload)
}
