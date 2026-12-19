export const SURVEY_DRAFT_KEY = 'swasthya-survey-draft'
const allowedFields = ['clientSubmissionId', 'locality', 'neededCare', 'careOutcome', 'barriers', 'travelTimeBand', 'nearbyFacilities', 'supportPreference', 'knowsFreeServices', 'feedback']

export function readSurveyDraft(storage = globalThis.localStorage) {
  try {
    const saved = JSON.parse(storage.getItem(SURVEY_DRAFT_KEY) || 'null')
    if (!saved?.answers || typeof saved.answers !== 'object') return null
    const answers = Object.fromEntries(allowedFields.filter((key) => key in saved.answers).map((key) => [key, saved.answers[key]]))
    answers.feedback = typeof answers.feedback === 'string' ? answers.feedback.slice(0, 1000) : ''
    answers.barriers = Array.isArray(answers.barriers) ? answers.barriers : []
    answers.nearbyFacilities = Array.isArray(answers.nearbyFacilities) ? answers.nearbyFacilities : []
    return { answers, started: Boolean(saved.started), stepIndex: Number.isInteger(saved.stepIndex) && saved.stepIndex >= 0 ? saved.stepIndex : 0 }
  } catch {
    return null
  }
}

export function saveSurveyDraft(draft, storage = globalThis.localStorage) {
  const answers = Object.fromEntries(allowedFields.filter((key) => key in (draft?.answers || {})).map((key) => [key, draft.answers[key]]))
  answers.feedback = typeof answers.feedback === 'string' ? answers.feedback.slice(0, 1000) : ''
  try {
    storage.setItem(SURVEY_DRAFT_KEY, JSON.stringify({ answers, started: Boolean(draft?.started), stepIndex: draft?.stepIndex || 0 }))
    return true
  } catch {
    return false
  }
}

export function clearSurveyDraft(storage = globalThis.localStorage) {
  storage.removeItem(SURVEY_DRAFT_KEY)
}
