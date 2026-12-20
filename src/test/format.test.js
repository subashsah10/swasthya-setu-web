import { describe, expect, it } from 'vitest'
import { changePoints, minutes, percent, percentRange, relativeTime } from '../lib/format.js'

describe('shared formatting helpers', () => {
  it('formats fraction rates as percentages and supports missing values', () => {
    expect(percent(0.634)).toBe('63.4%')
    expect(percent(null)).toBe('—')
    expect(percentRange(0.2, 0.35)).toBe('20.0%–35.0%')
  })

  it('computes camp change in percentage points from after minus before', () => {
    expect(changePoints(0.4, 0.28)).toBeCloseTo(-12)
    expect(changePoints(null, 0.2)).toBeNull()
  })

  it('rounds minutes and formats relative times', () => {
    expect(minutes(12.6)).toBe('13 min')
    expect(minutes(undefined)).toBe('—')
    expect(relativeTime(new Date(40_000), 100_000)).toBe('1 minute ago')
    expect(relativeTime('not-a-date')).toBe('—')
  })
})
