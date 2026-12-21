export function selectLocalityInUrl(params, name) {
  const next = new URLSearchParams(params)
  next.delete('demo')
  if (name) next.set('locality', name)
  else next.delete('locality')
  return next
}

const validLayers = new Set(['need', 'barrier', 'awareness', 'travel'])
const validMapLayers = new Set(['rings', 'facilities', 'camps'])

export function readMapUrlState(params) {
  const requestedLayer = params.get('layer')
  const rawOverlays = params.get('layers')
  return {
    layer: validLayers.has(requestedLayer) ? requestedLayer : 'need',
    barrier: params.get('barrier') || '',
    overlays: new Set((rawOverlays === null ? 'rings' : rawOverlays).split(',').filter((value) => validMapLayers.has(value))),
  }
}

export function updateMapUrlState(params, { layer, barrier, overlays } = {}) {
  const next = new URLSearchParams(params)
  next.delete('demo')
  if (layer) {
    if (layer === 'need') next.delete('layer')
    else next.set('layer', layer)
  }
  if (barrier !== undefined) {
    if (barrier) next.set('barrier', barrier)
    else next.delete('barrier')
  }
  if (overlays) {
    const canonical = ['rings', 'facilities', 'camps'].filter((key) => overlays.has(key))
    if (canonical.length === 1 && canonical[0] === 'rings') next.delete('layers')
    else if (canonical.length) next.set('layers', canonical.join(','))
    else next.set('layers', '')
  }
  return next
}
