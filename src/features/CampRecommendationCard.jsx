import { CalendarPlus, SkipForward, Stethoscope } from 'lucide-react'
import { campTypeLabel } from '../lib/labels.js'
import { strings } from '../strings.js'

function emphasizeNumbers(reason) {
  return String(reason).split(/(\d+(?:\.\d+)?%?)/g).map((part, index) => /^\d/.test(part) ? <strong key={`${index}-${part}`}>{part}</strong> : part)
}

/** Props: recommendation data, rank/total, and schedule/skip callbacks. */
export function CampRecommendationCard({ recommendation = {}, rank = 1, total = 1, onSchedule, onSkip }) {
  const campType = recommendation.campType ? campTypeLabel(recommendation.campType) : strings.camps.campType
  const reasons = Array.isArray(recommendation.reasons) ? recommendation.reasons.filter(Boolean) : []
  const progress = Math.max(0, Math.min(100, ((total - rank + 1) / Math.max(total, 1)) * 100))
  return <article className="planner-recommendation-card">
    <div className="planner-card-heading"><div><span><Stethoscope size={14}/>{campType}</span><h3>{recommendation.locality || strings.camps.noCoordinates}</h3></div><strong>{strings.camps.priorityOf.replace('{rank}', String(rank)).replace('{total}', String(total))}</strong></div>
    <div className="planner-priority" aria-label={strings.camps.priorityOf.replace('{rank}', String(rank)).replace('{total}', String(total))}><span style={{ width: `${progress}%` }}/></div>
    <h4>{strings.camps.reasons}</h4>
    {reasons.length ? <ul className="planner-reasons">{reasons.map((reason, index) => <li key={`${index}-${reason}`}>{emphasizeNumbers(reason)}</li>)}</ul> : <p className="planner-no-reasons">{strings.camps.noReasons}</p>}
    <div className="planner-card-actions"><button type="button" onClick={() => onSchedule?.(recommendation)}><CalendarPlus size={16}/>{strings.camps.scheduleCamp}</button><button type="button" onClick={() => onSkip?.(recommendation)}><SkipForward size={15}/>{strings.camps.skip}</button></div>
  </article>
}
