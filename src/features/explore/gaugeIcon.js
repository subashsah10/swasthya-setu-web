import L from 'leaflet'
import { needColor } from '../../lib/colors.js'
import { strings } from '../../strings.js'

const LOW_CONFIDENCE = new Set(['LOW', 'LOW_CONFIDENCE'])
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character])

export function buildGaugeIcon(locality, selected = false) {
  const need = locality.need || {}
  const sufficient = need.status === 'OK' && Number.isFinite(need.smoothedRate)
  const rate = sufficient ? Math.max(0, Math.min(1, need.smoothedRate)) : null
  const size = Math.max(40, Math.min(68, 36 + Math.sqrt(Math.max(0, need.count || 0)) * 2.3))
  const stroke = 4
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const color = sufficient ? needColor(rate) : '#8a98a3'
  const ring = sufficient
    ? '<circle class="gauge-value' + (LOW_CONFIDENCE.has(need.confidence) ? ' is-low-confidence' : '') + '" cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + radius + '" stroke="' + color + '" stroke-dasharray="' + (circumference * rate).toFixed(2) + ' ' + circumference.toFixed(2) + '" transform="rotate(-90 ' + size / 2 + ' ' + size / 2 + ')"/>'
    : '<circle class="gauge-empty" cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + radius + '"/>'
  const label = sufficient
    ? locality.name + ', ' + Math.round(rate * 100) + ' percent unmet need, ' + String(need.band || 'no band').toLowerCase() + ', ' + String(need.confidence || 'unknown').toLowerCase() + ' confidence'
    : locality.name + ', ' + strings.explore.noResponses.toLowerCase()
  const html = '<span class="need-gauge' + (selected ? ' is-selected' : '') + '" role="img" aria-label="' + escapeHtml(label) + '" title="' + escapeHtml(label) + '" style="--gauge-size:' + size + 'px"><svg viewBox="0 0 ' + size + ' ' + size + '" aria-hidden="true"><circle class="gauge-track" cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + radius + '"/>' + ring + '<text x="50%" y="51%" dominant-baseline="middle" text-anchor="middle">' + (sufficient ? Math.round(rate * 100) + '%' : '–') + '</text></svg></span>'
  return L.divIcon({ className: 'need-gauge-icon', html, iconSize: [size, size], iconAnchor: [size / 2, size / 2], tooltipAnchor: [0, -size / 2], title: label })
}
