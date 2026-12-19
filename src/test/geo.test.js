import { describe, expect, it } from 'vitest'
import { haversineKm } from '../lib/geo.js'

describe('haversine distance', () => {
  it('calculates Whitefield to Kengeri at about 25 km', () => {
    const distance = haversineKm(
      { latitude: 12.969, longitude: 77.750 },
      { latitude: 12.917, longitude: 77.483 },
    )
    expect(distance).toBeGreaterThan(20)
    expect(distance).toBeLessThan(30)
  })

  it('returns null for missing coordinates', () => {
    expect(haversineKm({}, { latitude: 1, longitude: 2 })).toBeNull()
  })
})
