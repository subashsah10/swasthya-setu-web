import { unwrapCollection } from './client.js'

const objectValue = (value) => value && typeof value === 'object' && !Array.isArray(value) ? value : {}
const arrayValue = (value) => Array.isArray(value) ? value : []
const numberValue = (value) => {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (typeof value !== 'string' || value.trim() === '') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}
const stringValue = (value) => typeof value === 'string' ? value : null
const booleanValue = (value) => {
  if (typeof value === 'boolean') return value
  if (value === 'true' || value === 1) return true
  if (value === 'false' || value === 0) return false
  return null
}

function normalizeNumberMap(value) {
  return Object.fromEntries(Object.entries(objectValue(value))
    .map(([key, amount]) => [key, numberValue(amount)])
    .filter(([, amount]) => amount !== null))
}

function normalizeShareList(value, keyName) {
  return arrayValue(value).map((entry) => {
    const item = objectValue(entry)
    return { ...item, [keyName]: stringValue(item[keyName]), share: numberValue(item.share) }
  }).filter((item) => item[keyName] !== null)
}

export function normalizeNeed(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const need = objectValue(value)
  return {
    ...need,
    status: stringValue(need.status),
    count: numberValue(need.count),
    rawRate: numberValue(need.rawRate),
    smoothedRate: numberValue(need.smoothedRate),
    ciLow: numberValue(need.ciLow),
    ciHigh: numberValue(need.ciHigh),
    effectiveN: numberValue(need.effectiveN),
    confidence: stringValue(need.confidence),
    band: stringValue(need.band),
    avgTravelMinutes: numberValue(need.avgTravelMinutes),
    barrierShares: normalizeNumberMap(need.barrierShares),
  }
}

export function normalizeContext(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const context = objectValue(value)
  return {
    ...context,
    status: stringValue(context.status),
    awarenessGapShare: numberValue(context.awarenessGapShare),
    noFacilityReportedShare: numberValue(context.noFacilityReportedShare),
    avgTravelMinutes: numberValue(context.avgTravelMinutes),
    topSupportRequests: normalizeShareList(context.topSupportRequests, 'supportPreference'),
    reportedFacilities: normalizeShareList(context.reportedFacilities, 'facility'),
  }
}

export function normalizeLocality(value) {
  const item = objectValue(value)
  return {
    ...item,
    id: numberValue(item.id),
    name: stringValue(item.name) ?? stringValue(item.locality) ?? '',
    latitude: numberValue(item.latitude),
    longitude: numberValue(item.longitude),
    population: numberValue(item.population),
    populationYear: numberValue(item.populationYear),
    catchmentRadiusKm: numberValue(item.catchmentRadiusKm),
    need: normalizeNeed(item.need),
    context: normalizeContext(item.context),
  }
}

export function normalizeLocalities(value) {
  const source = Array.isArray(value) ? value
    : arrayValue(objectValue(value).localities).length ? objectValue(value).localities
      : unwrapCollection(value)
  return source.map(normalizeLocality)
}

export function normalizeSummary(value) {
  const summary = objectValue(value)
  return {
    ...summary,
    generatedAt: stringValue(summary.generatedAt),
    localityCount: numberValue(summary.localityCount),
    responseCount: numberValue(summary.responseCount),
    cityWideRate: numberValue(summary.cityWideRate),
    cityWideStatus: stringValue(summary.cityWideStatus),
    topBarrier: stringValue(summary.topBarrier),
    insufficientDataLocalities: numberValue(summary.insufficientDataLocalities),
  }
}

export function normalizeTrendPoint(value) {
  const point = objectValue(value)
  return {
    ...point,
    date: stringValue(point.date),
    smoothedRate: numberValue(point.smoothedRate),
    ciLow: numberValue(point.ciLow),
    ciHigh: numberValue(point.ciHigh),
    responseCount: numberValue(point.responseCount),
  }
}

export function normalizeLocalityTrend(value) {
  const trend = objectValue(value)
  return {
    ...trend,
    change4w: numberValue(trend.change4w),
    series: arrayValue(trend.series).map(normalizeTrendPoint)
      .sort((a, b) => (a.date ?? '').localeCompare(b.date ?? '')),
  }
}

export function normalizeAllTrends(value) {
  const trends = objectValue(value)
  const localities = arrayValue(trends.localities).map((item) => {
    const locality = objectValue(item)
    return {
      ...locality,
      locality: stringValue(locality.locality) ?? stringValue(locality.name) ?? '',
      ...normalizeLocalityTrend(locality),
    }
  })
  return {
    ...trends,
    generatedAt: stringValue(trends.generatedAt),
    weeks: numberValue(trends.weeks),
    localities,
  }
}

export function normalizeImpactItem(value) {
  const item = objectValue(value)
  return {
    ...item,
    campId: numberValue(item.campId),
    title: stringValue(item.title) ?? '',
    locality: stringValue(item.locality) ?? '',
    campType: stringValue(item.campType),
    campDate: stringValue(item.campDate),
    attendees: numberValue(item.attendees),
    referrals: numberValue(item.referrals),
    impactStatus: stringValue(item.impactStatus),
    beforeSnapshotDate: stringValue(item.beforeSnapshotDate),
    beforeRate: numberValue(item.beforeRate),
    afterSnapshotDate: stringValue(item.afterSnapshotDate),
    afterRate: numberValue(item.afterRate),
    delta: numberValue(item.delta),
    caution: stringValue(item.caution),
  }
}

export function normalizeImpactFeed(value) {
  return unwrapCollection(value).map(normalizeImpactItem)
}

export function normalizeRecommendation(value) {
  const item = objectValue(value)
  return {
    ...item,
    locality: stringValue(item.locality) ?? '',
    campType: stringValue(item.campType),
    priority: numberValue(item.priority),
    reasons: arrayValue(item.reasons).map((reason) => stringValue(reason) ?? String(reason)),
  }
}

export function normalizeRecommendations(value) {
  const response = objectValue(value)
  return {
    ...response,
    recommendations: arrayValue(response.recommendations).map(normalizeRecommendation),
    assumptions: arrayValue(response.assumptions).map((item) => stringValue(item) ?? String(item)),
    nonCampNeeds: arrayValue(response.nonCampNeeds).map((item) => stringValue(item) ?? String(item)),
  }
}

export function normalizeResource(value) {
  const item = objectValue(value)
  return {
    ...item,
    id: numberValue(item.id),
    name: stringValue(item.name) ?? '',
    category: stringValue(item.category),
    locality: stringValue(item.locality),
    latitude: numberValue(item.latitude),
    longitude: numberValue(item.longitude),
    verified: booleanValue(item.verified),
    active: booleanValue(item.active),
    demoData: booleanValue(item.demoData),
  }
}

export function normalizeResources(value) {
  return unwrapCollection(value).map(normalizeResource)
}

export function normalizeCamp(value) {
  const item = objectValue(value)
  return {
    ...item,
    id: numberValue(item.id),
    title: stringValue(item.title) ?? '',
    locality: stringValue(item.locality),
    campType: stringValue(item.campType),
    status: stringValue(item.status),
    campDate: stringValue(item.campDate),
    active: booleanValue(item.active),
    demoData: booleanValue(item.demoData),
  }
}

export function normalizeCamps(value) {
  return unwrapCollection(value).map(normalizeCamp)
}

export function normalizeCampOutcome(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const outcome = objectValue(value)
  return {
    ...outcome,
    id: numberValue(outcome.id),
    campId: numberValue(outcome.campId),
    attendees: numberValue(outcome.attendees),
    referrals: numberValue(outcome.referrals),
    servicesDelivered: stringValue(outcome.servicesDelivered),
    notes: stringValue(outcome.notes),
    reportedAt: stringValue(outcome.reportedAt),
  }
}
