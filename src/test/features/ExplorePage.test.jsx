import { describe, expect, it } from 'vitest'
import { buildGaugeIcon } from '../../features/explore/gaugeIcon.js'
import { readMapUrlState, selectLocalityInUrl, updateMapUrlState } from '../../features/explore/urlState.js'
import { mapTileConfig } from '../../features/explore/tiles.js'
import { selectNonOverlappingLabels } from '../../features/explore/markerLabels.js'

describe('Explore map gauge markers', () => {
  it('renders an accessible rate and solid ring for an OK locality', () => {
    const icon = buildGaugeIcon({ name: 'Harohalli', need: { status: 'OK', smoothedRate: 0.41, band: 'HIGH', confidence: 'MEDIUM', count: 37 } })
    expect(icon.options.html).toContain('41%')
    expect(icon.options.html).toContain('Harohalli, 41 percent unmet need, high, medium confidence')
    expect(icon.options.html).not.toContain('is-low-confidence')
  })

  it('uses a dashed ring when confidence is low', () => {
    const icon = buildGaugeIcon({ name: 'Whitefield', need: { status: 'OK', smoothedRate: 0.32, confidence: 'LOW', count: 8 } })
    expect(icon.options.html).toContain('is-low-confidence')
    expect(icon.options.html).toContain('is-low-confidence')
  })

  it('shows no percentage when data is insufficient', () => {
    const icon = buildGaugeIcon({ name: 'Kengeri', need: { status: 'INSUFFICIENT_DATA', smoothedRate: 0.3, confidence: 'LOW', count: 2 } })
    expect(icon.options.html).toContain('gauge-empty')
    expect(icon.options.html).toContain('not enough responses yet')
    const markerText = icon.options.html.match(/<text[^>]*>(.*?)<\/text>/)?.[1]
    expect(markerText).toBe('–')
    expect(icon.options.html).not.toContain('percent unmet need')
  })
})

describe('Explore selection URL', () => {
  it('adds, restores, and clears the locality without dropping other query state', () => {
    const initial = new URLSearchParams('demo=1&layer=need')
    const selected = selectLocalityInUrl(initial, 'Harohalli')
    expect(selected.get('locality')).toBe('Harohalli')
    expect(selected.get('demo')).toBe('1')
    expect(new URLSearchParams(selected.toString()).get('locality')).toBe('Harohalli')
    expect(selectLocalityInUrl(selected, null).has('locality')).toBe(false)
  })

  it('round-trips active metrics, barrier choice, and map overlay toggles', () => {
    const state = updateMapUrlState(new URLSearchParams('demo=1'), {
      layer: 'barrier',
      barrier: 'COST',
      overlays: new Set(['rings', 'facilities', 'camps']),
    })
    expect(state.toString()).toContain('layer=barrier')
    expect(state.toString()).toContain('barrier=COST')
    expect(readMapUrlState(new URLSearchParams(state)).layer).toBe('barrier')
    expect([...readMapUrlState(new URLSearchParams(state)).overlays]).toEqual(['rings', 'facilities', 'camps'])

    const resetOverlays = updateMapUrlState(state, { overlays: new Set() })
    expect([...readMapUrlState(new URLSearchParams(resetOverlays)).overlays]).toEqual([])
    expect(readMapUrlState(new URLSearchParams('')).overlays.has('rings')).toBe(true)
  })
})

describe('Explore map tiles', () => {
  it('uses attributed OpenStreetMap tiles when there is no CARTO key', () => {
    const tiles = mapTileConfig(false, '')
    expect(tiles.url).toBe('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png')
    expect(tiles.attribution).toContain('openstreetmap.org/copyright')
    expect(tiles.url).not.toContain('cartocdn')
  })

  it('uses the matching CARTO theme and URL-encodes a configured key', () => {
    const tiles = mapTileConfig(true, 'team key')
    expect(tiles.url).toContain('/dark_all/')
    expect(tiles.url).toContain('api_key=team%20key')
    expect(tiles.attribution).toContain('carto.com/attributions')
  })
})

describe('Explore marker label layout', () => {
  const nearby = [
    { name: 'Devanahalli', x: 100, y: 100 },
    { name: 'Kengeri', x: 120, y: 102 },
    { name: 'Avalahalli', x: 101, y: 102 },
    { name: 'Yelahanka', x: 210, y: 100 },
  ]

  it('hides colliding labels while keeping spaced locality names visible', () => {
    const visible = selectNonOverlappingLabels(nearby, 11)
    expect(visible.has('Devanahalli')).toBe(true)
    expect(visible.has('Yelahanka')).toBe(true)
    expect(visible.size).toBeLessThan(nearby.length)
  })

  it('prioritizes selected and hovered localities below the label zoom threshold', () => {
    const visible = selectNonOverlappingLabels(nearby, 8, 'Kengeri', 'Yelahanka')
    expect(visible.has('Kengeri')).toBe(true)
    expect(visible.has('Yelahanka')).toBe(true)
    expect(visible.has('Devanahalli')).toBe(false)
  })

  it('keeps a label away from another locality gauge percentage', () => {
    const visible = selectNonOverlappingLabels([
      { name: 'Avalahalli', x: 100, y: 100 },
      { name: 'Yelahanka', x: 100, y: 150 },
    ], 11, 'Avalahalli')
    expect(visible.has('Avalahalli')).toBe(false)
  })
})
