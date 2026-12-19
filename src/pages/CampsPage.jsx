import { useEffect, useState } from 'react'
import { CalendarDays, Clock3, MapPin, Plus, Trash2, Users, X } from 'lucide-react'
import {
  apiRequest,
  getCampImpact,
  getCampOutcome,
  getCampRecommendations,
  getLocalities,
  getV2ImpactFeed,
  queryString,
  submitCampOutcome,
  unwrapCollection,
} from '../api/client.js'
import { useAuth } from '../context/useAuth.js'

const emptyCamp = {
  title: '',
  category: 'HEALTH_CAMP',
  campType: 'GENERAL_MOBILE',
  campDate: '',
  timeSlot: '',
  venue: '',
  locality: '',
  organizer: '',
  description: '',
}

function CampModal({ localities, initialValues, onClose, onPublished }) {
  const [form, setForm] = useState(() => ({ ...emptyCamp, ...initialValues }))
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  function update(event) {
    setForm({ ...form, [event.target.name]: event.target.value })
  }

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await apiRequest('/api/camps', { method: 'POST', body: JSON.stringify(form) })
      onPublished()
    } catch (requestError) {
      setError(requestError.message || 'The health camp could not be published.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal-card resource-suggest-modal" role="dialog" aria-modal="true" aria-labelledby="camp-modal-title">
        <button className="icon-button modal-close" type="button" aria-label="Close camp form" onClick={onClose}><X size={20} /></button>
        <span className="eyebrow">Community schedule</span><h2 id="camp-modal-title">Publish a health camp</h2>
        <p className="muted-copy">Published listings are visible in the public camp schedule.</p>
        <form className="stack-form suggest-form" onSubmit={submit}>
          <label>Camp title<input name="title" value={form.title} onChange={update} required /></label>
          <label>Category<input name="category" value={form.category} onChange={update} required /></label>
          <label>Camp type<select name="campType" value={form.campType} onChange={update} required><option value="GENERAL_MOBILE">General mobile</option><option value="FREE_SCREENING">Free screening</option><option value="AWARENESS_OUTREACH">Awareness outreach</option></select></label>
          <label>Locality<input name="locality" value={form.locality} onChange={update} list="camp-locality-options" required />{localities.length > 0 && <datalist id="camp-locality-options">{localities.map((locality) => <option value={locality.name} key={locality.name} />)}</datalist>}</label>
          <label>Date<input type="date" name="campDate" value={form.campDate} onChange={update} /></label>
          <label>Time slot<input name="timeSlot" value={form.timeSlot} onChange={update} placeholder="e.g. 09:00–13:00" /></label>
          <label>Venue<input name="venue" value={form.venue} onChange={update} /></label>
          <label>Organizer<input name="organizer" value={form.organizer} onChange={update} /></label>
          <label>Details<textarea name="description" rows="3" value={form.description} onChange={update} /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-primary full-width" type="submit" disabled={saving}>{saving ? 'Publishing…' : 'Publish health camp'}</button>
        </form>
      </section>
    </div>
  )
}

function displayDate(value) {
  if (!value) return 'Date to be announced'
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'long', day: 'numeric' })
}

function formatRate(rate) {
  return typeof rate === 'number' && Number.isFinite(rate) ? `${(rate * 100).toFixed(1)}%` : 'Not available'
}

function formatDelta(delta) {
  if (typeof delta !== 'number' || !Number.isFinite(delta)) return 'Not available'
  const percentagePoints = delta * 100
  return `${percentagePoints > 0 ? '+' : ''}${percentagePoints.toFixed(1)} percentage points`
}

function displayStatus(status) {
  return status ? status.replaceAll('_', ' ') : 'Not available'
}

function CampRecommendationCard({ recommendation, onUseInCreateCamp }) {
  return (
    <article className="camp-recommendation-card">
      <div className="camp-recommendation-heading">
        <div><span className="eyebrow">{recommendation.campType.replaceAll('_', ' ')}</span><h3>{recommendation.locality}</h3></div>
        <span className="camp-priority-badge">Priority {recommendation.priority}</span>
      </div>
      {recommendation.reasons?.length > 0 && (
        <ul className="camp-reason-list">{recommendation.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>
      )}
      <button className="button button-outline" type="button" onClick={() => onUseInCreateCamp(recommendation)}>
        Use in Create Camp
      </button>
    </article>
  )
}

function OutcomeImpactPanel({ camp, details, onRefresh, onSubmit }) {
  const [form, setForm] = useState({ attendees: '', referrals: '', servicesDelivered: '', notes: '' })
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')

  function update(event) {
    setForm({ ...form, [event.target.name]: event.target.value })
  }

  async function submit(event) {
    event.preventDefault()
    const attendees = Number(form.attendees)
    const referrals = form.referrals === '' ? undefined : Number(form.referrals)
    if (!Number.isInteger(attendees) || attendees < 0) {
      setFormError('Attendees must be a whole number greater than or equal to zero.')
      return
    }
    if (referrals !== undefined && (!Number.isInteger(referrals) || referrals < 0)) {
      setFormError('Referrals must be a whole number greater than or equal to zero.')
      return
    }
    if (form.servicesDelivered.length > 500 || form.notes.length > 1000) {
      setFormError('Services delivered is limited to 500 characters and notes to 1000.')
      return
    }

    const payload = {
      attendees,
      ...(referrals === undefined ? {} : { referrals }),
      ...(form.servicesDelivered ? { servicesDelivered: form.servicesDelivered } : {}),
      ...(form.notes ? { notes: form.notes } : {}),
    }
    setSaving(true)
    setFormError('')
    setNotice('')
    try {
      await onSubmit(camp.id, payload)
      setNotice('Camp outcome submitted.')
      setForm({ attendees: '', referrals: '', servicesDelivered: '', notes: '' })
    } catch (requestError) {
      setFormError(requestError.message || 'The camp outcome could not be submitted.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="camp-outcome-panel" aria-label={`Outcome and impact for ${camp.title}`}>
      {details.loading ? <p className="empty-note">Loading camp outcome and impact…</p> : (
        <>
          {notice && <p className="success-message" role="status">{notice}</p>}
          {details.outcomeError && <p className="inline-alert" role="alert">{details.outcomeError}</p>}
          {details.outcome ? (
            <div className="reported-outcome">
              <h3>Reported outcome</h3>
              <p>{details.outcome.attendees} attendees · {details.outcome.referrals ?? 0} referrals</p>
              {details.outcome.servicesDelivered && <p>Services delivered: {details.outcome.servicesDelivered}</p>}
              {details.outcome.notes && <p>Notes: {details.outcome.notes}</p>}
              <small>Reported by {details.outcome.reportedBy || 'Unknown'} · {details.outcome.reportedAt ? new Date(details.outcome.reportedAt).toLocaleString() : 'Time unavailable'}</small>
            </div>
          ) : !details.outcomeError && <p className="empty-note">No outcome reported yet.</p>}

          <div className="camp-impact-summary">
            <h3>Impact assessment</h3>
            {details.impactError ? <p className="empty-note">{details.impactError}</p> : details.impact ? (
              <>
                <p><strong>{displayStatus(details.impact.impactStatus)}</strong></p>
                <div className="camp-impact-rates">
                  <span>Before ({details.impact.beforeSnapshotDate || 'date unavailable'}): {formatRate(details.impact.beforeRate)}</span>
                  <span>After ({details.impact.afterSnapshotDate || 'date unavailable'}): {formatRate(details.impact.afterRate)}</span>
                  <span>Change: {formatDelta(details.impact.delta)}</span>
                </div>
                {details.impact.caution && <div className="impact-caution"><span>Caution</span><p>{details.impact.caution}</p></div>}
              </>
            ) : <p className="empty-note">Impact data is not available for this camp yet.</p>}
          </div>

          {!details.outcome && <form className="camp-outcome-form" onSubmit={submit}>
              <h3>Submit camp outcome</h3>
              <label>Attendees<input name="attendees" type="number" min="0" step="1" value={form.attendees} onChange={update} required /></label>
              <label>Referrals<input name="referrals" type="number" min="0" step="1" value={form.referrals} onChange={update} /></label>
              <label>Services delivered<textarea name="servicesDelivered" maxLength="500" rows="2" value={form.servicesDelivered} onChange={update} /></label>
              <label>Notes<textarea name="notes" maxLength="1000" rows="2" value={form.notes} onChange={update} /></label>
              {formError && <p className="form-error" role="alert">{formError}</p>}
              <button className="button button-primary" type="submit" disabled={saving}>{saving ? 'Submitting…' : 'Submit outcome'}</button>
              <button className="text-button" type="button" onClick={onRefresh}>Refresh outcome &amp; impact</button>
            </form>}
        </>
      )}
    </section>
  )
}

export default function CampsPage() {
  const { user } = useAuth()
  const [camps, setCamps] = useState([])
  const [localityOptions, setLocalityOptions] = useState([])
  const [locality, setLocality] = useState('')
  const [upcomingOnly, setUpcomingOnly] = useState(true)
  const [includeDemo, setIncludeDemo] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [refresh, setRefresh] = useState(0)
  const [campInitialValues, setCampInitialValues] = useState(emptyCamp)
  const [impactFeed, setImpactFeed] = useState([])
  const [impactFeedLoading, setImpactFeedLoading] = useState(true)
  const [impactFeedError, setImpactFeedError] = useState('')
  const [impactFeedRefresh, setImpactFeedRefresh] = useState(0)
  const [campsAvailable, setCampsAvailable] = useState('1')
  const [recommendations, setRecommendations] = useState(null)
  const [plannerLoading, setPlannerLoading] = useState(false)
  const [plannerError, setPlannerError] = useState('')
  const [expandedCampId, setExpandedCampId] = useState(null)
  const [campDetails, setCampDetails] = useState({})
  const canManage = Boolean(user && ['NGO', 'ADMIN'].includes(user.role))

  useEffect(() => {
    const controller = new AbortController()
    getLocalities({ signal: controller.signal }).then(setLocalityOptions).catch((requestError) => {
      if (requestError.name !== 'AbortError') setError(requestError.message || 'Unable to load locality options.')
    })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const query = queryString({ locality, upcomingOnly })
    apiRequest(`/api/camps${query}`, { signal: controller.signal }).then((response) => setCamps(unwrapCollection(response)))
      .catch((requestError) => { if (requestError.name !== 'AbortError') setError(requestError.message || 'Unable to load health camps.') })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [locality, upcomingOnly, refresh])

  useEffect(() => {
    let active = true
    getV2ImpactFeed({ includeDemo }).then((items) => {
      if (!active) return
      setImpactFeed(items)
      setImpactFeedError('')
      setImpactFeedLoading(false)
    }).catch((requestError) => {
      if (!active) return
      setImpactFeedError(requestError.message || 'Unable to load the public impact feed.')
      setImpactFeedLoading(false)
    })
    return () => { active = false }
  }, [includeDemo, impactFeedRefresh])

  async function loadCampDetails(campId) {
    setCampDetails((current) => ({
      ...current,
      [campId]: { ...current[campId], loading: true, outcomeError: '', impactError: '' },
    }))
    const [outcomeResult, impactResult] = await Promise.allSettled([
      getCampOutcome(campId),
      getCampImpact(campId),
    ])
    const outcomeError = outcomeResult.status === 'rejected' && outcomeResult.reason?.status !== 404
      ? outcomeResult.reason?.message || 'Unable to load the reported outcome.'
      : ''
    const impactError = impactResult.status === 'rejected'
      ? impactResult.reason?.status === 404
        ? 'Impact data is not available for this camp yet.'
        : impactResult.reason?.message || 'Unable to load the camp impact assessment.'
      : ''
    const details = {
      loaded: true,
      loading: false,
      outcome: outcomeResult.status === 'fulfilled' ? outcomeResult.value : null,
      impact: impactResult.status === 'fulfilled' ? impactResult.value : null,
      outcomeError,
      impactError,
    }
    setCampDetails((current) => ({ ...current, [campId]: details }))
    return details
  }

  function toggleCampDetails(campId) {
    if (expandedCampId === campId) {
      setExpandedCampId(null)
      return
    }
    setExpandedCampId(campId)
    if (!campDetails[campId]?.loaded && !campDetails[campId]?.loading) {
      loadCampDetails(campId)
    }
  }

  async function submitOutcome(campId, payload) {
    await submitCampOutcome(campId, payload)
    setImpactFeedLoading(true)
    setImpactFeedRefresh((value) => value + 1)
    await loadCampDetails(campId)
  }

  async function submitPlanner(event) {
    event.preventDefault()
    const numberOfCamps = Number(campsAvailable)
    if (!Number.isInteger(numberOfCamps) || numberOfCamps < 1 || numberOfCamps > 10) {
      setPlannerError('Enter a whole number from 1 to 10.')
      return
    }
    setPlannerLoading(true)
    setPlannerError('')
    try {
      const result = await getCampRecommendations({
        campsAvailable: numberOfCamps,
        includeDemo,
      })
      setRecommendations(result)
    } catch (requestError) {
      setPlannerError(requestError.message || 'Camp recommendations could not be loaded.')
      setRecommendations(null)
    } finally {
      setPlannerLoading(false)
    }
  }

  function changeIncludeDemo(event) {
    setIncludeDemo(event.target.checked)
    setImpactFeedLoading(true)
    setImpactFeedError('')
    setRecommendations(null)
    setPlannerError('')
  }

  function openCampModal(initialValues = emptyCamp) {
    setCampInitialValues({ ...emptyCamp, ...initialValues })
    setModalOpen(true)
  }

  function useRecommendation(recommendation) {
    openCampModal({
      locality: recommendation.locality,
      campType: recommendation.campType,
    })
  }

  async function deleteCamp(camp) {
    if (!window.confirm(`Delete "${camp.title}" from the health camp schedule? This cannot be undone.`)) return
    setError('')
    setNotice('')
    try {
      await apiRequest(`/api/camps/${camp.id}`, { method: 'DELETE' })
      setCamps((current) => current.filter((item) => item.id !== camp.id))
      setNotice('The camp listing was deleted.')
    } catch (requestError) {
      setError(requestError.message || 'The camp listing could not be deleted.')
    }
  }

  return (
    <section className="page-shell page-section camps-page">
      <header className="page-heading camps-heading">
        <span className="eyebrow">Community health &amp; awareness schedule</span>
        <h1>Health camps &amp; awareness</h1>
        <p>Find community outreach events and local health awareness activities. Confirm event details with the organizer before attending.</p>
      </header>
      <div className="camp-v2-toolbar">
        <label className="dashboard-demo-toggle"><input type="checkbox" checked={includeDemo} onChange={changeIncludeDemo} /><span>Include demo data</span></label>
        {includeDemo && <span className="demo-included-banner compact-banner">Demo records are included in v2 planning and impact data.</span>}
      </div>

      <section className="camp-impact-feed-section">
        <div className="dashboard-section-heading"><div><span className="eyebrow">Public outcomes</span><h2>Community impact</h2></div></div>
        {impactFeedError && <div className="inline-alert" role="alert">{impactFeedError}</div>}
        {impactFeedLoading ? <div className="loading-panel" role="status">Loading the public impact feed…</div> :
          impactFeed.length ? (
            <div className="camp-impact-feed-grid">
              {impactFeed.map((item) => (
                <article className="camp-impact-card" key={item.campId}>
                  <div className="camp-impact-card-heading">
                    <div><h3>{item.title}</h3><span>{item.locality} · {displayStatus(item.campType)}</span></div>
                    <span className="impact-status">{displayStatus(item.impactStatus)}</span>
                  </div>
                  <p className="camp-impact-date">{displayDate(item.campDate)}</p>
                  <div className="camp-impact-rates">
                    <span>Attendees: {item.attendees ?? '—'}</span>
                    <span>Referrals: {item.referrals ?? '—'}</span>
                    <span>Before ({item.beforeSnapshotDate || 'date unavailable'}): {formatRate(item.beforeRate)}</span>
                    <span>After ({item.afterSnapshotDate || 'date unavailable'}): {formatRate(item.afterRate)}</span>
                    <span>Change: {formatDelta(item.delta)}</span>
                  </div>
                  {item.caution && <div className="impact-caution"><span>Caution</span><p>{item.caution}</p></div>}
                </article>
              ))}
            </div>
          ) : <div className="empty-panel camp-impact-empty"><h3>No completed camp outcomes yet</h3><p>Community impact will appear when completed camps have reportable outcomes.</p></div>}
      </section>

      {canManage ? (
        <section className="camp-planner-section">
          <div className="dashboard-section-heading"><div><span className="eyebrow">Planning support</span><h2>Camp planner</h2></div></div>
          <form className="camp-planner-form" onSubmit={submitPlanner}>
            <label>Available camps<input type="number" min="1" max="10" step="1" value={campsAvailable} onChange={(event) => setCampsAvailable(event.target.value)} required /></label>
            <p>Recommendations use the selected demo-data setting and current v2 locality needs.</p>
            <button className="button button-primary" type="submit" disabled={plannerLoading}>{plannerLoading ? 'Planning…' : 'Get recommendations'}</button>
          </form>
          {plannerError && <div className="inline-alert" role="alert">{plannerError}</div>}
          {recommendations && (
            <div className="camp-planner-results">
              {recommendations.recommendations?.length ? (
                <div className="camp-recommendation-grid">
                  {recommendations.recommendations.map((recommendation, index) => (
                    <CampRecommendationCard
                      key={`${recommendation.locality}-${recommendation.campType}-${index}`}
                      recommendation={recommendation}
                      onUseInCreateCamp={useRecommendation}
                    />
                  ))}
                </div>
              ) : <p className="empty-note">No camp recommendations are available for this selection.</p>}
              <div className="camp-planner-notes">
                <div><h3>Assumptions</h3>{recommendations.assumptions?.length ? <ul>{recommendations.assumptions.map((item) => <li key={item}>{item}</li>)}</ul> : <p>None listed.</p>}</div>
                <div><h3>Needs beyond camps</h3>{recommendations.nonCampNeeds?.length ? <ul>{recommendations.nonCampNeeds.map((item) => <li key={item}>{item}</li>)}</ul> : <p>None listed.</p>}</div>
              </div>
            </div>
          )}
        </section>
      ) : (
        <p className="camp-planner-locked">NGO or Admin login unlocks camp planning and outcome reporting.</p>
      )}

      <div className="camp-filters">
        <label className="camp-locality-filter">Locality
          <select value={locality} onChange={(event) => { setError(''); setLoading(true); setLocality(event.target.value) }}><option value="">All localities</option>{localityOptions.map((item) => <option key={item.name} value={item.name}>{item.name}</option>)}</select>
        </label>
        <label className="dashboard-demo-toggle"><input type="checkbox" checked={upcomingOnly} onChange={(event) => { setError(''); setLoading(true); setUpcomingOnly(event.target.checked) }} /><span>Upcoming Only</span></label>
        <span className="camp-result-count">{camps.length} {camps.length === 1 ? 'event' : 'events'}</span>
        {canManage && <button className="button button-primary" type="button" onClick={() => openCampModal()}><Plus size={16} /> Publish Health Camp</button>}
      </div>
      {error && <div className="inline-alert" role="alert">{error}</div>}
      {notice && <p className="success-message" role="status">{notice}</p>}
      {loading ? <div className="loading-panel" role="status">Loading the live camp schedule…</div> : camps.length ? (
        <div className="camp-grid">{camps.map((camp) => (
          <article className="camp-card" key={camp.id}>
            <div className="camp-card-top"><span className="category-badge">{(camp.category || 'Community event').replaceAll('_', ' ')}</span>{camp.demoData && <span className="tiny-badge demo-badge">Demo data</span>}</div>
            <h2>{camp.title}</h2>
            <div className="camp-date"><CalendarDays size={17} /><strong>{displayDate(camp.campDate)}</strong></div>
            <div className="camp-details">
              {camp.timeSlot && <p><Clock3 size={15} /><span>{camp.timeSlot}</span></p>}
              {camp.venue && <p><MapPin size={15} /><span>{camp.venue}</span></p>}
              {camp.locality && <p><MapPin size={15} /><span>{camp.locality}</span></p>}
              {camp.organizer && <p><Users size={15} /><span>Organized by {camp.organizer}</span></p>}
            </div>
            {camp.description && <p className="camp-description">{camp.description}</p>}
            {canManage && (
              <>
                <button className="camp-outcome-toggle" type="button" aria-expanded={expandedCampId === camp.id} onClick={() => toggleCampDetails(camp.id)}>
                  {expandedCampId === camp.id ? 'Hide Outcome & Impact' : 'Outcome & Impact'}
                </button>
                {expandedCampId === camp.id && (
                  <OutcomeImpactPanel
                    camp={camp}
                    details={campDetails[camp.id] || { loading: true }}
                    onRefresh={() => loadCampDetails(camp.id)}
                    onSubmit={submitOutcome}
                  />
                )}
                <button className="camp-delete-button" type="button" onClick={() => deleteCamp(camp)} aria-label={`Delete ${camp.title}`}><Trash2 size={15} /> Delete listing</button>
              </>
            )}
          </article>
        ))}</div>
      ) : <div className="empty-panel camp-empty"><span className="eyebrow">No scheduled events</span><h2>{upcomingOnly ? 'No upcoming camps found' : 'No camps found'}</h2><p>Try a different locality or turn off the Upcoming Only filter to see other listed events.</p></div>}
      <p className="map-disclaimer">Event listings are community information. Dates, venue, eligibility, and services should be confirmed with the organizer.</p>
      {modalOpen && <CampModal localities={localityOptions} initialValues={campInitialValues} onClose={() => setModalOpen(false)} onPublished={() => { setModalOpen(false); setLoading(true); setNotice('Your health camp has been published.'); setRefresh((value) => value + 1) }} />}
    </section>
  )
}
