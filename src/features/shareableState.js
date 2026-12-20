export const SHAREABLE_STATE_PARAMS = ['locality', 'layer', 'barrier', 'layers', 'week', 'compare', 'l', 'tour', 'demo', 'tab', 'fromDate', 'toDate', 'search', 'bands', 'filterBarrier', 'upcomingOnly']
const PRIVATE_PARAM = /token|password|secret|authorization/i

export function normalizeShareableSearch(search = '') {
  const source = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search)
  const next = new URLSearchParams()
  for (const [key, value] of source.entries()) {
    if (!PRIVATE_PARAM.test(key)) next.append(key, value)
  }
  return next.toString()
}

export function shareableViewUrl({ pathname = '/', search = '', includeDemo = false, origin = 'https://example.org' } = {}) {
  const params = new URLSearchParams(normalizeShareableSearch(search))
  params.set('demo', includeDemo ? '1' : '0')
  const query = params.toString()
  return `${origin}${pathname}${query ? `?${query}` : ''}`
}

export async function copyShareableView({ pathname, search, includeDemo, origin, clipboard = globalThis.navigator?.clipboard } = {}) {
  const link = shareableViewUrl({ pathname, search, includeDemo, origin })
  if (!clipboard?.writeText) throw new Error('Clipboard access is unavailable.')
  await clipboard.writeText(link)
  return link
}
