import './ui.css'

/** Props: optional width/height and className. */
export function Skeleton({ width, height, className = '' }) {
  return <span className={`ui-skeleton ${className}`} style={{ width, height }} aria-hidden="true" />
}
