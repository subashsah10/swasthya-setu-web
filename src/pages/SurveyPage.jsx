import { useEffect, useState } from 'react'
import { ArrowRight, CheckCircle2, EyeOff, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { apiRequest, getLocalities } from '../api/client.js'

const concernOptions = [
  'Facility unavailable nearby',
  'Expensive services',
  'Transportation difficulties',
  'Physical accessibility difficulties',
  'Long waiting times',
  'Lack of awareness',
  'Shortage of resources',
  'Other',
]
const supportOptions = [
  'Hospital/Health Centre',
  'Primary Health Centre',
  'Affordable Pharmacy',
  'Mobile Health Camp',
  'Health Awareness Program',
  "Women's Healthcare Services",
  'Elderly/Disability Support',
  'Nutrition Support',
  'Other',
]
const factors = [
  ['accessibilityDifficulty', 'Accessibility Difficulty'],
  ['affordabilityDifficulty', 'Affordability Difficulty'],
  ['transportationDifficulty', 'Transportation Difficulty'],
  ['awarenessRequirement', 'Awareness Requirement'],
]

const initialForm = {
  locality: '',
  concern: '',
  supportNeeded: '',
  severity: '',
  accessibilityDifficulty: '',
  affordabilityDifficulty: '',
  transportationDifficulty: '',
  awarenessRequirement: '',
  feedback: '',
}

export default function SurveyPage() {
  const [localities, setLocalities] = useState([])
  const [localityError, setLocalityError] = useState('')
  const [customLocality, setCustomLocality] = useState(false)
  const [form, setForm] = useState(initialForm)
  const [fieldError, setFieldError] = useState('')
  const [submissionError, setSubmissionError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submissionRef, setSubmissionRef] = useState('')
  const [submissionComplete, setSubmissionComplete] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    getLocalities({ signal: controller.signal }).then(setLocalities).catch((error) => {
      if (error.name !== 'AbortError') setLocalityError('Existing localities could not be loaded. You can still enter a locality.')
    })
    return () => controller.abort()
  }, [])

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFieldError('')
    setSubmissionError('')
    const missing = Object.entries(form).find(([key, value]) => key !== 'feedback' && !value.trim())
    if (missing) {
      setFieldError('Please complete each required field before submitting.')
      document.getElementsByName(missing[0])[0]?.focus()
      return
    }

    setIsSubmitting(true)
    try {
      const response = await apiRequest('/api/surveys', {
        method: 'POST',
        body: JSON.stringify({
          locality: form.locality,
          problem: form.concern,
          supportNeeded: form.supportNeeded,
          severity: form.severity,
          accessibilityRating: form.accessibilityDifficulty,
          affordabilityRating: form.affordabilityDifficulty,
          transportationRating: form.transportationDifficulty,
          awarenessRating: form.awarenessRequirement,
          feedback: form.feedback,
        }),
      })
      setSubmissionRef(response?.submissionRef || response?.value?.submissionRef || response?.reference || '')
      setSubmissionComplete(true)
      setForm(initialForm)
      setCustomLocality(false)
    } catch (error) {
      if (error.status === 409) {
        setSubmissionError('A matching submission was recently received. Your feedback may already be included; please avoid resubmitting it.')
      } else if (error.status === 429) {
        setSubmissionError('Too many submissions were received from this connection. Please wait a little while before trying again.')
      } else {
        setSubmissionError(error.message || 'We could not submit your survey. Please try again later.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="page-shell page-section survey-page">
      <header className="page-heading">
        <span className="eyebrow">Community voice · Anonymous survey</span>
        <h1>Tell us about healthcare access in your area</h1>
        <p>Your perspective helps build a clearer picture of community needs. Please do not include any personal or identifying details.</p>
      </header>

      <div className="privacy-banner" role="note">
        <span className="privacy-icon"><EyeOff size={21} /></span>
        <div><strong>Your privacy matters</strong><p>No names, phone numbers, home addresses, or medical records are collected. Raw feedback is never publicly exposed.</p></div>
        <ShieldCheck className="privacy-shield" size={23} />
      </div>

      {submissionComplete ? (
        <div className="confirmation-card" role="status">
          <span className="success-icon"><CheckCircle2 size={26} /></span>
          <span className="eyebrow">Thank you for sharing</span>
          <h2>Your community feedback has been received.</h2>
          <p>Keep this reference for your records. Your anonymous response contributes to community-level planning.</p>
          {submissionRef ? <div className="reference-code"><span>Submission reference</span><strong>{submissionRef}</strong></div> : <div className="reference-code"><span>Submission status</span><strong>Received by the server</strong></div>}
          <div className="confirmation-actions"><Link className="button button-primary" to="/map">View the live Gap Map <ArrowRight size={16} /></Link><button className="button button-outline" onClick={() => { setSubmissionRef(''); setSubmissionComplete(false) }} type="button">Submit another response</button></div>
        </div>
      ) : (
        <form className="survey-form form-card" onSubmit={handleSubmit} noValidate>
          <div className="form-section">
            <div className="form-section-heading"><span>01</span><div><h2>About your locality</h2><p>Share the locality name only—never a street or home address.</p></div></div>
            <label className="field-label" htmlFor="locality">Locality <span aria-hidden="true">*</span></label>
            {customLocality ? (
              <input id="locality" name="locality" required autoComplete="address-level2" value={form.locality} onChange={updateField} placeholder="Enter locality name" />
            ) : (
              <input id="locality" name="locality" list="locality-options" required autoComplete="off" value={form.locality} onChange={updateField} placeholder="Search or select a locality" />
            )}
            <datalist id="locality-options">{localities.map((locality) => <option key={locality.name} value={locality.name} />)}</datalist>
            <button type="button" className="text-button" onClick={() => { setCustomLocality(!customLocality); setForm((current) => ({ ...current, locality: '' })) }}>
              {customLocality ? 'Choose from mapped localities' : 'My locality is not listed — enter it'}
            </button>
            {localityError && <p className="field-note" role="status">{localityError}</p>}
          </div>

          <div className="form-section">
            <div className="form-section-heading"><span>02</span><div><h2>Healthcare access</h2><p>Choose the options that best describe the situation in your community.</p></div></div>
            <div className="form-grid">
              <label className="field-label">General Healthcare Access Concern <span aria-hidden="true">*</span>
                <select name="concern" required value={form.concern} onChange={updateField}><option value="">Select a concern</option>{concernOptions.map((option) => <option key={option}>{option}</option>)}</select>
              </label>
              <label className="field-label">Type of Support Needed <span aria-hidden="true">*</span>
                <select name="supportNeeded" required value={form.supportNeeded} onChange={updateField}><option value="">Select support needed</option>{supportOptions.map((option) => <option key={option}>{option}</option>)}</select>
              </label>
              <label className="field-label">Overall Severity <span aria-hidden="true">*</span>
                <select name="severity" required value={form.severity} onChange={updateField}><option value="">Select severity</option>{['Low', 'Medium', 'High'].map((option) => <option key={option}>{option}</option>)}</select>
              </label>
            </div>
          </div>

          <div className="form-section">
            <div className="form-section-heading"><span>03</span><div><h2>Difficulty ratings</h2><p>Rate each factor based on what people in this locality experience.</p></div></div>
            <div className="rating-grid">
              {factors.map(([name, label]) => (
                <fieldset className="rating-field" key={name}>
                  <legend>{label} <span aria-hidden="true">*</span></legend>
                  <div className="segmented-control">
                    {['LOW', 'MODERATE', 'HIGH'].map((level) => (
                      <label key={level} className={form[name] === level ? `is-selected selected-${level.toLowerCase()}` : ''}>
                        <input type="radio" name={name} value={level} checked={form[name] === level} onChange={updateField} />
                        {level}
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}
            </div>
          </div>

          <div className="form-section">
            <div className="form-section-heading"><span>04</span><div><h2>Anything else to share?</h2><p>Optional general feedback. Please keep it free of personal details.</p></div></div>
            <label className="field-label" htmlFor="feedback">General feedback <span className="optional-label">Optional</span></label>
            <textarea id="feedback" name="feedback" rows="4" maxLength="1000" value={form.feedback} onChange={updateField} placeholder="Share a general observation about healthcare access in your community…" />
            <span className="character-count">{form.feedback.length}/1000</span>
          </div>
          {(fieldError || submissionError) && <p className="form-error form-alert" role="alert">{fieldError || submissionError}</p>}
          <div className="form-submit-row"><p><ShieldCheck size={17} /> Your response is anonymous and securely submitted.</p><button className="button button-primary button-large" type="submit" disabled={isSubmitting}>{isSubmitting ? 'Submitting…' : 'Submit anonymous survey'} <ArrowRight size={17} /></button></div>
        </form>
      )}
    </section>
  )
}
