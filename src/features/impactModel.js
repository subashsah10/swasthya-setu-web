import { changePoints } from '../lib/format.js'

const finite = (value) => typeof value === 'number' && Number.isFinite(value)

export function sortImpactFeed(items = []) {
  return (Array.isArray(items) ? [...items] : []).filter((item) => item && typeof item === 'object')
    .sort((a, b) => String(b.campDate || '').localeCompare(String(a.campDate || '')))
}

export function impactTotals(items = []) {
  const completed = (Array.isArray(items) ? items : []).filter((item) => {
    if (!item || typeof item !== 'object') return false
    const status = String(item.campStatus ?? '').toUpperCase()
    return !status || status === 'COMPLETED'
  })
  const localities = completed.map((item) => typeof item.locality === 'string' ? item.locality.trim() : '').filter(Boolean)
  return {
    completedCamps: completed.length,
    peopleReached: completed.length > 0 && completed.every((item) => finite(item.attendees))
      ? completed.reduce((sum, item) => sum + item.attendees, 0) : null,
    localitiesServed: localities.length === completed.length && completed.length > 0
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
