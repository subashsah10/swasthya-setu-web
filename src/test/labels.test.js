import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { render } from '@testing-library/react'
import { barrierLabel, campTypeLabel, impactStatusLabel, labelFor, resourceCategoryLabel } from '../lib/labels.js'

describe('shared enum labels', () => {
  it('uses friendly known labels including the legacy barrier label', () => {
    expect(barrierLabel('DISTANCE_TRANSPORT')).toBe('Distance/transport (older reports)')
    expect(campTypeLabel('FREE_SCREENING')).toBe('Free screening')
    expect(campTypeLabel('HEALTH_CAMP')).toBe('Health camp')
    expect(resourceCategoryLabel('PHC')).toBe('Primary health centre')
    expect(resourceCategoryLabel('CHC')).toBe('Community health centre')
    expect(resourceCategoryLabel('NGO_ORGANIZATION')).toBe('Community organisation')
    expect(resourceCategoryLabel('GOVERNMENT_HOSPITAL')).toBe('Government hospital')
    expect(resourceCategoryLabel('ELDERLY_DISABILITY')).toBe('Elderly and disability support')
    expect(resourceCategoryLabel('NUTRITION_SUPPORT')).toBe('Nutrition support')
    expect(resourceCategoryLabel('WOMENS_HEALTH')).toBe("Women's health")
    expect(impactStatusLabel('PENDING_FOLLOW_UP')).toBe('Follow-up measurement pending')
  })

  it('uses sentence case for unknown enum values', () => {
    expect(labelFor('campTypes', 'NEW_CAMP_TYPE')).toBe('New camp type')
    expect(labelFor('barriers', 'UNRECOGNIZED')).toBe('Unrecognized')
  })

  it('never renders a raw uppercase enum for known bands, statuses, and categories', () => {
    const knownEnums = {
      barriers: ['COST', 'DISTANCE', 'TRANSPORT', 'DISTANCE_TRANSPORT', 'NO_FACILITY', 'LONG_WAIT', 'DONT_KNOW_WHERE', 'LANGUAGE', 'FEAR_STIGMA', 'OTHER'],
      campTypes: ['GENERAL_MOBILE', 'FREE_SCREENING', 'AWARENESS_OUTREACH', 'HEALTH_CAMP'],
      supportPreferences: ['FREE_CHECKUP_CAMPS', 'AFFORDABLE_MEDICINES', 'MOBILE_MEDICAL_CAMPS', 'BETTER_TRANSPORT', 'AWARENESS_PROGRAMS', 'MORE_NEARBY_CENTRES', 'OTHER'],
      impactStatuses: ['PENDING_FOLLOW_UP', 'INSUFFICIENT_SNAPSHOTS', 'MEASURED'],
      confidence: ['HIGH', 'MEDIUM', 'LOW'],
      bands: ['LOW', 'MODERATE', 'HIGH', 'CRITICAL', 'NO_DATA', 'INSUFFICIENT_DATA'],
      resourceCategories: ['HOSPITAL', 'CLINIC', 'PHARMACY', 'HEALTH_CENTER', 'PRIMARY_HEALTH_CENTER', 'GOVERNMENT_HOSPITAL', 'PHC', 'CHC', 'NGO_ORGANIZATION', 'DIAGNOSTIC_CENTRE', 'DIAGNOSTIC_CENTER', 'COMMUNITY_HEALTH_CENTER', 'NGO', 'ELDERLY_DISABILITY', 'NUTRITION_SUPPORT', 'WOMENS_HEALTH', 'HEALTH_CAMP', 'GENERAL_MOBILE'],
      campStatuses: ['PLANNED', 'COMPLETED', 'CANCELLED', 'INACTIVE'],
      issueStatuses: ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'APPROVED', 'FLAGGED', 'DUPLICATE'],
    }
    const labels = Object.entries(knownEnums).flatMap(([group, values]) => values.map((value) => labelFor(group, value)))
    const { container } = render(createElement('div', null, labels.map((label, index) => createElement('span', { key: index }, label))))
    expect(container.textContent).not.toMatch(/\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+\b/)
  })
})
