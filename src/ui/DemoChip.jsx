import { strings } from '../strings.js'

/** Props: optional className controls the visible demo-data chip style. */
export function DemoChip({ className = 'demo-chip' }) {
  return <span className={className}><span aria-hidden="true" />{strings.demoData}</span>
}
