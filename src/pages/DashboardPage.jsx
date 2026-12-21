import { useEffect, useMemo, useState } from 'react'
import { Download, Flag, Printer, RotateCw, Search, ShieldAlert, TrendingUp } from 'lucide-react'
import { Link } from 'react-router-dom'
import { apiRequest, queryString, unwrapCollection } from '../api/client.js'
import { useDemo } from '../context/DemoContext.js'
import { useAuth } from '../context/useAuth.js'
import { useAllTrends, useLocalities } from '../hooks/useData.js'
import { calculateOperationalAlerts, filterInbox } from '../features/operationsModel.js'
import { percent } from '../lib/format.js'
import { issueStatusLabel } from '../lib/labels.js'
import { DemoChip } from '../ui/DemoChip.jsx'
import { ErrorState } from '../ui/ErrorState.jsx'
import { Skeleton } from '../ui/Skeleton.jsx'
import { WakingUpMessage } from '../ui/WakingUpMessage.jsx'
import { useToast } from '../ui/useToast.js'
import { strings } from '../strings.js'
import './operations.css'

const EMPTY_RECORDS = []
const EMPTY_TRENDS = []

function formatDate(value) {
  if (!value) return strings.operations.notRecorded
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString()
}

function printBrief() {
  const clean = () => document.body.classList.remove('print-operations-brief')
  document.body.classList.add('print-operations-brief')
  window.addEventListener('afterprint', clean, { once: true })
  window.print()
  window.setTimeout(clean, 1000)
}

function InboxRow({ record, onUpdate, onFlag }) {
  const [status, setStatus] = useState(String(record.status || 'OPEN').toUpperCase())
  const [resolutionNote, setResolutionNote] = useState(record.resolutionNote || '')
  const [busy, setBusy] = useState(false)
  async function saveStatus() {
    setBusy(true)
    await onUpdate(record, { status, resolutionNote })
    setBusy(false)
  }
  return <article className="operations-inbox-card">
    <div className="operations-inbox-head"><div><strong>{record.submissionRef || `#${record.id}`}</strong><span>{record.locality || strings.operations.localityUnavailable} · {formatDate(record.createdAt || record.timestamp)}</span></div><span className="operations-status">{issueStatusLabel(status)}</span></div>
    {record.feedback && <p className="operations-feedback">{record.feedback}</p>}
    <div className="operations-row-actions">
      <label>{strings.operations.status}<select value={status} onChange={(event) => setStatus(event.target.value)}><option value="OPEN">Open</option><option value="IN_PROGRESS">In progress</option><option value="RESOLVED">Resolved</option></select></label>
      <label className="operations-resolution">{strings.operations.resolutionNote}<textarea rows="2" maxLength="1000" value={resolutionNote} onChange={(event) => setResolutionNote(event.target.value)}/></label>
      <button type="button" className="button button-outline" disabled={String(record.reviewStatus).toUpperCase() === 'FLAGGED'} onClick={() => onFlag(record)}><Flag size={15}/>{String(record.reviewStatus).toUpperCase() === 'FLAGGED' ? strings.operations.alreadyFlagged : strings.operations.flag}</button>
      <button type="button" className="button button-primary" disabled={busy || (status === 'RESOLVED' && !resolutionNote.trim())} onClick={saveStatus}>{busy ? strings.operations.saving : strings.operations.saveStatus}</button>
    </div>
  </article>
}

export default function DashboardPage() {
  const { user, openLoginModal } = useAuth()
  const { includeDemo } = useDemo()
  const showToast = useToast()
  const canManage = user && ['NGO', 'ADMIN'].includes(user.role)
  const [activeTab, setActiveTab] = useState('inbox')
  const [records, setRecords] = useState([])
  const [inboxPending, setInboxPending] = useState(true)
  const [inboxError, setInboxError] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [flaggedOnly, setFlaggedOnly] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState('')
  const [briefLocalityName, setBriefLocalityName] = useState('')
  const [briefOpen, setBriefOpen] = useState(false)
  const [preparedOn] = useState(() => new Date().toLocaleDateString())
  const localitiesQuery = useLocalities(includeDemo)
  const trendsQuery = useAllTrends(12, includeDemo)
  const localities = localitiesQuery.data || EMPTY_RECORDS
  const trends = trendsQuery.data?.localities || EMPTY_TRENDS
  const alerts = useMemo(() => calculateOperationalAlerts(localities, trends), [localities, trends])
  const filteredRecords = useMemo(() => filterInbox(records, { search, status, flaggedOnly }), [flaggedOnly, records, search, status])
  const briefLocality = localities.find((item) => item.name === briefLocalityName)

  useEffect(() => {
    if (!canManage) return undefined
    const controller = new AbortController()
    apiRequest('/api/surveys', { signal: controller.signal }).then((payload) => setRecords(unwrapCollection(payload)))
      .catch((error) => { if (error.name !== 'AbortError') setInboxError(error.message || strings.operations.inboxError) })
      .finally(() => { if (!controller.signal.aborted) setInboxPending(false) })
    return () => controller.abort()
  }, [canManage, refreshKey])

  async function runAction(task, successMessage) {
    try {
      await task()
      showToast(successMessage)
      setInboxError('')
      setInboxPending(true)
      setRefreshKey((value) => value + 1)
      return true
    } catch (error) {
      showToast(error.message || strings.operations.actionError)
      return false
    }
  }

  function reloadInbox() {
    setInboxError('')
    setInboxPending(true)
    setRefreshKey((value) => value + 1)
  }

  function updateRecord(record, payload) {
    return runAction(() => apiRequest(`/api/surveys/${encodeURIComponent(record.id)}/status`, { method: 'PATCH', body: JSON.stringify(payload) }), strings.operations.statusUpdated)
  }

  function toggleFlag(record) {
    return runAction(() => apiRequest(`/api/surveys/${encodeURIComponent(record.id)}/flag`, { method: 'POST' }), strings.operations.flagged)
  }

  async function exportCsv(event) {
    event.preventDefault()
    if (fromDate && toDate && fromDate > toDate) { setExportError(strings.operations.dateRangeError); return }
    setExporting(true)
    setExportError('')
    try {
      const csv = await apiRequest(`/api/analytics/export/csv${queryString({ includeDemo, fromDate, toDate })}`)
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'chgs-locality-report.csv'
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      showToast(strings.operations.exportReady)
    } catch (error) { setExportError(error.message || strings.operations.exportError) }
    finally { setExporting(false) }
  }

  if (!canManage) return <section className="page-shell page-section operations-page"><div className="restricted-card"><ShieldAlert size={26}/><h1>{strings.operations.loginTitle}</h1><p>{strings.operations.loginDescription}</p><button type="button" className="button button-primary" onClick={openLoginModal}>{strings.camps.login}</button></div></section>

  return <section className="page-shell page-section operations-page">
    <header className="page-heading"><span className="eyebrow">{strings.operations.eyebrow}</span><h1>{strings.operations.title}</h1><p>{strings.operations.description}</p>{includeDemo && <DemoChip/>}</header>
    <div className="operations-tabs" role="tablist" aria-label={strings.operations.title}>{[['inbox', strings.operations.inbox], ['alerts', strings.operations.alerts], ['exports', strings.operations.exports]].map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={activeTab === id} onClick={() => setActiveTab(id)}>{label}</button>)}</div>

    {activeTab === 'inbox' && <section role="tabpanel" aria-label={strings.operations.inbox}>
      <div className="operations-filters"><label className="operations-search"><Search size={16}/><input aria-label={strings.operations.searchInbox} placeholder={strings.operations.searchInbox} value={search} onChange={(event) => setSearch(event.target.value)}/></label><div className="operations-status-filters" role="group" aria-label={strings.operations.filterStatus}>{[['', strings.operations.allStatuses], ['OPEN', strings.operations.openStatus], ['IN_PROGRESS', strings.operations.inProgressStatus], ['RESOLVED', strings.operations.resolvedStatus]].map(([value, label]) => <button key={value || 'all'} type="button" aria-pressed={status === value} onClick={() => setStatus(value)}>{label}</button>)}</div><label className="operations-check"><input type="checkbox" checked={flaggedOnly} onChange={(event) => setFlaggedOnly(event.target.checked)}/>{strings.operations.flaggedOnly}</label><button type="button" className="button button-outline" onClick={reloadInbox}><RotateCw size={15}/>{strings.operations.refresh}</button></div>
      <WakingUpMessage isPending={inboxPending}/>
      {inboxPending ? <div className="operations-inbox-list">{[1, 2, 3].map((item) => <div className="operations-inbox-card" key={item}><Skeleton width="45%"/><Skeleton width="90%"/></div>)}</div> : inboxError ? <ErrorState title={strings.operations.inboxError} message={inboxError} onRetry={reloadInbox}/> : filteredRecords.length ? <div className="operations-inbox-list">{filteredRecords.map((record) => <InboxRow key={record.id || record.submissionRef} record={record} onUpdate={updateRecord} onFlag={toggleFlag}/>)}</div> : <div className="ui-empty"><h2>{strings.operations.inboxEmpty}</h2><p>{strings.operations.inboxEmptyDescription}</p></div>}
    </section>}

    {activeTab === 'alerts' && <section role="tabpanel" aria-label={strings.operations.alerts} className="operations-alert-list">
      {localitiesQuery.isPending || trendsQuery.isPending ? <div className="operations-inbox-card"><Skeleton width="60%"/><Skeleton width="90%"/></div> : localitiesQuery.isError || trendsQuery.isError ? <ErrorState title={strings.operations.alertError} message={strings.operations.alertErrorDescription} onRetry={() => { localitiesQuery.refetch(); trendsQuery.refetch() }}/> : alerts.length ? alerts.map((alert, index) => <article key={`${alert.type}-${alert.locality}-${index}`} className="operations-alert-card"><span className="operations-alert-icon"><TrendingUp size={18}/></span><div><strong>{alert.type === 'RISING_NEED' ? strings.operations.risingNeed : strings.operations.sparseData}</strong><p>{alert.type === 'RISING_NEED' ? strings.operations.risingNeedDetail.replace('{points}', (alert.change4w * 100).toFixed(1)) : strings.operations.sparseDataDetail.replace('{count}', String(alert.responseCount))}</p></div><Link to={`/map?locality=${encodeURIComponent(alert.locality)}&demo=${includeDemo ? '1' : '0'}`}>{alert.locality}</Link></article>) : <div className="ui-empty"><h2>{strings.operations.noAlerts}</h2><p>{strings.operations.noAlertsDescription}</p></div>}
    </section>}

    {activeTab === 'exports' && <section role="tabpanel" aria-label={strings.operations.exports} className="operations-export-grid">
      <form className="operations-export-card" onSubmit={exportCsv}><span className="eyebrow">{strings.operations.csvEyebrow}</span><h2>{strings.operations.csvTitle}</h2><p>{strings.operations.csvDescription}</p><label>{strings.operations.fromDate}<input type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)}/></label><label>{strings.operations.toDate}<input type="date" min={fromDate || undefined} value={toDate} onChange={(event) => setToDate(event.target.value)}/></label><button type="submit" className="button button-primary" disabled={exporting}>{exporting ? strings.operations.preparing : strings.operations.downloadCsv}<Download size={16}/></button>{exportError && <p role="alert" className="form-error">{exportError}</p>}</form>
      <div className="operations-export-card"><span className="eyebrow">{strings.operations.briefEyebrow}</span><h2>{strings.operations.briefTitle}</h2>{localitiesQuery.isPending ? <Skeleton width="80%"/> : localitiesQuery.isError ? <ErrorState title={strings.operations.alertError} message={strings.operations.alertErrorDescription} onRetry={() => localitiesQuery.refetch()}/> : <><label>{strings.operations.selectLocality}<select value={briefLocalityName} onChange={(event) => setBriefLocalityName(event.target.value)}><option value="">{strings.operations.chooseLocality}</option>{localities.map((item) => <option key={item.name} value={item.name}>{item.name}</option>)}</select></label><button type="button" className="button button-outline" disabled={!briefLocality} onClick={() => { setBriefOpen(true); window.setTimeout(printBrief, 0) }}><Printer size={16}/>{strings.operations.printBrief}</button></>}</div>
      {briefOpen && briefLocality && <article className="operations-print-brief"><div>{includeDemo && <DemoChip/>}<span>{strings.operations.prepared} {preparedOn}</span></div><h1>{briefLocality.name}</h1><p>{strings.operations.needRate}: {briefLocality.need?.status === 'OK' ? percent(briefLocality.need.smoothedRate) : strings.operations.notEnoughResponses}</p><p>{strings.operations.responses}: {briefLocality.need?.count ?? strings.operations.notRecorded}</p><p>{strings.operations.confidence}: {briefLocality.need?.confidence ?? strings.operations.notRecorded}</p><p>{strings.operations.briefCaution}</p></article>}
    </section>}
  </section>
}
