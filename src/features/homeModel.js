import { strings } from '../strings.js'
import { barrierLabel } from '../lib/labels.js'

const finite = (value) => typeof value === 'number' && Number.isFinite(value)

export function buildConstellationPoints(localities = []) {
  const places = localities.filter((item) => finite(item.latitude) && finite(item.longitude))
  if (!places.length) return []
  const latitudes = places.map((item) => item.latitude)
  const longitudes = places.map((item) => item.longitude)
  const minLat = Math.min(...latitudes), maxLat = Math.max(...latitudes)
  const minLon = Math.min(...longitudes), maxLon = Math.max(...longitudes)
  return places.map((locality) => ({
    locality,
    x: minLon === maxLon ? 50 : 10 + ((locality.longitude - minLon) / (maxLon - minLon)) * 80,
    y: minLat === maxLat ? 50 : 12 + (1 - (locality.latitude - minLat) / (maxLat - minLat)) * 76,
  }))
}

export function homeKpis(summary) {
  const thin = summary?.cityWideStatus === 'INSUFFICIENT_DATA' || !finite(summary?.cityWideRate)
  return [
    { key: 'responses', label: strings.home.responses, value: finite(summary?.responseCount) ? summary.responseCount : null },
    { key: 'localities', label: strings.home.localities, value: finite(summary?.localityCount) ? summary.localityCount : null },
    { key: 'need', label: strings.home.unmetNeed, value: thin || !finite(summary?.cityWideRate) ? null : summary.cityWideRate, honestEmpty: strings.home.notEnoughData },
    { key: 'barrier', label: strings.home.topBarrier, value: thin ? null : (summary?.topBarrier || null), honestEmpty: strings.home.notEnoughData },
  ]
}

export function buildPresentTour(localities = [], trends = [], recommendation = null, isPlanner = false) {
  const eligible = localities.filter((item) => item.need?.status === 'OK' && finite(item.need.smoothedRate))
  if (!eligible.length) return { disabled: true, message: strings.home.tourInsufficient, locality: null, topBarrier: null, steps: [] }
  const locality = [...eligible].sort((a, b) => b.need.smoothedRate - a.need.smoothedRate)[0]
  const barriers = Object.entries(locality.need.barrierShares || {}).filter(([, share]) => finite(share)).sort((a, b) => b[1] - a[1])
  const topBarrier = barriers[0]?.[0] || null
  const trend = trends.find((entry) => entry.locality?.toLowerCase() === locality.name.toLowerCase())
  const trendPoints = trend?.series?.filter((point) => finite(point.smoothedRate)) || []
  const first = trendPoints[0]
  const latest = trendPoints.at(-1)
  const recommendationText = recommendation?.locality
    ? strings.home.tourRecommendation.replace('{locality}', recommendation.locality)
    : strings.home.tourRecommendationLoading
  const final = isPlanner ? recommendationText : strings.home.tourImpact
  return {
    disabled: false,
    locality,
    topBarrier,
    steps: [
      strings.home.tourOverview.replace('{count}', String(localities.length)),
      strings.home.tourLocality.replace('{name}', locality.name).replace('{rate}', `${(locality.need.smoothedRate * 100).toFixed(0)}%`),
      topBarrier ? strings.home.tourBarrier.replace('{barrier}', barrierLabel(topBarrier)) : strings.home.tourNoBarrier.replace('{name}', locality.name),
      first && latest ? strings.home.tourTimeline.replace('{from}', `${(first.smoothedRate * 100).toFixed(0)}%`).replace('{to}', `${(latest.smoothedRate * 100).toFixed(0)}%`) : strings.home.tourTimelineNoHistory,
      final,
    ],
  }
}
