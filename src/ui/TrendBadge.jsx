import { ArrowDown, ArrowUp, Minus } from 'lucide-react'
import { strings } from '../strings.js'

export function TrendBadge({ change, className = '' }) {
  const unavailable = !Number.isFinite(change)
  const points = unavailable ? 0 : Math.round(Math.abs(change * 100) * 10) / 10
  const direction = unavailable || points === 0 ? 'neutral' : change > 0 ? 'rising' : 'falling'
  const Icon = direction === 'rising' ? ArrowUp : direction === 'falling' ? ArrowDown : Minus
  const label = direction === 'rising'
    ? strings.trend.rising.replace('{points}', points.toFixed(1))
    : direction === 'falling'
      ? strings.trend.falling.replace('{points}', points.toFixed(1))
      : unavailable ? strings.trend.unavailable : strings.trend.flat

  return <span className={`trend-badge is-${direction}${className ? ` ${className}` : ''}`}>
    <Icon size={14} aria-hidden="true"/>
    <span>{label}</span>
  </span>
}
