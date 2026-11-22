import { useEffect, useMemo, useState } from 'react'
import { ArrowUpRight, Check, Clock3, MapPin, Phone, Plus, Search, ShieldCheck, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { apiRequest, getResources } from '../api/client.js'

function formatCategory(category = '') {
  return category.toLowerCase().split('_').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ')
}

function SuggestModal({ categories, onClose }) {
  const [form, setForm] = useState({ name: '', category: '', locality: '', address: '', contactInfo: '', operatingHours: '', website: '', notes: '' })
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  function update(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)
    try {
      await apiRequest('/api/resources/suggest', { method: 'POST', body: JSON.stringify(form) })
      setSubmitted(true)
    } catch (requestError) {
      setError(requestError.message || 'Unable to send this suggestion. Please try again later.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal-card resource-suggest-modal" role="dialog" aria-modal="true" aria-labelledby="suggest-title">
        <button className="icon-button modal-close" type="button" onClick={onClose} aria-label="Close suggestion form"><X size={20} /></button>
        {submitted ? (
          <div className="suggest-success"><span className="success-icon"><Check size={25} /></span><span className="eyebrow">Suggestion received</span><h2 id="suggest-title">Thank you for helping improve the directory.</h2><p>Your resource update has been sent for review. It will not appear as verified until checked.</p><button className="button button-primary" type="button" onClick={onClose}>Done</button></div>
        ) : (
          <>
            <span className="eyebrow">Help keep the directory useful</span><h2 id="suggest-title">Suggest a resource update</h2><p className="muted-copy">Suggestions are reviewed before appearing as verified information.</p>
            <form className="stack-form suggest-form" onSubmit={submit}>
              <label>Resource name<input required name="name" value={form.name} onChange={update} /></label>
              <label>Category<select required name="category" value={form.category} onChange={update}><option value="">Select category</option>{categories.map((category) => <option key={category} value={category}>{formatCategory(category)}</option>)}</select></label>
              <label>Locality<input required name="locality" value={form.locality} onChange={update} /></label>
              <label>Address (optional)<input name="address" value={form.address} onChange={update} /></label>
              <label>Contact information (optional)<input name="contactInfo" value={form.contactInfo} onChange={update} /></label>
              <label>Operating hours (optional)<input name="operatingHours" value={form.operatingHours} onChange={update} /></label>
              <label>Website (optional)<input type="url" name="website" value={form.website} onChange={update} /></label>
              <label>Additional notes (optional)<textarea name="notes" rows="2" value={form.notes} onChange={update} /></label>
              {error && <p className="form-error" role="alert">{error}</p>}
              <button className="button button-primary full-width" type="submit" disabled={isSubmitting}>{isSubmitting ? 'Sending suggestion…' : 'Send for review'}</button>
            </form>
          </>
        )}
      </section>
    </div>
  )
}

function ResourceCard({ resource }) {
  return (
    <article className="resource-card">
      <div className="resource-card-heading">
        <span className="resource-icon"><ShieldCheck size={20} /></span>
        <div className="resource-title"><h2>{resource.name}</h2><span className="category-badge">{formatCategory(resource.category)}</span></div>
        <span className={`verification-badge ${resource.verified ? 'verified' : 'unverified'}`}>{resource.verified ? <Check size={13} /> : <Clock3 size={13} />}{resource.verified ? 'Verified' : 'Unverified'}</span>
      </div>
      <div className="resource-details">
        <p><MapPin size={16} /><span><strong>{resource.locality || 'Locality not listed'}</strong>{resource.address && <small>{resource.address}</small>}</span></p>
        {resource.operatingHours && <p><Clock3 size={16} /><span>{resource.operatingHours}</span></p>}
        {resource.contactInfo && <p><Phone size={16} /><span>{resource.contactInfo}</span></p>}
      </div>
      <div className="resource-card-footer">
        <div className="resource-meta">{resource.lastVerifiedDate && <span>Last verified {resource.lastVerifiedDate}</span>}{resource.demoData && <span className="tiny-badge demo-badge">Demo data</span>}</div>
        <Link className="resource-map-link" to={`/map?locality=${encodeURIComponent(resource.locality || '')}`}>View on map <ArrowUpRight size={15} /></Link>
      </div>
    </article>
  )
}

export default function ResourcesPage() {
  const [resources, setResources] = useState([])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [verifiedOnly, setVerifiedOnly] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [suggestOpen, setSuggestOpen] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    getResources({ signal: controller.signal }).then(setResources).catch((requestError) => {
      if (requestError.name !== 'AbortError') setError(requestError.message || 'Unable to load healthcare resources.')
    }).finally(() => setIsLoading(false))
    return () => controller.abort()
  }, [])

  const categories = useMemo(() => [...new Set(resources.map((resource) => resource.category).filter(Boolean))].sort(), [resources])
  const filtered = useMemo(() => resources.filter((resource) => {
    const term = search.trim().toLowerCase()
    const matchesText = !term || `${resource.name || ''} ${resource.locality || ''}`.toLowerCase().includes(term)
    return matchesText && (category === 'all' || resource.category === category) && (!verifiedOnly || resource.verified === true)
  }), [resources, search, category, verifiedOnly])

  return (
    <section className="page-shell page-section resources-page">
      <header className="page-heading resource-heading">
        <span className="eyebrow">Community healthcare directory</span>
        <h1>Find local healthcare resources</h1>
        <p>Explore services in your area. Please verify details directly with each provider before visiting.</p>
      </header>
      <div className="resource-controls">
        <label className="search-field resource-search"><Search size={18} /><input type="search" aria-label="Search by resource name or locality" placeholder="Search by name or locality…" value={search} onChange={(event) => setSearch(event.target.value)} />{search && <button className="search-clear" type="button" onClick={() => setSearch('')} aria-label="Clear search"><X size={15} /></button>}</label>
        <label className="toggle-control verified-toggle"><input type="checkbox" checked={verifiedOnly} onChange={(event) => setVerifiedOnly(event.target.checked)} /><span>Verified only</span></label>
        <button className="button button-outline suggest-button" type="button" onClick={() => setSuggestOpen(true)}><Plus size={17} /> Suggest a resource update</button>
      </div>
      <div className="category-chips" aria-label="Filter by category">
        <button type="button" className={category === 'all' ? 'is-active' : ''} onClick={() => setCategory('all')}>All resources</button>
        {categories.map((item) => <button key={item} type="button" className={category === item ? 'is-active' : ''} onClick={() => setCategory(item)}>{formatCategory(item)}</button>)}
      </div>
      {error && <div className="inline-alert" role="alert">{error}</div>}
      {isLoading ? <div className="loading-panel" role="status">Loading resources from the live directory…</div> : (
        <>
          <p className="result-count">{filtered.length} {filtered.length === 1 ? 'resource' : 'resources'} found</p>
          {filtered.length ? <div className="resource-grid">{filtered.map((resource) => <ResourceCard key={resource.id || `${resource.name}-${resource.locality}`} resource={resource} />)}</div> :
            <div className="empty-panel resource-empty"><span className="empty-icon"><Search size={22} /></span><h2>No resources match those filters</h2><p>Try a different search or category. You can also suggest an update to the directory.</p><button className="button button-outline" type="button" onClick={() => { setSearch(''); setCategory('all'); setVerifiedOnly(false) }}>Clear filters</button></div>}
        </>
      )}
      <div className="resource-disclaimer"><ShieldCheck size={18} /><p>Directory information is for community planning. Contact providers directly to confirm availability, hours, and services.</p></div>
      {suggestOpen && <SuggestModal categories={categories.length ? categories : ['OTHER']} onClose={() => setSuggestOpen(false)} />}
    </section>
  )
}
