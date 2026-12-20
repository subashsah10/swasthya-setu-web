import { describe, expect, it } from 'vitest'
import { barrierLabel, campTypeLabel, impactStatusLabel, labelFor, resourceCategoryLabel } from '../lib/labels.js'

describe('shared enum labels', () => {
  it('uses friendly known labels including the legacy barrier label', () => {
    expect(barrierLabel('DISTANCE_TRANSPORT')).toBe('Distance/transport (older reports)')
    expect(campTypeLabel('FREE_SCREENING')).toBe('Free screening')
    expect(campTypeLabel('HEALTH_CAMP')).toBe('Health camp')
    expect(resourceCategoryLabel('PHC')).toBe('Primary health centre')
    expect(resourceCategoryLabel('NGO_ORGANIZATION')).toBe('Community organisation')
    expect(impactStatusLabel('PENDING_FOLLOW_UP')).toBe('Follow-up measurement pending')
  })

  it('returns unknown enum values as raw text', () => {
    expect(labelFor('campTypes', 'NEW_CAMP_TYPE')).toBe('NEW_CAMP_TYPE')
    expect(labelFor('barriers', 'UNRECOGNIZED')).toBe('UNRECOGNIZED')
  })
})
