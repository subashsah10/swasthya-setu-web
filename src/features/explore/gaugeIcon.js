import L from 'leaflet'
import { strings } from '../../strings.js'
import { getLocalityMetric, metricAccessibleLabel } from './metrics.js'

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character])

export function buildGaugeIcon(locality, selected = false, metric = getLocalityMetric(locality), fixedSize = false) {
  const need = locality.need || {}
  const sufficient = metric.available
  const rate = sufficient ? Math.max(0, Math.min(1, metric.fraction)) : null
  const size = fixedSize ? 68 : Math.max(40, Math.min(68, 36 + Math.sqrt(Math.max(0, need.count || 0)) * 2.3))
  const stroke = 4
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const color = sufficient ? metric.color : '#8a98a3'
  const ring = '<circle class="gauge-value' + (metric.lowConfidence ? ' is-low-confidence' : '') + '" cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + radius + '" stroke="' + color + '" stroke-dasharray="' + (sufficient ? (circumference * rate).toFixed(2) + ' ' + circumference.toFixed(2) : '0 ' + circumference.toFixed(2)) + '" transform="rotate(-90 ' + size / 2 + ' ' + size / 2 + ')"/><circle class="gauge-empty" cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + radius + '"/>'
  const label = sufficient ? metricAccessibleLabel(locality, metric) : locality.name + ', ' + strings.explore.noResponses.toLowerCase()
  const text = !sufficient ? '–' : metric.unit === 'minutes' ? Math.round(metric.value) + 'm' : Math.round(metric.value * 100) + '%'
  const html = '<span class="need-gauge' + (selected ? ' is-selected' : '') + (sufficient ? '' : ' is-no-data') + (locality.need?.band === 'CRITICAL' && sufficient ? ' is-critical' : '') + '" role="img" aria-label="' + escapeHtml(label) + '" title="' + escapeHtml(label) + '" style="--gauge-size:' + size + 'px"><svg viewBox="0 0 ' + size + ' ' + size + '" aria-hidden="true"><circle class="gauge-track" cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + radius + '"/>' + ring + '<text x="50%" y="51%" dominant-baseline="middle" text-anchor="middle">' + text + '</text></svg></span>'
  return L.divIcon({ className: 'need-gauge-icon', html, iconSize: [size, size], iconAnchor: [size / 2, size / 2], tooltipAnchor: [0, -size / 2], title: label })
}
