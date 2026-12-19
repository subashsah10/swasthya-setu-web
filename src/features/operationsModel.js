export function calculateOperationalAlerts(localities = [], trends = [], minimumResponses = 5) {
  const trendsByName = new Map(trends.map((item) => [item.locality?.toLocaleLowerCase(), item]))
  const alerts = []
  for (const locality of localities) {
    const trend = trendsByName.get(locality.name?.toLocaleLowerCase())
    if (Number.isFinite(trend?.change4w) && trend.change4w >= 0.05) {
      alerts.push({ type: 'RISING_NEED', locality: locality.name, change4w: trend.change4w })
    }
    const count = locality.need?.count
    if (Number.isFinite(count) && count < minimumResponses) {
      alerts.push({ type: 'SPARSE_DATA', locality: locality.name, responseCount: count, minimumResponses })
    }
  }
  return alerts
}

export function validatePasswordChange({ currentPassword, newPassword, confirmPassword }) {
  if (typeof currentPassword !== 'string' || !currentPassword) return strings.adminTools.passwordCurrentRequired
  if (newPassword === 'admin123') return strings.adminTools.passwordDisallowed
  if (typeof newPassword !== 'string' || newPassword.length < 12) return strings.adminTools.passwordWeak
  if (newPassword === currentPassword) return strings.adminTools.passwordSame
  if (newPassword !== confirmPassword) return strings.adminTools.passwordMismatch
  return ''
}

export function filterInbox(records, { search = '', status = '', flaggedOnly = false } = {}) {
  const query = search.trim().toLocaleLowerCase()
  return records.filter((record) => {
    if (status && String(record.status || 'OPEN').toUpperCase() !== status) return false
    if (flaggedOnly && String(record.reviewStatus || '').toUpperCase() !== 'FLAGGED') return false
    if (!query) return true
    return [record.submissionRef, record.locality, record.feedback, record.status, record.reviewStatus]
      .some((value) => String(value || '').toLocaleLowerCase().includes(query))
  })
}
import { strings } from '../strings.js'

