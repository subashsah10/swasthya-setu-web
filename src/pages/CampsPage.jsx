import { useState } from 'react'
import { CalendarDays, ChevronDown, ChevronUp, MapPin, Plus, Printer, Trash2, Users, X } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { apiRequest } from '../api/client.js'
import { getCampImpact, getCampOutcome, getRecommendations, submitCampOutcome } from '../api/v2.js'
import { useDemo } from '../context/DemoContext.js'
import { useAuth } from '../context/useAuth.js'
import { useCamps, useLocalities } from '../hooks/useData.js'
import { changePoints, percent } from '../lib/format.js'
import { campStatusLabel, campTypeLabel, impactStatusLabel } from '../lib/labels.js'
import { strings } from '../strings.js'
import { DemoChip } from '../ui/DemoChip.jsx'
import { ErrorState } from '../ui/ErrorState.jsx'
import { Skeleton } from '../ui/Skeleton.jsx'
import { WakingUpMessage } from '../ui/WakingUpMessage.jsx'
import { useToast } from '../ui/useToast.js'
import { CampRecommendationCard } from '../features/CampRecommendationCard.jsx'
import { CampPlannerMap } from '../features/CampPlannerMap.jsx'
import { campTypePayload, validateOutcome } from '../features/campValidation.js'
import './camps-workspace.css'

const emptyCamp = { title: '', category: 'HEALTH_CAMP', campType: '', campDate: '', timeSlot: '', venue: '', locality: '', organizer: '', description: '' }
const outcomeFormInitial = { attendees: '', referrals: '', servicesDelivered: '', notes: '' }
const TODAY = new Date().toISOString().slice(0, 10)
const PREPARED_DATE = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date())

function readableDate(value, options = { weekday: 'short', year: 'numeric', month: 'long', day: 'numeric' }) {
  if (!value) return strings.camps.dateNotListed
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`)
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat(undefined, options).format(date)
}

function percentagePointChange(beforeRate, afterRate) {
  const change = changePoints(beforeRate, afterRate)
  if (change === null) return strings.camps.unavailable
  return `${change > 0 ? '+' : ''}${change.toFixed(1)} ${strings.camps.percentagePoints}`
}

function CampModal({ localities, initialValues, onClose, onPublished, onLogin }) {
  const [form, setForm] = useState(() => ({ ...emptyCamp, ...initialValues }))
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  function update(event) { setForm((current) => ({ ...current, [event.target.name]: event.target.value })) }

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await apiRequest('/api/camps', { method: 'POST', body: JSON.stringify(campTypePayload(form)) })
      onPublished()
    } catch (requestError) {
      setError(requestError.message || strings.camps.publishError)
      if (requestError.status === 401) onLogin()
    } finally { setSaving(false) }
  }

  return <div className="camp-modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section className="camp-publish-modal" role="dialog" aria-modal="true" aria-labelledby="camp-modal-title">
      <button className="camp-modal-close" type="button" aria-label={strings.camps.closePublish} onClick={onClose}><X size={19}/></button>
      <span className="eyebrow">{strings.camps.titleModalEyebrow}</span><h2 id="camp-modal-title">{strings.camps.publishTitle}</h2><p>{strings.camps.publicDescription}</p>
      <form className="camp-publish-form" onSubmit={submit}>
        <label>{strings.camps.titleField}<input name="title" value={form.title} onChange={update} required/></label>
        <label>{strings.camps.categoryField}<input name="category" value={form.category} onChange={update} required/></label>
        <label>{strings.camps.campTypeOptional}<select name="campType" value={form.campType} onChange={update}><option value="">{strings.camps.selectCampType}</option><option value="GENERAL_MOBILE">{campTypeLabel('GENERAL_MOBILE')}</option><option value="FREE_SCREENING">{campTypeLabel('FREE_SCREENING')}</option><option value="AWARENESS_OUTREACH">{campTypeLabel('AWARENESS_OUTREACH')}</option></select></label>
        <label>{strings.camps.localityField}<input name="locality" value={form.locality} onChange={update} list="camp-localities" required/>{localities.length > 0 && <datalist id="camp-localities">{localities.map((item) => <option key={item.name} value={item.name}/>)}</datalist>}</label>
        <label>{strings.camps.dateField}<input type="date" name="campDate" value={form.campDate} onChange={update}/></label>
        <label>{strings.camps.timeField}<input name="timeSlot" value={form.timeSlot} onChange={update}/></label>
        <label>{strings.camps.venueField}<input name="venue" value={form.venue} onChange={update}/></label>
        <label>{strings.camps.organizerField}<input name="organizer" value={form.organizer} onChange={update}/></label>
        <label className="camp-publish-wide">{strings.camps.detailsField}<textarea name="description" rows="3" value={form.description} onChange={update}/></label>
        {error && <p className="camp-form-error" role="alert">{error}</p>}
        <button className="camp-primary-button camp-publish-wide" type="submit" disabled={saving}>{saving ? strings.camps.publishing : strings.camps.publish}</button>
      </form>
    </section>
  </div>
}

function OutcomeImpactPanel({ camp, details, onRefresh, onSubmit, authPrompt, onLogin }) {
  const [form, setForm] = useState(outcomeFormInitial)
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')
  const [saving, setSaving] = useState(false)
  function update(event) { setForm((current) => ({ ...current, [event.target.name]: event.target.value })) }

  async function submit(event) {
    event.preventDefault()
    const validation = validateOutcome(form)
    if (validation.error) { setFormError(validation.error); return }
    setSaving(true)
    setFormError('')
    setNotice('')
    try {
      const result = await onSubmit(camp.id, validation.payload)
      if (result?.conflict) { setFormError(strings.camps.outcomeConflict); return }
      setNotice(strings.camps.outcomeSuccess)
      setForm(outcomeFormInitial)
    } catch (error) {
      setFormError(error.status === 401 ? strings.camps.loginRequiredAfter401 : error.message || strings.camps.outcomeError)
    } finally { setSaving(false) }
  }

  return <section className="camp-outcome-panel" aria-label={`${strings.camps.outcomes} ${camp.title}`}>
    {authPrompt && <div className="camp-auth-prompt" role="alert"><span>{strings.camps.loginRequiredAfter401}</span><button type="button" onClick={onLogin}>{strings.camps.login}</button></div>}
    {details.loading ? <div className="camp-details-loading" role="status"><Skeleton width="100%" height="40px"/><WakingUpMessage isPending={details.loading}/></div> : <>
      {details.conflict && <p className="camp-form-error" role="alert">{strings.camps.outcomeConflict}</p>}
      {notice && <p className="camp-form-success" role="status">{notice}</p>}
      {details.outcomeError && <p className="camp-form-error" role="alert">{details.outcomeError}<button type="button" onClick={onRefresh}>{strings.camps.retry}</button></p>}
      {details.outcome ? <div className="camp-reported-outcome"><h3>{strings.camps.outcomeTitle}</h3><p>{details.outcome.attendees} {strings.camps.reportAttendance} · {details.outcome.referrals ?? 0} {strings.camps.noReferrals}</p>{details.outcome.servicesDelivered && <p>{details.outcome.servicesDelivered}</p>}{details.outcome.notes && <p>{details.outcome.notes}</p>}</div> : !details.outcomeError && <p className="camp-no-outcome">{strings.camps.noOutcome}</p>}
      <div className="camp-impact-summary"><h3>{strings.camps.impactAssessment}</h3>
        {details.impactError ? <p className="camp-no-outcome">{details.impactError}<button type="button" onClick={onRefresh}>{strings.camps.retry}</button></p> : details.impact ? <>
          <p><strong>{impactStatusLabel(details.impact.impactStatus)}</strong></p>
          <div className="camp-outcome-facts"><span>{strings.camps.before} ({readableDate(details.impact.beforeSnapshotDate, { dateStyle: 'medium' })}): {percent(details.impact.beforeRate)}</span><span>{strings.camps.after} ({readableDate(details.impact.afterSnapshotDate, { dateStyle: 'medium' })}): {percent(details.impact.afterRate)}</span><span>{strings.camps.change}: {percentagePointChange(details.impact.beforeRate, details.impact.afterRate)}</span></div>
          <p className="camp-caution">{details.impact.caution || strings.camps.defaultCaution}</p>
        </> : <><p className="camp-no-outcome">{strings.camps.impactUnavailable}</p><p className="camp-caution">{strings.camps.defaultCaution}</p></>}
      </div>
      {!details.outcome && !details.conflict && <form className="camp-outcome-form" onSubmit={submit}>
        <h3>{strings.camps.outcomeTitle}</h3>
        <label>{strings.camps.attendees}<input name="attendees" type="number" min="0" step="1" value={form.attendees} onChange={update} required/></label>
        <label>{strings.camps.referrals}<input name="referrals" type="number" min="0" step="1" value={form.referrals} onChange={update}/></label>
        <label>{strings.camps.services}<textarea name="servicesDelivered" maxLength="500" rows="2" value={form.servicesDelivered} onChange={update}/><small>{strings.camps.servicesCounter.replace('{count}', String(form.servicesDelivered.length))}</small></label>
        <label>{strings.camps.notes}<textarea name="notes" maxLength="1000" rows="2" value={form.notes} onChange={update}/><small>{strings.camps.notesCounter.replace('{count}', String(form.notes.length))}</small></label>
        {formError && <p className="camp-form-error" role="alert">{formError}</p>}
        {authPrompt && <button className="camp-login-link" type="button" onClick={onLogin}>{strings.camps.login}</button>}
        <button className="camp-primary-button" type="submit" disabled={saving}>{saving ? strings.camps.submitting : strings.camps.submitOutcome}</button>
        <button className="camp-secondary-button" type="button" onClick={onRefresh}>{strings.camps.refreshOutcome}</button>
      </form>}
    </>}</section>
}

function PlanPanel({ localities, localityError, localityPending, onRetryLocalities, includeDemo, canManage, openLoginModal, requestedLocality, onSchedule, onUnauthorized }) {
  const [campCount, setCampCount] = useState(3)
  const [recommendations, setRecommendations] = useState(null)
  const [plannerError, setPlannerError] = useState('')
  const [plannerLoading, setPlannerLoading] = useState(false)
  const [skipped, setSkipped] = useState([])
  async function generatePlan() {
    setPlannerLoading(true)
    setPlannerError('')
    setSkipped([])
    try { setRecommendations(await getRecommendations(campCount, { includeDemo })) }
    catch (error) { setPlannerError(error.message || strings.camps.planError); setRecommendations(null); if (error.status === 401) onUnauthorized() }
    finally { setPlannerLoading(false) }
  }

  if (!canManage) return <section className="camp-plan-locked"><h2>{strings.camps.plan}</h2><p>{strings.camps.planLogin}</p><button className="camp-primary-button" type="button" onClick={openLoginModal}>{strings.camps.login}</button></section>

  const allRecommendations = Array.isArray(recommendations?.recommendations) ? recommendations.recommendations : []
  const visible = allRecommendations.filter((item, index) => !skipped.includes(`${item.locality || ''}-${item.campType || ''}-${index}`))
  function skipRecommendation(recommendation, index) {
    setSkipped((current) => [...current, `${recommendation.locality || ''}-${recommendation.campType || ''}-${index}`])
  }

  return <section className="camp-planner-workspace" aria-label={strings.camps.plan}>
    <div className="camp-planner-controls">
      <div><span className="eyebrow">{strings.camps.plan}</span><h2>{strings.camps.recommendationMap}</h2><p>{strings.camps.demoPlanningNote}</p>{requestedLocality && <p className="camp-plan-origin">{strings.camps.planFor} <strong>{requestedLocality}</strong></p>}</div>
      <div className="camp-count-control"><span>{strings.camps.availableCamps}</span><div><button type="button" aria-label={strings.camps.decreaseCount} disabled={campCount <= 1} onClick={() => setCampCount((value) => Math.max(1, value - 1))}>−</button><output aria-live="polite">{campCount}</output><button type="button" aria-label={strings.camps.increaseCount} disabled={campCount >= 10} onClick={() => setCampCount((value) => Math.min(10, value + 1))}>+</button></div></div>
      <button className="camp-primary-button camp-generate-button" type="button" onClick={generatePlan} disabled={plannerLoading}>{plannerLoading ? strings.camps.planning : strings.camps.generatePlan}<Plus size={16}/></button>
      {includeDemo && <DemoChip/>}<Link className="camp-impact-link" to="/impact">{strings.camps.impactSummary}</Link><button className="camp-print-button" type="button" disabled={!recommendations} onClick={() => { document.body.classList.add('print-camp-plan'); window.addEventListener('afterprint', () => document.body.classList.remove('print-camp-plan'), { once: true }); window.print(); window.setTimeout(() => document.body.classList.remove('print-camp-plan'), 1500) }}><Printer size={15}/>{strings.camps.printPlan}</button>
    </div>
    {localityError && <ErrorState title={strings.camps.localitiesError} message={localityError.message || strings.camps.localitiesError} onRetry={onRetryLocalities}/>}
    {localityPending && !localities.length && <div className="camp-plan-loading" role="status"><Skeleton width="100%" height="280px"/><WakingUpMessage isPending={localityPending}/></div>}
    {plannerError && <div className="camp-inline-error" role="alert">{plannerError} <button type="button" onClick={generatePlan}>{strings.camps.retry}</button></div>}
    {plannerLoading && <div className="camp-planner-loading" role="status"><Skeleton width="100%" height="44px"/><WakingUpMessage isPending={plannerLoading}/></div>}
    {recommendations && <div className="camp-plan-results camp-plan-print">
      <div className="camp-plan-print-meta">{includeDemo && <DemoChip/>}<span>{strings.camps.prepared} {PREPARED_DATE}</span><small>{strings.camps.planCaution}</small></div>
      <CampPlannerMap recommendations={visible.map((item) => ({ ...item, planRank: allRecommendations.indexOf(item) + 1 }))} localities={localities}/>
      <div className="camp-plan-cards">{visible.length ? visible.map((recommendation, index) => <CampRecommendationCard key={`${recommendation.locality || 'locality'}-${recommendation.campType || 'type'}-${index}`} recommendation={recommendation} rank={allRecommendations.indexOf(recommendation) + 1} total={allRecommendations.length} onSchedule={onSchedule} onSkip={() => skipRecommendation(recommendation, allRecommendations.indexOf(recommendation))}/>) : <p className="camp-plan-empty">{strings.camps.noRecommendations}</p>}</div>
      <div className="camp-plan-assumptions"><section><h3>{strings.camps.assumptions}</h3>{recommendations.assumptions?.length ? <ul>{recommendations.assumptions.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}</ul> : <p>{strings.camps.noItems}</p>}</section><section><h3>{strings.camps.beyondCamps}</h3>{recommendations.nonCampNeeds?.length ? <ul>{recommendations.nonCampNeeds.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}</ul> : <p>{strings.camps.noItems}</p>}</section></div>
    </div>}
  </section>
}

function SchedulePanel({ camps, localities, query, canManage, onToggleDetails, expandedCampId, campDetails, authPrompt, onLogin, onRefresh, onSubmit, localityFilter, setLocalityFilter, upcomingOnly, setUpcomingOnly, onPublish, onDelete }) {
  const [search, setSearch] = useState('')
  const visibleCamps = camps.filter((camp) => {
    const matchesLocality = !localityFilter || camp.locality?.toLowerCase() === localityFilter.toLowerCase()
    const matchesSearch = !search || `${camp.title} ${camp.locality || ''} ${camp.campType || ''}`.toLowerCase().includes(search.toLowerCase())
    const status = String(camp.status || '').toUpperCase()
    const isUpcoming = status === 'PLANNED' || (status !== 'COMPLETED' && String(camp.campDate || '') >= TODAY)
    return matchesLocality && matchesSearch && (!upcomingOnly || isUpcoming)
  }).sort((a, b) => String(a.campDate || '').localeCompare(String(b.campDate || '')))

  return <section className="camp-schedule-workspace" aria-label={strings.camps.schedule}>
    <div className="camp-schedule-toolbar"><label>{strings.camps.localitiesLabel}<select value={localityFilter} onChange={(event) => setLocalityFilter(event.target.value)}><option value="">{strings.camps.allLocalities}</option>{localities.map((item) => <option key={item.name} value={item.name}>{item.name}</option>)}</select></label><label>{strings.camps.searchSchedule}<input type="search" value={search} onChange={(event) => setSearch(event.target.value)}/></label><label className="camp-checkbox-filter"><input type="checkbox" checked={upcomingOnly} onChange={(event) => setUpcomingOnly(event.target.checked)}/>{strings.camps.upcomingOnly}</label><span className="camp-schedule-count">{strings.camps.resultCount.replace('{count}', String(visibleCamps.length)).replace('{unit}', visibleCamps.length === 1 ? strings.camps.event : strings.camps.events)}</span>{canManage && <button className="camp-primary-button" type="button" onClick={onPublish}><Plus size={16}/>{strings.camps.publish}</button>}</div>
    {query.isPending && !query.data ? <div className="camp-schedule-loading" role="status"><Skeleton width="100%" height="130px"/><WakingUpMessage isPending={query.isPending}/></div> : query.isError && !query.data ? <ErrorState title={strings.camps.loadScheduleError} message={query.error?.message || strings.camps.loadScheduleError} onRetry={() => query.refetch()}/> : query.isError && <p className="camp-inline-error" role="alert">{query.error?.message || strings.camps.loadScheduleError}<button type="button" onClick={() => query.refetch()}>{strings.camps.retry}</button></p>}
    {!(query.isPending && !query.data) && visibleCamps.length ? <div className="camp-schedule-list">{visibleCamps.map((camp) => {
      const expanded = expandedCampId === camp.id
      return <article className="camp-schedule-card" key={camp.id || camp.title}>
        <div className="camp-schedule-card-main"><div className="camp-schedule-card-title"><span className="eyebrow">{campTypeLabel(camp.campType || camp.category)}</span><h2>{camp.title || strings.camps.campSchedule}</h2></div><div className="camp-schedule-badges">{camp.demoData && <DemoChip/>}<span>{campStatusLabel(camp.status)}</span></div></div>
        <div className="camp-schedule-meta"><span><CalendarDays size={15}/>{readableDate(camp.campDate, { dateStyle: 'medium' })}</span>{camp.locality && <span><MapPin size={15}/>{camp.locality}</span>}{camp.organizer && <span><Users size={15}/>{camp.organizer}</span>}</div>
        {camp.description && <p>{camp.description}</p>}
        {canManage && <><button className="camp-outcome-toggle" type="button" aria-expanded={expanded} onClick={() => onToggleDetails(camp)}>{expanded ? strings.camps.hideOutcomes : strings.camps.outcomes}{expanded ? <ChevronUp size={16}/> : <ChevronDown size={16}/>}</button>{expanded && <OutcomeImpactPanel camp={camp} details={campDetails[camp.id] || { loading: true }} onRefresh={() => onRefresh(camp.id)} onSubmit={onSubmit} authPrompt={authPrompt} onLogin={onLogin}/>}<button className="camp-delete-button" type="button" onClick={() => onDelete(camp)} aria-label={`${strings.camps.delete} ${camp.title}`}><Trash2 size={15}/>{strings.camps.delete}</button></>}
      </article>
    })}</div> : !(query.isPending && !query.data) && <div className="camp-schedule-empty"><span className="eyebrow">{strings.camps.scheduleEmptyHeading}</span><h2>{upcomingOnly ? strings.camps.noUpcoming : strings.camps.noCampsTitle}</h2><p>{strings.camps.noCampsDescription}</p></div>}
    <p className="camp-schedule-disclaimer">{strings.camps.eventDisclaimer}</p>
  </section>
}

export default function CampsPage() {
  const { user, openLoginModal } = useAuth()
  const { includeDemo } = useDemo()
  const [params, setParams] = useSearchParams()
  const queryClient = useQueryClient()
  const showToast = useToast()
  const canManage = user?.role === 'NGO' || user?.role === 'ADMIN'
  const requestedTab = params.get('tab')
  const activeTab = requestedTab === 'plan' || requestedTab === 'schedule' ? requestedTab : canManage ? 'plan' : 'schedule'
  const localitiesQuery = useLocalities(includeDemo)
  const campsQuery = useCamps(includeDemo)
  const localities = localitiesQuery.data || []
  const camps = campsQuery.data || []
  const [localityFilter, setLocalityFilter] = useState('')
  const [upcomingOnly, setUpcomingOnly] = useState(true)
  const [expandedCampId, setExpandedCampId] = useState(null)
  const [campDetails, setCampDetails] = useState({})
  const [authPrompt, setAuthPrompt] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [campInitialValues, setCampInitialValues] = useState(emptyCamp)
  const [publishNotice, setPublishNotice] = useState('')
  const requestedLocality = params.get('locality') || ''

  function changeTab(tab) {
    const next = new URLSearchParams(params)
    next.set('tab', tab)
    setParams(next, { replace: false })
  }

  function handleTabKey(event) {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    const nextTab = event.key === 'Home' ? 'plan' : event.key === 'End' ? 'schedule' : activeTab === 'plan' ? 'schedule' : 'plan'
    changeTab(nextTab)
    event.currentTarget.querySelector(`[data-camps-tab="${nextTab}"]`)?.focus()
  }

  async function loadCampDetails(campId) {
    setCampDetails((current) => ({ ...current, [campId]: { ...current[campId], loading: true, outcomeError: '', impactError: '', conflict: false } }))
    const [outcome, impact] = await Promise.allSettled([getCampOutcome(campId), getCampImpact(campId)])
    const authFailure = [outcome, impact].some((result) => result.status === 'rejected' && result.reason?.status === 401)
    if (authFailure) setAuthPrompt(true)
    const details = {
      loaded: true,
      loading: false,
      outcome: outcome.status === 'fulfilled' ? outcome.value : null,
      impact: impact.status === 'fulfilled' ? impact.value : null,
      outcomeError: outcome.status === 'rejected' && outcome.reason?.status !== 401 ? outcome.reason?.message || strings.camps.outcomeLoadError : '',
      impactError: impact.status === 'rejected' && impact.reason?.status !== 401
        ? impact.reason?.status === 404 ? strings.camps.impactUnavailable : impact.reason?.message || strings.camps.impactError
        : '',
      conflict: false,
    }
    setCampDetails((current) => ({ ...current, [campId]: details }))
    return details
  }

  function toggleDetails(camp) {
    if (expandedCampId === camp.id) { setExpandedCampId(null); return }
    setExpandedCampId(camp.id)
    setAuthPrompt(false)
    if (!campDetails[camp.id]?.loaded && !campDetails[camp.id]?.loading) loadCampDetails(camp.id)
  }

  async function submitOutcome(campId, payload) {
    try {
      await submitCampOutcome(campId, payload)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['camps'] }),
        queryClient.invalidateQueries({ queryKey: ['impact-feed'] }),
        loadCampDetails(campId),
      ])
      showToast(strings.camps.outcomeSuccess)
      return { conflict: false }
    } catch (error) {
      if (error.status === 401) setAuthPrompt(true)
      if (error.status === 409) {
        const details = await loadCampDetails(campId)
        setCampDetails((current) => ({ ...current, [campId]: { ...details, conflict: true } }))
        showToast(strings.camps.outcomeConflict)
        return { conflict: true }
      }
      throw error
    }
  }

  function openCampModal(initialValues = emptyCamp) {
    setCampInitialValues({ ...emptyCamp, ...initialValues })
    setModalOpen(true)
  }

  function scheduleRecommendation(recommendation) {
    openCampModal({ locality: recommendation.locality || '', campType: recommendation.campType || '' })
  }

  function onPublished() {
    setModalOpen(false)
    setPublishNotice(strings.camps.published)
    showToast(strings.camps.published)
    queryClient.invalidateQueries({ queryKey: ['camps'] })
  }

  async function deleteCamp(camp) {
    if (!window.confirm(strings.camps.deleteConfirm)) return
    try {
      await apiRequest(`/api/camps/${encodeURIComponent(camp.id)}`, { method: 'DELETE' })
      await queryClient.invalidateQueries({ queryKey: ['camps'] })
      showToast(strings.camps.deleteSuccess)
    } catch (error) { showToast(error.message || strings.camps.deleteError) }
  }

  return <section className="page-shell page-section camps-workspace">
    <header className="camps-workspace-header"><div><span className="eyebrow">{strings.camps.overview}</span><h1>{strings.camps.title}</h1><p>{strings.camps.description}</p></div><div className="camps-header-actions">{includeDemo && <DemoChip/>}<Link to="/impact">{strings.camps.impactSummary}</Link></div></header>
    {publishNotice && <p className="camp-form-success" role="status">{publishNotice}</p>}
    <div className="camps-tabs" role="tablist" aria-label={strings.camps.title} onKeyDown={handleTabKey}>
      <button id="camps-tab-plan" type="button" role="tab" data-camps-tab="plan" tabIndex={activeTab === 'plan' ? 0 : -1} aria-controls="camps-panel" aria-selected={activeTab === 'plan'} onClick={() => changeTab('plan')}>{strings.camps.plan}</button>
      <button id="camps-tab-schedule" type="button" role="tab" data-camps-tab="schedule" tabIndex={activeTab === 'schedule' ? 0 : -1} aria-controls="camps-panel" aria-selected={activeTab === 'schedule'} onClick={() => changeTab('schedule')}>{strings.camps.schedule}</button>
    </div>
    <div id="camps-panel" role="tabpanel" className="camps-tab-panel" aria-labelledby={`camps-tab-${activeTab}`}>
      {authPrompt && !canManage && <div className="camp-auth-prompt" role="alert"><span>{strings.camps.loginRequiredAfter401}</span><button type="button" onClick={openLoginModal}>{strings.camps.login}</button></div>}
      {activeTab === 'plan' ? <PlanPanel key={includeDemo ? 'demo' : 'real'} localities={localities} localityError={localitiesQuery.error && !localities.length ? localitiesQuery.error : null} localityPending={localitiesQuery.isPending} onRetryLocalities={() => localitiesQuery.refetch()} includeDemo={includeDemo} canManage={canManage} openLoginModal={openLoginModal} requestedLocality={requestedLocality} onSchedule={scheduleRecommendation} onUnauthorized={() => setAuthPrompt(true)}/> : <SchedulePanel camps={camps} localities={localities} query={campsQuery} canManage={canManage} onToggleDetails={toggleDetails} expandedCampId={expandedCampId} campDetails={campDetails} authPrompt={authPrompt} onLogin={openLoginModal} onRefresh={loadCampDetails} onSubmit={submitOutcome} localityFilter={localityFilter} setLocalityFilter={setLocalityFilter} upcomingOnly={upcomingOnly} setUpcomingOnly={setUpcomingOnly} onPublish={() => openCampModal()} onDelete={deleteCamp}/>}
    </div>
    {modalOpen && <CampModal localities={localities} initialValues={campInitialValues} onClose={() => setModalOpen(false)} onPublished={onPublished} onLogin={openLoginModal}/>}
  </section>
}
