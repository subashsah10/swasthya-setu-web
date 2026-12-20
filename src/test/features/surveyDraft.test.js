import { beforeEach, describe, expect, it } from 'vitest'
import { clearSurveyDraft, readSurveyDraft, saveSurveyDraft, SURVEY_DRAFT_KEY } from '../../features/surveyDraft.js'

beforeEach(() => localStorage.clear())

describe('survey draft persistence', () => {
  it('saves and restores progress while enforcing the feedback limit', () => {
    saveSurveyDraft({ started: true, stepIndex: 2, answers: { locality: 'Kengeri', feedback: 'a'.repeat(1200), website: 'bot' } })
    const draft = readSurveyDraft()
    expect(draft).toMatchObject({ started: true, stepIndex: 2, answers: { locality: 'Kengeri' } })
    expect(draft.answers.feedback).toHaveLength(1000)
    expect(draft.answers.website).toBeUndefined()
  })

  it('clears the stored draft after success', () => {
    saveSurveyDraft({ started: true, stepIndex: 1, answers: { locality: 'Kengeri' } })
    clearSurveyDraft()
    expect(localStorage.getItem(SURVEY_DRAFT_KEY)).toBeNull()
    expect(readSurveyDraft()).toBeNull()
  })
})
