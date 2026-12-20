import { describe, expect, it } from 'vitest'
import { filterLocalities } from '../../features/explore/filters.js'

const localities = [
  { name: 'Harohalli', need: { band: 'HIGH', barrierShares: { COST: 0.6, DISTANCE: 0.3, TRANSPORT: 0.2, LANGUAGE: 0.1 } } },
  { name: 'Whitefield', need: { band: 'LOW', barrierShares: { COST: 0.7, NO_FACILITY: 0.5 } } },
  { name: 'Kengeri', need: { band: 'HIGH', barrierShares: { DISTANCE: 0.8 } } },
]

describe('Explore locality filters', () => {
  it('combines case-insensitive search, selected bands, and top-three barrier matching', () => {
    expect(filterLocalities(localities, { search: 'field', bands: ['LOW'], barrier: 'COST' }).map(({ name }) => name)).toEqual(['Whitefield'])
    expect(filterLocalities(localities, { barrier: 'TRANSPORT' }).map(({ name }) => name)).toEqual(['Harohalli'])
    expect(filterLocalities(localities, { barrier: 'LANGUAGE' })).toEqual([])
  })

  it('returns all localities when filters are reset', () => {
    expect(filterLocalities(localities)).toEqual(localities)
  })
})
