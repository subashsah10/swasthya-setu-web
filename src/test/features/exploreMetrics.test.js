import { describe, expect, it } from 'vitest'
import { formatMetricValue, getLocalityMetric } from '../../features/explore/metrics.js'

const locality = {
  name: 'Harohalli',
  need: { status: 'OK', band: 'HIGH', confidence: 'MEDIUM', smoothedRate: 0.41, barrierShares: { COST: 0.6, DISTANCE: 0.3 } },
  context: { status: 'OK', awarenessGapShare: 0.25, avgTravelMinutes: 48 },
}

describe('Explore map metrics', () => {
  it('selects unmet need, barrier share, awareness gap, and typical travel with the right display units', () => {
    expect(formatMetricValue(getLocalityMetric(locality, 'need'))).toBe('41%')
    expect(formatMetricValue(getLocalityMetric(locality, 'barrier', 'COST'))).toBe('60%')
    expect(formatMetricValue(getLocalityMetric(locality, 'awareness'))).toBe('25%')
    expect(formatMetricValue(getLocalityMetric(locality, 'travel', '', 60))).toBe('48 min')
  })

  it('returns unavailable for missing or insufficient metrics', () => {
    expect(getLocalityMetric({ ...locality, need: { ...locality.need, status: 'INSUFFICIENT_DATA' } }, 'need').available).toBe(false)
    expect(getLocalityMetric(locality, 'barrier', 'UNKNOWN').available).toBe(false)
    expect(getLocalityMetric({ ...locality, context: {} }, 'awareness').available).toBe(false)
    expect(getLocalityMetric({ ...locality, context: {} }, 'travel').available).toBe(false)
  })
})
