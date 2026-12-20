import './ui.css'

/** Props: standard section/article attributes. */
export function Card({ className = '', children, ...props }) {
  return <section className={`ui-card ${className}`} {...props}>{children}</section>
}
