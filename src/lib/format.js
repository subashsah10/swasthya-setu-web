const finite = (value) => typeof value === 'number' && Number.isFinite(value)

export function percent(rate, fractionDigits = 1) {
  if (!finite(rate)) return '—'
  return `${(rate * 100).toFixed(fractionDigits)}%`
}

export function percentRange(low, high, fractionDigits = 1) {
  if (!finite(low) && !finite(high)) return '—'
  return `${percent(low, fractionDigits)}–${percent(high, fractionDigits)}`
}

export function changePoints(beforeRate, afterRate) {
  if (!finite(beforeRate) || !finite(afterRate)) return null
  return (afterRate - beforeRate) * 100
}

export function minutes(value) {
  if (!finite(value)) return '—'
  return `${Math.round(value)} min`
}

export function relativeTime(value, now = Date.now()) {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  const seconds = Math.round((date.getTime() - now) / 1_000)
  const units = [
    ['year', 31_536_000],
    ['month', 2_592_000],
    ['week', 604_800],
    ['day', 86_400],
    ['hour', 3_600],
    ['minute', 60],
  ]
  const formatter = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' })
  for (const [unit, duration] of units) {
    if (Math.abs(seconds) >= duration) return formatter.format(Math.round(seconds / duration), unit)
  }
  return formatter.format(seconds, 'second')
}
