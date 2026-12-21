const CACHE_KEY = 'swasthya-cache-v1'

function readCache() {
  try {
    const value = localStorage.getItem(CACHE_KEY)
    if (!value) return {}
    const parsed = JSON.parse(value)
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
  } catch {
    return {}
  }
}

export function readPublicCache(name) {
  const cache = readCache()
  const item = cache[name] || cache[`${name}:real`]
  if (!item || !('data' in item)) return undefined
  return item.data
}

export function savePublicCache(name, data) {
  try {
    const cache = readCache()
    cache[name] = { savedAt: Date.now(), data }
    delete cache[`${name}:demo`]
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache))
  } catch {
    // Storage failures should not prevent public data from loading.
  }
}

export const PUBLIC_CACHE_KEY = CACHE_KEY
