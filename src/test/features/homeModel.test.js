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

  it('packs locality gauges inside the constellation without overlapping labels', () => {
    const localities = [
      { name: 'Devanahalli', latitude: 13.25, longitude: 77.71 },
      { name: 'Kengeri', latitude: 12.91, longitude: 77.48 },
      { name: 'Avalahalli', latitude: 13.08, longitude: 77.56 },
      { name: 'Yelahanka', latitude: 13.1, longitude: 77.59 },
      { name: 'Whitefield', latitude: 12.97, longitude: 77.75 },
      { name: 'Harohalli', latitude: 12.82, longitude: 77.42 },
    ]
    const points = buildConstellationPoints(localities, 360, 310)
    expect(points).toHaveLength(localities.length)
    expect(points.every(({ x, y }) => x >= 0 && x <= 100 && y >= 0 && y <= 100)).toBe(true)
    const pixels = points.map(({ locality, x, y }) => ({
      name: locality.name,
      x: x * 3.6,
      y: y * 3.1,
      width: Math.max(76, locality.name.length * 6 + 18),
    }))
    for (let i = 0; i < pixels.length; i += 1) {
      for (let j = i + 1; j < pixels.length; j += 1) {
        const horizontalOverlap = Math.abs(pixels[i].x - pixels[j].x) < (pixels[i].width + pixels[j].width) / 2 + 8
        const verticalOverlap = Math.abs(pixels[i].y - pixels[j].y) < 78
        expect(horizontalOverlap && verticalOverlap, `${pixels[i].name} overlaps ${pixels[j].name}`).toBe(false)
      }
    }
  })

  it('keeps identical coordinates separated as well', () => {
    const points = buildConstellationPoints([
      { name: 'A', latitude: 12, longitude: 77 },
      { name: 'B', latitude: 14, longitude: 79 },
    ])
    expect(Math.abs(points[0].x - points[1].x) > 20 || Math.abs(points[0].y - points[1].y) > 25).toBe(true)
  })
})
