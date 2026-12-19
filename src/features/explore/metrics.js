import { needColor } from '../../lib/colors.js'
import { barrierLabel } from '../../lib/labels.js'
import { minutes } from '../../lib/format.js'
import { strings } from '../../strings.js'

const finite = (value) => typeof value === 'number' && Number.isFinite(value)

export function getLocalityMetric(locality, layer = 'need', barrier = '', maxTravel = 120) {
  const need = locality?.need || {}
  const context = locality?.context || {}
  let value = null
  let max = 1
  let unit = 'percent'
  let label = strings.explore.unmetNeedLabel
  let sufficient = need.status === 'OK'

  if (layer === 'need') {
    value = sufficient && finite(need.smoothedRate) ? need.smoothedRate : null
  } else if (layer === 'barrier') {
    value = sufficient && barrier && finite(need.barrierShares?.[barrier]) ? need.barrierShares[barrier] : null
    label = barrierLabel(barrier) + ' ' + strings.explore.barrierShareSuffix
  } else if (layer === 'awareness') {
    value = sufficient && context.status !== 'INSUFFICIENT_DATA' && finite(context.awarenessGapShare) ? context.awarenessGapShare : null
    label = strings.explore.awarenessGapLabel
  } else if (layer === 'travel') {
    sufficient = context.status !== 'INSUFFICIENT_DATA'
    value = sufficient && finite(context.avgTravelMinutes) ? context.avgTravelMinutes : null
    max = Math.max(1, finite(maxTravel) ? maxTravel : 120)
    unit = 'minutes'
    label = strings.explore.typicalTravel
  }

  const available = finite(value)
  const fraction = available ? Math.max(0, Math.min(1, value / max)) : null
  return {
    available,
    value: available ? value : null,
    fraction,
    color: available ? needColor(fraction) : '#87939e',
    unit,
    label,
    layer,
    lowConfidence: layer !== 'travel' && ['LOW', 'LOW_CONFIDENCE'].includes(String(need.confidence || '').toUpperCase()),
  }
}

export function formatMetricValue(metric, digits = 0) {
  if (!metric?.available) return null
  if (metric.unit === 'minutes') return minutes(metric.value)
  return `${(metric.value * 100).toFixed(digits)}%`
}

export function unavailableMetric(layer) {
  return {
    available: false,
    value: null,
    fraction: null,
    color: '#87939e',
    unit: layer === 'travel' ? 'minutes' : 'percent',
    label: strings.explore.historicalLayerUnavailable,
    layer,
    lowConfidence: false,
  }
}

export function metricAccessibleLabel(locality, metric) {
  if (!metric?.available) return `${locality.name}, ${strings.explore.noDataForLayer}: ${metric?.label || strings.explore.layerLabel}`
  if (metric.unit === 'minutes') return `${locality.name}, ${Math.round(metric.value)} ${strings.explore.minutes}, ${metric.label}`
  if (metric.layer === 'need') {
    const latestPrefix = locality.need?.latestSnapshotContext ? `${strings.explore.latestLabel.toLowerCase()} ` : ''
    return `${locality.name}, ${Math.round(metric.value * 100)} ${strings.explore.percentWord} ${strings.explore.unmetNeedLabel}, ${latestPrefix}${String(locality.need?.band || strings.explore.noBand).toLowerCase()}, ${latestPrefix}${String(locality.need?.confidence || strings.explore.unknownConfidence).toLowerCase()} ${strings.explore.confidenceWord}`
  }
  return `${locality.name}, ${Math.round(metric.value * 100)} ${strings.explore.percentWord} ${metric.label}`
}
