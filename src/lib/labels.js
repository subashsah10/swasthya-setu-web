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
    AWARENESS_OUTREACH: 'Awareness outreach',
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
  bands: { LOW: 'Low', MODERATE: 'Moderate', HIGH: 'High', CRITICAL: 'Critical' },
}

export function labelFor(group, value) {
  if (value === null || value === undefined || value === '') return '—'
  return labels[group]?.[value] ?? String(value)
}

export const barrierLabel = (value) => labelFor('barriers', value)
export const campTypeLabel = (value) => labelFor('campTypes', value)
export const supportPreferenceLabel = (value) => labelFor('supportPreferences', value)
export const impactStatusLabel = (value) => labelFor('impactStatuses', value)
export const confidenceLabel = (value) => labelFor('confidence', value)
export const bandLabel = (value) => labelFor('bands', value)
