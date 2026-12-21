export const SHAREABLE_STATE_PARAMS = ['locality', 'layer', 'barrier', 'layers', 'week', 'compare', 'l', 'tour', 'tab', 'fromDate', 'toDate', 'search', 'bands', 'filterBarrier', 'upcomingOnly']
const PRIVATE_PARAM = /token|password|secret|authorization/i

export function normalizeShareableSearch(search = '') {
  const source = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search)
  const next = new URLSearchParams()
  for (const [key, value] of source.entries()) {
    if (key !== 'demo' && !PRIVATE_PARAM.test(key)) next.append(key, value)
  }
  return next.toString()
}

export function shareableViewUrl({ pathname = '/', search = '', origin = 'https://example.org' } = {}) {
  const params = new URLSearchParams(normalizeShareableSearch(search))
  const query = params.toString()
  return `${origin}${pathname}${query ? `?${query}` : ''}`
}

export async function copyShareableView({ pathname, search, origin, clipboard = globalThis.navigator?.clipboard } = {}) {
  const link = shareableViewUrl({ pathname, search, origin })
  if (!clipboard?.writeText) throw new Error('Clipboard access is unavailable.')
  await clipboard.writeText(link)
  return link
}
