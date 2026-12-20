import { describe, expect, it } from 'vitest'
import {
  normalizeAllTrends,
  normalizeLocalities,
  normalizeLocality,
  normalizeSummary,
} from '../api/normalize.js'

describe('API normalizers', () => {
  it('normalizes numeric strings and preserves response fields', () => {
    const summary = normalizeSummary({ localityCount: '4', cityWideRate: '0.42', generatedAt: '2026-12-19T00:00:00Z' })
    expect(summary).toMatchObject({ localityCount: 4, cityWideRate: 0.42, generatedAt: '2026-12-19T00:00:00Z' })

    const [locality] = normalizeLocalities([{ name: 'Avalahalli', latitude: '13.1', need: { status: 'OK', count: '8', smoothedRate: '0.4', band: 'NEW_BAND' } }])
    expect(locality.latitude).toBe(13.1)
    expect(locality.need).toMatchObject({ count: 8, smoothedRate: 0.4, band: 'NEW_BAND' })
  })

  it('handles null and sparse payloads without throwing', () => {
    expect(normalizeSummary(null).cityWideRate).toBeNull()
    expect(normalizeLocalities(null)).toEqual([])
    expect(normalizeLocality({}).need).toBeNull()
    expect(normalizeAllTrends({ localities: [{ locality: 'Kengeri' }] }).localities[0].series).toEqual([])
  })
})
