import { campStatusLabel } from '../lib/labels.js'

export function isCampUpcoming(camp, today) {
  const date = String(camp?.campDate || '')
  if (String(camp?.status || '').toUpperCase() === 'COMPLETED') return false
  if (!date) return String(camp?.status || '').toUpperCase() === 'PLANNED'
  return date >= today
}

export function scheduleStatusLabel(camp, today, datePassedLabel) {
  const date = String(camp?.campDate || '')
  if (date && date < today && String(camp?.status || '').toUpperCase() !== 'COMPLETED') return datePassedLabel
  return campStatusLabel(camp?.status)
}
