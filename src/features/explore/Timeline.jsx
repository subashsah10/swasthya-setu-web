import { forwardRef } from 'react'
import { Pause, Play, Radio } from 'lucide-react'
import { strings } from '../../strings.js'
import { ErrorState } from '../../ui/ErrorState.jsx'
import { Skeleton } from '../../ui/Skeleton.jsx'
import { WakingUpMessage } from '../../ui/WakingUpMessage.jsx'
import './timeline.css'

function readableDate(value, options = { month: 'short', day: 'numeric' }) {
  if (!value) return ''
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat(undefined, options).format(date)
}

export const Timeline = forwardRef(function Timeline({ dates, selectedDate, latestDate, query, isPlaying, onPlayPause, speed, onSpeedChange, onSelectDate, onLive, onRetry }, ref) {
  const selectedIndex = Math.max(0, dates.indexOf(selectedDate))
  const historical = Boolean(selectedDate && selectedDate !== latestDate)
  return <section ref={ref} className={`explore-timeline${historical ? ' is-historical' : ''}`} aria-label={strings.explore.timelineLabel}>
    {historical && <p className="sr-only" role="status">{strings.explore.weekOf} {readableDate(selectedDate, { dateStyle: 'long' })}. {strings.explore.reportedAsOf}</p>}
    <div className="explore-timeline-actions">
      <button type="button" aria-label={isPlaying ? strings.explore.pause : strings.explore.play} title={isPlaying ? strings.explore.pause : strings.explore.play} disabled={dates.length < 2} onClick={onPlayPause}>{isPlaying ? <Pause size={16}/> : <Play size={16}/>}</button>
      <button type="button" aria-pressed={speed === 2} aria-label={`${strings.explore.playbackSpeed} ${speed}x`} onClick={() => onSpeedChange(speed === 1 ? 2 : 1)}>{speed}x</button>
    </div>
    {query.isPending ? <div className="explore-timeline-loading"><Skeleton width="100%" height="16px"/><WakingUpMessage isPending={query.isFetching}/></div> : query.isError ? <ErrorState title={strings.explore.trendsErrorTitle} message={query.error?.message || strings.explore.trendsError} onRetry={onRetry}/> : !dates.length ? <p className="explore-timeline-empty">{strings.explore.noTrendHistory}</p> : <>
      <label className="explore-week-slider" title={`${strings.explore.weekOf} ${readableDate(selectedDate, { dateStyle: 'long' })}`}><span className="sr-only">{strings.explore.timelineLabel}</span><span className="explore-week-labels" aria-hidden="true"><span>{readableDate(dates[0])}</span><span>{readableDate(latestDate)}</span></span><input type="range" min="0" max={dates.length - 1} step="1" value={selectedIndex} aria-valuetext={readableDate(selectedDate, { dateStyle: 'long' })} onChange={(event) => onSelectDate(dates[Number(event.target.value)])}/></label>
      <strong className="explore-timeline-current">{readableDate(selectedDate, { dateStyle: 'medium' })}</strong>
    </>}
    <button type="button" className="explore-timeline-live" onClick={onLive} disabled={!dates.length || selectedDate === latestDate}><Radio size={14}/>{strings.explore.live}</button>
  </section>
})
