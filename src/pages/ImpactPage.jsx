import { useMemo } from 'react'
import { useLocation } from 'react-router-dom'
import { ArrowDown, ArrowUp, Clipboard, HeartPulse, MessageSquareText, Stethoscope, TentTree, Users } from 'lucide-react'
import { useImpactFeed } from '../hooks/useData.js'
import { useDemo } from '../context/DemoContext.js'
import { DemoChip } from '../ui/DemoChip.jsx'
import { ErrorState } from '../ui/ErrorState.jsx'
import { Skeleton } from '../ui/Skeleton.jsx'
import { WakingUpMessage } from '../ui/WakingUpMessage.jsx'
import { useToast } from '../ui/useToast.js'
import { percent } from '../lib/format.js'
import { campTypeLabel } from '../lib/labels.js'
import { impactDelta, impactRatePosition, impactStatusMessage, impactTotals, sortImpactFeed } from '../features/impactModel.js'
import { copyShareableView } from '../features/shareableState.js'
import { strings } from '../strings.js'
import './impact.css'

const steps = [
  { icon: MessageSquareText, title: strings.impact.steps.youSaidTitle, text: strings.impact.steps.youSaidText },
  { icon: HeartPulse, title: strings.impact.steps.wePlannedTitle, text: strings.impact.steps.wePlannedText },
  { icon: TentTree, title: strings.impact.steps.weDidTitle, text: strings.impact.steps.weDidText },
  { icon: Stethoscope, title: strings.impact.steps.weMeasuredTitle, text: strings.impact.steps.weMeasuredText },
]

function dateLabel(value) {
  if (!value) return 'Date not listed'
  const date = new Date(`${value.slice(0, 10)}T00:00:00`)
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date)
}

function impactDeltaText(delta) {
  if (delta === null) return strings.impact.changeUnavailable
  const magnitude = Math.abs(delta)
  if (Math.round(magnitude * 10) === 0) return strings.impact.noClearChange
  const points = magnitude < 1 ? (Math.round(magnitude * 10) / 10).toFixed(1) : Math.round(magnitude).toFixed(0)
  const template = delta < 0 ? strings.impact.downBy : strings.impact.upBy
  return template.replace('{points}', points)
}

export function ImpactTimelineItem({ item }) {
  const delta = impactDelta(item.beforeRate, item.afterRate)
  const before = impactRatePosition(item.beforeRate)
  const after = impactRatePosition(item.afterRate)
  const status = item.impactStatus
  const hasMeasuredRates = status === 'MEASURED' && before !== null && after !== null
  const stackedMarkers = hasMeasuredRates && Math.abs(delta) <= 3
  const caution = item.caution || strings.impact.defaultCaution
  return <article className="impact-card">
    <div className="impact-card-header">
      <div><h3>{item.title || strings.impact.untitledCamp}</h3><div className="impact-card-meta">
        <span>{item.locality || strings.impact.localityUnavailable}</span>
        {item.campType && <span>{campTypeLabel(item.campType)}</span>}
        <time dateTime={item.campDate || undefined}>{dateLabel(item.campDate)}</time>
        {Number.isFinite(item.attendees) && <span>{item.attendees} {strings.impact.attendees}</span>}
        {Number.isFinite(item.referrals) && <span>{item.referrals} {strings.impact.referrals}</span>}
      </div></div>
      <span className="impact-status">{impactStatusMessage(status)}</span>
    </div>
    {hasMeasuredRates ? <div className="impact-measurement">
      <div>
        <div className="impact-measurement-labels"><span>{strings.impact.before} · {dateLabel(item.beforeSnapshotDate)} · {percent(item.beforeRate)}</span><span>{strings.impact.after} · {dateLabel(item.afterSnapshotDate)} · {percent(item.afterRate)}</span></div>
        <div className={`impact-measurement-track${stackedMarkers ? ' stacked' : ''}`} role="img" aria-label={`${strings.impact.before}: ${percent(item.beforeRate)}; ${strings.impact.after}: ${percent(item.afterRate)}`}>
          <i className="impact-measurement-arrow" style={{ left: `${Math.min(before, after)}%`, width: `${Math.abs(after - before)}%` }}/>
          <i className="impact-measurement-dot" style={{ left: `${before}%` }}/>
          <i className="impact-measurement-dot after" style={{ left: `${after}%` }}/>
        </div>
      </div>
      <p className="impact-delta">{Math.round(Math.abs(delta) * 10) === 0 ? null : delta < 0 ? <ArrowDown size={16} aria-hidden="true"/> : <ArrowUp size={16} aria-hidden="true"/>} {impactDeltaText(delta)}</p>
    </div> : <p className="impact-followup">{status === 'PENDING_FOLLOW_UP' ? strings.impact.pending : status === 'INSUFFICIENT_SNAPSHOTS' ? strings.impact.insufficient : impactStatusMessage(status)}</p>}
    <p className="impact-caution">{caution}</p>
  </article>
}

export default function ImpactPage() {
  const { includeDemo } = useDemo()
  const location = useLocation()
  const { data = [], isPending, isError, refetch } = useImpactFeed(includeDemo)
  const showToast = useToast()
  const items = useMemo(() => sortImpactFeed(data), [data])
  const totals = useMemo(() => impactTotals(items), [items])

  async function sharePage() {
    try {
      await copyShareableView({ pathname: location.pathname, search: location.search, includeDemo, origin: window.location.origin })
      showToast(strings.impact.shareSuccess)
    } catch {
      showToast(strings.impact.shareError)
    }
  }

  return <section className="workspace-page">
    <div className="workspace-panel impact-page">
      <header className="impact-hero">
        <div><span className="explore-eyebrow">{strings.impact.eyebrow}</span><h1>{strings.impact.title}</h1><p>{strings.impact.description}</p>{includeDemo && <div className="impact-demo"><DemoChip/></div>}</div>
        <div className="impact-hero-actions"><button className="impact-share" type="button" onClick={sharePage}><Clipboard size={17}/>{strings.impact.share}</button></div>
      </header>
      <WakingUpMessage isPending={isPending}/>
      {isPending ? <div className="impact-totals" aria-label={strings.impact.loading}>{[1, 2, 3].map((value) => <div className="impact-total" key={value}><Skeleton width="70%"/><Skeleton width="40%" height={28}/></div>)}</div> : isError ? <ErrorState title={strings.impact.loadError} message={strings.impact.loadErrorDescription} onRetry={refetch}/> : <>
        <section className="impact-totals" aria-label={strings.impact.summary}>
          <div className="impact-total"><span>{strings.impact.completedCamps}</span><strong>{totals.completedCamps}</strong></div>
          {totals.peopleReached !== null && <div className="impact-total"><span>{strings.impact.peopleReached}</span><strong>{totals.peopleReached.toLocaleString()}</strong></div>}
          {totals.localitiesServed !== null && <div className="impact-total"><span>{strings.impact.localitiesServed}</span><strong>{totals.localitiesServed}</strong></div>}
        </section>
        <section aria-labelledby="impact-process-title">
          <h2 className="impact-section-title" id="impact-process-title">{strings.impact.processTitle}</h2>
          <div className="impact-steps">{steps.map(({ icon: Icon, title, text }) => <article className="impact-step" key={title}><span className="impact-step-icon"><Icon size={18}/></span><strong>{title}</strong><p>{text}</p></article>)}</div>
        </section>
        <section aria-labelledby="impact-timeline-title">
          <h2 className="impact-section-title" id="impact-timeline-title">{strings.impact.timelineTitle}</h2>
          {items.length ? <div className="impact-timeline">{items.map((item) => <ImpactTimelineItem key={item.campId ?? `${item.locality}-${item.campDate}`} item={item}/>)}</div> : <div className="ui-empty"><span className="ui-empty-icon"><Users size={22}/></span><h2>{strings.impact.emptyTitle}</h2><p>{strings.impact.emptyDescription}</p></div>}
        </section>
      </>}
    </div>
  </section>
}
