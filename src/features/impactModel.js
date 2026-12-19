import { changePoints } from '../lib/format.js'

const finite = (value) => typeof value === 'number' && Number.isFinite(value)

export function sortImpactFeed(items = []) {
  return [...items].sort((a, b) => (b.campDate || '').localeCompare(a.campDate || ''))
}

export function impactTotals(items = []) {
  const localities = items.map((item) => item.locality?.trim()).filter(Boolean)
  return {
    completedCamps: items.length,
    peopleReached: items.length > 0 && items.every((item) => finite(item.attendees))
      ? items.reduce((sum, item) => sum + item.attendees, 0) : null,
    localitiesServed: localities.length === items.length && items.length > 0
      ? new Set(localities.map((name) => name.toLocaleLowerCase())).size : null,
  }
}

export function impactDelta(beforeRate, afterRate) {
  return changePoints(beforeRate, afterRate)
}

export function impactStatusMessage(status) {
  if (status === 'PENDING_FOLLOW_UP') return 'Follow-up measurement pending'
  if (status === 'INSUFFICIENT_SNAPSHOTS') return 'Not enough data yet'
  if (status === 'MEASURED') return 'Measured'
  return status ? String(status).replaceAll('_', ' ') : 'Status unavailable'
}

export function impactRatePosition(rate) {
  return finite(rate) ? Math.max(0, Math.min(100, rate * 100)) : null
}
