import { useEffect, useState } from 'react'
import { Circle, MapPin, PanelRightClose, PanelRightOpen, Search, X } from 'lucide-react'
import { MapContainer, Marker, Popup, ScaleControl, TileLayer, Tooltip, ZoomControl, useMap } from 'react-leaflet'
import L from 'leaflet'
import { useSearchParams } from 'react-router-dom'
import { strings } from '../../strings.js'
import { buildGaugeIcon } from './gaugeIcon.js'
import { selectLocalityInUrl } from './urlState.js'
import { useDemo } from '../../context/DemoContext.js'
import { useLocalities, useSummary } from '../../hooks/useData.js'
import { percent, percentRange, relativeTime } from '../../lib/format.js'
import { ErrorState } from '../../ui/ErrorState.jsx'
import { Skeleton } from '../../ui/Skeleton.jsx'
import { WakingUpMessage } from '../../ui/WakingUpMessage.jsx'
import './explore.css'

const hasCoordinates = (place) => Number.isFinite(place?.latitude) && Number.isFinite(place?.longitude)
const EMPTY_LOCALITIES = []
const localityParam = (params) => params.get('locality')

function MapViewport({ localities, selected, onZoomChange }) {
  const map = useMap()
  useEffect(() => {
    const visible = localities.filter(hasCoordinates)
    if (!visible.length) return
    const bounds = L.latLngBounds(visible.map(({ latitude, longitude }) => [latitude, longitude]))
    map.fitBounds(bounds, { padding: [52, 52], maxZoom: 12 })
  }, [map, localities])
  useEffect(() => {
    if (!selected || !hasCoordinates(selected)) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) map.setView([selected.latitude, selected.longitude], Math.max(12, map.getZoom()))
    else map.flyTo([selected.latitude, selected.longitude], Math.max(12, map.getZoom()), { duration: 0.8 })
  }, [map, selected])
  useEffect(() => {
    const timer = window.setTimeout(() => map.invalidateSize(), 80)
    return () => window.clearTimeout(timer)
  }, [map])
  useEffect(() => {
    const updateZoom = () => onZoomChange(map.getZoom())
    map.on('zoomend', updateZoom)
    updateZoom()
    return () => { map.off('zoomend', updateZoom) }
  }, [map, onZoomChange])
  return null
}

function MapTiles() {
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === 'dark')
  useEffect(() => {
    const observer = new MutationObserver(() => setDark(document.documentElement.dataset.theme === 'dark'))
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => observer.disconnect()
  }, [])
  return <TileLayer
    // Check the tile provider's usage terms before launch.
    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
    url={dark ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png' : 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png'}
  />
}

function PriorityRow({ locality, index, selected, onSelect }) {
  const need = locality.need || {}
  const enough = need.status === 'OK' && Number.isFinite(need.smoothedRate)
  const topBarrier = Object.entries(need.barrierShares || {}).sort((a, b) => b[1] - a[1])[0]?.[0]
  return <button className={`explore-priority-row${selected ? ' is-selected' : ''}`} type="button" onClick={() => onSelect(locality)}>
    <span className="explore-rank">{index + 1}</span>
    <span className="explore-row-copy"><strong>{locality.name}</strong><span>{enough ? `${percent(need.smoothedRate)} (${percentRange(need.ciLow, need.ciHigh)}) · ${need.confidence || 'unknown'} confidence · ${need.count ?? 0} responses` : strings.explore.noResponses}{enough && topBarrier && <em className="explore-barrier-chip">{topBarrier.replaceAll('_', ' ')}</em>}</span></span>
    <span className={`explore-band band-${String(need.band || 'neutral').toLowerCase()}`}>{enough ? need.band || 'Need' : 'No data'}</span>
  </button>
}

function LocalityStory({ locality }) {
  if (!locality) return <div className="explore-placeholder"><MapPin size={24}/><p>{strings.explore.selectHint}</p></div>
  return <section className="explore-story" aria-live="polite"><span className="explore-eyebrow">{strings.explore.localityStory}</span><h2>{locality.name}</h2><p className="explore-placeholder-copy">{strings.explore.storyComingNext}</p></section>
}

export default function ExplorePage() {
  const { includeDemo } = useDemo()
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [collapsed, setCollapsed] = useState(false)
  const [mobileSnap, setMobileSnap] = useState('peek')
  const [mapZoom, setMapZoom] = useState(10)
  const [hovered, setHovered] = useState('')
  const localityQuery = useLocalities(includeDemo)
  const summaryQuery = useSummary(includeDemo)
  const localities = localityQuery.data ?? EMPTY_LOCALITIES
  const selected = localities.find((item) => item.name.toLowerCase() === (localityParam(params) || '').toLowerCase()) || null
  const ordered = localities
  const filtered = ordered.filter((item) => item.name.toLowerCase().includes(search.toLowerCase()))
  const pending = localityQuery.isPending
  const fetching = localityQuery.isFetching
  const error = localityQuery.error

  function selectLocality(item) {
    setParams(selectLocalityInUrl(params, item?.name), { replace: false })
  }
  useEffect(() => {
    function clearOnEscape(event) { if (event.key === 'Escape' && localityParam(params)) setParams(selectLocalityInUrl(params, null)) }
    window.addEventListener('keydown', clearOnEscape)
    return () => window.removeEventListener('keydown', clearOnEscape)
  }, [params, setParams])

  return <section className={`explore-workspace${collapsed ? ' panel-collapsed' : ''}`} aria-label="Explore community health needs">
    <div className="explore-map-area">
      <div className="explore-map-header"><span className="explore-live-indicator"><i/> Explore · Bengaluru</span><span>{summaryQuery.data?.generatedAt ? `${strings.explore.updated} ${relativeTime(summaryQuery.data.generatedAt)}` : ''}</span><WakingUpMessage isPending={fetching}/></div>
      {pending && !localityQuery.data ? <div className="explore-map-skeleton" aria-label="Loading map"><Skeleton width="100%" height="100%"/></div> : error && !localityQuery.data ? <div className="explore-map-error"><ErrorState message={error.message} onRetry={() => localityQuery.refetch()}/></div> : <MapContainer center={[13.02, 77.6]} zoom={10} zoomControl={false} scrollWheelZoom keyboard className="explore-leaflet" aria-label="Locality unmet need map">
        <MapViewport localities={localities} selected={selected} onZoomChange={setMapZoom}/><MapTiles/><ZoomControl position="bottomright"/><ScaleControl position="bottomright"/>
        {ordered.filter(hasCoordinates).map((locality) => <Marker key={locality.name} position={[locality.latitude, locality.longitude]} icon={buildGaugeIcon(locality, selected?.name === locality.name)} keyboard title={locality.name} eventHandlers={{ click: () => selectLocality(locality), mouseover: () => setHovered(locality.name), mouseout: () => setHovered('') }}><Popup><strong>{locality.name}</strong><br/>{locality.need?.status === 'OK' ? `${percent(locality.need.smoothedRate)} unmet need · ${locality.need.count} responses` : 'Not enough responses yet'}</Popup>{(mapZoom >= 10 || selected?.name === locality.name || hovered === locality.name) && <Tooltip permanent direction="bottom" offset={[0, 18]} className="locality-marker-label">{locality.name}</Tooltip>}</Marker>)}
      </MapContainer>}
      <div className="explore-map-legend"><span><i className="legend-gradient"/>{strings.explore.lowerHigher}</span><span><i className="legend-dashed"/>{strings.explore.lowConfidence}</span><span><i className="legend-no-data"/>{strings.explore.insufficientLegend}</span><span><i className="legend-size" aria-hidden="true"/>Ring size = responses</span><button type="button" title="Unmet need is the share of respondents who reported needing care but not receiving it."><Circle size={14}/> {strings.explore.howToRead}</button></div>
    </div>
    <aside className={`explore-panel${collapsed ? ' is-collapsed' : ''}${mobileSnap !== 'peek' ? ` snap-${mobileSnap}` : ''}`}>
      <div className="explore-panel-head"><div><span className="explore-eyebrow">{strings.explore.signals}</span><h1>{strings.explore.title}</h1></div><button type="button" className="explore-collapse" aria-label={collapsed ? 'Open priority panel' : 'Collapse priority panel'} onClick={() => setCollapsed((value) => !value)}>{collapsed ? <PanelRightOpen size={18}/> : <PanelRightClose size={18}/>}</button><button type="button" className="explore-close-story" aria-label="Close selected locality" onClick={() => selectLocality(null)}><X size={18}/></button></div>
      <div className="explore-mobile-snaps"><span className="explore-sheet-handle" aria-hidden="true"/><button type="button" aria-pressed={mobileSnap === 'peek'} onClick={() => setMobileSnap('peek')}>List</button><button type="button" aria-pressed={mobileSnap === 'half'} onClick={() => setMobileSnap('half')}>Half</button><button type="button" aria-pressed={mobileSnap === 'full'} onClick={() => setMobileSnap('full')}>Full</button></div>
      <label className="explore-search"><Search size={16}/><input aria-label={strings.explore.searchLabel} placeholder={strings.explore.search} value={search} onChange={(event) => setSearch(event.target.value)}/>{search && <button type="button" aria-label="Clear search" onClick={() => setSearch('')}><X size={14}/></button>}</label>
      <div className="explore-priority-list" aria-label={strings.explore.title}>{filtered.map((item) => <PriorityRow key={item.name} locality={item} index={ordered.indexOf(item)} selected={selected?.name === item.name} onSelect={selectLocality}/>)}{!filtered.length && <p className="explore-empty">{strings.explore.noMatch}</p>}</div>
      <LocalityStory locality={selected}/>
    </aside>
    {collapsed && <button type="button" className="explore-reopen-panel" onClick={() => setCollapsed(false)} aria-label="Open priority panel"><PanelRightOpen size={18}/></button>}
  </section>
}
