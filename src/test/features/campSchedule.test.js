import { describe, expect, it } from 'vitest'
import { isCampUpcoming, scheduleStatusLabel } from '../../features/campSchedule.js'

const today = '2026-12-20'

describe('camp schedule dates and labels', () => {
  it('does not include a past planned camp in Upcoming only', () => {
    expect(isCampUpcoming({ status: 'PLANNED', campDate: '2026-12-19' }, today)).toBe(false)
    expect(scheduleStatusLabel({ status: 'PLANNED', campDate: '2026-12-19' }, today, 'Date passed')).toBe('Date passed')
  })

  it('keeps future planned camps upcoming and completed camps out of the filter', () => {
    expect(isCampUpcoming({ status: 'PLANNED', campDate: '2026-12-21' }, today)).toBe(true)
    expect(scheduleStatusLabel({ status: 'PLANNED', campDate: '2026-12-21' }, today, 'Date passed')).toBe('Upcoming')
    expect(isCampUpcoming({ status: 'COMPLETED', campDate: '2026-12-21' }, today)).toBe(false)
  })
})
