import { barrierLabel } from '../lib/labels.js'
import { percent } from '../lib/format.js'
import { strings } from '../strings.js'

const finite = (value) => typeof value === 'number' && Number.isFinite(value)
const enoughNeed = (locality) => locality?.need?.status === 'OK' && finite(locality.need.smoothedRate)
const enoughContext = (locality) => locality?.context && locality.context.status !== 'INSUFFICIENT_DATA'

export function readCompareSelection(params, localities) {
  const byName = new Map(localities.map((item) => [item.name.toLowerCase(), item.name]))
  const selected = []
  for (const rawName of (params.get('l') || '').split(',')) {
    const name = byName.get(rawName.trim().toLowerCase())
    if (name && !selected.includes(name)) selected.push(name)
    if (selected.length === 3) break
  }
  return selected
}

export function writeCompareSelection(params, names) {
  const next = new URLSearchParams(params)
  next.delete('demo')
  const selected = [...new Set(names)].slice(0, 3)
  if (selected.length) next.set('l', selected.join(','))
  else next.delete('l')
  return next
}

export function buildBarrierRadarData(localities) {
  const totals = new Map()
  for (const locality of localities) {
    if (!enoughNeed(locality)) continue
    for (const [barrier, share] of Object.entries(locality.need.barrierShares || {})) {
      if (finite(share)) totals.set(barrier, (totals.get(barrier) || 0) + share)
    }
  }
  const top = [...totals].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([key]) => key)
  return top.map((barrier) => ({
    barrier: barrierLabel(barrier),
    barrierKey: barrier,
    ...Object.fromEntries(localities.map((locality) => [
      locality.name,
      enoughNeed(locality) && finite(locality.need.barrierShares?.[barrier]) ? locality.need.barrierShares[barrier] * 100 : null,
    ])),
  }))
}

export function buildDifferenceSummary(localities) {
  if (localities.length < 2) return ''
  const insufficient = localities.filter((item) => !enoughNeed(item)).map((item) => item.name)
  if (insufficient.length) {
    return (insufficient.length === 1 ? strings.compare.summaryInsufficientSingle : strings.compare.summaryInsufficientMany).replace('{names}', insufficient.join(', '))
  }
  const rates = localities.map((item) => ({ name: item.name, rate: item.need.smoothedRate }))
  const highest = Math.max(...rates.map((item) => item.rate))
  const lowest = Math.min(...rates.map((item) => item.rate))
  let summary
  if (highest === lowest) {
    summary = strings.compare.summaryTie.replace('{rate}', percent(highest))
  } else {
    const highNames = rates.filter((item) => item.rate === highest).map((item) => item.name)
    const lowNames = rates.filter((item) => item.rate === lowest).map((item) => item.name)
    summary = strings.compare.summaryDifference.replace('{higher}', highNames.join(' and ')).replace('{points}', ((highest - lowest) * 100).toFixed(1)).replace('{lower}', lowNames.join(' and ')).replace('{highRate}', percent(highest)).replace('{lowRate}', percent(lowest))
  }
  const facilityValues = localities.filter((item) => enoughContext(item) && finite(item.context.noFacilityReportedShare))
  if (facilityValues.length >= 2) {
    const max = Math.max(...facilityValues.map((item) => item.context.noFacilityReportedShare))
    const min = Math.min(...facilityValues.map((item) => item.context.noFacilityReportedShare))
    if (max > min) {
      const high = facilityValues.filter((item) => item.context.noFacilityReportedShare === max).map((item) => item.name).join(' and ')
      const low = facilityValues.filter((item) => item.context.noFacilityReportedShare === min).map((item) => item.name).join(' and ')
      summary += strings.compare.summaryFacilityDifference.replace('{higher}', high).replace('{highRate}', percent(max)).replace('{lowRate}', percent(min)).replace('{lower}', low)
    }
  }
  return summary
}

export function comparisonRows(localities) {
  const rateRows = [
    [strings.compare.unmetNeed, (item) => enoughNeed(item) ? item.need.smoothedRate : null],
    [strings.compare.awarenessGap, (item) => enoughContext(item) && finite(item.context.awarenessGapShare) ? item.context.awarenessGapShare : null],
    [strings.compare.noFacility, (item) => enoughContext(item) && finite(item.context.noFacilityReportedShare) ? item.context.noFacilityReportedShare : null],
  ]
  const minuteRows = [
    [strings.compare.typicalTravel, (item) => enoughContext(item) && finite(item.context.avgTravelMinutes) ? item.context.avgTravelMinutes : null],
    [strings.compare.averageTravel, (item) => enoughNeed(item) && finite(item.need.avgTravelMinutes) ? item.need.avgTravelMinutes : null],
  ]
  const build = (rows, unit) => rows.map(([label, getValue]) => ({ label, unit, values: localities.map((locality) => getValue(locality)) }))
  return { rates: build(rateRows, 'rate'), minutes: build(minuteRows, 'minutes') }
}
