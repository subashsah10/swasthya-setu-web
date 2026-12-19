import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDown, ArrowUp, Clipboard, Printer, Scale, X } from 'lucide-react'
import { BandBadge } from '../../ui/BandBadge.jsx'
import { DemoChip } from '../../ui/DemoChip.jsx'
import { barrierLabel, campStatusLabel, campTypeLabel, supportPreferenceLabel } from '../../lib/labels.js'
import { haversineKm } from '../../lib/geo.js'
import { minutes, percent, percentRange } from '../../lib/format.js'
import { confidenceIntervalPosition, trendChangeAt, whyThisRanking } from './story.js'
import { strings } from '../../strings.js'
import './story.css'

function readableDate(value) {
  if (!value) return strings.explore.dateNotListed
  const date = new Date(`${value.slice(0, 10)}T00:00:00`)
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date)
}

function printBrief() {
  const removePrintMode = () => document.body.classList.remove('print-locality-brief')
  document.body.classList.add('print-locality-brief')
  window.addEventListener('afterprint', removePrintMode, { once: true })
  window.print()
  window.setTimeout(removePrintMode, 1000)
}

function ConfidenceBar({ need }) {
  const interval = confidenceIntervalPosition(need.ciLow, need.ciHigh)
  if (!interval) return <p className="story-ci-missing">{strings.explore.ciUnavailable}</p>
  const point = Number.isFinite(need.smoothedRate) ? Math.max(0, Math.min(1, need.smoothedRate)) * 100 : null
  return <div className="story-ci" role="img" aria-label={`${strings.explore.confidenceInterval}: ${percentRange(need.ciLow, need.ciHigh)}${point === null ? '' : `; ${strings.explore.pointEstimate} ${percent(need.smoothedRate)}`} `}>
    <div className="story-ci-track"><span className="story-ci-range" style={{ left: `${interval.left}%`, width: `${interval.width}%` }}/>{point !== null && <i className="story-ci-point" style={{ left: `${point}%` }}/>}</div>
    <div className="story-ci-labels"><span>0%</span><strong>{strings.explore.confidenceInterval}: {percentRange(need.ciLow, need.ciHigh)}</strong><span>100%</span></div>
  </div>
}

function TrendChart({ series, selectedDate, change4w, latestDate }) {
  const points = series.filter((point) => point.responseCount >= 5 && Number.isFinite(point.smoothedRate))
  if (!points.length) return <p className="story-empty-note">{strings.explore.noTrendHistory}</p>
  const width = 320
  const height = 92
  const inset = 9
  const x = (index) => inset + index * ((width - inset * 2) / Math.max(points.length - 1, 1))
  const y = (value) => height - inset - Math.max(0, Math.min(1, value)) * (height - inset * 2)
  const path = points.map((point, index) => `${index ? 'L' : 'M'} ${x(index)} ${y(point.smoothedRate)}`).join(' ')
  const withIntervals = points.filter((point) => Number.isFinite(point.ciLow) && Number.isFinite(point.ciHigh))
  const area = withIntervals.length > 1 ? [
    ...withIntervals.map((point) => `${x(points.indexOf(point))},${y(point.ciHigh)}`),
    ...[...withIntervals].reverse().map((point) => `${x(points.indexOf(point))},${y(point.ciLow)}`),
  ].join(' ') : ''
  const cursorIndex = points.findIndex((point) => point.date === selectedDate)
  const cursor = cursorIndex >= 0 ? points[cursorIndex] : null
  const change = trendChangeAt(series, selectedDate, latestDate, change4w)
  const badge = change === null ? strings.explore.noChangeData
    : change > 0 ? `${strings.explore.up} ${Math.abs(change * 100).toFixed(1)} ${strings.explore.pointsInFourWeeks}`
      : change < 0 ? `${strings.explore.down} ${Math.abs(change * 100).toFixed(1)} ${strings.explore.pointsInFourWeeks}`
        : strings.explore.noChangeInFourWeeks
  return <div className="story-trend">
    <span className={`story-change${change > 0 ? ' is-up' : change < 0 ? ' is-down' : ''}`}>{change > 0 ? <ArrowUp size={14}/> : change < 0 ? <ArrowDown size={14}/> : <Scale size={14}/>}<span>{badge}</span></span>
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={strings.explore.trendChartLabel}>
      {area && <polygon points={area} fill="var(--brand-500)" fillOpacity=".14"/>}
      <path d={path} fill="none" stroke="var(--brand-600)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
      {points.map((point) => <circle key={point.date} cx={x(points.indexOf(point))} cy={y(point.smoothedRate)} r="2.5" fill="var(--brand-600)"/>)}
      {cursor && <><line x1={x(cursorIndex)} x2={x(cursorIndex)} y1={inset} y2={height - inset} stroke="var(--text-muted)" strokeDasharray="3 3"/><circle cx={x(cursorIndex)} cy={y(cursor.smoothedRate)} r="4" fill="var(--surface)" stroke="var(--brand-700)" strokeWidth="2"/></>}
    </svg>
    <div className="story-trend-dates"><span>{readableDate(points[0].date)}</span><span>{readableDate(points.at(-1).date)}</span></div>
  </div>
}

function BarList({ title, entries, labelFor, note }) {
  if (!entries?.length) return null
  const maximum = Math.max(...entries.map((item) => item.share || 0), 0.01)
  return <div className="story-section"><h3>{title}</h3><div className="story-bars">{entries.map((item) => <div className="story-bar" key={item.key}>
    <span>{labelFor(item.key)}</span><strong>{percent(item.share)}</strong><i><b style={{ width: `${Math.max(0, Math.min(1, item.share / maximum)) * 100}%` }}/></i>
  </div>)}</div>{note && <p className="story-note">{note}</p>}</div>
}

export function LocalityStory({ locality, rank, total, trend, selectedDate, latestDate, isHistorical = false, resources = [], camps = [], includeDemo = false, canPlan = false, compared = false, compareDisabled = false, onToggleCompare, onCopyLink, onClose, today }) {
  const need = locality.need || {}
  const context = locality.context || {}
  const insufficient = need.status !== 'OK' || !Number.isFinite(need.smoothedRate)
  const barrierEntries = useMemo(() => Object.entries(need.barrierShares || {}).filter(([, share]) => Number.isFinite(share))
    .sort((a, b) => b[1] - a[1]).slice(0, 5).map(([key, share]) => ({ key, share })), [need.barrierShares])
  const supportEntries = (context.topSupportRequests || []).slice(0, 5).map((item) => ({ key: item.supportPreference, share: item.share }))
  const nearby = useMemo(() => resources.filter((item) => item.verified === true && item.active === true
    && Number.isFinite(item.latitude) && Number.isFinite(item.longitude))
    .map((item) => ({ ...item, distance: haversineKm(locality, item) }))
    .filter((item) => Number.isFinite(item.distance)).sort((a, b) => a.distance - b.distance).slice(0, 5),
  [locality, resources])
  const campsHere = camps.filter((camp) => {
    const status = String(camp.status || '').toUpperCase()
    return camp.locality?.toLowerCase() === locality.name.toLowerCase()
      && status !== 'CANCELLED' && status !== 'INACTIVE'
      && (status === 'COMPLETED' || camp.campDate >= today)
  })
    .sort((a, b) => (a.campDate || '').localeCompare(b.campDate || ''))
  const rationale = whyThisRanking(locality, rank, total)

  if (insufficient) return <section className="explore-story story-insufficient" aria-live="polite">
    <div className="story-header"><div><span className="explore-eyebrow">{strings.explore.localityStory}</span><h2>{locality.name}</h2></div><button type="button" className="explore-close-story" aria-label={strings.explore.closeStory} onClick={onClose}><X size={18}/></button></div>
    <p className="story-response-count">{need.count ?? 0} {strings.explore.responsesWord}</p>
    <p className="explore-no-data">{strings.explore.insufficientMessage}</p>
    <Link className="story-survey-link" to={`/survey?locality=${encodeURIComponent(locality.name)}`}>{strings.explore.takeSurvey}</Link>
    {includeDemo && <DemoChip/>}
    <p className="explore-caution">{strings.explore.caution}</p>
  </section>

  return <section className="explore-story explore-story-print" aria-live="polite">
    <div className="story-print-meta">{includeDemo && <DemoChip/>}<span>{strings.explore.briefDate} {readableDate(today)}</span></div>
    <div className="story-header"><div><span className="explore-eyebrow">{strings.explore.localityStory}</span><h2>{locality.name}</h2><span className="story-priority">{strings.explore.priority} #{rank} {strings.explore.of} {total}</span></div><div className="story-header-actions">{isHistorical && <span>{strings.explore.latestLabel}</span>}<BandBadge band={need.band || 'NO_DATA'}/><button type="button" className="explore-close-story" aria-label={strings.explore.closeStory} onClick={onClose}><X size={18}/></button></div></div>
    <strong className="explore-big-rate">{percent(need.smoothedRate)}</strong>
    <ConfidenceBar need={need}/>
    <p className="explore-confidence">{strings.explore.basedOn} {need.count ?? 0} {strings.explore.responsesWord}, {strings.explore.weightedRecent} {strings.explore.confidenceWord}{isHistorical ? ` (${strings.explore.latestSummary})` : ''}: {need.confidence || strings.explore.unknownConfidence}.</p>
    {isHistorical && <p className="story-current-context-note">{strings.explore.latestContextNote}</p>}

    <div className="story-section"><h3>{strings.explore.trendTitle}</h3><TrendChart series={trend?.series || []} selectedDate={selectedDate} latestDate={latestDate} change4w={trend?.change4w}/></div>
    <BarList title={strings.explore.reportedBarriers} entries={barrierEntries} labelFor={barrierLabel} note={strings.explore.barrierMultipleNote}/>
    <BarList title={strings.explore.residentsAskFor} entries={supportEntries} labelFor={supportPreferenceLabel}/>

    <div className="story-section"><h3>{strings.explore.accessAwareness}</h3><dl className="story-facts">
      <div><dt>{strings.explore.awarenessGap}</dt><dd>{percent(context.awarenessGapShare)}</dd></div>
      <div><dt>{strings.explore.noFacility}</dt><dd>{percent(context.noFacilityReportedShare)}</dd></div>
      <div><dt>{strings.explore.typicalTravel}</dt><dd>{minutes(context.avgTravelMinutes)}</dd></div>
      <div><dt>{strings.explore.averageTravel}</dt><dd>{minutes(need.avgTravelMinutes)}</dd></div>
    </dl></div>
    <div className="story-section"><h3>{strings.explore.nearbyFacilities}</h3>{nearby.length ? <ul className="story-places">{nearby.map((item) => <li key={item.id || item.name}><strong>{item.name}</strong><span>{item.distance.toFixed(1)} km {strings.explore.straightLineDistance}</span></li>)}</ul> : <p className="story-note">{strings.explore.noNearbyFacilities}</p>}</div>
    <div className="story-section"><h3>{strings.explore.campsHere}</h3>{campsHere.length ? <ul className="story-places">{campsHere.map((camp) => <li key={camp.id || camp.title}><strong>{camp.title || strings.explore.camps}</strong><span>{campTypeLabel(camp.campType)} · {campStatusLabel(String(camp.status || '').toUpperCase())} · {readableDate(camp.campDate)}</span>{String(camp.status || '').toUpperCase() === 'COMPLETED' && <Link to="/impact">{strings.impact.viewCampImpact}</Link>}</li>)}</ul> : <p className="story-note">{strings.explore.noCampsHere}</p>}</div>
    <div className="story-section"><h3>{strings.explore.whyRanking}</h3><p className="story-rationale">{rationale}</p></div>
    <p className="explore-caution">{strings.explore.caution}</p>
    <div className="story-actions" aria-label={strings.explore.storyActions}>
      <button type="button" aria-pressed={compared} disabled={compareDisabled && !compared} onClick={onToggleCompare}>{compared ? strings.explore.removeCompare : strings.explore.addCompare}</button>
      <button type="button" onClick={onCopyLink}><Clipboard size={15}/>{strings.explore.copyLink}</button>
      {canPlan && <Link to={`/camps?tab=plan&locality=${encodeURIComponent(locality.name)}`}>{strings.explore.planCamp}</Link>}
      <button type="button" onClick={printBrief}><Printer size={15}/>{strings.explore.printBrief}</button>
    </div>
  </section>
}
