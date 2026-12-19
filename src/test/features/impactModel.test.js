import { describe, expect, it } from 'vitest'
import { impactDelta, impactRatePosition, impactStatusMessage, impactTotals, sortImpactFeed } from '../../features/impactModel.js'

describe('impact model', () => {
  it('calculates the before-to-after change in percentage points', () => {
    expect(impactDelta(0.52, 0.4)).toBeCloseTo(-12)
    expect(impactDelta(null, 0.4)).toBeNull()
  })

  it('counts known impact totals and hides incomplete totals', () => {
    expect(impactTotals([{ locality: 'Avalahalli', attendees: 90 }, { locality: ' avalahalli ', attendees: 110 }])).toEqual({
      completedCamps: 2, peopleReached: 200, localitiesServed: 1,
    })
    expect(impactTotals([{ locality: 'Kengeri', attendees: null }])).toEqual({
      completedCamps: 1, peopleReached: null, localitiesServed: 1,
    })
  })

  it('sorts newest first and clamps visual positions to the 0 to 100 scale', () => {
    expect(sortImpactFeed([{ campDate: '2026-01-01' }, { campDate: '2026-02-01' }])[0].campDate).toBe('2026-02-01')
    expect(impactRatePosition(1.2)).toBe(100)
    expect(impactRatePosition(-0.1)).toBe(0)
    expect(impactRatePosition(null)).toBeNull()
  })

  it.each([
    ['MEASURED', 'Measured'],
    ['PENDING_FOLLOW_UP', 'Follow-up measurement pending'],
    ['INSUFFICIENT_SNAPSHOTS', 'Not enough data yet'],
  ])('labels status %s', (status, message) => {
    expect(impactStatusMessage(status)).toBe(message)
  })
})
