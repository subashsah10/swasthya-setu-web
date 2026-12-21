import { useEffect, useRef, useState } from 'react'
import { Activity, ClipboardList, FileClock, MapPinned, Plus, Settings2, ShieldAlert, Users, X } from 'lucide-react'
import { apiRequest, unwrapCollection } from '../api/client.js'
import { useAuth } from '../context/useAuth.js'
import { useDemo } from '../context/DemoContext.js'
import { useLocalities } from '../hooks/useData.js'
import { validatePasswordChange } from '../features/operationsModel.js'
import { useToast } from '../ui/useToast.js'
import { strings } from '../strings.js'
import { DemoChip } from '../ui/DemoChip.jsx'
import { resourceCategoryLabel } from '../lib/labels.js'

const adminTabs = [
  { id: 'surveys', label: 'Surveys & Moderation', icon: ClipboardList, endpoint: '/api/admin/surveys' },
  { id: 'resources', label: 'Resources CRUD', icon: Activity, endpoint: '/api/resources' },
  { id: 'localities', label: 'Localities', icon: MapPinned, endpoint: '/api/admin/localities' },
  { id: 'users', label: 'Users & Roles', icon: Users, endpoint: '/api/admin/users' },
  { id: 'config', label: 'Legacy scoring (old)', icon: Settings2, endpoint: '/api/admin/chgs-config' },
  { id: 'audit', label: 'Audit Logs', icon: FileClock, endpoint: '/api/admin/audit-logs' },
  { id: 'tools', label: 'System tools', icon: Settings2, endpoint: null },
]

const blankResource = { name: '', category: '', locality: '', address: '', latitude: '', longitude: '', contactInfo: '', website: '', operatingHours: '', verified: false, lastVerifiedDate: '', active: true }
const blankLocality = { name: '', latitude: '', longitude: '' }
const blankUser = { email: '', password: '', organizationName: '', role: 'NGO' }
const weights = [
  ['needsWeight', 'Needs'],
  ['accessibilityWeight', 'Accessibility'],
  ['affordabilityWeight', 'Affordability'],
  ['transportationWeight', 'Transportation'],
  ['resourceAvailabilityWeight', 'Resource availability'],
  ['awarenessWeight', 'Awareness'],
]

function TableEmpty({ children = 'No records found.' }) {
  return <div className="admin-table-empty">{children}</div>
}

function AdminFeedback({ error, notice }) {
  return <>{error && <div className="inline-alert" role="alert">{error}</div>}{notice && <p className="success-message" role="status">{notice}</p>}</>
}

function SurveyRow({ survey, onAction }) {
  const [reviewStatus, setReviewStatus] = useState(survey.reviewStatus || 'APPROVED')
  const [status, setStatus] = useState((survey.status || 'OPEN').toUpperCase())
  const [busy, setBusy] = useState('')

  async function saveReview() {
    setBusy('review')
    await onAction(() => apiRequest(`/api/admin/surveys/${survey.id}/review`, {
      method: 'PATCH',
      body: JSON.stringify({ reviewStatus }),
    }), `Survey ${survey.submissionRef || survey.id} review status updated.`)
    setBusy('')
  }

  async function saveStatus() {
    setBusy('status')
    await onAction(() => apiRequest(`/api/surveys/${survey.id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }), `Survey ${survey.submissionRef || survey.id} issue status updated.`)
    setBusy('')
  }

  return (
    <tr>
      <td><strong>{survey.submissionRef || `#${survey.id}`}</strong><small>{survey.createdAt || survey.timestamp || '—'}</small></td>
      <td>{survey.locality || '—'}</td>
      <td>{survey.problem || '—'}<small>Support: {survey.supportNeeded || '—'}</small></td>
      <td><span className="admin-status-chip">{survey.severity || '—'}</span></td>
      <td><div className="admin-inline-action"><select value={reviewStatus} onChange={(event) => setReviewStatus(event.target.value)} aria-label={`Review status for survey ${survey.id}`}><option value="APPROVED">Approved</option><option value="FLAGGED">Flagged</option><option value="DUPLICATE">Duplicate</option></select><button type="button" className="admin-mini-button" disabled={busy !== '' || reviewStatus === survey.reviewStatus} onClick={saveReview}>{busy === 'review' ? 'Saving…' : 'Save'}</button></div></td>
      <td><div className="admin-inline-action"><select value={status} onChange={(event) => setStatus(event.target.value)} aria-label={`Resolution status for survey ${survey.id}`}><option value="OPEN">Open</option><option value="IN_PROGRESS">In Progress</option><option value="RESOLVED">Resolved</option></select><button type="button" className="admin-mini-button" disabled={busy !== '' || status === (survey.status || 'OPEN').toUpperCase()} onClick={saveStatus}>{busy === 'status' ? 'Saving…' : 'Save'}</button></div></td>
      <td>{survey.demoData && <span className="tiny-badge demo-badge">Demo</span>}{survey.feedback && <details className="survey-feedback"><summary>View feedback</summary><p>{survey.feedback}</p></details>}</td>
    </tr>
  )
}

function SurveysTab({ records, onAction }) {
  return records.length ? <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Reference</th><th>Locality</th><th>Concern &amp; support</th><th>Severity</th><th>Review status</th><th>Issue status</th><th>Notes</th></tr></thead><tbody>{records.map((survey) => <SurveyRow key={survey.id} survey={survey} onAction={onAction} />)}</tbody></table></div> : <TableEmpty>No survey submissions are available.</TableEmpty>
}

function ResourceModal({ resource, onClose, onAction }) {
  const [form, setForm] = useState(resource ? {
    ...blankResource,
    ...resource,
    latitude: resource.latitude ?? '',
    longitude: resource.longitude ?? '',
    lastVerifiedDate: resource.lastVerifiedDate || '',
  } : blankResource)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  function update(event) {
    const { name, value, checked, type } = event.target
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value })
  }
  async function submit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    const payload = {
      ...form,
      latitude: form.latitude === '' ? null : Number(form.latitude),
      longitude: form.longitude === '' ? null : Number(form.longitude),
      lastVerifiedDate: form.verified ? (form.lastVerifiedDate || new Date().toISOString().slice(0, 10)) : null,
    }
    const path = resource ? `/api/resources/${resource.id}` : '/api/resources'
    const method = resource ? 'PUT' : 'POST'
    const success = await onAction(() => apiRequest(path, { method, body: JSON.stringify(payload) }), resource ? 'Resource details updated.' : 'Resource added.')
    setBusy(false)
    if (success) onClose()
  }
  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal-card resource-suggest-modal" role="dialog" aria-modal="true" aria-labelledby="admin-resource-title">
        <button className="icon-button modal-close" type="button" onClick={onClose} aria-label="Close resource form"><X size={20} /></button>
        <span className="eyebrow">Admin resource management</span><h2 id="admin-resource-title">{resource ? 'Edit resource' : 'Add resource'}</h2>
        <form className="stack-form suggest-form" onSubmit={submit}>
          <label>Name<input name="name" value={form.name} onChange={update} required /></label>
          <label>Category<input name="category" value={form.category} onChange={update} required /></label>
          <label>Locality<input name="locality" value={form.locality} onChange={update} required /></label>
          <label>Address<input name="address" value={form.address || ''} onChange={update} /></label>
          <label>Latitude<input type="number" step="any" name="latitude" value={form.latitude} onChange={update} /></label>
          <label>Longitude<input type="number" step="any" name="longitude" value={form.longitude} onChange={update} /></label>
          <label>Contact information<input name="contactInfo" value={form.contactInfo || ''} onChange={update} /></label>
          <label>Operating hours<input name="operatingHours" value={form.operatingHours || ''} onChange={update} /></label>
          <label>Website<input type="url" name="website" value={form.website || ''} onChange={update} /></label>
          <label>Last verified<input type="date" name="lastVerifiedDate" value={form.lastVerifiedDate} onChange={update} /></label>
          <label className="admin-check-label"><input type="checkbox" name="verified" checked={Boolean(form.verified)} onChange={update} /> Verified</label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-primary full-width" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save resource'}</button>
        </form>
      </section>
    </div>
  )
}

function ResourcesTab({ records, onAction }) {
  const [editing, setEditing] = useState(undefined)
  async function toggleVerified(resource) {
    const next = !resource.verified
    if (resource.verified && !window.confirm(`Unverify "${resource.name}"? This will remove its verified status.`)) return
    const task = resource.verified
      ? () => apiRequest(`/api/resources/${resource.id}`, {
        method: 'PUT',
        body: JSON.stringify({ ...resource, verified: false, lastVerifiedDate: null }),
      })
      : () => apiRequest(`/api/resources/${resource.id}/verify`, { method: 'PATCH' })
    await onAction(task, next ? 'Resource verified.' : 'Resource unverified.')
  }
  async function deleteResource(resource) {
    if (!window.confirm(`Permanently delete "${resource.name}"? This cannot be undone.`)) return
    await onAction(() => apiRequest(`/api/resources/${resource.id}`, { method: 'DELETE' }), 'Resource deleted.')
  }
  return <>
    <div className="admin-panel-toolbar"><p>{records.length} resources</p><button className="button button-primary" type="button" onClick={() => setEditing(null)}><Plus size={15} /> Add resource</button></div>
    {records.length ? <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Resource</th><th>Category</th><th>Locality</th><th>Verification</th><th>Actions</th></tr></thead><tbody>{records.map((resource) => <tr key={resource.id}><td><strong>{resource.name}</strong><small>{resource.address || resource.contactInfo || '—'}</small></td><td>{resourceCategoryLabel(resource.category)}</td><td>{resource.locality || '—'}</td><td><span className={`verification-badge ${resource.verified ? 'verified' : 'unverified'}`}>{resource.verified ? 'Verified' : 'Unverified'}</span></td><td><div className="admin-row-actions"><button className="admin-mini-button" type="button" onClick={() => setEditing(resource)}>Edit</button><button className="admin-mini-button" type="button" onClick={() => toggleVerified(resource)}>{resource.verified ? 'Unverify' : 'Verify'}</button><button className="admin-mini-button danger-action" type="button" onClick={() => deleteResource(resource)}>Delete</button></div></td></tr>)}</tbody></table></div> : <TableEmpty>No resources are available.</TableEmpty>}
    {editing !== undefined && <ResourceModal resource={editing} onClose={() => setEditing(undefined)} onAction={onAction} />}
  </>
}

function LocalityModal({ locality, onClose, onAction }) {
  const [form, setForm] = useState(locality ? { ...locality, latitude: locality.latitude ?? '', longitude: locality.longitude ?? '' } : blankLocality)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  function update(event) { setForm({ ...form, [event.target.name]: event.target.value }) }
  async function submit(event) {
    event.preventDefault()
    setError('')
    const latitude = form.latitude === '' ? null : Number(form.latitude)
    const longitude = form.longitude === '' ? null : Number(form.longitude)
    if (latitude !== null && (latitude < -90 || latitude > 90)) return setError('Latitude must be between −90 and 90.')
    if (longitude !== null && (longitude < -180 || longitude > 180)) return setError('Longitude must be between −180 and 180.')
    setBusy(true)
    const payload = { id: form.id || null, name: form.name, latitude, longitude }
    const success = await onAction(() => apiRequest('/api/admin/localities', { method: 'POST', body: JSON.stringify(payload) }), locality ? 'Locality coordinates updated.' : 'Locality added.')
    setBusy(false)
    if (success) onClose()
  }
  return <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="locality-modal-title">
    <button className="icon-button modal-close" type="button" aria-label="Close locality form" onClick={onClose}><X size={20} /></button><span className="eyebrow">Map locality settings</span><h2 id="locality-modal-title">{locality ? 'Update locality coordinates' : 'Add locality'}</h2>
    <form className="stack-form" onSubmit={submit}><label>Locality name<input name="name" value={form.name} onChange={update} required /></label><label>Latitude<input type="number" step="any" name="latitude" value={form.latitude} onChange={update} /></label><label>Longitude<input type="number" step="any" name="longitude" value={form.longitude} onChange={update} /></label>{error && <p className="form-error" role="alert">{error}</p>}<button className="button button-primary full-width" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save locality'}</button></form>
  </section></div>
}

function LocalitiesTab({ records, onAction }) {
  const [editing, setEditing] = useState(undefined)
  return <>
    <div className="admin-panel-toolbar"><p>{records.length} localities. Add coordinates to make an area mappable.</p><button className="button button-primary" type="button" onClick={() => setEditing(null)}><Plus size={15} /> Add locality</button></div>
    {records.length ? <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Locality</th><th>Latitude</th><th>Longitude</th><th>Data source</th><th>Action</th></tr></thead><tbody>{records.map((item) => <tr key={item.id || item.name}><td><strong>{item.name}</strong></td><td>{item.latitude ?? 'Not set'}</td><td>{item.longitude ?? 'Not set'}</td><td>{item.demoData ? <span className="tiny-badge demo-badge">Demo</span> : <span className="tiny-badge verified-tag">Community</span>}</td><td><button className="admin-mini-button" type="button" onClick={() => setEditing(item)}>Edit coordinates</button></td></tr>)}</tbody></table></div> : <TableEmpty>No localities are available.</TableEmpty>}
    {editing !== undefined && <LocalityModal locality={editing} onClose={() => setEditing(undefined)} onAction={onAction} />}
  </>
}

function UserModal({ onClose, onAction }) {
  const [form, setForm] = useState(blankUser)
  const [busy, setBusy] = useState(false)
  function update(event) { setForm({ ...form, [event.target.name]: event.target.value }) }
  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    const success = await onAction(() => apiRequest('/api/admin/users', { method: 'POST', body: JSON.stringify(form) }), 'Account created.')
    setBusy(false)
    if (success) onClose()
  }
  return <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="user-modal-title">
    <button className="icon-button modal-close" type="button" aria-label="Close account form" onClick={onClose}><X size={20} /></button><span className="eyebrow">Account administration</span><h2 id="user-modal-title">Create user account</h2>
    <form className="stack-form" onSubmit={submit}>    <label>Email<input type="email" name="email" autoComplete="off" value={form.email} onChange={update} required /></label><label>Organization name<input name="organizationName" value={form.organizationName} onChange={update} required /></label><label>Role<select name="role" value={form.role} onChange={update}><option value="NGO">NGO</option><option value="ADMIN">ADMIN</option></select></label><label>Initial password<input type="password" name="password" value={form.password} onChange={update} required /></label><button className="button button-primary full-width" type="submit" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button></form>
  </section></div>
}

function UsersTab({ records, onAction }) {
  const [creating, setCreating] = useState(false)
  async function toggleActive(user) {
    const active = !user.active
    if (!active && !window.confirm(`Deactivate ${user.email}? They will no longer be able to sign in.`)) return
    await onAction(() => apiRequest(`/api/admin/users/${user.id}/status`, { method: 'PATCH', body: JSON.stringify({ active }) }), `Account ${active ? 'activated' : 'deactivated'}.`)
  }
  return <>
    <div className="admin-panel-toolbar"><p>{records.length} accounts</p><button className="button button-primary" type="button" onClick={() => setCreating(true)}><Plus size={15} /> Create account</button></div>
    {records.length ? <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Email</th><th>Organization</th><th>Role</th><th>Status</th><th>Action</th></tr></thead><tbody>{records.map((account) => <tr key={account.id}><td><strong>{account.email}</strong></td><td>{account.organizationName}</td><td><span className="admin-status-chip">{account.role}</span></td><td><span className={`admin-active-status ${account.active ? 'active' : ''}`}>{account.active ? 'Active' : 'Inactive'}</span></td><td><button className="admin-mini-button" type="button" onClick={() => toggleActive(account)}>{account.active ? 'Deactivate' : 'Activate'}</button></td></tr>)}</tbody></table></div> : <TableEmpty>No accounts are available.</TableEmpty>}
    {creating && <UserModal onClose={() => setCreating(false)} onAction={onAction} />}
  </>
}

function ConfigTab({ config, onAction }) {
  const [form, setForm] = useState(config || {})
  const [busy, setBusy] = useState(false)
  const [resetting, setResetting] = useState(false)
  const total = weights.reduce((sum, [key]) => sum + (Number(form[key]) || 0), 0)
  const thresholdValid = Number.isInteger(Number(form.minResponseThreshold)) && Number(form.minResponseThreshold) >= 1
  const valid = total === 100 && thresholdValid && weights.every(([key]) => Number.isInteger(Number(form[key])) && Number(form[key]) >= 0)
  function update(event) { setForm({ ...form, [event.target.name]: event.target.value === '' ? '' : Number(event.target.value) }) }
  async function save(event) {
    event.preventDefault()
    if (!valid) return
    setBusy(true)
    const payload = Object.fromEntries([...weights.map(([key]) => [key, Number(form[key])]), ['minResponseThreshold', Number(form.minResponseThreshold)]])
    await onAction(() => apiRequest('/api/admin/chgs-config', { method: 'PUT', body: JSON.stringify(payload) }), 'CHGS configuration saved.')
    setBusy(false)
  }
  async function resetDemo() {
    if (!window.confirm('Reset demo survey data? Only demo survey records will be re-seeded. Real citizen surveys remain untouched.')) return
    setResetting(true)
    const success = await onAction(() => apiRequest('/api/admin/demo/reset', { method: 'POST' }), 'Demo data reset completed.')
    setResetting(false)
    return success
  }
  return <div className="config-admin-grid">
    <form className="config-editor" onSubmit={save}>
      <p>{strings.admin.legacyScoringNote}</p>
      <div className="config-editor-heading"><div><h2>CHGS weights</h2><p>Set six whole-number weights. The backend requires a total of exactly 100%.</p></div><span className={`weight-total ${total === 100 ? 'is-valid' : 'is-invalid'}`}>{total}%</span></div>
      <div className="config-weight-grid">{weights.map(([key, label]) => <label key={key}>{label} weight<input type="number" min="0" max="100" step="1" name={key} value={form[key] ?? ''} onChange={update} required /><span>%</span></label>)}</div>
      <label className="threshold-field">Low-confidence response threshold<input type="number" min="1" step="1" name="minResponseThreshold" value={form.minResponseThreshold ?? ''} onChange={update} required /><small>Localities below this number of responses are marked low confidence.</small></label>
      {!valid && <p className="form-error" role="alert">{total !== 100 ? `Weights must total 100%. Current total: ${total}%.` : 'Minimum response threshold must be a whole number of at least 1.'}</p>}
      <button className="button button-primary" type="submit" disabled={!valid || busy}>{busy ? 'Saving…' : 'Save CHGS configuration'}</button>
    </form>
    <aside className="demo-reset-card"><span className="reset-icon"><ShieldAlert size={20} /></span><span className="eyebrow">Demo data controls</span><h2>Reset demo data</h2><p>Re-seeds demo survey examples for previews. Existing real citizen survey submissions are not changed.</p><button type="button" className="button button-outline" onClick={resetDemo} disabled={resetting}>{resetting ? 'Resetting…' : 'Reset Demo Data'}</button></aside>
  </div>
}

function AuditTab({ records }) {
  return records.length ? <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Timestamp</th><th>Actor</th><th>Role</th><th>Action</th><th>Target</th><th>Details</th></tr></thead><tbody>{records.map((log) => <tr key={log.id}><td>{log.createdAt ? new Date(log.createdAt).toLocaleString() : '—'}</td><td>{log.actorEmail || '—'}</td><td><span className="admin-status-chip">{log.actorRole || '—'}</span></td><td><strong>{log.action || '—'}</strong></td><td>{log.targetEntity || '—'}{log.targetId && <small>#{log.targetId}</small>}</td><td className="audit-details">{log.details || '—'}</td></tr>)}</tbody></table></div> : <TableEmpty>No audit events are available.</TableEmpty>
}

function AdminTools({ onAction }) {
  const { includeDemo } = useDemo()
  const localitiesQuery = useLocalities(includeDemo)
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [passwordError, setPasswordError] = useState('')
  const [passwordBusy, setPasswordBusy] = useState(false)

  async function resetDemo() {
    if (!window.confirm(strings.adminTools.resetConfirm)) return
    if (await onAction(() => apiRequest('/api/admin/demo/reset', { method: 'POST' }), strings.adminTools.resetSuccess)) await localitiesQuery.refetch()
  }

  async function backfill() {
    if (!window.confirm(strings.adminTools.backfillConfirm)) return
    if (await onAction(() => apiRequest('/api/v2/admin/snapshots/backfill?weeks=12', { method: 'POST' }), strings.adminTools.backfillSuccess)) await localitiesQuery.refetch()
  }

  async function changePassword(event) {
    event.preventDefault()
    const validation = validatePasswordChange(passwords)
    if (validation) { setPasswordError(validation); return }
    setPasswordError('')
    setPasswordBusy(true)
    const success = await onAction(() => apiRequest('/api/auth/change-password', { method: 'POST', body: JSON.stringify({ currentPassword: passwords.currentPassword, newPassword: passwords.newPassword }) }), strings.adminTools.passwordSuccess)
    if (success) setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' })
    setPasswordBusy(false)
  }

  return <div className="admin-tools-grid">
    <article className="admin-tool-card"><span className="eyebrow">{strings.adminTools.demoTitle}</span><h2>{strings.adminTools.demoTitle}</h2><p>{strings.adminTools.demoDescription}</p><button type="button" className="button button-outline" onClick={resetDemo}>{strings.adminTools.reset}</button></article>
    <article className="admin-tool-card"><span className="eyebrow">{strings.adminTools.backfillTitle}</span><h2>{strings.adminTools.backfillTitle}</h2><p>{strings.adminTools.backfillDescription}</p><button type="button" className="button button-outline" onClick={backfill}>{strings.adminTools.backfill}</button></article>
    <form className="admin-tool-card" onSubmit={changePassword}><span className="eyebrow">{strings.adminTools.passwordTitle}</span><h2>{strings.adminTools.passwordTitle}</h2><label>{strings.adminTools.currentPassword}<input type="password" autoComplete="current-password" value={passwords.currentPassword} onChange={(event) => setPasswords((current) => ({ ...current, currentPassword: event.target.value }))} required/></label><label>{strings.adminTools.newPassword}<input type="password" autoComplete="new-password" minLength={12} value={passwords.newPassword} onChange={(event) => setPasswords((current) => ({ ...current, newPassword: event.target.value }))} required/></label><label>{strings.adminTools.confirmPassword}<input type="password" autoComplete="new-password" minLength={12} value={passwords.confirmPassword} onChange={(event) => setPasswords((current) => ({ ...current, confirmPassword: event.target.value }))} required/></label>{passwordError && <p className="form-error" role="alert">{passwordError}</p>}<button className="button button-primary" type="submit" disabled={passwordBusy}>{strings.adminTools.updatePassword}</button></form>
    <section className="admin-tool-card admin-tool-localities"><div><span className="eyebrow">{strings.adminTools.localityTitle}</span><h2>{strings.adminTools.localityTitle}</h2>{includeDemo && <DemoChip/>}</div>{localitiesQuery.isPending ? <div className="loading-panel" role="status">{strings.compare.loading}</div> : localitiesQuery.isError ? <div className="inline-alert" role="alert">{strings.adminTools.loadError} <button type="button" onClick={() => localitiesQuery.refetch()}>{strings.retry}</button></div> : <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>{strings.explore.title}</th><th>{strings.adminTools.population}</th><th>{strings.adminTools.catchmentRadius}</th></tr></thead><tbody>{localitiesQuery.data.map((item) => <tr key={item.name}><td>{item.name}</td><td>{item.population?.toLocaleString() ?? strings.adminTools.noValue}</td><td>{item.catchmentRadiusKm == null ? strings.adminTools.noValue : `${item.catchmentRadiusKm} ${strings.adminTools.kilometers}`}</td></tr>)}</tbody></table></div>}</section>
  </div>
}

export default function AdminPage() {
  const { user, openLoginModal } = useAuth()
  const showToast = useToast()
  const [activeTab, setActiveTab] = useState('surveys')
  const [records, setRecords] = useState([])
  const [config, setConfig] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const tabRefs = useRef(new Map())
  const isAdmin = user?.role === 'ADMIN'

  function activateTab(id) {
    setNotice('')
    setError('')
    if (activeTab === id) {
      setLoading(id !== 'tools')
      setRefreshKey((key) => key + 1)
    } else {
      setLoading(id !== 'tools')
      setActiveTab(id)
    }
  }

  function handleTabKeyDown(event) {
    const currentIndex = adminTabs.findIndex((tab) => tab.id === activeTab)
    let nextIndex = currentIndex
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % adminTabs.length
    else if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + adminTabs.length) % adminTabs.length
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = adminTabs.length - 1
    else return
    event.preventDefault()
    const nextId = adminTabs[nextIndex].id
    tabRefs.current.get(nextId)?.focus()
    activateTab(nextId)
  }

  useEffect(() => {
    if (!isAdmin) return undefined
    const controller = new AbortController()
    const endpoint = adminTabs.find((tab) => tab.id === activeTab)?.endpoint
    if (!endpoint) return undefined
    apiRequest(endpoint, { signal: controller.signal }).then((response) => {
      if (activeTab === 'config') setConfig(response)
      else setRecords(unwrapCollection(response))
    }).catch((requestError) => {
      if (requestError.name !== 'AbortError') setError(requestError.message || `Unable to load ${activeTab}.`)
    }).finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [activeTab, isAdmin, refreshKey])

  async function performAction(task, successMessage) {
    setError('')
    setNotice('')
    try {
      await task()
      setNotice(successMessage)
      showToast(successMessage)
      setLoading(activeTab !== 'tools')
      setRefreshKey((key) => key + 1)
      return true
    } catch (requestError) {
      setError(requestError.message || 'The requested action could not be completed.')
      showToast(requestError.message || 'The requested action could not be completed.')
      return false
    }
  }

  if (!isAdmin) {
    return <section className="page-shell page-section admin-restricted">
      <div className="restricted-card"><span className="restricted-icon"><ShieldAlert size={24} /></span><span className="eyebrow">Administrator access</span><h1>Access restricted</h1><p>The Admin Command Center is available to authenticated ADMIN accounts only. Sign in with an administrator account to continue.</p><button className="button button-primary" type="button" onClick={openLoginModal}>Open Login Modal</button></div>
    </section>
  }

  return <section className="page-shell page-section admin-page">
    <header className="page-heading admin-page-heading"><span className="eyebrow">Protected workspace · Administrator</span><h1>Admin Command Center</h1><p>Moderate submissions, manage services and users, configure CHGS, and review system activity.</p></header>
    <div className="admin-account-banner"><span className="admin-user-avatar">{(user.organizationName || 'A').slice(0, 1).toUpperCase()}</span><span><strong>{user.organizationName}</strong><small>{user.email} · ADMIN</small></span><span className="verified-tag admin-session-tag">Admin session</span></div>
      <div className="admin-tabs" role="tablist" aria-label="Administrator sections" onKeyDown={handleTabKeyDown}>{adminTabs.map(({ id, label, icon: Icon }) => <button key={id} id={`admin-tab-${id}`} ref={(element) => { if (element) tabRefs.current.set(id, element); else tabRefs.current.delete(id) }} type="button" role="tab" aria-controls="admin-tab-panel" aria-selected={activeTab === id} tabIndex={activeTab === id ? 0 : -1} className={activeTab === id ? 'is-active' : ''} onClick={() => activateTab(id)}><Icon size={16} />{label}</button>)}</div>
    <AdminFeedback error={error} notice={notice} />
    <section id="admin-tab-panel" className="admin-tab-panel" role="tabpanel" aria-labelledby={`admin-tab-${activeTab}`} tabIndex={0}>
      {loading ? <div className="loading-panel" role="status">Loading protected administrator data…</div> : <>
        {activeTab === 'surveys' && <SurveysTab records={records} onAction={performAction} />}
        {activeTab === 'resources' && <ResourcesTab records={records} onAction={performAction} />}
        {activeTab === 'localities' && <LocalitiesTab records={records} onAction={performAction} />}
        {activeTab === 'users' && <UsersTab records={records} onAction={performAction} />}
        {activeTab === 'config' && <ConfigTab config={config} onAction={performAction} />}
        {activeTab === 'audit' && <AuditTab records={records} />}
        {activeTab === 'tools' && <AdminTools onAction={performAction} />}
      </>}
    </section>
    <p className="admin-footnote">All management actions are sent to the backend and recorded in the system audit log.</p>
  </section>
}
