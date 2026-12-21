import './ui.css'
import { bandLabel } from '../lib/labels.js'

/** Props: band name. Text is always shown with the band tint. */
export function BandBadge({ band = 'UNKNOWN' }) {
  const normalized = String(band).toUpperCase()
  return <span className={`band-badge band-${normalized.toLowerCase()}`}>{bandLabel(normalized)}</span>
}
