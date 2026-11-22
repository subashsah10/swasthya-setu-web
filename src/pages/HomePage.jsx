import { useEffect, useState } from 'react'
import { ArrowDownRight, ArrowRight, BarChart3, HeartHandshake, MapPinned, ShieldCheck, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getSummary } from '../api/client.js'

const workflow = [
  ['01', 'Anonymous Survey', 'Community members share access barriers without submitting identifying information.'],
  ['02', '6-Factor CHGS', 'Responses are summarized into a transparent Community Health Gap Score.'],
  ['03', 'Hyperlocal Gap Map', 'Locality-level patterns help partners see where needs are concentrated.'],
  ['04', 'Need-to-Resource Matching', 'Reported needs are connected with verified community resources when available.'],
]

const innovations = [
  { icon: BarChart3, title: 'Community Health Gap Score', text: 'A six-factor view of reported needs, accessibility, affordability, transportation, resource shortage, and awareness.' },
  { icon: MapPinned, title: 'Hyperlocal Gap Map', text: 'A locality-first view that helps planners prioritize areas while making confidence and data gaps visible.' },
  { icon: HeartHandshake, title: 'Need-to-Resource Recommendation', text: 'Connect community-reported support needs with verified resources, without promising care that is not available.' },
]

export default function HomePage() {
  const [summary, setSummary] = useState(null)
  const [summaryState, setSummaryState] = useState('loading')

  useEffect(() => {
    const controller = new AbortController()
    getSummary({ signal: controller.signal }).then((data) => {
      setSummary(data)
      setSummaryState('ready')
    }).catch((error) => {
      if (error.name !== 'AbortError') setSummaryState('error')
    })
    return () => controller.abort()
  }, [])

  const totalSubmissions = summary?.totals?.approvedReports ?? summary?.totals?.reports
  const stats = [
    { label: 'Total valid submissions', value: totalSubmissions },
    { label: 'Localities mapped', value: summary?.localityCount },
    { label: 'Verified resources', value: summary?.verifiedResourceCount },
    { label: 'Top reported concern', value: summary?.topConcern },
  ]

  return (
    <>
      <section className="hero-section">
        <div className="hero-inner page-shell">
          <div className="hero-copy">
            <span className="eyebrow"><span className="eyebrow-dot" /> Community insight. Better planning.</span>
            <h1>SwasthyaSetu<span className="hero-title-sub">Community Healthcare Needs &amp; Accessibility Mapping System</span></h1>
            <p className="hero-description">A shared view of healthcare access gaps—built from community voices and designed to support thoughtful, local action.</p>
            <blockquote>“We are not diagnosing people. We are understanding communities.”</blockquote>
            <div className="hero-actions">
              <Link className="button button-primary button-large" to="/survey">Submit Community Survey <ArrowRight size={17} /></Link>
              <Link className="button button-secondary button-large" to="/map">Explore Healthcare Map</Link>
              <Link className="button button-text button-large" to="/resources">Find Healthcare Resources <ArrowDownRight size={16} /></Link>
            </div>
          </div>
          <div className="hero-visual" aria-hidden="true">
            <div className="visual-orbit orbit-one" />
            <div className="visual-orbit orbit-two" />
            <div className="visual-card visual-card-main">
              <span className="visual-card-kicker"><span className="status-dot" /> Community signal</span>
              <div className="visual-map">
                <span className="map-path path-one" /><span className="map-path path-two" />
                <span className="map-point point-one" /><span className="map-point point-two" /><span className="map-point point-three" />
                <span className="map-center"><HeartHandshake size={30} /></span>
              </div>
              <span className="visual-card-caption">Listening across localities</span>
            </div>
            <div className="floating-note note-top"><ShieldCheck size={18} /><span><strong>Privacy first</strong><small>Anonymous by design</small></span></div>
            <div className="floating-note note-bottom"><Sparkles size={18} /><span><strong>Actionable insight</strong><small>Community-led planning</small></span></div>
          </div>
        </div>
      </section>

      <section className="stats-section" aria-label="Live platform summary">
        <div className="page-shell stats-grid">
          {stats.map((stat) => (
            <div className="stat-item" key={stat.label}>
              <span className="stat-label">{stat.label}</span>
              {summaryState === 'loading' ? <span className="stat-skeleton" aria-label="Loading" /> :
                summaryState === 'error' ? <span className="stat-value stat-muted">Unavailable</span> :
                  <span className={`stat-value ${typeof stat.value === 'string' ? 'stat-text-value' : ''}`}>{stat.value ?? 'No data yet'}</span>}
            </div>
          ))}
          {summaryState === 'error' && <p className="stats-message" role="status">Live summary is temporarily unavailable. Please try again later.</p>}
        </div>
      </section>

      <section className="section-block page-shell">
        <div className="section-heading">
          <span className="eyebrow">From listening to local action</span>
          <h2>How it works</h2>
          <p>Four connected steps turn anonymous community feedback into a clearer planning picture.</p>
        </div>
        <div className="workflow-grid">
          {workflow.map(([number, title, text], index) => (
            <article className="workflow-step" key={number}>
              <div className="step-marker"><span>{number}</span>{index < workflow.length - 1 && <span className="step-line" />}</div>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section-block innovation-section">
        <div className="page-shell">
          <div className="section-heading">
            <span className="eyebrow">A practical planning toolkit</span>
            <h2>Core innovations</h2>
            <p>Purpose-built to make reported needs easier to understand and act on responsibly.</p>
          </div>
          <div className="innovation-grid">
            {innovations.map(({ icon: Icon, title, text }) => (
              <article className="innovation-card" key={title}>
                <span className="innovation-icon"><Icon size={22} /></span>
                <h3>{title}</h3>
                <p>{text}</p>
                <Link to="/map" aria-label={`Explore ${title}`} className="card-link">Explore the platform <ArrowRight size={16} /></Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section-block page-shell sdg-section">
        <div className="sdg-intro">
          <span className="eyebrow">Our contribution</span>
          <h2>Aligned with a healthier, fairer future.</h2>
          <p>SwasthyaSetu supports better-informed local planning. It does not replace public services or guarantee health outcomes.</p>
        </div>
        <div className="sdg-cards">
          <article className="sdg-card sdg-primary"><span>SDG 3 · PRIMARY</span><h3>Good Health &amp; Well-being</h3><p>Supports visibility of community healthcare access needs.</p></article>
          <article className="sdg-card"><span>SDG 2</span><h3>Zero Hunger</h3><p>Can surface reported nutrition support needs for local planning.</p></article>
          <article className="sdg-card"><span>SDG 5</span><h3>Gender Equality</h3><p>Includes visibility into women's healthcare service needs.</p></article>
          <article className="sdg-card"><span>SDG 10</span><h3>Reduced Inequalities</h3><p>Helps highlight differences in access across localities.</p></article>
        </div>
      </section>
    </>
  )
}
