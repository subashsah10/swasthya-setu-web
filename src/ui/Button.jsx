import './ui.css'

/** Props: standard button attributes plus variant='primary|secondary|outline|text'. */
export function Button({ variant = 'primary', className = '', children, ...props }) {
  return <button className={`ui-button ui-button-${variant} ${className}`} {...props}>{children}</button>
}
