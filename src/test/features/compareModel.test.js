import { describe, expect, it } from 'vitest'
import { buildBarrierRadarData, buildDifferenceSummary, readCompareSelection, writeCompareSelection } from '../../features/compareModel.js'

const locality = (name, rate, extra = {}) => ({
  name,
  need: { status: 'OK', smoothedRate: rate, ciLow: rate - 0.05, ciHigh: rate + 0.05, barrierShares: { COST: 0.4, DISTANCE_TRANSPORT: 0.3 }, ...extra.need },
  context: { status: 'OK', noFacilityReportedShare: 0.5, awarenessGapShare: 0.25, avgTravelMinutes: 40, ...extra.context },
})

describe('Compare URL selection', () => {
  it('round-trips up to three locality names while preserving other query state', () => {
    const initial = new URLSearchParams('demo=1&week=2026-11-01')
    const selected = writeCompareSelection(initial, ['Harohalli', 'Whitefield', 'Kengeri', 'Extra'])
    expect(selected.get('l')).toBe('Harohalli,Whitefield,Kengeri')
    expect(selected.has('demo')).toBe(false)
    expect(selected.get('week')).toBe('2026-11-01')
    expect(readCompareSelection(selected, [{ name: 'Harohalli' }, { name: 'Whitefield' }, { name: 'Kengeri' }])).toEqual(['Harohalli', 'Whitefield', 'Kengeri'])
    expect(writeCompareSelection(selected, []).has('l')).toBe(false)
  })

  it('matches locality names case-insensitively and drops unknown or duplicate values', () => {
    expect(readCompareSelection(new URLSearchParams('l=whitefield,WHITEFIELD,missing'), [{ name: 'Whitefield' }])).toEqual(['Whitefield'])
  })
})

describe('Compare summaries and charts', () => {
  it('summarizes the highest and lowest need and the largest no-facility difference', () => {
    const summary = buildDifferenceSummary([locality('Harohalli', 0.51), locality('Whitefield', 0.26, { context: { noFacilityReportedShare: 0.07 } })])
    expect(summary).toContain('Reported unmet need is highest in Harohalli, 25.0 points above Whitefield (51.0% vs 26.0%).')
    expect(summary).toContain('The largest no-facility gap')
  })

  it('handles tied rates without claiming a difference', () => {
    expect(buildDifferenceSummary([locality('A', 0.4), locality('B', 0.4)])).toContain('estimates are tied at 40.0%')
  })

  it('states insufficient data and omits all rate values', () => {
    const sparse = locality('Kengeri', 0.63, { need: { status: 'INSUFFICIENT_DATA', smoothedRate: 0.63 } })
    const summary = buildDifferenceSummary([locality('A', 0.4), sparse])
    expect(summary).toContain('not enough responses for Kengeri')
    expect(summary).not.toContain('63%')
    expect(buildBarrierRadarData([sparse])).toEqual([])
  })

  it('uses the eight most frequently reported barriers with friendly labels', () => {
    const data = buildBarrierRadarData([locality('A', 0.4)])
    expect(data.map((row) => row.barrier)).toContain('Distance/transport (older reports)')
    expect(data[0].A).toBe(40)
  })
})
