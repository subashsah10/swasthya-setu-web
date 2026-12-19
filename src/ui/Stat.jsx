import './ui.css'

/** Props: label and value, plus optional hint. */
export function Stat({ label, value, hint, className = '' }) {
  return <div className={`ui-stat ${className}`}><span>{label}</span><strong>{value}</strong>{hint && <small>{hint}</small>}</div>
}
