import { useEffect, useState } from 'react'
import { CalendarDays, Clock3, MapPin, Plus, Trash2, Users, X } from 'lucide-react'
import { apiRequest, getLocalities, queryString, unwrapCollection } from '../api/client.js'
import { useAuth } from '../context/useAuth.js'

const emptyCamp = { title: '', category: 'HEALTH_CAMP', campDate: '', timeSlot: '', venue: '', locality: '', organizer: '', description: '' }

function CampModal({ localities, onClose, onPublished }) {
  const [form, setForm] = useState(emptyCamp)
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

export default function CampsPage() {
  const { user } = useAuth()
  const [camps, setCamps] = useState([])
  const [localityOptions, setLocalityOptions] = useState([])
  const [locality, setLocality] = useState('')
  const [upcomingOnly, setUpcomingOnly] = useState(true)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [refresh, setRefresh] = useState(0)
  const canManage = user && ['NGO', 'ADMIN'].includes(user.role)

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
      <div className="camp-filters">
        <label className="camp-locality-filter">Locality
          <select value={locality} onChange={(event) => { setError(''); setLoading(true); setLocality(event.target.value) }}><option value="">All localities</option>{localityOptions.map((item) => <option key={item.name} value={item.name}>{item.name}</option>)}</select>
        </label>
        <label className="dashboard-demo-toggle"><input type="checkbox" checked={upcomingOnly} onChange={(event) => { setError(''); setLoading(true); setUpcomingOnly(event.target.checked) }} /><span>Upcoming Only</span></label>
        <span className="camp-result-count">{camps.length} {camps.length === 1 ? 'event' : 'events'}</span>
        {canManage && <button className="button button-primary" type="button" onClick={() => setModalOpen(true)}><Plus size={16} /> Publish Health Camp</button>}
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
            {canManage && <button className="camp-delete-button" type="button" onClick={() => deleteCamp(camp)} aria-label={`Delete ${camp.title}`}><Trash2 size={15} /> Delete listing</button>}
          </article>
        ))}</div>
      ) : <div className="empty-panel camp-empty"><span className="eyebrow">No scheduled events</span><h2>{upcomingOnly ? 'No upcoming camps found' : 'No camps found'}</h2><p>Try a different locality or turn off the Upcoming Only filter to see other listed events.</p></div>}
      <p className="map-disclaimer">Event listings are community information. Dates, venue, eligibility, and services should be confirmed with the organizer.</p>
      {modalOpen && <CampModal localities={localityOptions} onClose={() => setModalOpen(false)} onPublished={() => { setModalOpen(false); setLoading(true); setNotice('Your health camp has been published.'); setRefresh((value) => value + 1) }} />}
    </section>
  )
}
