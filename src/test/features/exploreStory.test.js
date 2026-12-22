import { describe, expect, it } from 'vitest'
import { confidenceIntervalPosition, isHistoricalDate, localityAtWeek, trendChangeAt, whyThisRanking } from '../../features/explore/story.js'

const goodLocality = {
  name: 'Harohalli',
  need: { status: 'OK', smoothedRate: 0.41, ciLow: 0.28, ciHigh: 0.56, count: 37, barrierShares: { COST: 0.42, DISTANCE: 0.25 } },
}

describe('Explore locality story helpers', () => {
  it('uses live locality values at the latest date and slices only earlier dates', () => {
    expect(isHistoricalDate('2026-12-08', '2026-12-15')).toBe(true)
    expect(isHistoricalDate('2026-12-15', '2026-12-15')).toBe(false)
    expect(isHistoricalDate('', '2026-12-15')).toBe(false)
  })

  it('places a confidence interval within the 0 to 100 percent track', () => {
    expect(confidenceIntervalPosition(0.25, 0.6)).toEqual({ left: 25, width: 35 })
    expect(confidenceIntervalPosition(-0.2, 1.2)).toEqual({ left: 0, width: 100 })
    expect(confidenceIntervalPosition(null, 0.5)).toBeNull()
  })

  it('uses selected weekly points once the pilot minimum of one response is met', () => {
    const locality = { ...goodLocality, need: { ...goodLocality.need, status: 'INSUFFICIENT_DATA' } }
    const trend = { series: [
      { date: '2026-12-01', smoothedRate: 0.51, ciLow: 0.4, ciHigh: 0.62, responseCount: 1 },
      { date: '2026-12-08', smoothedRate: 0.44, ciLow: 0.32, ciHigh: 0.57, responseCount: 4 },
      { date: '2026-12-15', smoothedRate: 0.38, ciLow: 0.27, ciHigh: 0.49, responseCount: 9 },
    ] }
    expect(localityAtWeek(locality, trend, '2026-12-01').need).toMatchObject({ status: 'OK', smoothedRate: 0.51, count: 1 })
    expect(localityAtWeek(locality, trend, '2026-12-08').need).toMatchObject({ status: 'OK', smoothedRate: 0.44, count: 4 })
    expect(localityAtWeek(locality, trend, '2026-12-15').need).toMatchObject({ status: 'OK', smoothedRate: 0.38, count: 9 })
    expect(localityAtWeek(locality, trend, '2026-12-22').need.smoothedRate).toBeNull()
  })

  it('computes selected-week four-week changes and uses the API change for the latest week', () => {
    const series = Array.from({ length: 5 }, (_, index) => ({
      date: `2026-12-${String(index + 1).padStart(2, '0')}`,
      smoothedRate: 0.2 + index * 0.03,
      responseCount: 10,
    }))
    expect(trendChangeAt(series, '2026-12-05', '2026-12-05', 0.99)).toBeCloseTo(0.12)
    expect(trendChangeAt(series, '2026-12-02', '2026-12-05', 0.99)).toBeNull()
    expect(trendChangeAt(series, '2026-12-05', '2026-12-05', 0.05)).toBe(0.12)
  })

  it('explains supported rates and handles insufficient or sparse shapes without unsupported numbers', () => {
    const explanation = whyThisRanking(goodLocality, 2, 6)
    expect(explanation).toContain('priority 2 of 6')
    expect(explanation).toContain('41.0%')
    expect(explanation).toContain('Cost (42.0%)')
    expect(explanation).not.toMatch(/caused|proved/i)
    expect(whyThisRanking({ name: 'New area', need: { status: 'INSUFFICIENT_DATA', smoothedRate: 0.5 } }, 1, 1)).not.toContain('50%')
    expect(whyThisRanking({ name: 'Sparse', need: { status: 'OK', smoothedRate: 0.2 } }, 1, 1)).toContain('20.0%')
  })
})
