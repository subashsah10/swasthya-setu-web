import { barrierLabel } from '../../lib/labels.js'
import { percent, percentRange } from '../../lib/format.js'

const finite = (value) => typeof value === 'number' && Number.isFinite(value)
// Keep time-sliced map data aligned with the backend's pilot minimum of one response.
const enoughPoint = (point) => point && point.responseCount >= 1 && finite(point.smoothedRate)

export function isHistoricalDate(selectedDate, latestDate) {
  return Boolean(selectedDate && latestDate && selectedDate !== latestDate)
}

export function pointForWeek(series, date) {
  if (!date || !Array.isArray(series)) return null
  return series.find((point) => point.date === date) || null
}

export function localityAtWeek(locality, trend, date) {
  if (!date) return locality
  const point = pointForWeek(trend?.series, date)
  const need = locality.need || {}
  if (!enoughPoint(point)) {
    return { ...locality, need: { ...need, status: 'INSUFFICIENT_DATA', count: point?.responseCount ?? 0, smoothedRate: null, ciLow: null, ciHigh: null } }
  }
  return {
    ...locality,
    need: {
      ...need,
      status: 'OK',
      count: point.responseCount,
      smoothedRate: point.smoothedRate,
      ciLow: point.ciLow,
      ciHigh: point.ciHigh,
      latestSnapshotContext: true,
    },
  }
}

export function confidenceIntervalPosition(low, high) {
  if (!finite(low) || !finite(high)) return null
  const start = Math.max(0, Math.min(1, Math.min(low, high)))
  const end = Math.max(0, Math.min(1, Math.max(low, high)))
  return { left: start * 100, width: (end - start) * 100 }
}

export function trendChangeAt(series, date, latestDate, latestChange4w) {
  if (!Array.isArray(series) || !date) return null
  const ordered = [...series].filter(enoughPoint).sort((a, b) => a.date.localeCompare(b.date))
  const selectedIndex = ordered.findIndex((point) => point.date === date)
  if (selectedIndex >= 4) return ordered[selectedIndex].smoothedRate - ordered[selectedIndex - 4].smoothedRate
  if (date === latestDate && finite(latestChange4w)) return latestChange4w
  return null
}

export function whyThisRanking(locality, rank, total) {
  const need = locality?.need || {}
  if (need.status !== 'OK' || !finite(need.smoothedRate)) {
    return 'There are not enough responses to estimate unmet need for this locality. More community reports are needed before comparing its rate.'
  }
  const range = percentRange(need.ciLow, need.ciHigh)
  const responseText = Number.isFinite(need.count) ? `${need.count} responses` : 'an unreported number of responses'
  const sentences = [
    `${locality.name} is priority ${rank} of ${total} in the current locality order.`,
    `Estimated unmet need is ${percent(need.smoothedRate)} (range ${range}), based on ${responseText}.`,
  ]
  const barriers = Object.entries(need.barrierShares || {}).filter(([, share]) => finite(share))
    .sort((a, b) => b[1] - a[1]).slice(0, 2)
  if (barriers.length) sentences.push(`Most reported barriers include ${barriers.map(([key, share]) => `${barrierLabel(key)} (${percent(share)})`).join(' and ')}.`)
  return sentences.join(' ')
}
