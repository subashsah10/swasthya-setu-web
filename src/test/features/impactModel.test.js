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

  it('counts only completed demo camps and hides totals with missing fields', () => {
    expect(impactTotals([
      { locality: 'Avalahalli', attendees: 90, campStatus: 'COMPLETED' },
      { locality: 'Whitefield', attendees: null, impactStatus: 'MEASURED' },
      { locality: 'Kengeri', attendees: 110 },
      { locality: 'Planned area', attendees: 50, campStatus: 'PLANNED' },
      null,
    ])).toEqual({ completedCamps: 3, peopleReached: null, localitiesServed: 3 })
    expect(impactTotals(null)).toEqual({ completedCamps: 0, peopleReached: null, localitiesServed: null })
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

  it('uses sentence case for unrecognized impact statuses', () => {
    expect(impactStatusMessage('NEW_STATUS')).toBe('New status')
  })
})
