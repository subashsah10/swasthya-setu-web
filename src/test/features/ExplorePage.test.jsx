import { describe, expect, it } from 'vitest'
import { buildGaugeIcon } from '../../features/explore/gaugeIcon.js'
import { readMapUrlState, selectLocalityInUrl, updateMapUrlState } from '../../features/explore/urlState.js'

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
