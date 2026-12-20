import { describe, expect, it } from 'vitest'
import { calculateOperationalAlerts, filterInbox, validatePasswordChange } from '../../features/operationsModel.js'

describe('Operations helpers', () => {
  it('alerts on a four-week rise of at least five points and fewer than five responses', () => {
    const alerts = calculateOperationalAlerts(
      [{ name: 'Avalahalli', need: { count: 4 } }, { name: 'Whitefield', need: { count: 5 } }],
      [{ locality: 'AVALAHALLI', change4w: 0.05 }, { locality: 'Whitefield', change4w: 0.049 }],
    )
    expect(alerts).toEqual([
      { type: 'RISING_NEED', locality: 'Avalahalli', change4w: 0.05 },
      { type: 'SPARSE_DATA', locality: 'Avalahalli', responseCount: 4, minimumResponses: 5 },
    ])
  })

  it('filters inbox by text, status and flagged state', () => {
    const records = [
      { submissionRef: 'A-1', locality: 'Kengeri', status: 'OPEN', reviewStatus: 'FLAGGED' },
      { submissionRef: 'B-2', locality: 'Whitefield', status: 'RESOLVED', reviewStatus: 'APPROVED' },
    ]
    expect(filterInbox(records, { search: 'keng', status: 'OPEN', flaggedOnly: true })).toHaveLength(1)
    expect(filterInbox(records, { status: 'IN_PROGRESS' })).toHaveLength(0)
  })

  it.each([
    [{ currentPassword: '', newPassword: 'valid-but-not-used', confirmPassword: 'valid-but-not-used' }, 'current'],
    [{ currentPassword: 'old', newPassword: 'short', confirmPassword: 'short' }, '12 characters'],
    [{ currentPassword: 'old-password', newPassword: 'old-password', confirmPassword: 'old-password' }, 'different'],
    [{ currentPassword: 'old', newPassword: 'admin123', confirmPassword: 'admin123' }, 'admin123'],
    [{ currentPassword: 'old', newPassword: 'long-enough-123', confirmPassword: 'long-enough-321' }, 'do not match'],
  ])('validates password change fields', (form, expected) => {
    expect(validatePasswordChange(form).toLowerCase()).toContain(expected)
  })
})
