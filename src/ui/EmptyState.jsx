import './ui.css'

/** Props: title, description, optional action. */
export function EmptyState({ title, description, action, icon }) {
  return <div className="ui-empty"><div className="ui-empty-icon" aria-hidden="true">{icon}</div><h2>{title}</h2>{description && <p>{description}</p>}{action}</div>
}
