import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, BarChart3, HeartHandshake, MapPinned, MessageSquareText, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useDemo } from '../context/DemoContext.js'
import { useAllTrends, useImpactFeed, useLocalities, useSummary } from '../hooks/useData.js'
import { buildConstellationPoints, buildPresentTour, homeKpis } from '../features/homeModel.js'
import { barrierLabel, impactStatusLabel } from '../lib/labels.js'
import { needColor } from '../lib/colors.js'
import { DemoChip } from '../ui/DemoChip.jsx'
import { WakingUpMessage } from '../ui/WakingUpMessage.jsx'
import { strings } from '../strings.js'

const workflow = [
  { icon: MessageSquareText, title: strings.home.workflowSurveyTitle, text: strings.home.workflowSurveyText },
  { icon: BarChart3, title: strings.home.workflowAnalysisTitle, text: strings.home.workflowAnalysisText },
  { icon: MapPinned, title: strings.home.workflowMapTitle, text: strings.home.workflowMapText },
  { icon: HeartHandshake, title: strings.home.workflowPlanningTitle, text: strings.home.workflowPlanningText },
]
const innovations = [
  { icon: BarChart3, title: 'Community Health Gap Score', text: 'A six-factor view of reported needs, accessibility, affordability, transportation, resource shortage, and awareness.' },
  { icon: MapPinned, title: 'Hyperlocal Gap Map', text: 'A locality-first view that helps planners prioritize areas while making confidence and data gaps visible.' },
  { icon: HeartHandshake, title: 'Need-to-Resource Recommendation', text: 'Connect community-reported support needs with verified resources, without promising care that is not available.' },
]

function CountUp({ value, precision = 0, suffix = '' }) {
  const [shown, setShown] = useState(null)
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  useEffect(() => {
    if (!Number.isFinite(value) || reducedMotion) return undefined
    let frame
    const start = performance.now()
    const initial = 0
    const animate = (now) => {
      const progress = Math.min(1, (now - start) / 650)
      const current = initial + (value - initial) * progress
      setShown(Math.round(current * (10 ** precision)) / (10 ** precision))
      if (progress < 1) frame = window.requestAnimationFrame(animate)
    }
    frame = window.requestAnimationFrame(animate)
    return () => window.cancelAnimationFrame(frame)
  }, [precision, reducedMotion, value])
  const current = reducedMotion || shown === null ? value : shown
  return <>{Number.isFinite(current) ? `${current.toLocaleString(undefined, { minimumFractionDigits: precision, maximumFractionDigits: precision })}${suffix}` : strings.home.noData}</>
}

function LocalityGauge({ point, demo }) {
  const locality = point.locality
  const need = locality.need || {}
  const available = need.status === 'OK' && Number.isFinite(need.smoothedRate)
  const fraction = available ? Math.max(0, Math.min(1, need.smoothedRate)) : 0
  const circumference = 2 * Math.PI * 22
  const href = `/map?locality=${encodeURIComponent(locality.name)}&demo=${demo ? '1' : '0'}`
  const label = available ? `${locality.name}, ${Math.round(fraction * 100)} percent unmet need` : `${locality.name}, ${strings.home.notEnoughData}`
  return <Link to={href} className={`home-gauge${need.band === 'CRITICAL' && available ? ' is-critical' : ''}`} style={{ left: `${point.x}%`, top: `${point.y}%`, '--gauge-color': available ? needColor(need.smoothedRate) : '#87939e' }} aria-label={label} title={locality.name}>
    <svg viewBox="0 0 52 52" aria-hidden="true"><circle className="home-gauge-track" cx="26" cy="26" r="22"/><circle className={`home-gauge-value${need.confidence === 'LOW' ? ' is-low-confidence' : ''}${!available ? ' is-no-data' : ''}`} cx="26" cy="26" r="22" strokeDasharray={available ? `${circumference * fraction} ${circumference}` : `0 ${circumference}`}/><text x="26" y="27" dominantBaseline="middle" textAnchor="middle">{available ? `${Math.round(fraction * 100)}%` : '–'}</text></svg>
    <span>{locality.name}</span>
  </Link>
}

function Constellation({ localities, isPending, isError, onRetry, includeDemo }) {
  const canvasRef = useRef(null)
  const [size, setSize] = useState({ width: 360, height: 310 })
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver(([entry]) => setSize({ width: entry.contentRect.width, height: entry.contentRect.height }))
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [])
  const points = useMemo(() => buildConstellationPoints(localities, size.width, size.height), [localities, size])
  const staticDots = Array.from({ length: 6 }, (_, index) => ({ left: `${15 + (index % 3) * 33}%`, top: `${25 + Math.floor(index / 3) * 48}%` }))
  return <div className="home-constellation-card">
    <div className="home-constellation-heading"><span><i/> {strings.home.liveConstellation}</span>{includeDemo && <DemoChip/>}</div>
    <div ref={canvasRef} className={`home-constellation${isPending && !localities.length ? ' is-loading' : ''}`} aria-label={strings.home.constellationLabel}>
      <svg className="home-constellation-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d={points.length > 1 ? `M ${points.map(({ x, y }) => `${x} ${y}`).join(' L ')}` : 'M 12 25 L 50 52 L 86 31 M 20 80 L 76 73'} /></svg>
      {isPending && !localities.length ? staticDots.map((style, index) => <i className="home-gauge-skeleton" style={style} key={index}/>) : isError && !localities.length ? staticDots.map((style, index) => <i className="home-gauge-neutral" style={style} key={index}/>) : points.map((point) => <LocalityGauge point={point} demo={includeDemo} key={point.locality.name}/>) }
    </div>
    <p className="home-constellation-caption">{isError ? <>{strings.home.liveUnavailable} <button type="button" onClick={onRetry}>{strings.retry}</button></> : strings.home.constellationCaption}</p>
  </div>
}

export default function HomePage() {
  const { includeDemo } = useDemo()
  const summary = useSummary(includeDemo)
  const localities = useLocalities(includeDemo)
  const trends = useAllTrends(12, includeDemo)
  const impact = useImpactFeed(includeDemo)
  const places = localities.data || []
  const tour = buildPresentTour(places, trends.data?.localities || [], null, false)
  const priority = places.find((item) => item.need?.status === 'OK' && Number.isFinite(item.need.smoothedRate))
  const priorityTrend = trends.data?.localities?.find((item) => item.locality.toLowerCase() === priority?.name.toLowerCase())
  const topBarriers = Object.entries(priority?.need?.barrierShares || {}).sort((a, b) => b[1] - a[1]).slice(0, 2)
  const latestImpact = [...(impact.data || [])].sort((a, b) => (b.campDate || '').localeCompare(a.campDate || ''))[0]
  const kpis = homeKpis(summary.data)
  const presentHref = `/map?tour=1&demo=${includeDemo ? '1' : '0'}`
  const presentDisabled = !localities.isPending && !localities.isError && tour.disabled

  return <>
    <section className="hero-section home-hero">
      <div className="hero-inner page-shell">
        <div className="hero-copy">
          <span className="eyebrow"><span className="eyebrow-dot"/> {strings.home.eyebrow}</span>
          <h1>{strings.home.headline}<span className="hero-title-sub">{strings.home.promise}</span></h1>
          <p className="hero-description">{strings.home.description}</p>
          <div className="hero-actions">
            <Link className="button button-primary button-large" to="/map">{strings.home.explore}<ArrowRight size={17}/></Link>
            <Link className="button button-secondary button-large" to="/survey">{strings.home.shareExperience}</Link>
            {presentDisabled ? <button type="button" className="button button-text button-large" disabled title={tour.message}>{strings.home.present}</button> : <Link className="button button-text button-large" to={presentHref}>{strings.home.present}</Link>}
          </div>
          {presentDisabled && <p className="home-tour-disabled" role="status">{tour.message}</p>}
        </div>
        <Constellation localities={places} isPending={localities.isPending} isError={localities.isError} onRetry={() => localities.refetch()} includeDemo={includeDemo}/>
      </div>
    </section>

    <section className="stats-section" aria-label={strings.home.liveSummary}>
      <div className="stats-strip-heading page-shell"><span className="eyebrow">{strings.home.liveSummary}</span>{includeDemo && <DemoChip/>}<WakingUpMessage isPending={summary.isPending || localities.isPending || trends.isPending || impact.isPending}/></div>
      <div className="page-shell stats-grid home-stats-grid">
        {summary.isPending ? kpis.map((item) => <div className="stat-item" key={item.key}><span className="stat-label">{item.label}</span><span className="stat-skeleton" aria-label={strings.home.loading}/></div>) : summary.isError && !summary.data ? <div className="stats-message" role="alert">{strings.home.summaryUnavailable} <button type="button" onClick={() => summary.refetch()}>{strings.retry}</button></div> : kpis.map((item) => <div className="stat-item" key={item.key}><span className="stat-label">{item.label}</span><span className="stat-value">{item.value === null ? (item.honestEmpty || strings.home.noData) : item.key === 'need' ? <CountUp value={item.value * 100} precision={1} suffix="%"/> : typeof item.value === 'number' ? <CountUp value={item.value}/> : item.value}</span></div>)}
      </div>
    </section>

    {priority && <section className="section-block page-shell home-focus-section"><article className="home-focus-card"><div><span className="eyebrow">{strings.home.todaysFocus}</span><h2>{priority.name}</h2><p>{topBarriers.length ? topBarriers.map(([barrier]) => barrierLabel(barrier)).join(' · ') : strings.home.noBarrierReports}</p><span className="home-trend-badge">{Number.isFinite(priorityTrend?.change4w) ? `${priorityTrend.change4w > 0 ? strings.home.up : priorityTrend.change4w < 0 ? strings.home.down : ''} ${Math.abs(priorityTrend.change4w * 100).toFixed(1)} ${strings.home.pointsInFourWeeks}` : strings.home.noTrendData}</span></div><Link className="button button-secondary" to={`/map?locality=${encodeURIComponent(priority.name)}&demo=${includeDemo ? '1' : '0'}`}>{strings.home.openOnMap}<ArrowRight size={16}/></Link></article></section>}

    <section className="section-block page-shell">
      <div className="section-heading"><span className="eyebrow">{strings.home.howEyebrow}</span><h2>{strings.home.howTitle}</h2><p>{strings.home.howDescription}</p></div>
      <div className="workflow-grid">{workflow.map(({ icon: Icon, title, text }, index) => <article className="workflow-step home-workflow-step" key={title}><div className="home-workflow-icon"><Icon size={20}/><span>{String(index + 1).padStart(2, '0')}</span></div><h3>{title}</h3><p>{text}</p></article>)}</div>
    </section>

    {latestImpact && <section className="section-block page-shell home-impact-teaser"><article><div><span className="eyebrow">{strings.home.communityOutcome}</span><h2>{strings.home.youSaidWeDid}</h2><p><strong>{latestImpact.title}</strong> · {latestImpact.locality} · {impactStatusLabel(latestImpact.impactStatus)}</p></div><Link className="button button-secondary" to={`/impact?demo=${includeDemo ? '1' : '0'}`}>{strings.home.seeImpact}<ArrowRight size={16}/></Link></article></section>}

    <section className="section-block page-shell">
      <div className="section-heading"><span className="eyebrow">{strings.home.toolkitEyebrow}</span><h2>{strings.home.toolkitTitle}</h2><p>{strings.home.toolkitDescription}</p></div>
      <div className="innovation-grid">{innovations.map(({ icon: Icon, title, text }) => <article className="innovation-card" key={title}><span className="innovation-icon"><Icon size={22}/></span><h3>{title}</h3><p>{text}</p><Link to="/map" className="card-link">{strings.home.explorePlatform}<ArrowRight size={16}/></Link></article>)}</div>
    </section>

    <section className="section-block page-shell"><div className="privacy-banner"><span className="privacy-icon"><ShieldCheck size={21}/></span><div><strong>{strings.home.privacyTitle}</strong><p>{strings.home.privacyText}</p></div><ShieldCheck className="privacy-shield" size={25}/></div></section>
  </>
}
