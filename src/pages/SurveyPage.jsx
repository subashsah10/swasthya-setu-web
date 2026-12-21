import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Bus, CheckCircle2, CircleHelp, Clock3, Eye, EyeOff, HeartHandshake, Hospital, Info, Languages, MapPin, Pill, ShieldCheck, Stethoscope, Wallet } from 'lucide-react'
import { getSurveyLocalities, submitSurveyV2 } from '../api/client.js'
import { branchingRules, surveyDone, surveyIntro, surveyQuestions } from '../survey/surveyConfig.js'
import { clearSurveyDraft, readSurveyDraft, saveSurveyDraft } from '../features/surveyDraft.js'
import { useDemo } from '../context/DemoContext.js'
import { strings } from '../strings.js'

const optionIcons = { true: CheckCircle2, false: CircleHelp, COST: Wallet, DISTANCE: MapPin, TRANSPORT: Bus, NO_FACILITY: Hospital, LONG_WAIT: Clock3, DONT_KNOW_WHERE: Info, LANGUAGE: Languages, FEAR_STIGMA: Eye, OTHER: HeartHandshake, UNDER_15: Clock3, FROM_15_TO_30: Clock3, FROM_31_TO_60: Clock3, OVER_60: Clock3, GOVERNMENT_HOSPITAL: Hospital, PHC: Hospital, CHC: Hospital, PRIVATE_HOSPITAL_CLINIC: Hospital, NONE_NEARBY: MapPin, NOT_SURE: CircleHelp, FREE_CHECKUP_CAMPS: Stethoscope, AFFORDABLE_MEDICINES: Pill, MOBILE_MEDICAL_CAMPS: Stethoscope, MORE_NEARBY_CENTRES: Hospital, AWARENESS_PROGRAMS: Info, BETTER_TRANSPORT: Bus, YES: CheckCircle2, NO: CircleHelp }

function createSubmissionId() {
  const cryptoApi = globalThis.crypto
  if (typeof cryptoApi?.randomUUID === 'function') return cryptoApi.randomUUID()

  if (!cryptoApi?.getRandomValues) {
    throw new Error('Secure browser randomness is required to submit this survey.')
  }

  const bytes = cryptoApi.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

function createInitialAnswers() {
  return {
    clientSubmissionId: createSubmissionId(),
    locality: '',
    neededCare: null,
    careOutcome: '',
    barriers: [],
    travelTimeBand: '',
    nearbyFacilities: [],
    supportPreference: '',
    knowsFreeServices: '',
    feedback: '',
    website: '',
  }
}

function questionIsVisible(question, answers) {
  const rule = branchingRules[question.id]
  if (!rule) return true

  return Object.entries(rule).every(([answerKey, expected]) => (
    Array.isArray(expected)
      ? expected.includes(answers[answerKey])
      : answers[answerKey] === expected
  ))
}

function buildSubmissionPayload(answers) {
  const payload = {
    clientSubmissionId: answers.clientSubmissionId,
    locality: answers.locality,
    neededCare: answers.neededCare,
    website: answers.website,
  }

  if (answers.neededCare) {
    payload.careOutcome = answers.careOutcome
    if (answers.careOutcome !== 'ON_TIME' && answers.barriers.length) {
      payload.barriers = answers.barriers
    }
  }

  const optionalFields = [
    'travelTimeBand',
    'supportPreference',
    'knowsFreeServices',
  ]
  optionalFields.forEach((field) => {
    if (answers[field] !== '') payload[field] = answers[field]
  })

  if (answers.nearbyFacilities.length) payload.nearbyFacilities = answers.nearbyFacilities
  if (answers.feedback.trim()) payload.feedback = answers.feedback
  return payload
}

function getSubmissionError(error) {
  if (error.status === 400) return 'Please review your answers and try again.'
  if (error.status === 429) return 'Please try again in a minute.'
  return 'Unable to submit your response. Please check your connection and try again.'
}

export default function SurveyPage() {
  const [searchParams] = useSearchParams()
  const { includeDemo } = useDemo()
  const questionLegendRef = useRef(null)
  const [initialDraft] = useState(readSurveyDraft)
  const [localities, setLocalities] = useState([])
  const [localityError, setLocalityError] = useState('')
  const [isLoadingLocalities, setIsLoadingLocalities] = useState(true)
  const [answers, setAnswers] = useState(() => {
    const initial = createInitialAnswers()
    return { ...initial, ...(initialDraft?.answers || {}), clientSubmissionId: initialDraft?.answers?.clientSubmissionId || initial.clientSubmissionId }
  })
  const [started, setStarted] = useState(initialDraft?.started || false)
  const [stepIndex, setStepIndex] = useState(initialDraft?.stepIndex || 0)
  const [fieldError, setFieldError] = useState('')
  const [submissionError, setSubmissionError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isWakingServer, setIsWakingServer] = useState(false)
  const [submissionRef, setSubmissionRef] = useState('')
  const [submissionComplete, setSubmissionComplete] = useState(false)

  const visibleQuestions = useMemo(
    () => surveyQuestions.filter((question) => questionIsVisible(question, answers)),
    [answers],
  )
  const activeStepIndex = Math.max(0, Math.min(stepIndex, visibleQuestions.length - 1))
  const currentQuestion = visibleQuestions[activeStepIndex]
  const isLastQuestion = activeStepIndex === visibleQuestions.length - 1

  useEffect(() => {
    if (!started || submissionComplete) return
    const legend = questionLegendRef.current
    if (!legend) return
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    legend.scrollIntoView?.({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' })
    legend.focus({ preventScroll: true })
  }, [activeStepIndex, currentQuestion.id, started, submissionComplete])

  useEffect(() => {
    if (started && !submissionComplete) saveSurveyDraft({ answers, started, stepIndex: activeStepIndex })
  }, [activeStepIndex, answers, started, submissionComplete])

  async function loadLocalities(signal) {
    try {
      const results = await getSurveyLocalities({ signal })
      setLocalities(results)
      if (results.length === 0) setLocalityError('No localities are available right now. Please try again later.')
    } catch (error) {
      if (error.name !== 'AbortError') {
        setLocalityError('Localities could not be loaded. Check your connection and try again.')
      }
    } finally {
      if (!signal?.aborted) setIsLoadingLocalities(false)
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    getSurveyLocalities({ signal: controller.signal })
      .then((results) => {
        setLocalities(results)
        const requestedLocality = searchParams.get('locality')
        if (requestedLocality && results.some((locality) => locality.name === requestedLocality)) {
          setAnswers((current) => current.locality ? current : { ...current, locality: requestedLocality })
        }
        if (results.length === 0) setLocalityError('No localities are available right now. Please try again later.')
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setLocalityError('Localities could not be loaded. Check your connection and try again.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoadingLocalities(false)
      })
    return () => controller.abort()
  }, [searchParams])

  function updateAnswer(name, value) {
    setAnswers((current) => ({ ...current, [name]: value }))
    setFieldError('')
    setSubmissionError('')
  }

  function updateMultiSelect(question, value, checked) {
    const selected = answers[question.id]
    if (
      checked
      && question.maxSelections
      && selected.length >= question.maxSelections
      && !selected.includes(value)
    ) return

    let updated

    if (question.exclusiveOptions?.includes(value)) {
      updated = checked ? [value] : selected.filter((item) => item !== value)
    } else if (checked) {
      updated = [
        ...selected.filter((item) => !question.exclusiveOptions?.includes(item)),
        value,
      ]
    } else {
      updated = selected.filter((item) => item !== value)
    }

    updateAnswer(question.id, updated)
  }

  function validateCurrentQuestion() {
    if (!currentQuestion.required) return true

    const value = answers[currentQuestion.id]
    const valid = currentQuestion.type === 'multiselect'
      ? value.length > 0
      : currentQuestion.id === 'locality'
        ? localities.some((locality) => locality.name === value)
        : value !== '' && value !== null

    if (!valid) {
      setFieldError(currentQuestion.id === 'locality'
        ? 'Please select a locality from the list.'
        : 'Please answer this question to continue.')
      document.querySelector(`[name="${currentQuestion.id}"]`)?.focus()
      return false
    }

    setFieldError('')
    return true
  }

  function goNext() {
    if (!validateCurrentQuestion()) return
    setFieldError('')
    setStepIndex((current) => Math.min(current + 1, visibleQuestions.length - 1))
  }

  function goBack() {
    setFieldError('')
    setSubmissionError('')
    setStepIndex((current) => Math.max(0, current - 1))
  }

  async function submitResponse() {
    if (isSubmitting || !validateCurrentQuestion()) return

    setIsSubmitting(true)
    setSubmissionError('')
    setIsWakingServer(false)
    const controller = new AbortController()
    const wakeupTimer = window.setTimeout(() => setIsWakingServer(true), 5000)
    const timeoutTimer = window.setTimeout(() => controller.abort(), 60000)

    try {
      const response = await submitSurveyV2(buildSubmissionPayload(answers), { signal: controller.signal })
      if (!response?.submissionRef) throw new Error('The server did not return a submission reference.')
      clearSurveyDraft()
      setSubmissionRef(response.submissionRef)
      setSubmissionComplete(true)
    } catch (error) {
      setSubmissionError(getSubmissionError(error))
    } finally {
      window.clearTimeout(wakeupTimer)
      window.clearTimeout(timeoutTimer)
      setIsWakingServer(false)
      setIsSubmitting(false)
    }
  }

  function handleSubmit(event) {
    event.preventDefault()
    if (isLastQuestion) {
      submitResponse()
    } else {
      goNext()
    }
  }

  function submitAnotherResponse() {
    clearSurveyDraft()
    setAnswers(createInitialAnswers())
    setStarted(false)
    setStepIndex(0)
    setSubmissionRef('')
    setSubmissionComplete(false)
    setSubmissionError('')
    setFieldError('')
  }

  function renderQuestion(question) {
    if (question.type === 'locality') {
      return (
        <div className="grid gap-3">
          <label className="sr-only" htmlFor="survey-locality">{question.label}</label>
          <select
            id="survey-locality"
            name={question.id}
            value={answers.locality}
            onChange={(event) => updateAnswer(question.id, event.target.value)}
            disabled={isLoadingLocalities || localities.length === 0}
            aria-describedby={fieldError ? 'survey-field-error' : undefined}
            aria-invalid={Boolean(fieldError)}
            className="min-h-12 w-full rounded-lg border border-slate-300 bg-white px-3 py-3 text-base text-slate-900 focus-visible:outline-teal-700 disabled:bg-slate-100"
          >
            <option value="">{isLoadingLocalities ? 'Loading localities…' : 'Select your locality'}</option>
            {localities.map((locality) => (
              <option key={locality.name} value={locality.name}>{locality.name}</option>
            ))}
          </select>
          {localityError && (
            <div className="flex flex-wrap items-center gap-3 text-sm text-red-700" role="alert">
              <span>{localityError}</span>
              <button
                type="button"
                className="min-h-11 rounded-lg px-3 font-semibold underline focus-visible:outline-teal-700"
                onClick={() => {
                  setIsLoadingLocalities(true)
                  setLocalityError('')
                  loadLocalities()
                }}
              >
                Try again
              </button>
            </div>
          )}
        </div>
      )
    }

    if (question.type === 'textarea') {
      return (
        <div className="grid gap-2">
          <textarea
            id="survey-feedback"
            name={question.id}
            rows={5}
            maxLength={question.maxLength}
            value={answers.feedback}
            onChange={(event) => updateAnswer(question.id, event.target.value)}
            aria-describedby="survey-feedback-help survey-feedback-count"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-3 text-base text-slate-900 focus-visible:outline-teal-700"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
            <p id="survey-feedback-help">{question.helperText}</p>
            <span id="survey-feedback-count" aria-live="polite">{answers.feedback.length}/1000</span>
          </div>
        </div>
      )
    }

    return (
      <div className="grid gap-2">
        {question.options.map((option) => {
          const isMultiSelect = question.type === 'multiselect'
          const selected = isMultiSelect
            ? answers[question.id].includes(option.value)
            : answers[question.id] === option.value
          const inputValue = typeof option.value === 'boolean' ? String(option.value) : option.value

          return (
            <label
              key={option.value}
              className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border border-slate-300 bg-white px-3 py-3 text-base text-slate-800 transition hover:border-teal-700 hover:bg-teal-50 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-teal-700"
            >
              <input
                className="h-5 w-5 shrink-0 accent-teal-700"
                type={isMultiSelect ? 'checkbox' : 'radio'}
                name={question.id}
                value={inputValue}
                checked={selected}
                disabled={
                  isMultiSelect
                  && question.maxSelections
                  && answers[question.id].length >= question.maxSelections
                  && !selected
                }
                onChange={(event) => {
                  if (isMultiSelect) {
                    updateMultiSelect(question, option.value, event.target.checked)
                  } else {
                    updateAnswer(question.id, typeof option.value === 'boolean'
                      ? event.target.value === 'true'
                      : event.target.value)
                  }
                }}
                aria-describedby={fieldError ? 'survey-field-error' : undefined}
                aria-invalid={Boolean(fieldError)}
              />
              {(() => { const Icon = optionIcons[String(option.value)] || Stethoscope; return <Icon className="survey-option-icon" size={18} aria-hidden="true"/> })()}
              <span>{option.label}</span>
            </label>
          )
        })}
      </div>
    )
  }

  return (
    <section className="page-shell page-section survey-page">
      <header className="page-heading">
        <span className="eyebrow">Community voice · Privacy and data</span>
        <h1>Tell us about healthcare access in your area</h1>
      </header>

      <div className="privacy-banner" role="note">
        <span className="privacy-icon"><EyeOff size={21} /></span>
        <div>
          <strong>Your privacy matters</strong>
          <p>{strings.survey.privacyNote}</p>
          <p>{strings.survey.privacyContact}</p>
        </div>
        <ShieldCheck className="privacy-shield" size={23} />
      </div>

      {submissionComplete ? (
        <div className="confirmation-card" role="status">
          <span className="success-icon"><CheckCircle2 size={26} /></span>
          <span className="eyebrow">{surveyDone.title}</span>
          <h2>Thank you for sharing your response.</h2>
          <div className="reference-code">
            <span>{surveyDone.referenceLabel}</span>
            <strong>{submissionRef}</strong>
          </div>
          <Link className="button button-secondary" to={`/map?locality=${encodeURIComponent(answers.locality)}&demo=${includeDemo ? '1' : '0'}`}>{strings.survey.areaLink}</Link>
          <button className="button button-outline min-h-11" onClick={submitAnotherResponse} type="button">
            {surveyDone.anotherLabel}
          </button>
        </div>
      ) : !started ? (
        <div className="form-card grid gap-5">
          <h2 className="survey-intro-title text-2xl font-semibold" id="survey-intro">{surveyIntro.title}</h2>
          <p className="text-base text-slate-600">{surveyIntro.duration}</p>
          <button className="button button-primary button-large min-h-11 w-full sm:w-fit" onClick={() => setStarted(true)} type="button">
            {surveyIntro.startLabel} <ArrowRight size={17} />
          </button>
        </div>
      ) : (
        <form className="survey-v2-form form-card grid gap-6" onSubmit={handleSubmit} noValidate>
          <input
            type="text"
            name="website"
            value={answers.website}
            onChange={(event) => updateAnswer('website', event.target.value)}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="absolute -left-[9999px] h-px w-px"
          />

          <div className="grid gap-2" aria-label="Survey progress">
            <div className="survey-progress-heading flex items-center justify-between text-sm font-medium text-slate-700">
              <span>Question {activeStepIndex + 1} of {visibleQuestions.length}</span>
              <span className="survey-progress-ring" style={{ '--survey-progress': `${((activeStepIndex + 1) / visibleQuestions.length) * 100}%` }} role="img" aria-label={`${Math.round(((activeStepIndex + 1) / visibleQuestions.length) * 100)}% complete`}><span>{Math.round(((activeStepIndex + 1) / visibleQuestions.length) * 100)}%</span></span>
            </div>
            <div
              className="h-2 overflow-hidden rounded-full bg-slate-200"
              role="progressbar"
              aria-valuemin={1}
              aria-valuemax={visibleQuestions.length}
              aria-valuenow={activeStepIndex + 1}
              aria-label={`Question ${activeStepIndex + 1} of ${visibleQuestions.length}`}
            >
              <div
                className="h-full rounded-full bg-teal-700 transition-all"
                style={{ width: `${((activeStepIndex + 1) / visibleQuestions.length) * 100}%` }}
              />
            </div>
          </div>

          <fieldset key={currentQuestion.id} className="survey-question-panel grid gap-4 border-0 p-0">
            <legend ref={questionLegendRef} tabIndex={-1} className="text-xl font-semibold leading-snug text-slate-900 sm:text-2xl">
              {currentQuestion.label}
              {!currentQuestion.optional && <span className="text-red-700" aria-hidden="true"> *</span>}
              {currentQuestion.optional && <span className="ml-2 text-sm font-normal text-slate-500">Optional</span>}
            </legend>
            {renderQuestion(currentQuestion)}
          </fieldset>

          <p className="survey-draft-note" role="status">{strings.survey.draftSaved}</p>

          {fieldError && <p id="survey-field-error" className="text-sm font-medium text-red-700" role="alert">{fieldError}</p>}
          {submissionError && <p className="text-sm font-medium text-red-700" role="alert">{submissionError}</p>}
          {isWakingServer && (
            <p className="text-sm text-slate-600" role="status">
              Waking up the server, this can take up to a minute
            </p>
          )}

          <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
            {activeStepIndex === 0
              ? <a className="button button-text min-h-11 w-full sm:w-auto" href="#survey-intro" onClick={(event) => { event.preventDefault(); setStarted(false) }}>{strings.survey.returnToIntro}</a>
              : <button
                className="button button-outline min-h-11 w-full sm:w-auto"
                type="button"
                onClick={goBack}
                disabled={isSubmitting}
              >
                <ArrowLeft size={17} /> Back
              </button>}
            <div className="flex flex-col gap-3 sm:flex-row">
              {currentQuestion.optional && (
                <button
                  className="button button-outline min-h-11 w-full sm:w-auto"
                  type="button"
                  onClick={() => {
                    setFieldError('')
                    setStepIndex((current) => Math.min(current + 1, visibleQuestions.length - 1))
                  }}
                  disabled={isSubmitting}
                >
                  Skip
                </button>
              )}
              {isLastQuestion ? (
                <button className="button button-primary button-large min-h-11 w-full sm:w-auto" type="submit" disabled={isSubmitting}>
                  {isSubmitting ? 'Submitting…' : submissionError ? 'Retry' : 'Submit response'}
                  {!isSubmitting && <ArrowRight size={17} />}
                </button>
              ) : (
                <button className="button button-primary button-large min-h-11 w-full sm:w-auto" type="button" onClick={goNext}>
                  Next <ArrowRight size={17} />
                </button>
              )}
            </div>
          </div>
        </form>
      )}
    </section>
  )
}
