import { useEffect, useMemo, useState } from 'react'
import { CircleMarker, MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet'
import L from 'leaflet'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerIconRetina from 'leaflet/dist/images/marker-icon-2x.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'
import { List, Map as MapIcon, MapPin, Search, X } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { getLocalities, getResources } from '../api/client.js'

L.Icon.Default.mergeOptions({ iconRetinaUrl: markerIconRetina, iconUrl: markerIcon, shadowUrl: markerShadow })

const factorLabels = [
  ['needs', 'Reported needs'],
  ['accessibility', 'Accessibility'],
  ['affordability', 'Affordability'],
  ['transportation', 'Transportation'],
  ['resourceShortage', 'Resource shortage'],
  ['awareness', 'Awareness'],
]

function getBand(score) {
  if (score <= 25) return { label: 'Lower gap', color: '#198754', className: 'band-green' }
  if (score <= 50) return { label: 'Moderate gap', color: '#d49a10', className: 'band-yellow' }
  if (score <= 75) return { label: 'High gap', color: '#e47823', className: 'band-orange' }
  return { label: 'Very high gap', color: '#d74444', className: 'band-red' }
}

function hasCoordinates(item) {
  return Number.isFinite(Number(item.latitude)) && Number.isFinite(Number(item.longitude))
    && item.latitude !== null && item.longitude !== null
}

function MapController({ locality }) {
  const map = useMap()
  useEffect(() => {
    const timer = window.setTimeout(() => map.invalidateSize(), 100)
    if (locality && hasCoordinates(locality)) {
      map.flyTo([Number(locality.latitude), Number(locality.longitude)], 13, { duration: 0.6 })
    }
    return () => window.clearTimeout(timer)
  }, [map, locality])
  return null
}

function ResourcePin() {
  return L.divIcon({
    className: 'resource-map-pin',
    html: '<span aria-hidden="true"></span>',
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  })
}

function LocalityCard({ locality, active, onSelect }) {
  const band = getBand(Number(locality.chgsScore) || 0)
  return (
    <button className={`priority-card ${active ? 'is-active' : ''}`} onClick={() => onSelect(locality)} type="button">
      <span className={`score-badge ${band.className}`}>{locality.chgsScore ?? '—'}</span>
      <span className="priority-card-body">
        <strong>{locality.name}</strong>
        <span>{locality.responseCount ?? 0} responses · {band.label}</span>
      </span>
      {locality.lowConfidence && <span className="tiny-badge confidence-badge">Low confidence</span>}
      {locality.demoData && <span className="tiny-badge demo-badge">Demo data</span>}
    </button>
  )
}

function LocalityInspector({ locality }) {
  if (!locality) {
    return <div className="inspector-empty"><MapPin size={22} /><p>Select a locality on the map or in the priority list to inspect its community-level summary.</p></div>
  }
  const band = getBand(Number(locality.chgsScore) || 0)
  const matches = (locality.matchedResources || []).filter((resource) => resource.name || resource.resourceName || resource.id)
  return (
    <section className="locality-inspector" aria-live="polite">
      <div className="inspector-title-row"><div><span className="eyebrow">Locality inspector</span><h3>{locality.name}</h3></div><span className={`score-badge inspector-score ${band.className}`}>{locality.chgsScore ?? '—'}</span></div>
      <div className="inspector-meta"><span className={`band-label ${band.className}`}>{locality.gapBand || band.label}</span><span>{locality.responseCount ?? 0} responses</span></div>
      <div className="factor-list">
        <h4>Six-factor breakdown</h4>
        {factorLabels.map(([key, label]) => {
          const value = Number(locality.factorScores?.[key]) || 0
          return <div className="factor-row" key={key}><span>{label}</span><span className="factor-track"><span style={{ width: `${Math.min(100, Math.max(0, value))}%` }} /></span><strong>{value}</strong></div>
        })}
      </div>
      {locality.detectedGaps?.length > 0 && <div className="inspector-block"><h4>Smart-detected gaps</h4><div className="tag-list">{locality.detectedGaps.map((gap) => <span className="gap-tag" key={gap}>{gap}</span>)}</div></div>}
      <div className="inspector-facts">
        <div><span>Top concern</span><strong>{locality.topConcern || 'Not enough responses yet'}</strong></div>
        <div><span>Top support needed</span><strong>{locality.topSupport || 'Not enough responses yet'}</strong></div>
      </div>
      <div className="inspector-block">
        <h4>Matched verified resources</h4>
        {matches.length ? <ul className="matched-list">{matches.map((resource, index) => <li key={resource.id || index}>{resource.name || resource.resourceName || resource.recommendation}</li>)}</ul> : <p className="review-notice">No verified matching resource currently available — flagged for admin review.</p>}
      </div>
      {locality.lowConfidence && <span className="tiny-badge confidence-badge">Low confidence · interpret carefully</span>}
      {locality.demoData && <span className="tiny-badge demo-badge">Demo data</span>}
    </section>
  )
}

export default function MapPage() {
  const [searchParams] = useSearchParams()
  const [localities, setLocalities] = useState([])
  const [resources, setResources] = useState([])
  const [selected, setSelected] = useState(null)
  const [search, setSearch] = useState(searchParams.get('locality') || '')
  const [bandFilter, setBandFilter] = useState('all')
  const [showResources, setShowResources] = useState(true)
  const [view, setView] = useState('map')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    Promise.all([getLocalities({ signal: controller.signal }), getResources({ signal: controller.signal })])
      .then(([localityData, resourceData]) => {
        setLocalities(localityData)
        setResources(resourceData)
        const requested = searchParams.get('locality')
        if (requested) setSelected(localityData.find((locality) => locality.name.toLowerCase() === requested.toLowerCase()) || null)
      })
      .catch((requestError) => { if (requestError.name !== 'AbortError') setError(requestError.message || 'Unable to load the live map data.') })
      .finally(() => setLoading(false))
    return () => controller.abort()
  }, [searchParams])

  const filteredLocalities = useMemo(() => localities.filter((locality) => {
    const matchesSearch = locality.name?.toLowerCase().includes(search.toLowerCase())
    const score = Number(locality.chgsScore) || 0
    const matchesBand = bandFilter === 'all'
      || (bandFilter === 'low' && score <= 25)
      || (bandFilter === 'moderate' && score > 25 && score <= 50)
      || (bandFilter === 'high' && score > 50 && score <= 75)
      || (bandFilter === 'very-high' && score > 75)
    return matchesSearch && matchesBand
  }).sort((a, b) => (Number(b.chgsScore) || 0) - (Number(a.chgsScore) || 0)), [localities, search, bandFilter])

  const missingCoordinates = localities.filter((locality) => !hasCoordinates(locality))
  const mappedResources = resources.filter((resource) => resource.verified === true && resource.active !== false && hasCoordinates(resource))
  const selectLocality = (locality) => setSelected(locality)

  return (
    <section className="page-shell page-section map-page">
      <header className="page-heading map-heading">
        <span className="eyebrow">Community needs · Bengaluru</span>
        <h1>Healthcare Gap Map</h1>
        <p>Explore locality-level reported access gaps and the resources available in the community.</p>
      </header>
      <div className="map-toolbar">
        <label className="search-field"><Search size={18} /><input aria-label="Search localities" placeholder="Search localities…" value={search} onChange={(event) => setSearch(event.target.value)} />{search && <button className="search-clear" type="button" onClick={() => setSearch('')} aria-label="Clear search"><X size={15} /></button>}</label>
        <label className="filter-field"><span className="sr-only">Filter by gap band</span><select value={bandFilter} onChange={(event) => setBandFilter(event.target.value)}><option value="all">All gap bands</option><option value="low">0–25 · Lower</option><option value="moderate">26–50 · Moderate</option><option value="high">51–75 · High</option><option value="very-high">76–100 · Very high</option></select></label>
        <label className="toggle-control"><input type="checkbox" checked={showResources} onChange={(event) => setShowResources(event.target.checked)} /><span>Resource pins</span></label>
        <div className="view-toggle" role="group" aria-label="Map or list view"><button type="button" className={view === 'map' ? 'is-active' : ''} onClick={() => setView('map')}><MapIcon size={16} /> Map</button><button type="button" className={view === 'list' ? 'is-active' : ''} onClick={() => setView('list')}><List size={16} /> List</button></div>
      </div>

      {error && <div className="inline-alert" role="alert">{error}</div>}
      {loading ? <div className="loading-panel" role="status">Loading live locality and resource data…</div> : (
        <>
          {missingCoordinates.length > 0 && <div className="coordinates-note"><MapPin size={17} /><span><strong>{missingCoordinates.length} {missingCoordinates.length === 1 ? 'locality currently lacks' : 'localities currently lack'} map coordinates.</strong> These locations are excluded from map markers but remain available in the priority list.</span></div>}
          <div className="map-layout">
            <section className="map-main-panel">
              {view === 'map' ? (
                <MapContainer center={[13.02, 77.6]} zoom={10} scrollWheelZoom={false} className="leaflet-map" aria-label="Healthcare gap map">
                  <MapController locality={selected} />
                  <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  {filteredLocalities.filter(hasCoordinates).map((locality) => {
                    const band = getBand(Number(locality.chgsScore) || 0)
                    return <CircleMarker key={locality.name} center={[Number(locality.latitude), Number(locality.longitude)]} radius={Math.min(18, 8 + (Number(locality.chgsScore) || 0) / 10)} pathOptions={{ color: band.color, fillColor: band.color, fillOpacity: selected?.name === locality.name ? 0.95 : 0.7, weight: selected?.name === locality.name ? 4 : 2 }} eventHandlers={{ click: () => selectLocality(locality) }}><Popup><strong>{locality.name}</strong><br />CHGS {locality.chgsScore ?? '—'} · {locality.responseCount ?? 0} responses</Popup></CircleMarker>
                  })}
                  {showResources && mappedResources.map((resource) => <Marker key={resource.id} position={[Number(resource.latitude), Number(resource.longitude)]} icon={ResourcePin()}><Popup><strong>{resource.name}</strong><br />{resource.category?.replaceAll('_', ' ')} · {resource.locality}<br />{resource.verified ? 'Verified resource' : 'Not verified'}</Popup></Marker>)}
                </MapContainer>
              ) : (
                <div className="map-list-view"><div className="map-list-heading"><List size={19} /><div><h2>Locality list</h2><p>{filteredLocalities.length} localities match your filters</p></div></div>{filteredLocalities.map((locality) => <LocalityCard key={locality.name} locality={locality} active={selected?.name === locality.name} onSelect={selectLocality} />)}</div>
              )}
              <div className="map-legend" aria-label="Map legend">
                <span className="legend-title">CHGS</span>
                <span><i className="legend-dot band-green" />0–25</span><span><i className="legend-dot band-yellow" />26–50</span><span><i className="legend-dot band-orange" />51–75</span><span><i className="legend-dot band-red" />76–100</span>
                <span className="legend-separator" />
                <span><i className="legend-pin" />Verified / listed resource</span>
              </div>
            </section>
            <aside className="priority-panel">
              <div className="priority-heading"><div><span className="eyebrow">Needs attention</span><h2>Priority areas</h2></div><span className="count-pill">{filteredLocalities.length}</span></div>
              <p className="panel-caption">Ranked by reported Community Health Gap Score.</p>
              <div className="priority-list">{filteredLocalities.map((locality) => <LocalityCard key={locality.name} locality={locality} active={selected?.name === locality.name} onSelect={selectLocality} />)}{!filteredLocalities.length && <p className="empty-note">No localities match this search and gap band.</p>}</div>
              <LocalityInspector locality={selected} />
            </aside>
          </div>
        </>
      )}
      <p className="map-disclaimer">Gap scores summarize community reports and are not clinical assessments. Low response counts may not represent the whole locality.</p>
    </section>
  )
}
