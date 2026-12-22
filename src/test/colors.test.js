import { describe, expect, it } from 'vitest'
import { bandColor, bandTextColor, needColor, readableTextColor } from '../lib/colors.js'

describe('shared colors', () => {
  it('maps need bands and continuous rates to colors', () => {
    expect(bandColor('CRITICAL')).toBe('#c1121f')
    expect(needColor(0)).toBe('#2a9d8f')
    expect(needColor(0.39)).toBe('#2a9d8f')
    expect(needColor(0.4)).toBe('#e9c46a')
    expect(needColor(0.69)).toBe('#e9c46a')
    expect(needColor(0.7)).toBe('#c1121f')
    expect(needColor(1)).toBe('#c1121f')
    expect(needColor(null)).toBe('#87939e')
  })

  it('selects readable foreground colors', () => {
    expect(readableTextColor('#ffffff')).toBe('#172b3b')
    expect(bandTextColor('CRITICAL')).toBe('#ffffff')
  })
})
