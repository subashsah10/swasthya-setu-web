const EARTH_RADIUS_KM = 6371.0088

export function haversineKm(first, second) {
  const lat1 = Number(first?.latitude ?? first?.lat)
  const lon1 = Number(first?.longitude ?? first?.lon ?? first?.lng)
  const lat2 = Number(second?.latitude ?? second?.lat)
  const lon2 = Number(second?.longitude ?? second?.lon ?? second?.lng)
  if (![lat1, lon1, lat2, lon2].every(Number.isFinite)) return null

  const radians = (degrees) => degrees * Math.PI / 180
  const latitudeDelta = radians(lat2 - lat1)
  const longitudeDelta = radians(lon2 - lon1)
  const haversine = Math.sin(latitudeDelta / 2) ** 2
    + Math.cos(radians(lat1)) * Math.cos(radians(lat2))
    * Math.sin(longitudeDelta / 2) ** 2
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine))
}
