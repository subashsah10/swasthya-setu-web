const labels = {
  barriers: {
    COST: 'Cost', DISTANCE: 'Distance', TRANSPORT: 'Transport',
    DISTANCE_TRANSPORT: 'Distance/transport (older reports)',
    NO_FACILITY: 'No nearby facility', LONG_WAIT: 'Long wait',
    DONT_KNOW_WHERE: "Don't know where to go", LANGUAGE: 'Language barrier',
    FEAR_STIGMA: 'Fear or stigma', OTHER: 'Other',
  },
  campTypes: {
    GENERAL_MOBILE: 'General mobile camp', FREE_SCREENING: 'Free screening',
    AWARENESS_OUTREACH: 'Awareness outreach', HEALTH_CAMP: 'Health camp',
  },
  supportPreferences: {
    FREE_CHECKUP_CAMPS: 'Free check-up camps', AFFORDABLE_MEDICINES: 'Affordable medicines',
    MOBILE_MEDICAL_CAMPS: 'Mobile medical camps', BETTER_TRANSPORT: 'Better transport',
    AWARENESS_PROGRAMS: 'Awareness programs', MORE_NEARBY_CENTRES: 'More nearby centres',
    OTHER: 'Other',
  },
  impactStatuses: {
    PENDING_FOLLOW_UP: 'Follow-up measurement pending',
    INSUFFICIENT_SNAPSHOTS: 'Not enough data yet', MEASURED: 'Measured',
  },
  confidence: { HIGH: 'High confidence', MEDIUM: 'Medium confidence', LOW: 'Low confidence' },
  bands: {
    LOW: 'Low', MODERATE: 'Moderate', HIGH: 'High', CRITICAL: 'Critical',
    NO_DATA: 'Not enough responses yet', INSUFFICIENT_DATA: 'Insufficient data',
  },
  resourceCategories: {
    HOSPITAL: 'Hospital', CLINIC: 'Clinic', PHARMACY: 'Pharmacy',
    HEALTH_CENTER: 'Health centre', PRIMARY_HEALTH_CENTER: 'Primary health centre',
    GOVERNMENT_HOSPITAL: 'Government hospital',
    PHC: 'Primary health centre', CHC: 'Community health centre',
    NGO_ORGANIZATION: 'Community organisation',
    DIAGNOSTIC_CENTRE: 'Diagnostic centre', DIAGNOSTIC_CENTER: 'Diagnostic centre',
    COMMUNITY_HEALTH_CENTER: 'Community health centre', NGO: 'Community organisation',
    ELDERLY_DISABILITY: 'Elderly and disability support',
    NUTRITION_SUPPORT: 'Nutrition support', WOMENS_HEALTH: "Women's health",
    HEALTH_CAMP: 'Health camp', GENERAL_MOBILE: 'General mobile camp',
  },
  campStatuses: { PLANNED: 'Upcoming', COMPLETED: 'Completed', CANCELLED: 'Cancelled', INACTIVE: 'Inactive' },
  issueStatuses: {
    OPEN: 'Open', IN_PROGRESS: 'In progress', RESOLVED: 'Resolved',
    APPROVED: 'Approved', FLAGGED: 'Flagged', DUPLICATE: 'Duplicate',
  },
}

export function labelFor(group, value) {
  if (value === null || value === undefined || value === '') return '—'
  const knownLabel = labels[group]?.[value]
  if (knownLabel) return knownLabel
  const fallback = String(value).replaceAll('_', ' ').toLowerCase()
  return fallback.charAt(0).toUpperCase() + fallback.slice(1)
}

export const barrierLabel = (value) => labelFor('barriers', value)
export const campTypeLabel = (value) => labelFor('campTypes', value)
export const supportPreferenceLabel = (value) => labelFor('supportPreferences', value)
export const impactStatusLabel = (value) => labelFor('impactStatuses', value)
export const confidenceLabel = (value) => labelFor('confidence', value)
export const bandLabel = (value) => labelFor('bands', value)
export const resourceCategoryLabel = (value) => labelFor('resourceCategories', value)
export const campStatusLabel = (value) => labelFor('campStatuses', value)
export const issueStatusLabel = (value) => labelFor('issueStatuses', value)
