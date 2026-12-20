import './ui.css'

/** Props: standard span attributes and optional selected. */
export function Chip({ selected = false, className = '', children, ...props }) {
  return <span className={`ui-chip ${selected ? 'is-selected' : ''} ${className}`} {...props}>{children}</span>
}
