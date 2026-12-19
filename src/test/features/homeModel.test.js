import { describe, expect, it } from 'vitest'
import { buildConstellationPoints, buildPresentTour, homeKpis } from '../../features/homeModel.js'

describe('home model', () => {
  it('hides thin city-wide summary rates and headline barrier', () => {
    const [,, need, barrier] = homeKpis({ responseCount: 4, localityCount: 3, cityWideStatus: 'INSUFFICIENT_DATA', cityWideRate: null, topBarrier: 'COST' })
    expect(need.value).toBeNull()
    expect(need.honestEmpty).toBe('Not enough data yet')
    expect(barrier.value).toBeNull()
  })

  it('keeps a supported city-wide rate', () => {
    expect(homeKpis({ cityWideStatus: 'OK', cityWideRate: 0.42 })[2].value).toBe(0.42)
  })

  it('builds the five present steps from locality, barrier, timeline and recommendation data', () => {
    const localities = [
      { name: 'Avalahalli', need: { status: 'OK', smoothedRate: 0.55, barrierShares: { COST: 0.4 } } },
      { name: 'Whitefield', need: { status: 'OK', smoothedRate: 0.3, barrierShares: {} } },
    ]
    const trends = [{ locality: 'Avalahalli', series: [{ smoothedRate: 0.6 }, { smoothedRate: 0.55 }] }]
    const tour = buildPresentTour(localities, trends, { locality: 'Avalahalli' }, true)
    expect(tour.disabled).toBe(false)
    expect(tour.steps).toHaveLength(5)
    expect(tour.steps[0]).toContain('2 localities')
    expect(tour.steps[1]).toContain('55%')
    expect(tour.steps[2]).toContain('Cost')
    expect(tour.steps[3]).toContain('60% to 55%')
    expect(tour.steps[4]).toContain('Avalahalli')
    expect(tour.steps.join(' ')).not.toContain('caused')
  })

  it('disables present mode when every locality has insufficient data', () => {
    const tour = buildPresentTour([{ name: 'Kengeri', need: { status: 'INSUFFICIENT_DATA', smoothedRate: 0.63 } }])
    expect(tour.disabled).toBe(true)
    expect(tour.message).toContain('enough responses')
    expect(tour.steps).toEqual([])
  })

  it('normalizes locality coordinates into the constellation area', () => {
    const points = buildConstellationPoints([
      { name: 'A', latitude: 12, longitude: 77 },
      { name: 'B', latitude: 14, longitude: 79 },
    ])
    expect(points[0]).toMatchObject({ x: 10, y: 88 })
    expect(points[1]).toMatchObject({ x: 90, y: 12 })
  })
})
