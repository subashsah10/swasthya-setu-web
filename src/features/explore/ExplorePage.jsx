import { createElement, useEffect, useMemo, useRef, useState } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Activity, ArrowLeft, ArrowRight, Building2, CalendarDays, Check, Circle as CircleIcon, GitCompareArrows, HeartPulse, Hospital, LocateFixed, MapPin, PanelRightClose, PanelRightOpen, Pill, Presentation, Search, Stethoscope, X } from 'lucide-react'
import { Circle as LeafletCircle, MapContainer, Marker, Polyline, Popup, ScaleControl, TileLayer, Tooltip, ZoomControl, useMap } from 'react-leaflet'
import L from 'leaflet'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { strings } from '../../strings.js'
import { buildGaugeIcon } from './gaugeIcon.js'
import { selectLocalityInUrl } from './urlState.js'
import { useDemo } from '../../context/DemoContext.js'
import { useAllTrends, useCamps, useLocalities, useRecommendations, useResources, useSummary } from '../../hooks/useData.js'
import { useAuth } from '../../context/useAuth.js'
import { barrierLabel, campStatusLabel, campTypeLabel, resourceCategoryLabel } from '../../lib/labels.js'
import { percent, percentRange, relativeTime } from '../../lib/format.js'
import { formatMetricValue, getLocalityMetric, unavailableMetric } from './metrics.js'
import { filterLocalities } from './filters.js'
import { readMapUrlState, updateMapUrlState } from './urlState.js'
import { localityAtWeek } from './story.js'
import { buildPresentTour } from '../homeModel.js'
import { copyShareableView } from '../shareableState.js'
import { mapTileConfig } from './tiles.js'
import { selectNonOverlappingLabels } from './markerLabels.js'
import { computeFitPadding, computeGaugeOffsets, leafletControlBottomOffset } from './mapLayout.js'
import { LocalityStory } from './LocalityStory.jsx'
import { Timeline } from './Timeline.jsx'
import { SegmentedControl } from '../../ui/SegmentedControl.jsx'
import { ErrorState } from '../../ui/ErrorState.jsx'
import { Skeleton } from '../../ui/Skeleton.jsx'
import { WakingUpMessage } from '../../ui/WakingUpMessage.jsx'
import { useToast } from '../../ui/useToast.js'
import './explore.css'

const hasCoordinates = (place) => Number.isFinite(place?.latitude) && Number.isFinite(place?.longitude)
const EMPTY_LOCALITIES = []
const EMPTY_TRENDS = []
const localityParam = (params) => params.get('locality')

function MapViewport({ localities, selected, hoveredName, layoutKey, resetVersion, overlayRefs, onLabelVisibilityChange, onGaugeOffsetsChange }) {
  const map = useMap()
  useEffect(() => {
    const visible = localities.filter(hasCoordinates)
    if (!visible.length) return
    let frame = 0
    const fit = () => {
      window.cancelAnimationFrame(frame)
      frame = window.requestAnimationFrame(() => {
        const mapRect = map.getContainer().getBoundingClientRect()
        const rects = Object.values(overlayRefs).map((ref) => ref.current?.getBoundingClientRect()).filter(Boolean)
        const padding = computeFitPadding(mapRect, rects, 44)
        const bounds = L.latLngBounds(visible.map(({ latitude, longitude }) => [latitude, longitude]))
        map.fitBounds(bounds, { ...padding, maxZoom: 12 })
      })
    }
    fit()
    const observed = [map.getContainer(), ...Object.values(overlayRefs).map((ref) => ref.current).filter(Boolean)]
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(fit)
    observed.forEach((element) => observer?.observe(element))
    window.addEventListener('resize', fit)
    return () => { window.cancelAnimationFrame(frame); observer?.disconnect(); window.removeEventListener('resize', fit) }
  }, [layoutKey, localities, map, overlayRefs, resetVersion])
  useEffect(() => {
    if (!selected || !hasCoordinates(selected)) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) map.setView([selected.latitude, selected.longitude], Math.max(12, map.getZoom()))
    else map.flyTo([selected.latitude, selected.longitude], Math.max(12, map.getZoom()), { duration: 0.8 })
  }, [map, selected])
  useEffect(() => {
    const updateView = () => {
      const zoom = map.getZoom()
      const points = localities.filter(hasCoordinates).map((place) => {
        const point = map.latLngToContainerPoint([place.latitude, place.longitude])
        const rank = localities.indexOf(place) + 1
        const radius = Math.max(20, Math.min(34, 18 + Math.sqrt(Math.max(0, place.need?.count || 0)) * 1.15))
        return { name: place.name, x: point.x, y: point.y, rank, radius }
      })
      const offsets = computeGaugeOffsets(points, zoom)
      onGaugeOffsetsChange(offsets)
      const visualPoints = points.map((point) => ({
        ...point,
        x: point.x + (offsets.get(point.name)?.x || 0),
        y: point.y + (offsets.get(point.name)?.y || 0),
      }))
      onLabelVisibilityChange(selectNonOverlappingLabels(visualPoints, zoom, selected?.name, hoveredName))
    }
    map.on('zoomend moveend resize', updateView)
    updateView()
    return () => { map.off('zoomend moveend resize', updateView) }
  }, [hoveredName, localities, map, onGaugeOffsetsChange, onLabelVisibilityChange, selected?.name])
  useEffect(() => {
    let frame = window.requestAnimationFrame(() => map.invalidateSize({ pan: false }))
    const timer = window.setTimeout(() => {
      map.invalidateSize({ pan: false })
      frame = window.requestAnimationFrame(() => map.invalidateSize({ pan: false }))
    }, 220)
    return () => { window.cancelAnimationFrame(frame); window.clearTimeout(timer) }
  }, [layoutKey, map])
  return null
}

function MapTiles() {
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === 'dark')
  useEffect(() => {
    const observer = new MutationObserver(() => setDark(document.documentElement.dataset.theme === 'dark'))
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => observer.disconnect()
  }, [])
  const tiles = mapTileConfig(dark)
  return <TileLayer {...tiles} detectRetina />
}

export function LegendHelp() {
  const [isOpen, setIsOpen] = useState(false)
  return <>
    <button type="button" className="explore-legend-help" aria-expanded={isOpen} aria-controls="explore-legend-help-text" onClick={() => setIsOpen((value) => !value)}>{strings.explore.howToRead}</button>
    {isOpen && <p className="explore-legend-explanation" id="explore-legend-help-text">{strings.explore.howToReadTooltip}</p>}
  </>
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

function AnimatedGaugeMarker({ locality, selected, metric, opacity, onSelect, onHover, showLabel, visualOffset }) {
  const map = useMap()
  const markerRef = useRef(null)
  const [icon] = useState(() => buildGaugeIcon(locality, false, metric, true))
  const truePosition = [locality.latitude, locality.longitude]
  const visualPosition = visualOffset ? map.unproject(map.project(truePosition).add([visualOffset.x, visualOffset.y])) : truePosition
  useEffect(() => {
    const element = markerRef.current?.getElement()
    const gauge = element?.querySelector('.need-gauge')
    const ring = element?.querySelector('.gauge-value')
    const text = element?.querySelector('text')
    if (!element || !gauge || !ring || !text) return
    const size = Math.max(40, Math.min(68, 36 + Math.sqrt(Math.max(0, locality.need?.count || 0)) * 2.3))
    const circumference = 2 * Math.PI * 32
    const available = metric.available
    gauge.classList.toggle('is-selected', selected)
    gauge.classList.toggle('is-no-data', !available)
    gauge.classList.toggle('is-critical', locality.need?.band === 'CRITICAL' && available)
    gauge.style.transform = `scale(${(size / 68) * (selected ? 1.16 : 1)})`
    ring.classList.toggle('is-low-confidence', Boolean(metric.lowConfidence))
    ring.setAttribute('stroke', available ? metric.color : '#8a98a3')
    ring.setAttribute('stroke-dasharray', available ? `${(circumference * Math.max(0, Math.min(1, metric.fraction))).toFixed(2)} ${circumference.toFixed(2)}` : `0 ${circumference.toFixed(2)}`)
    text.textContent = !available ? '\u2013' : metric.unit === 'minutes' ? `${Math.round(metric.value)}m` : `${Math.round(metric.value * 100)}%`
    const label = available ? `${locality.name}, ${metric.unit === 'minutes' ? `${Math.round(metric.value)} minutes` : `${Math.round(metric.value * 100)} percent unmet need`}` : `${locality.name}, ${strings.explore.noResponses.toLowerCase()}`
    element.setAttribute('aria-label', label)
    element.setAttribute('title', label)
  }, [locality, metric, selected])
  return <>
    {visualOffset && <Polyline positions={[truePosition, visualPosition]} pathOptions={{ color: '#586c75', weight: 1, opacity: 0.72, interactive: false, dashArray: '2 3' }}/>}
    <Marker ref={markerRef} position={visualPosition} icon={icon} opacity={opacity} keyboard title={locality.name} eventHandlers={{ click: onSelect, mouseover: () => onHover(locality.name), mouseout: () => onHover('') }}>
      <Popup><strong>{locality.name}</strong><br/>{metric.available ? `${formatMetricValue(metric)} ${metric.label}` : strings.explore.insufficientLegend}<br/>{locality.need?.count ?? 0} {strings.explore.responsesWord}</Popup>
      {showLabel && <Tooltip permanent direction="bottom" offset={[0, 70]} className="locality-marker-label">{locality.name}</Tooltip>}
    </Marker>
  </>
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

function PriorityRow({ locality, index, selected, onSelect, historical = false }) {
  const need = locality.need || {}
  const enough = need.status === 'OK' && Number.isFinite(need.smoothedRate)
  const topBarrier = Object.entries(need.barrierShares || {}).sort((a, b) => b[1] - a[1])[0]?.[0]
  return <button className={`explore-priority-row${selected ? ' is-selected' : ''}`} type="button" onClick={() => onSelect(locality)}>
    <span className="explore-rank">{index + 1}</span>
    <span className="explore-row-copy"><strong>{locality.name}</strong><span>{enough ? `${percent(need.smoothedRate)} (${percentRange(need.ciLow, need.ciHigh)}) · ${historical ? `${strings.explore.latestLabel.toLowerCase()} ` : ''}${need.confidence || strings.explore.unknownConfidence} ${strings.explore.confidenceWord} · ${need.count ?? 0} ${strings.explore.responsesWord}` : strings.explore.noResponses}{enough && topBarrier && <em className="explore-barrier-chip">{historical ? `${strings.explore.latestLabel}: ` : ''}{barrierLabel(topBarrier)}</em>}</span></span>
    <span className={`explore-band band-${String(need.band || 'neutral').toLowerCase()}`}>{enough ? `${historical ? `${strings.explore.latestLabel}: ` : ''}${need.band || strings.explore.needBadge}` : strings.explore.noDataBadge}</span>
  </button>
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
  const location = useLocation()
  const [search, setSearch] = useState('')
  const [collapsed, setCollapsed] = useState(false)
  const [mobileSnap, setMobileSnap] = useState('peek')
  const [visibleLabels, setVisibleLabels] = useState(() => new Set())
  const [hovered, setHovered] = useState('')
  const [selectedBands, setSelectedBands] = useState([])
  const [filterBarrier, setFilterBarrier] = useState('')
  const [today] = useState(() => new Date().toISOString().slice(0, 10))
  const [isPlaying, setIsPlaying] = useState(false)
  const [playbackSpeed, setPlaybackSpeed] = useState(1)
  const [tourStep, setTourStep] = useState(0)
  const [resetVersion, setResetVersion] = useState(0)
  const [gaugeOffsets, setGaugeOffsets] = useState(() => new Map())
  const [legendOpen, setLegendOpen] = useState(false)
  const storyRef = useRef(null)
  const topbarRef = useRef(null)
  const panelRef = useRef(null)
  const legendRef = useRef(null)
  const timelineRef = useRef(null)
  const overlayRefs = useMemo(() => ({ topbar: topbarRef, panel: panelRef, legend: legendRef, timeline: timelineRef }), [])
  const { user } = useAuth()
  const showToast = useToast()
  const localityQuery = useLocalities(includeDemo)
  const resourceQuery = useResources(includeDemo)
  const campQuery = useCamps(includeDemo)
  const trendQuery = useAllTrends(12, includeDemo)
  const summaryQuery = useSummary(includeDemo)
  const plannerRole = user?.role === 'NGO' || user?.role === 'ADMIN'
  const tourActive = params.get('tour') === '1'
  const recommendationsQuery = useRecommendations(3, includeDemo, tourActive && plannerRole && tourStep === 4)
  const localities = localityQuery.data ?? EMPTY_LOCALITIES
  const resources = resourceQuery.data || []
  const camps = campQuery.data || []
  const mapState = readMapUrlState(params)
  const layer = mapState.layer
  const overlays = mapState.overlays
  const trendEntries = trendQuery.data?.localities ?? EMPTY_TRENDS
  const weekDates = useMemo(() => [...new Set(trendEntries.flatMap((item) => item.series.map((point) => point.date).filter(Boolean)))].sort(), [trendEntries])
  const latestDate = weekDates.at(-1) || ''
  const requestedWeek = params.get('week')
  const selectedWeek = weekDates.includes(requestedWeek) ? requestedWeek : latestDate
  const selected = localities.find((item) => item.name.toLowerCase() === (localityParam(params) || '').toLowerCase()) || null
  const trendsByName = useMemo(() => new Map(trendEntries.map((item) => [item.locality.toLowerCase(), item])), [trendEntries])
  const selectedTrend = selected ? trendsByName.get(selected.name.toLowerCase()) || null : null
  const storyLocality = selected && selectedWeek ? localityAtWeek(selected, selectedTrend, selectedWeek) : selected
  const isHistoricalWeek = Boolean(selectedWeek && latestDate && selectedWeek !== latestDate)
  const compareLocalities = (params.get('compare') || '').split(',').filter(Boolean).slice(0, 3)
  const ordered = localities
  const temporalLocalities = selectedWeek
    ? ordered.map((item) => localityAtWeek(item, trendsByName.get(item.name.toLowerCase()), selectedWeek))
    : ordered
  const temporalByName = new Map(temporalLocalities.map((item) => [item.name.toLowerCase(), item]))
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
  const fetching = localityQuery.isFetching || resourceQuery.isFetching || campQuery.isFetching || summaryQuery.isFetching || trendQuery.isFetching
  const error = localityQuery.error
  const tourModel = useMemo(() => buildPresentTour(localities, trendEntries, recommendationsQuery.data?.recommendations?.[0] || null, plannerRole), [localities, plannerRole, recommendationsQuery.data, trendEntries])

  const reportGaugeOffsets = useMemo(() => (offsets) => setGaugeOffsets(offsets), [])

  function metricForMap(locality) {
    if (isHistoricalWeek && layer !== 'need') return unavailableMetric(layer)
    return getLocalityMetric(locality, layer, activeBarrier, maxTravel)
  }

  useEffect(() => {
    if (layer === 'barrier' && mapState.barrier !== activeBarrier && activeBarrier) {
      setParams(updateMapUrlState(params, { layer, barrier: activeBarrier }), { replace: true })
    }
  }, [activeBarrier, layer, mapState.barrier, params, setParams])

  useEffect(() => {
    if (!trendQuery.isSuccess || !params.has('week') || weekDates.includes(params.get('week'))) return
    const next = new URLSearchParams(params)
    next.delete('week')
    setParams(next, { replace: true })
  }, [params, setParams, trendQuery.isSuccess, weekDates])

  useEffect(() => {
    if (!isPlaying || !latestDate) return undefined
    const index = weekDates.indexOf(selectedWeek)
    const timer = window.setTimeout(() => {
      if (index >= weekDates.length - 1) {
        setIsPlaying(false)
        return
      }
      setParams((current) => {
        const next = new URLSearchParams(current)
        next.set('week', weekDates[index + 1])
        return next
      }, { replace: true })
    }, index >= weekDates.length - 1 ? 0 : 900 / playbackSpeed)
    return () => window.clearTimeout(timer)
  }, [isPlaying, latestDate, playbackSpeed, selectedWeek, setParams, weekDates])

  const selectedName = selected?.name
  useEffect(() => {
    if (!selectedName) return undefined
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const timer = window.setTimeout(() => storyRef.current?.scrollIntoView?.({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' }), 40)
    return () => window.clearTimeout(timer)
  }, [selectedName])

  function selectLocality(item) {
    if (window.matchMedia('(max-width: 1023px)').matches) setMobileSnap('full')
    setParams(selectLocalityInUrl(params, item?.name), { replace: false })
  }
  function selectWeek(date) {
    setIsPlaying(false)
    const next = new URLSearchParams(params)
    next.set('week', date)
    setParams(next, { replace: true })
  }
  function showLiveWeek() {
    setIsPlaying(false)
    const next = new URLSearchParams(params)
    next.delete('week')
    setParams(next, { replace: true })
  }
  function togglePlayback() {
    if (isPlaying) {
      setIsPlaying(false)
      return
    }
    if (selectedWeek === latestDate && weekDates.length > 1) selectWeek(weekDates[0])
    setIsPlaying(true)
  }
  function exitPresentTour() {
    setIsPlaying(false)
    const next = new URLSearchParams(params)
    next.delete('tour')
    setParams(next, { replace: true })
  }
  function goToTourStep(index) {
    const nextStep = Math.max(0, Math.min(4, index))
    setTourStep(nextStep)
    if (nextStep === 1 && tourModel.locality) {
      setParams(selectLocalityInUrl(params, tourModel.locality.name), { replace: true })
    } else if (nextStep === 2 && tourModel.topBarrier) {
      setParams(updateMapUrlState(params, { layer: 'barrier', barrier: tourModel.topBarrier }), { replace: true })
    } else if (nextStep === 3) {
      const next = new URLSearchParams(params)
      if (weekDates.length) next.set('week', weekDates[0])
      setParams(next, { replace: true })
      setIsPlaying(weekDates.length > 1)
    } else {
      setIsPlaying(false)
    }
  }
  function toggleCompare() {
    if (!selected) return
    const nextCompare = compareLocalities.includes(selected.name)
      ? compareLocalities.filter((name) => name !== selected.name)
      : compareLocalities.length < 3 ? [...compareLocalities, selected.name] : null
    if (!nextCompare) {
      showToast(strings.explore.compareLimit)
      return
    }
    const next = new URLSearchParams(params)
    if (nextCompare.length) next.set('compare', nextCompare.join(','))
    else next.delete('compare')
    setParams(next, { replace: true })
  }
  async function copyCurrentLink() {
    try {
      await copyShareableView({ pathname: location.pathname, search: location.search, includeDemo, origin: window.location.origin })
      showToast(strings.explore.copyLinkSuccess)
    } catch {
      showToast(strings.explore.copyLinkError)
    }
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
    function clearOnEscape(event) {
      if (event.key !== 'Escape') return
      if (params.get('tour') === '1') {
        setIsPlaying(false)
        const next = new URLSearchParams(params)
        next.delete('tour')
        setParams(next, { replace: true })
      }
      else if (localityParam(params)) setParams(selectLocalityInUrl(params, null))
    }
    window.addEventListener('keydown', clearOnEscape)
    return () => window.removeEventListener('keydown', clearOnEscape)
  }, [params, setParams])

  return <section className={`explore-workspace${collapsed ? ' panel-collapsed' : ''}${mobileSnap === 'peek' ? ' snap-peek' : ` snap-${mobileSnap}`}`} aria-label={strings.explore.mapAriaLabel}>
    <div className="explore-map-area">
      <div className="explore-topbar" ref={topbarRef}>
        <div className="explore-map-header"><span className="explore-live-indicator"><i/> {strings.explore.mapContext}</span><span>{summaryQuery.data?.generatedAt ? `${strings.explore.updated} ${relativeTime(summaryQuery.data.generatedAt)}` : ''}</span><WakingUpMessage isPending={fetching}/><Link className="explore-present-button" to={`?tour=1&demo=${includeDemo ? '1' : '0'}`}><Presentation size={15}/>{strings.home.present}</Link></div>
        <LayerControls layer={layer} barrier={activeBarrier} barrierOptions={barrierOptions} onLayerChange={changeLayer} onBarrierChange={changeBarrier} overlays={overlays} onToggleOverlay={toggleOverlay} resourceCount={mappedResources.length} campCount={mappableCamps.length}/>
        <button type="button" className="explore-reset-view" onClick={() => setResetVersion((value) => value + 1)}><LocateFixed size={15}/>{strings.explore.resetView}</button>
      </div>
      <div className="explore-overlay-status">
        <OverlayStatus enabled={overlays.has('facilities')} query={resourceQuery} loadingText={strings.explore.layerLoading} errorText={strings.explore.resourcesError} emptyText={strings.explore.noResourceLocations} hasItems={mappedResources.length > 0}/>
        <OverlayStatus enabled={overlays.has('camps')} query={campQuery} loadingText={strings.explore.layerLoading} errorText={strings.explore.campsError} emptyText={strings.explore.noCampLocations} hasItems={mappableCamps.length > 0}/>
      </div>
      {pending && !localityQuery.data ? <div className="explore-map-skeleton" aria-label="Loading map"><Skeleton width="100%" height="100%"/></div> : error && !localityQuery.data ? <div className="explore-map-error"><ErrorState message={error.message} onRetry={() => localityQuery.refetch()}/></div> : <MapContainer center={[13.02, 77.6]} zoom={10} zoomControl={false} scrollWheelZoom keyboard className="explore-leaflet" aria-label={strings.explore.metricMapAriaLabel} style={{ '--explore-control-bottom': `${leafletControlBottomOffset()}px` }}>
        <MapViewport localities={localities} selected={selected} hoveredName={hovered} layoutKey={`${collapsed}-${mobileSnap}`} resetVersion={resetVersion} overlayRefs={overlayRefs} onLabelVisibilityChange={setVisibleLabels} onGaugeOffsetsChange={reportGaugeOffsets}/><MapTiles/><ZoomControl position="bottomright"/><ScaleControl position="bottomright"/>
        {overlays.has('rings') && ordered.filter(hasCoordinates).map((locality) => {
          const temporalLocality = temporalByName.get(locality.name) || locality
          const metric = metricForMap(temporalLocality)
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
        {temporalLocalities.filter(hasCoordinates).map((locality) => {
          const metric = metricForMap(locality)
          const match = filteredNames.has(locality.name)
          return <AnimatedGaugeMarker key={locality.name} locality={locality} selected={selected?.name === locality.name} metric={metric} opacity={match ? 1 : 0.22} onSelect={() => selectLocality(locality)} onHover={setHovered} showLabel={visibleLabels.has(locality.name)} visualOffset={gaugeOffsets.get(locality.name)}/>
        })}
      </MapContainer>}
      {isHistoricalWeek && layer !== 'need' && <p className="explore-layer-history-note">{strings.explore.historicalLayerNote}</p>}
      <div className="explore-legend-control" ref={legendRef}>
        <button type="button" className="explore-legend-toggle" aria-expanded={legendOpen} aria-controls="explore-map-legend" onClick={() => setLegendOpen((value) => !value)}><CircleIcon size={15}/>{strings.explore.legend}</button>
        {legendOpen && <div className="explore-map-legend" id="explore-map-legend" role="group" aria-label={strings.explore.legend}>
          <span className="explore-current-legend">{layer === 'barrier' ? barrierLabel(activeBarrier) : layer === 'travel' ? strings.explore.typicalTravel : layer === 'awareness' ? strings.explore.layerAwareness : strings.explore.layerNeed}</span><span><i className="legend-gradient"/>{layer === 'travel' ? `0–${maxTravel} ${strings.explore.minutes}` : strings.explore.rateScale}</span><span><i className="legend-dashed"/>{strings.explore.lowConfidence}</span><span><i className="legend-no-data"/>{strings.explore.insufficientLegend}</span><span><i className="legend-size" aria-hidden="true"/>{strings.explore.responseRing}</span><LegendHelp/>
        </div>}
      </div>
      <Timeline ref={timelineRef} dates={weekDates} selectedDate={selectedWeek} latestDate={latestDate} query={trendQuery} isPlaying={isPlaying} onPlayPause={togglePlayback} speed={playbackSpeed} onSpeedChange={(value) => setPlaybackSpeed(value)} onSelectDate={selectWeek} onLive={showLiveWeek} onRetry={() => trendQuery.refetch()}/>
      {tourActive && <section className="present-tour" role="dialog" aria-modal="false" aria-labelledby="present-tour-title">
        <button type="button" className="present-tour-exit" onClick={exitPresentTour} aria-label={strings.home.tourExit}><X size={17}/></button>
        {tourModel.disabled ? <><h2 id="present-tour-title">{strings.home.tourDisabledTitle}</h2><p>{tourModel.message}</p><button type="button" onClick={exitPresentTour}>{strings.home.tourExit}</button></> : <>
          <span>{tourStep + 1} / 5</span><h2 id="present-tour-title">{[strings.home.tourOverviewTitle, strings.home.tourLocalityTitle, strings.home.tourBarrierTitle, strings.home.tourTimelineTitle, strings.home.tourActionTitle][tourStep]}</h2>
          <p>{tourStep === 4 && plannerRole && (recommendationsQuery.isError || (recommendationsQuery.isSuccess && !recommendationsQuery.data?.recommendations?.length)) ? strings.home.tourRecommendationUnavailable : tourModel.steps[tourStep]}</p>
          {tourStep === 4 && plannerRole && recommendationsQuery.data?.recommendations?.[0] && <p className="present-tour-recommendation"><strong>{strings.home.tourTopRecommendation}:</strong> {recommendationsQuery.data.recommendations[0].locality}</p>}
          {tourStep === 4 && !plannerRole && <Link to={`/impact?demo=${includeDemo ? '1' : '0'}`}>{strings.home.tourOpenImpact}<ArrowRight size={15}/></Link>}
          <div className="present-tour-actions"><button type="button" onClick={() => goToTourStep(tourStep - 1)} disabled={tourStep === 0}><ArrowLeft size={15}/>{strings.home.tourBack}</button><button type="button" onClick={tourStep === 4 ? exitPresentTour : () => goToTourStep(tourStep + 1)}>{tourStep === 4 ? strings.home.tourExit : strings.home.tourNext}<ArrowRight size={15}/></button></div>
        </>}
      </section>}
    </div>
    <aside ref={panelRef} className={`explore-panel${collapsed ? ' is-collapsed' : ''}${mobileSnap !== 'peek' ? ` snap-${mobileSnap}` : ''}`}>
      <div className="explore-panel-head"><div><span className="explore-eyebrow">{strings.explore.signals}</span><h1>{strings.explore.title}</h1></div><button type="button" className="explore-collapse" aria-label={collapsed ? strings.explore.openPanel : strings.explore.collapsePanel} onClick={() => setCollapsed((value) => !value)}>{collapsed ? <PanelRightOpen size={18}/> : <PanelRightClose size={18}/>}</button><button type="button" className="explore-close-story" aria-label={strings.explore.closeStory} onClick={() => selectLocality(null)}><X size={18}/></button></div>
      <div className="explore-mobile-snaps"><span className="explore-sheet-handle" aria-hidden="true"/><button type="button" aria-pressed={mobileSnap === 'peek'} onClick={() => setMobileSnap('peek')}>{strings.explore.mobileList}</button><button type="button" aria-pressed={mobileSnap === 'half'} onClick={() => setMobileSnap('half')}>{strings.explore.mobileHalf}</button><button type="button" aria-pressed={mobileSnap === 'full'} onClick={() => setMobileSnap('full')}>{strings.explore.mobileFull}</button></div>
      <label className="explore-search"><Search size={16}/><input aria-label={strings.explore.searchLabel} placeholder={strings.explore.search} value={search} onChange={(event) => setSearch(event.target.value)}/>{search && <button type="button" aria-label={strings.explore.clearSearch} onClick={() => setSearch('')}><X size={14}/></button>}</label>
      <LocalityFilters bands={selectedBands} onToggleBand={toggleBand} barrier={filterBarrier} barrierOptions={barrierOptions} onBarrier={setFilterBarrier} onReset={resetFilters} shown={filtered.length} total={ordered.length}/>
      <div className="explore-priority-list" aria-label={strings.explore.title}>{filtered.map((item) => <PriorityRow key={item.name} locality={temporalByName.get(item.name) || item} index={ordered.indexOf(item)} selected={selected?.name === item.name} onSelect={() => selectLocality(item)} historical={isHistoricalWeek}/>)}{!filtered.length && <p className="explore-empty">{filterBarrier ? strings.explore.noMatchingBarriers : strings.explore.noMatch}</p>}</div>
      <div ref={storyRef} className="explore-story-container">{storyLocality ? <LocalityStory
        locality={storyLocality}
        rank={ordered.findIndex((item) => item.name === selected.name) + 1}
        total={ordered.length}
        trend={selectedTrend}
        selectedDate={selectedWeek}
        latestDate={latestDate}
        isHistorical={isHistoricalWeek}
        resources={resources}
        camps={camps}
        includeDemo={includeDemo}
        canPlan={plannerRole}
        compared={selected ? compareLocalities.includes(selected.name) : false}
        compareDisabled={compareLocalities.length >= 3}
        onToggleCompare={toggleCompare}
        onCopyLink={copyCurrentLink}
        onClose={() => selectLocality(null)}
        today={today}
      /> : <div className="explore-placeholder"><MapPin size={24}/><p>{strings.explore.selectHint}</p></div>}</div>
    </aside>
    {compareLocalities.length > 0 && <Link className="explore-compare-float" to={`/compare?${new URLSearchParams({ l: compareLocalities.join(','), demo: includeDemo ? '1' : '0' }).toString()}`}><GitCompareArrows size={16}/>{strings.explore.compareButton} ({compareLocalities.length})</Link>}
    {collapsed && <button type="button" className="explore-reopen-panel" onClick={() => setCollapsed(false)} aria-label={strings.explore.openPanel}><PanelRightOpen size={18}/></button>}
  </section>
}
