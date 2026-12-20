const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL?.trim()
  || (import.meta.env.DEV ? 'http://localhost:8080' : '')
).replace(/\/+$/, '')
const AUTH_STORAGE_KEY = 'swasthya-setu-auth'
export const AUTH_EXPIRED_EVENT = 'swasthya-auth-expired'
const REQUEST_TIMEOUT_MS = 60_000

export class ApiError extends Error {
  constructor(message, status, body) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.body = body
  }
}

export function readStoredAuth() {
  try {
    const stored = localStorage.getItem(AUTH_STORAGE_KEY)
    return stored ? JSON.parse(stored) : null
  } catch (error) {
    console.error('Unable to restore the saved session.', error)
    localStorage.removeItem(AUTH_STORAGE_KEY)
    return null
  }
}

export function storeAuth(auth) {
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(auth))
}

export function clearStoredAuth() {
  localStorage.removeItem(AUTH_STORAGE_KEY)
}

export async function apiRequest(path, { token, skipAuth = false, ...options } = {}) {
  if (!API_BASE_URL) {
    throw new Error('VITE_API_BASE_URL must be configured before making API requests.')
  }

  const headers = new Headers(options.headers || {})
  if (options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }
  const authToken = skipAuth ? null : (token || (path === '/api/auth/login' ? null : readStoredAuth()?.token))
  if (authToken) headers.set('Authorization', `Bearer ${authToken}`)

  const { signal: requestSignal, ...fetchOptions } = options
  const controller = new AbortController()
  let timedOut = false
  const abortFromRequest = () => controller.abort(requestSignal?.reason)
  if (requestSignal?.aborted) abortFromRequest()
  else requestSignal?.addEventListener('abort', abortFromRequest, { once: true })
  const timeoutId = setTimeout(() => {
    timedOut = true
    controller.abort(new DOMException('Request timed out', 'TimeoutError'))
  }, REQUEST_TIMEOUT_MS)

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...fetchOptions,
      headers,
      signal: controller.signal,
    })
    if (response.status === 401 && authToken) {
      clearStoredAuth()
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT))
    }
    const contentType = response.headers.get('content-type') || ''
    const body = contentType.includes('application/json')
      ? await response.json()
      : await response.text()

    if (!response.ok) {
      const message = (typeof body === 'object' && body && (body.message || body.error || body.detail))
        || (typeof body === 'string' && body)
        || `Request failed (${response.status})`
      throw new ApiError(message, response.status, body)
    }
    return body
  } catch (error) {
    if (timedOut) throw new Error('The request timed out. Please retry.')
    throw error
  } finally {
    clearTimeout(timeoutId)
    requestSignal?.removeEventListener('abort', abortFromRequest)
  }
}

export function unwrapCollection(payload) {
  if (Array.isArray(payload)) return payload
  if (Array.isArray(payload?.value)) return payload.value
  if (Array.isArray(payload?.content)) return payload.content
  return []
}

export function queryString(parameters) {
  const search = new URLSearchParams()
  Object.entries(parameters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value))
    }
  })
  const query = search.toString()
  return query ? `?${query}` : ''
}

export async function getResources(options = {}) {
  return unwrapCollection(await apiRequest('/api/resources', options))
}

export async function getLocalities(options = {}) {
  return unwrapCollection(await apiRequest('/api/analytics/localities', options))
}

export async function getSurveyLocalities(options = {}) {
  return unwrapCollection(await apiRequest('/api/v2/analytics/localities?includeDemo=true', {
    ...options,
    skipAuth: true,
  }))
}

export async function submitSurveyV2(payload, options = {}) {
  return apiRequest('/api/v2/surveys', {
    ...options,
    skipAuth: true,
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function submitLegacySurvey(payload, options = {}) {
  return apiRequest('/api/surveys', {
    ...options,
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function getSummary(options = {}) {
  return apiRequest('/api/analytics/summary', options)
}

export async function getV2Summary({ includeDemo = false } = {}) {
  const query = queryString({ includeDemo })
  return apiRequest(`/api/v2/analytics/summary${query}`, { skipAuth: true })
}

export async function getV2Localities({ includeDemo = false } = {}) {
  const query = queryString({ includeDemo })
  const response = await apiRequest(`/api/v2/analytics/localities${query}`, { skipAuth: true })
  return unwrapCollection(response)
}

export async function getV2LocalityDetail(name, { includeDemo = false } = {}) {
  const query = queryString({ includeDemo })
  return apiRequest(`/api/v2/analytics/localities/${encodeURIComponent(name)}${query}`, { skipAuth: true })
}

export async function getV2LocalityTrend(name, { weeks = 12, includeDemo = false } = {}) {
  const query = queryString({ weeks, includeDemo })
  return apiRequest(`/api/v2/analytics/localities/${encodeURIComponent(name)}/trend${query}`, { skipAuth: true })
}

export async function getV2Compare(localities, { includeDemo = false } = {}) {
  const query = queryString({
    localities: Array.isArray(localities) ? localities.join(',') : localities,
    includeDemo,
  })
  const response = await apiRequest(`/api/v2/analytics/compare${query}`, { skipAuth: true })
  return unwrapCollection(response)
}

export async function getV2ImpactFeed({ includeDemo = false } = {}) {
  const query = queryString({ includeDemo })
  const response = await apiRequest(`/api/v2/public/impact-feed${query}`, { skipAuth: true })
  return unwrapCollection(response)
}

export async function getCampRecommendations({ campsAvailable, includeDemo = false }) {
  return apiRequest('/api/v2/camps/recommendations', {
    method: 'POST',
    body: JSON.stringify({ campsAvailable, includeDemo }),
  })
}

export async function submitCampOutcome(campId, payload) {
  return apiRequest(`/api/v2/camps/${encodeURIComponent(campId)}/outcome`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function getCampOutcome(campId) {
  return apiRequest(`/api/v2/camps/${encodeURIComponent(campId)}/outcome`)
}

export async function getCampImpact(campId) {
  return apiRequest(`/api/v2/camps/${encodeURIComponent(campId)}/impact`)
}
