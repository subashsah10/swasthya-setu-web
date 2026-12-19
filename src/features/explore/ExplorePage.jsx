import { createElement, useEffect, useMemo, useState } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Activity, Building2, CalendarDays, Check, Circle as CircleIcon, HeartPulse, Hospital, MapPin, PanelRightClose, PanelRightOpen, Pill, Search, Stethoscope, X } from 'lucide-react'
import { Circle as LeafletCircle, MapContainer, Marker, Popup, ScaleControl, TileLayer, Tooltip, ZoomControl, useMap } from 'react-leaflet'
import L from 'leaflet'
import { useSearchParams } from 'react-router-dom'
import { strings } from '../../strings.js'
import { buildGaugeIcon } from './gaugeIcon.js'
import { selectLocalityInUrl } from './urlState.js'
import { useDemo } from '../../context/DemoContext.js'
import { useCamps, useLocalities, useResources, useSummary } from '../../hooks/useData.js'
import { barrierLabel, campStatusLabel, campTypeLabel, resourceCategoryLabel } from '../../lib/labels.js'
import { percent, percentRange, relativeTime } from '../../lib/format.js'
import { formatMetricValue, getLocalityMetric } from './metrics.js'
import { filterLocalities } from './filters.js'
import { readMapUrlState, updateMapUrlState } from './urlState.js'
import { SegmentedControl } from '../../ui/SegmentedControl.jsx'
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

const resourceIcons = {
  HOSPITAL: Hospital,
  CLINIC: Stethoscope,
  PHARMACY: Pill,
  HEALTH_CENTER: HeartPulse,
  PRIMARY_HEALTH_CENTER: HeartPulse,
  DIAGNOSTIC_CENTRE: Activity,
  DIAGNOSTIC_CENTER: Activity,
  COMMUNITY_HEALTH_CENTER: Building2,
}

function resourcePin(resource) {
  const Icon = resourceIcons[resource.category] || MapPin
  const icon = renderToStaticMarkup(createElement(Icon, { size: 16, strokeWidth: 2.2, 'aria-hidden': true }))
  return L.divIcon({
    className: 'explore-resource-icon',
    html: `<span aria-hidden="true">${icon}</span>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  })
}

function campPin(completed) {
  const Icon = completed ? Check : CalendarDays
  const icon = renderToStaticMarkup(createElement(Icon, { size: 16, strokeWidth: 2.4, 'aria-hidden': true }))
  return L.divIcon({
    className: `explore-camp-icon${completed ? ' is-completed' : ''}`,
    html: `<span aria-hidden="true">${icon}</span>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  })
}

function campPosition(camp, camps, locality) {
  const siblings = camps.filter((item) => item.locality?.toLowerCase() === camp.locality?.toLowerCase())
  const index = Math.max(0, siblings.indexOf(camp))
  const angle = (index / Math.max(siblings.length, 1)) * Math.PI * 2
  const radiusKm = 0.2
  const latitude = locality.latitude + (Math.sin(angle) * radiusKm) / 111
  const longitude = locality.longitude + (Math.cos(angle) * radiusKm) / (111 * Math.max(Math.cos(locality.latitude * Math.PI / 180), 0.2))
  return [latitude, longitude]
}

function mapMetric(locality, layer, barrier, maxTravel) {
  return getLocalityMetric(locality, layer, barrier, maxTravel)
}

function LayerControls({ layer, barrier, barrierOptions, onLayerChange, onBarrierChange, overlays, onToggleOverlay, resourceCount, campCount }) {
  const [open, setOpen] = useState(false)
  const options = [
    { value: 'need', label: strings.explore.layerNeed },
    { value: 'barrier', label: strings.explore.layerBarrier },
    { value: 'awareness', label: strings.explore.layerAwareness },
    { value: 'travel', label: strings.explore.layerTravel },
  ]
  return <div className="explore-map-controls">
    <div className="explore-layer-switcher">
      <span className="explore-control-caption">{strings.explore.layerLabel}</span>
      <SegmentedControl options={options} value={layer} onChange={onLayerChange} label={strings.explore.layerLabel}/>
      {layer === 'barrier' && <label className="explore-barrier-select"><span>{strings.explore.barrierSelect}</span><select aria-label={strings.explore.barrierSelect} value={barrier} onChange={(event) => onBarrierChange(event.target.value)}>{barrierOptions.map((item) => <option key={item} value={item}>{barrierLabel(item)}</option>)}</select></label>}
    </div>
    <div className="explore-map-layer-menu">
      <button type="button" className="explore-layer-button" aria-label={strings.explore.mapLayers} aria-expanded={open} aria-controls="explore-map-layers" onClick={() => setOpen((value) => !value)}><CircleIcon size={16}/>{strings.explore.mapLayers}</button>
      {open && <div className="explore-layer-popover" id="explore-map-layers" role="group" aria-label={strings.explore.mapLayers}>
        <label><input type="checkbox" checked={overlays.has('rings')} onChange={() => onToggleOverlay('rings')}/><span>{strings.explore.catchmentRings}</span></label>
        <label><input type="checkbox" checked={overlays.has('facilities')} onChange={() => onToggleOverlay('facilities')}/><span>{strings.explore.facilities} ({resourceCount})</span></label>
        <label><input type="checkbox" checked={overlays.has('camps')} onChange={() => onToggleOverlay('camps')}/><span>{strings.explore.camps} ({campCount})</span></label>
      </div>}
    </div>
  </div>
}

function LocalityFilters({ bands, onToggleBand, barrier, barrierOptions, onBarrier, onReset, shown, total }) {
  const bandOptions = [
    ['LOW', strings.explore.low], ['MODERATE', strings.explore.moderate],
    ['HIGH', strings.explore.high], ['CRITICAL', strings.explore.critical],
  ]
  return <div className="explore-filters">
    <div className="explore-filter-heading"><strong>{strings.explore.filterHeading}</strong><span>{strings.explore.showing} {shown} {strings.explore.of} {total} {strings.explore.localities}</span></div>
    <div className="explore-band-filters" role="group" aria-label={strings.explore.bandFilter}>{bandOptions.map(([value, label]) => <button key={value} type="button" aria-pressed={bands.includes(value)} onClick={() => onToggleBand(value)}>{label}</button>)}</div>
    <label className="explore-filter-barrier"><span>{strings.explore.barrierFilter}</span><select aria-label={strings.explore.barrierFilter} value={barrier} onChange={(event) => onBarrier(event.target.value)}><option value="">{strings.explore.allBarriers}</option>{barrierOptions.map((item) => <option key={item} value={item}>{barrierLabel(item)}</option>)}</select></label>
    <button className="explore-reset-filters" type="button" onClick={onReset}>{strings.explore.resetFilters}</button>
  </div>
}

function PriorityRow({ locality, index, selected, onSelect }) {
  const need = locality.need || {}
  const enough = need.status === 'OK' && Number.isFinite(need.smoothedRate)
  const topBarrier = Object.entries(need.barrierShares || {}).sort((a, b) => b[1] - a[1])[0]?.[0]
  return <button className={`explore-priority-row${selected ? ' is-selected' : ''}`} type="button" onClick={() => onSelect(locality)}>
    <span className="explore-rank">{index + 1}</span>
    <span className="explore-row-copy"><strong>{locality.name}</strong><span>{enough ? `${percent(need.smoothedRate)} (${percentRange(need.ciLow, need.ciHigh)}) · ${need.confidence || strings.explore.unknownConfidence} ${strings.explore.confidenceWord} · ${need.count ?? 0} ${strings.explore.responsesWord}` : strings.explore.noResponses}{enough && topBarrier && <em className="explore-barrier-chip">{barrierLabel(topBarrier)}</em>}</span></span>
    <span className={`explore-band band-${String(need.band || 'neutral').toLowerCase()}`}>{enough ? need.band || strings.explore.needBadge : strings.explore.noDataBadge}</span>
  </button>
}

function LocalityStory({ locality }) {
  if (!locality) return <div className="explore-placeholder"><MapPin size={24}/><p>{strings.explore.selectHint}</p></div>
  return <section className="explore-story" aria-live="polite"><span className="explore-eyebrow">{strings.explore.localityStory}</span><h2>{locality.name}</h2><p className="explore-placeholder-copy">{strings.explore.storyComingNext}</p></section>
}

function formatCampDate(value) {
  if (!value) return strings.explore.dateNotListed
  const date = new Date(`${value.slice(0, 10)}T00:00:00`)
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date)
}

function OverlayStatus({ enabled, query, loadingText, errorText, emptyText, hasItems }) {
  if (!enabled) return null
  if (query.isPending) return <p role="status">{loadingText}</p>
  if (query.error) return <p role="alert">{errorText} <button type="button" onClick={() => query.refetch()}>{strings.retry}</button></p>
  if (!hasItems) return <p role="status">{emptyText}</p>
  return null
}

export default function ExplorePage() {
  const { includeDemo } = useDemo()
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [collapsed, setCollapsed] = useState(false)
  const [mobileSnap, setMobileSnap] = useState('peek')
  const [mapZoom, setMapZoom] = useState(10)
  const [hovered, setHovered] = useState('')
  const [selectedBands, setSelectedBands] = useState([])
  const [filterBarrier, setFilterBarrier] = useState('')
  const [today] = useState(() => new Date().toISOString().slice(0, 10))
  const localityQuery = useLocalities(includeDemo)
  const resourceQuery = useResources(includeDemo)
  const campQuery = useCamps(includeDemo)
  const summaryQuery = useSummary(includeDemo)
  const localities = localityQuery.data ?? EMPTY_LOCALITIES
  const resources = resourceQuery.data || []
  const camps = campQuery.data || []
  const mapState = readMapUrlState(params)
  const layer = mapState.layer
  const overlays = mapState.overlays
  const selected = localities.find((item) => item.name.toLowerCase() === (localityParam(params) || '').toLowerCase()) || null
  const ordered = localities
  const barrierOptions = useMemo(() => [...new Set(localities.flatMap((item) => Object.keys(item.need?.barrierShares || {})))].sort(), [localities])
  const maxTravel = useMemo(() => {
    const values = localities.filter((item) => item.context?.status !== 'INSUFFICIENT_DATA')
      .map((item) => item.context?.avgTravelMinutes).filter((value) => Number.isFinite(value))
    const maximum = values.length ? Math.max(...values) : 0
    return Math.max(30, Math.ceil(maximum / 10) * 10)
  }, [localities])
  const activeBarrier = (barrierOptions.includes(mapState.barrier) && mapState.barrier) || barrierOptions[0] || ''
  const filtered = filterLocalities(ordered, { search, bands: selectedBands, barrier: filterBarrier })
  const filteredNames = new Set(filtered.map((item) => item.name))
  const mappedResources = resources.filter((item) => item.verified === true && item.active === true && hasCoordinates(item))
  const visibleCamps = camps.filter((camp) => String(camp.status || '').toUpperCase() === 'COMPLETED'
    || (!['CANCELLED', 'COMPLETED', 'INACTIVE'].includes(String(camp.status || '').toUpperCase()) && camp.campDate >= today))
  const mappableCamps = visibleCamps.filter((camp) => localities.some((item) => item.name.toLowerCase() === (camp.locality || '').toLowerCase() && hasCoordinates(item)))
  const pending = localityQuery.isPending
  const fetching = localityQuery.isFetching || resourceQuery.isFetching || campQuery.isFetching || summaryQuery.isFetching
  const error = localityQuery.error

  useEffect(() => {
    if (layer === 'barrier' && mapState.barrier !== activeBarrier && activeBarrier) {
      setParams(updateMapUrlState(params, { layer, barrier: activeBarrier }), { replace: true })
    }
  }, [activeBarrier, layer, mapState.barrier, params, setParams])

  function selectLocality(item) {
    setParams(selectLocalityInUrl(params, item?.name), { replace: false })
  }
  function changeLayer(nextLayer) {
    const nextBarrier = nextLayer === 'barrier' ? activeBarrier : ''
    setParams(updateMapUrlState(params, { layer: nextLayer, barrier: nextBarrier }), { replace: false })
  }
  function changeBarrier(nextBarrier) {
    setParams(updateMapUrlState(params, { layer: 'barrier', barrier: nextBarrier }), { replace: false })
  }
  function toggleOverlay(name) {
    const next = new Set(overlays)
    if (next.has(name)) next.delete(name)
    else next.add(name)
    setParams(updateMapUrlState(params, { overlays: next }), { replace: false })
  }
  function toggleBand(band) {
    setSelectedBands((current) => current.includes(band) ? current.filter((item) => item !== band) : [...current, band])
  }
  function resetFilters() {
    setSearch('')
    setSelectedBands([])
    setFilterBarrier('')
  }
  useEffect(() => {
    function clearOnEscape(event) { if (event.key === 'Escape' && localityParam(params)) setParams(selectLocalityInUrl(params, null)) }
    window.addEventListener('keydown', clearOnEscape)
    return () => window.removeEventListener('keydown', clearOnEscape)
  }, [params, setParams])

  return <section className={`explore-workspace${collapsed ? ' panel-collapsed' : ''}`} aria-label={strings.explore.mapAriaLabel}>
    <div className="explore-map-area">
      <div className="explore-map-header"><span className="explore-live-indicator"><i/> {strings.explore.mapContext}</span><span>{summaryQuery.data?.generatedAt ? `${strings.explore.updated} ${relativeTime(summaryQuery.data.generatedAt)}` : ''}</span><WakingUpMessage isPending={fetching}/></div>
      <LayerControls layer={layer} barrier={activeBarrier} barrierOptions={barrierOptions} onLayerChange={changeLayer} onBarrierChange={changeBarrier} overlays={overlays} onToggleOverlay={toggleOverlay} resourceCount={mappedResources.length} campCount={mappableCamps.length}/>
      <div className="explore-overlay-status">
        <OverlayStatus enabled={overlays.has('facilities')} query={resourceQuery} loadingText={strings.explore.layerLoading} errorText={strings.explore.resourcesError} emptyText={strings.explore.noResourceLocations} hasItems={mappedResources.length > 0}/>
        <OverlayStatus enabled={overlays.has('camps')} query={campQuery} loadingText={strings.explore.layerLoading} errorText={strings.explore.campsError} emptyText={strings.explore.noCampLocations} hasItems={mappableCamps.length > 0}/>
      </div>
      {pending && !localityQuery.data ? <div className="explore-map-skeleton" aria-label="Loading map"><Skeleton width="100%" height="100%"/></div> : error && !localityQuery.data ? <div className="explore-map-error"><ErrorState message={error.message} onRetry={() => localityQuery.refetch()}/></div> : <MapContainer center={[13.02, 77.6]} zoom={10} zoomControl={false} scrollWheelZoom keyboard className="explore-leaflet" aria-label={strings.explore.metricMapAriaLabel}>
        <MapViewport localities={localities} selected={selected} onZoomChange={setMapZoom}/><MapTiles/><ZoomControl position="bottomright"/><ScaleControl position="bottomright"/>
        {overlays.has('rings') && ordered.filter(hasCoordinates).map((locality) => {
          const metric = mapMetric(locality, layer, activeBarrier, maxTravel)
          const match = filteredNames.has(locality.name)
          return <LeafletCircle key={`catchment-${locality.name}`} center={[locality.latitude, locality.longitude]} radius={(locality.catchmentRadiusKm ?? 3) * 1000} pathOptions={{ color: metric.color, fillColor: metric.color, fillOpacity: match ? 0.12 : 0.025, opacity: match ? 0.8 : 0.2, weight: 1.5, dashArray: '5 6' }}><Tooltip>{strings.explore.approximateCatchment}</Tooltip></LeafletCircle>
        })}
        {overlays.has('facilities') && mappedResources.map((resource) => <Marker key={`resource-${resource.id || resource.name}`} position={[resource.latitude, resource.longitude]} icon={resourcePin(resource)} title={`${resource.name}, ${resourceCategoryLabel(resource.category)}`}><Popup><strong>{resource.name}</strong><br/>{resourceCategoryLabel(resource.category)}<br/>{resource.address || strings.explore.noAddress}{resource.operatingHours && <><br/>{strings.explore.operatingHours}: {resource.operatingHours}</>}{resource.contactInfo && <><br/>{strings.explore.contact}: {resource.contactInfo}</>}{resource.verified && <><br/>{strings.explore.verified}</>}</Popup></Marker>)}
        {overlays.has('camps') && mappableCamps.map((camp) => {
          const locality = localities.find((item) => item.name.toLowerCase() === (camp.locality || '').toLowerCase())
          const completed = String(camp.status || '').toUpperCase() === 'COMPLETED'
          const statusLabel = campStatusLabel(String(camp.status || '').toUpperCase())
          return <Marker key={`camp-${camp.id || camp.title}`} position={campPosition(camp, mappableCamps, locality)} icon={campPin(completed)} title={`${camp.title || strings.explore.camps}, ${statusLabel}`}><Popup><strong>{camp.title || strings.explore.camps}</strong><br/>{campTypeLabel(camp.campType)}<br/>{statusLabel}: {formatCampDate(camp.campDate)}<br/>{strings.explore.approximatePosition}</Popup></Marker>
        })}
        {ordered.filter(hasCoordinates).map((locality) => {
          const metric = mapMetric(locality, layer, activeBarrier, maxTravel)
          const match = filteredNames.has(locality.name)
          return <Marker key={locality.name} position={[locality.latitude, locality.longitude]} icon={buildGaugeIcon(locality, selected?.name === locality.name, metric)} opacity={match ? 1 : 0.22} keyboard title={locality.name} eventHandlers={{ click: () => selectLocality(locality), mouseover: () => setHovered(locality.name), mouseout: () => setHovered('') }}><Popup><strong>{locality.name}</strong><br/>{metric.available ? `${formatMetricValue(metric)} ${metric.label}` : strings.explore.insufficientLegend}<br/>{locality.need?.count ?? 0} {strings.explore.responsesWord}</Popup>{(mapZoom >= 10 || selected?.name === locality.name || hovered === locality.name) && <Tooltip permanent direction="bottom" offset={[0, 18]} className="locality-marker-label">{locality.name}</Tooltip>}</Marker>
        })}
      </MapContainer>}
      <div className="explore-map-legend"><span className="explore-current-legend">{layer === 'barrier' ? barrierLabel(activeBarrier) : layer === 'travel' ? strings.explore.typicalTravel : layer === 'awareness' ? strings.explore.layerAwareness : strings.explore.layerNeed}</span><span><i className="legend-gradient"/>{layer === 'travel' ? `0–${maxTravel} ${strings.explore.minutes}` : strings.explore.rateScale}</span><span><i className="legend-dashed"/>{strings.explore.lowConfidence}</span><span><i className="legend-no-data"/>{strings.explore.insufficientLegend}</span><span><i className="legend-size" aria-hidden="true"/>{strings.explore.responseRing}</span><button type="button" title={strings.explore.markerMapDescription}><CircleIcon size={14}/> {strings.explore.howToRead}</button></div>
    </div>
    <aside className={`explore-panel${collapsed ? ' is-collapsed' : ''}${mobileSnap !== 'peek' ? ` snap-${mobileSnap}` : ''}`}>
      <div className="explore-panel-head"><div><span className="explore-eyebrow">{strings.explore.signals}</span><h1>{strings.explore.title}</h1></div><button type="button" className="explore-collapse" aria-label={collapsed ? strings.explore.openPanel : strings.explore.collapsePanel} onClick={() => setCollapsed((value) => !value)}>{collapsed ? <PanelRightOpen size={18}/> : <PanelRightClose size={18}/>}</button><button type="button" className="explore-close-story" aria-label={strings.explore.closeStory} onClick={() => selectLocality(null)}><X size={18}/></button></div>
      <div className="explore-mobile-snaps"><span className="explore-sheet-handle" aria-hidden="true"/><button type="button" aria-pressed={mobileSnap === 'peek'} onClick={() => setMobileSnap('peek')}>{strings.explore.mobileList}</button><button type="button" aria-pressed={mobileSnap === 'half'} onClick={() => setMobileSnap('half')}>{strings.explore.mobileHalf}</button><button type="button" aria-pressed={mobileSnap === 'full'} onClick={() => setMobileSnap('full')}>{strings.explore.mobileFull}</button></div>
      <label className="explore-search"><Search size={16}/><input aria-label={strings.explore.searchLabel} placeholder={strings.explore.search} value={search} onChange={(event) => setSearch(event.target.value)}/>{search && <button type="button" aria-label={strings.explore.clearSearch} onClick={() => setSearch('')}><X size={14}/></button>}</label>
      <LocalityFilters bands={selectedBands} onToggleBand={toggleBand} barrier={filterBarrier} barrierOptions={barrierOptions} onBarrier={setFilterBarrier} onReset={resetFilters} shown={filtered.length} total={ordered.length}/>
      <div className="explore-priority-list" aria-label={strings.explore.title}>{filtered.map((item) => <PriorityRow key={item.name} locality={item} index={ordered.indexOf(item)} selected={selected?.name === item.name} onSelect={selectLocality}/>)}{!filtered.length && <p className="explore-empty">{filterBarrier ? strings.explore.noMatchingBarriers : strings.explore.noMatch}</p>}</div>
      <LocalityStory locality={selected}/>
    </aside>
    {collapsed && <button type="button" className="explore-reopen-panel" onClick={() => setCollapsed(false)} aria-label={strings.explore.openPanel}><PanelRightOpen size={18}/></button>}
  </section>
}
