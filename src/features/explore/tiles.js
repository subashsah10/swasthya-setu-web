export const OPEN_STREET_MAP_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
const CARTO_ATTRIBUTION = `${OPEN_STREET_MAP_ATTRIBUTION} &copy; <a href="https://carto.com/attributions">CARTO</a>`

/** Returns an attributed CARTO layer when keyed, otherwise the public OSM layer. */
export function mapTileConfig(dark, apiKey = import.meta.env.VITE_CARTO_API_KEY) {
  const key = String(apiKey || '').trim()
  if (!key) {
    return {
      url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution: OPEN_STREET_MAP_ATTRIBUTION,
    }
  }
  const style = dark ? 'dark_all' : 'light_all'
  return {
    url: `https://{s}.basemaps.cartocdn.com/${style}/{z}/{x}/{y}{r}.png?api_key=${encodeURIComponent(key)}`,
    attribution: CARTO_ATTRIBUTION,
  }
}
