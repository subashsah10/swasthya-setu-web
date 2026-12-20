import { describe, expect, it } from 'vitest'
import { campTypePayload, validateOutcome } from '../../features/campValidation.js'

describe('camp outcome validation', () => {
  it('requires attendees and accepts optional whole-number referrals', () => {
    expect(validateOutcome({ attendees: '', referrals: '', servicesDelivered: '', notes: '' }).error).toContain('Attendees')
    expect(validateOutcome({ attendees: '2.5', referrals: '', servicesDelivered: '', notes: '' }).error).toContain('Attendees')
    expect(validateOutcome({ attendees: '0', referrals: '-1', servicesDelivered: '', notes: '' }).error).toContain('Referrals')
    expect(validateOutcome({ attendees: '12', referrals: '', servicesDelivered: '', notes: '' })).toEqual({ error: '', payload: { attendees: 12 } })
  })

  it('enforces text limits and emits the valid payload fields', () => {
    expect(validateOutcome({ attendees: '1', referrals: '', servicesDelivered: 'x'.repeat(501), notes: '' }).error).toContain('500')
    expect(validateOutcome({ attendees: '1', referrals: '', servicesDelivered: '', notes: 'x'.repeat(1001) }).error).toContain('1000')
    expect(validateOutcome({ attendees: '4', referrals: '2', servicesDelivered: 'Check-up', notes: 'Follow-up' }).payload).toEqual({ attendees: 4, referrals: 2, servicesDelivered: 'Check-up', notes: 'Follow-up' })
  })

  it('omits campType from camp publishing when the optional value is empty', () => {
    expect(campTypePayload({ title: 'Camp', campType: '' })).toEqual({ title: 'Camp' })
    expect(campTypePayload({ title: 'Camp', campType: 'FREE_SCREENING' })).toEqual({ title: 'Camp', campType: 'FREE_SCREENING' })
  })
})
