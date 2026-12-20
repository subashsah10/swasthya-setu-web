import './ui.css'

/** Props: label and children; accessible on hover and focus. */
export function Tooltip({ label, children }) {
  return <span className="ui-tooltip" tabIndex={0} aria-label={label}>{children}<span className="ui-tooltip-content" role="tooltip">{label}</span></span>
}
