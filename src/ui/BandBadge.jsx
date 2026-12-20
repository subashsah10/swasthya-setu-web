import './ui.css'

/** Props: band name. Text is always shown with the band tint. */
export function BandBadge({ band = 'UNKNOWN' }) {
  const normalized = String(band).toUpperCase()
  return <span className={`band-badge band-${normalized.toLowerCase()}`}>{normalized.replaceAll('_', ' ')}</span>
}
