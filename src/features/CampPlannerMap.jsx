import { useEffect } from 'react'
import L from 'leaflet'
import { MapContainer, Marker, Popup, ScaleControl, TileLayer, Tooltip, ZoomControl, useMap } from 'react-leaflet'
import { buildGaugeIcon } from './explore/gaugeIcon.js'
import { campTypeLabel } from '../lib/labels.js'
import { strings } from '../strings.js'
import './camp-planner.css'

function hasCoordinates(locality) {
  return Number.isFinite(locality?.latitude) && Number.isFinite(locality?.longitude)
}

function numberedPin(number) {
  const icon = L.divIcon({
    className: 'camp-plan-pin',
    html: `<span role="img" aria-label="${strings.camps.priority} ${number}"><b aria-hidden="true">${number}</b></span>`,
    iconSize: [44, 44],
    iconAnchor: [22, 22],
  })
  return icon
}

function FitRecommendations({ placesKey }) {
  const map = useMap()
  useEffect(() => {
    if (!placesKey) return
    const places = placesKey.split(';').map((entry) => entry.split(',').map(Number))
    const bounds = L.latLngBounds(places)
    map.fitBounds(bounds, { padding: [35, 35], maxZoom: 12 })
  }, [map, placesKey])
  return null
}

/** Props: recommendations and localities with coordinates. */
export function CampPlannerMap({ recommendations = [], localities = [] }) {
  const mappedRecommendations = recommendations.map((recommendation, index) => ({
    recommendation,
    rank: recommendation.planRank || index + 1,
    locality: localities.find((item) => item.name.toLowerCase() === String(recommendation.locality || '').toLowerCase()),
  })).filter((item) => hasCoordinates(item.locality))
  const mappedLocalities = localities.filter(hasCoordinates)
  const fitPlaces = mappedRecommendations.map((item) => item.locality)
  const placesKey = fitPlaces.map(({ latitude, longitude }) => `${latitude},${longitude}`).join(';')
  const center = fitPlaces[0] || mappedLocalities[0] || { latitude: 13.02, longitude: 77.6 }
  const recommendedNames = new Set(mappedRecommendations.map((item) => item.locality.name.toLowerCase()))

  if (!mappedLocalities.length) return <div className="camp-plan-map-empty">{strings.camps.noCoordinates}</div>
  return <div className="camp-plan-map-wrap">
    <MapContainer center={[center.latitude, center.longitude]} zoom={10} scrollWheelZoom keyboard aria-label={strings.camps.recommendationMap} className="camp-plan-map">
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>' url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"/>
      <FitRecommendations placesKey={placesKey}/><ZoomControl position="bottomright"/><ScaleControl position="bottomright"/>
      {mappedLocalities.filter((locality) => !recommendedNames.has(locality.name.toLowerCase())).map((locality) => <Marker key={`locality-${locality.name}`} position={[locality.latitude, locality.longitude]} icon={buildGaugeIcon(locality)} title={locality.name}><Tooltip>{locality.name}</Tooltip></Marker>)}
      {mappedRecommendations.map(({ recommendation, locality, rank }) => <Marker key={`recommendation-${rank}-${locality.name}`} position={[locality.latitude, locality.longitude]} icon={numberedPin(rank)} title={`${strings.camps.priority} ${rank}: ${locality.name}`}><Popup><strong>{strings.camps.priority} {rank}: {locality.name}</strong><br/>{campTypeLabel(recommendation.campType)}<br/>{strings.camps.approximateMapPosition}</Popup></Marker>)}
    </MapContainer>
    <p className="camp-plan-map-note">{strings.camps.approximateMapPosition}</p>
  </div>
}
