import { useEffect, useMemo, useState } from 'react'
import { CircleMarker, MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet'
import L from 'leaflet'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerIconRetina from 'leaflet/dist/images/marker-icon-2x.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'
import { List, Map as MapIcon, MapPin, Search, X } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { getResources, getV2LocalityTrend, getV2Localities } from '../api/client.js'

L.Icon.Default.mergeOptions({ iconRetinaUrl: markerIconRetina, iconUrl: markerIcon, shadowUrl: markerShadow })

const needBands = {
  LOW: { label: 'Low', color: '#198754', className: 'band-green' },
  MODERATE: { label: 'Moderate', color: '#d49a10', className: 'band-yellow' },
  HIGH: { label: 'High', color: '#e47823', className: 'band-orange' },
  CRITICAL: { label: 'Critical', color: '#d74444', className: 'band-red' },
}

function getBand(locality) {
  return needBands[locality.need?.band] || { label: 'Insufficient data', color: '#82919a', className: 'band-neutral' }
}

function formatRate(rate) {
  return typeof rate === 'number' && Number.isFinite(rate) ? `${(rate * 100).toFixed(1)}%` : '—'
}

function formatDelta(change) {
  if (typeof change !== 'number' || !Number.isFinite(change)) return 'Not available'
  const percentagePoints = change * 100
  return `${percentagePoints > 0 ? '+' : ''}${percentagePoints.toFixed(1)} percentage points`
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
  const need = locality.need || {}
  const band = getBand(locality)
  const rate = typeof need.smoothedRate === 'number' ? `${(need.smoothedRate * 100).toFixed(0)}%` : '—'
  return (
    <button className={`priority-card ${active ? 'is-active' : ''}`} onClick={() => onSelect(locality)} type="button">
      <span className={`score-badge ${band.className}`}>{rate}</span>
      <span className="priority-card-body">
        <strong>{locality.name}</strong>
        <span>{need.count ?? 0} responses · {band.label}</span>
      </span>
      {need.confidence && <span className="tiny-badge confidence-badge">{need.confidence} confidence</span>}
    </button>
  )
}

function TrendChart({ series }) {
  const points = [...(series || [])]
    .filter((point) => typeof point.smoothedRate === 'number' && Number.isFinite(point.smoothedRate))
    .sort((a, b) => a.date.localeCompare(b.date))

  if (!points.length) return <p className="empty-note">No trend snapshots are available for this locality yet.</p>

  const values = points.flatMap((point) => [point.smoothedRate, point.ciLow, point.ciHigh])
    .filter((value) => typeof value === 'number' && Number.isFinite(value))
  const padding = Math.max((Math.max(...values) - Math.min(...values)) * 0.15, 0.02)
  const minRate = Math.max(0, Math.min(...values) - padding)
  const maxRate = Math.min(1, Math.max(...values) + padding)
  const width = 320
  const height = 112
  const inset = 14
  const range = maxRate - minRate || 1
  const x = (index) => inset + index * ((width - inset * 2) / Math.max(points.length - 1, 1))
  const y = (rate) => height - inset - ((rate - minRate) / range) * (height - inset * 2)
  const line = points.map((point, index) => `${index ? 'L' : 'M'} ${x(index)} ${y(point.smoothedRate)}`).join(' ')
  const hasIntervals = points.every((point) => typeof point.ciLow === 'number' && typeof point.ciHigh === 'number')
  const confidenceArea = hasIntervals
    ? [
      ...points.map((point, index) => `${x(index)},${y(point.ciHigh)}`),
      ...points.map((point, index) => `${x(points.length - index - 1)},${y(points[points.length - index - 1].ciLow)}`),
    ].join(' ')
    : ''

  return (
    <div className="trend-chart">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Unmet need rate trend over the last 12 weeks">
        {hasIntervals && <polygon points={confidenceArea} fill="#0f766e" fillOpacity=".12" />}
        <path d={line} fill="none" stroke="#0f766e" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {points.map((point, index) => <circle key={point.date} cx={x(index)} cy={y(point.smoothedRate)} r="3" fill="#0f766e" />)}
      </svg>
      <div className="trend-chart-labels"><span>{points[0].date}</span><span>{points[points.length - 1].date}</span></div>
    </div>
  )
}

function LocalityInspector({ locality, trend, trendState, trendError }) {
  if (!locality) {
    return <div className="inspector-empty"><MapPin size={22} /><p>Select a locality on the map or in the priority list to inspect its community-level summary.</p></div>
  }
  const need = locality.need || {}
  const context = locality.context || {}
  const band = getBand(locality)
  const barrierShares = Object.entries(need.barrierShares || {})
  const reportedFacilities = Object.entries(context.reportedFacilities || {})
  return (
    <section className="locality-inspector" aria-live="polite">
      <div className="inspector-title-row"><div><span className="eyebrow">Locality inspector</span><h3>{locality.name}</h3></div><span className={`score-badge inspector-score ${band.className}`}>{formatRate(need.smoothedRate)}</span></div>
      <div className="inspector-meta"><span className={`band-label ${band.className}`}>{need.band || need.status || band.label}</span><span>{need.count ?? 0} responses</span><span>{need.confidence || 'No'} confidence</span></div>
      {need.status === 'INSUFFICIENT_DATA' && <p className="sparse-data-note">There is not enough survey data to estimate a reliable unmet-need rate for this locality.</p>}
      <div className="need-metrics">
        <div><span>Status</span><strong>{need.status || 'Not available'}</strong></div>
        <div><span>Unmet-need rate</span><strong>{formatRate(need.smoothedRate)}</strong></div>
        <div><span>Raw rate</span><strong>{formatRate(need.rawRate)}</strong></div>
        <div><span>Confidence interval</span><strong>{formatRate(need.ciLow)} – {formatRate(need.ciHigh)}</strong></div>
        <div><span>Effective sample size</span><strong>{need.effectiveN ?? '—'}</strong></div>
        <div><span>Average travel minutes</span><strong>{need.avgTravelMinutes ?? '—'}</strong></div>
      </div>
      {barrierShares.length > 0 && <div className="inspector-block"><h4>Reported barrier shares</h4><div className="tag-list">{barrierShares.map(([barrier, share]) => <span className="gap-tag" key={barrier}>{barrier.replaceAll('_', ' ')} · {formatRate(share)}</span>)}</div></div>}
      <div className="inspector-block">
        <h4>12-week unmet-need trend</h4>
        {trendState === 'loading' ? <p className="empty-note">Loading locality trend…</p> :
          trendState === 'error' ? <p className="inline-alert" role="alert">{trendError}</p> :
            <><p className="trend-change">4-week change: <strong>{formatDelta(trend?.change4w)}</strong></p><TrendChart series={trend?.series} /></>}
      </div>
      <div className="inspector-block">
        <h4>Community context</h4>
        <div className="need-context">
          <div><span>Respondents</span><strong>{context.respondentCount ?? '—'}</strong></div>
          <div><span>Context status</span><strong>{context.status || 'Not available'}</strong></div>
          <div><span>Awareness gap share</span><strong>{formatRate(context.awarenessGapShare)}</strong></div>
          <div><span>No facility reported</span><strong>{formatRate(context.noFacilityReportedShare)}</strong></div>
        </div>
        {context.topSupportRequests?.length > 0 && <p className="need-context-note">Top support requests: {context.topSupportRequests.map((item) => `${item.supportPreference} (${formatRate(item.share)})`).join(', ')}</p>}
        {reportedFacilities.length > 0 && <p className="need-context-note">Reported facilities: {reportedFacilities.map(([facility, share]) => `${facility} (${formatRate(share)})`).join(', ')}</p>}
      </div>
    </section>
  )
}

export default function MapPageClassic() {
  const [searchParams] = useSearchParams()
  const [localities, setLocalities] = useState([])
  const [resources, setResources] = useState([])
  const [selected, setSelected] = useState(null)
  const [search, setSearch] = useState(searchParams.get('locality') || '')
  const [bandFilter, setBandFilter] = useState('all')
  const [showResources, setShowResources] = useState(true)
  const [includeDemo, setIncludeDemo] = useState(false)
  const [view, setView] = useState('map')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [trend, setTrend] = useState(null)
  const [trendState, setTrendState] = useState('idle')
  const [trendError, setTrendError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    Promise.all([getV2Localities({ includeDemo }), getResources({ signal: controller.signal })])
      .then(([localityData, resourceData]) => {
        if (!active) return
        setLocalities(localityData)
        setResources(resourceData)
        const requested = searchParams.get('locality')
        if (requested) {
          const next = localityData.find((locality) => locality.name.toLowerCase() === requested.toLowerCase()) || null
          setSelected(next)
          setTrend(null)
          setTrendState(next ? 'loading' : 'idle')
          setTrendError('')
        } else {
          setSelected((current) => current
            ? localityData.find((locality) => locality.name.toLowerCase() === current.name.toLowerCase()) || null
            : null)
        }
      })
      .catch((requestError) => {
        if (active && requestError.name !== 'AbortError') setError(requestError.message || 'Unable to load the live map data.')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => {
      active = false
      controller.abort()
    }
  }, [searchParams, includeDemo])

  useEffect(() => {
    let active = true
    if (!selected?.name) return () => { active = false }
    getV2LocalityTrend(selected.name, { weeks: 12, includeDemo }).then((data) => {
      if (active) {
        setTrend(data)
        setTrendState('ready')
        setTrendError('')
      }
    }).catch((requestError) => {
      if (active) {
        setTrendError(requestError.message || 'Unable to load this locality trend.')
        setTrendState('error')
      }
    })
    return () => { active = false }
  }, [selected?.name, includeDemo])

  const filteredLocalities = useMemo(() => localities.filter((locality) => {
    const matchesSearch = locality.name?.toLowerCase().includes(search.toLowerCase())
    const band = locality.need?.band
    const matchesBand = bandFilter === 'all'
      || band === bandFilter
    return matchesSearch && matchesBand
  }).sort((a, b) => (b.need?.smoothedRate ?? -1) - (a.need?.smoothedRate ?? -1)), [localities, search, bandFilter])

  const missingCoordinates = localities.filter((locality) => !hasCoordinates(locality))
  const mappedResources = resources.filter((resource) => resource.verified === true && resource.active !== false && hasCoordinates(resource))
  const selectLocality = (locality) => {
    setSelected(locality)
    if (selected?.name !== locality.name) {
      setTrend(null)
      setTrendState('loading')
      setTrendError('')
    }
  }

  function changeDemoData(event) {
    setIncludeDemo(event.target.checked)
    setLoading(true)
    setError('')
    setTrend(null)
    setTrendState(selected?.name ? 'loading' : 'idle')
    setTrendError('')
  }

  return (
    <section className="page-shell page-section map-page">
      <header className="page-heading map-heading">
        <span className="eyebrow">Unmet need · Bengaluru</span>
        <h1>Unmet Need Map</h1>
        <p>Explore locality-level unmet-need rates, confidence, and available community resources.</p>
      </header>
      <div className="map-toolbar">
        <label className="search-field"><Search size={18} /><input aria-label="Search localities" placeholder="Search localities…" value={search} onChange={(event) => setSearch(event.target.value)} />{search && <button className="search-clear" type="button" onClick={() => setSearch('')} aria-label="Clear search"><X size={15} /></button>}</label>
        <label className="filter-field"><span className="sr-only">Filter by unmet-need band</span><select value={bandFilter} onChange={(event) => setBandFilter(event.target.value)}><option value="all">All need bands</option><option value="LOW">Low</option><option value="MODERATE">Moderate</option><option value="HIGH">High</option><option value="CRITICAL">Critical</option></select></label>
        <label className="toggle-control"><input type="checkbox" checked={includeDemo} onChange={changeDemoData} /><span>Include demo data</span></label>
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
                    const band = getBand(locality)
                    const rate = locality.need?.smoothedRate
                    return <CircleMarker key={locality.name} center={[Number(locality.latitude), Number(locality.longitude)]} radius={Math.min(18, 8 + (typeof rate === 'number' ? rate * 10 : 0))} pathOptions={{ color: band.color, fillColor: band.color, fillOpacity: selected?.name === locality.name ? 0.95 : 0.7, weight: selected?.name === locality.name ? 4 : 2 }} eventHandlers={{ click: () => selectLocality(locality) }}><Popup><strong>{locality.name}</strong><br />Unmet need {formatRate(rate)} · {locality.need?.count ?? 0} responses<br />{locality.need?.confidence || 'No'} confidence</Popup></CircleMarker>
                  })}
                  {showResources && mappedResources.map((resource) => <Marker key={resource.id} position={[Number(resource.latitude), Number(resource.longitude)]} icon={ResourcePin()}><Popup><strong>{resource.name}</strong><br />{resource.category?.replaceAll('_', ' ')} · {resource.locality}<br />{resource.verified ? 'Verified resource' : 'Not verified'}</Popup></Marker>)}
                </MapContainer>
              ) : (
                <div className="map-list-view"><div className="map-list-heading"><List size={19} /><div><h2>Locality list</h2><p>{filteredLocalities.length} localities match your filters</p></div></div>{filteredLocalities.map((locality) => <LocalityCard key={locality.name} locality={locality} active={selected?.name === locality.name} onSelect={selectLocality} />)}</div>
              )}
              <div className="map-legend" aria-label="Map legend">
                <span className="legend-title">Unmet need</span>
                <span><i className="legend-dot band-green" />Low</span><span><i className="legend-dot band-yellow" />Moderate</span><span><i className="legend-dot band-orange" />High</span><span><i className="legend-dot band-red" />Critical</span><span><i className="legend-dot band-neutral" />Insufficient data</span>
                <span className="legend-separator" />
                <span><i className="legend-pin" />Verified / listed resource</span>
              </div>
            </section>
            <aside className="priority-panel">
              <div className="priority-heading"><div><span className="eyebrow">Needs attention</span><h2>Priority areas</h2></div><span className="count-pill">{filteredLocalities.length}</span></div>
              <p className="panel-caption">Ranked by estimated smoothed unmet-need rate.</p>
              <div className="priority-list">{filteredLocalities.map((locality) => <LocalityCard key={locality.name} locality={locality} active={selected?.name === locality.name} onSelect={selectLocality} />)}{!filteredLocalities.length && <p className="empty-note">No localities match this search and gap band.</p>}</div>
              <LocalityInspector locality={selected} trend={trend} trendState={trendState} trendError={trendError} />
            </aside>
          </div>
        </>
      )}
      <p className="map-disclaimer">Unmet-need estimates summarize community reports and are not clinical assessments. Confidence intervals and response counts should be considered when interpreting rates.</p>
    </section>
  )
}
