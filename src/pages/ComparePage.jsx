import { useEffect, useMemo, useState } from 'react'
import {
  Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { ArrowRight, GitCompareArrows } from 'lucide-react'
import { apiRequest, getLocalities, queryString, unwrapCollection } from '../api/client.js'

const factors = [
  ['needs', 'Needs'],
  ['accessibility', 'Accessibility'],
  ['affordability', 'Affordability'],
  ['transportation', 'Transportation'],
  ['resourceShortage', 'Resource shortage'],
  ['awareness', 'Awareness'],
]

function scoreColor(score) {
  if (score <= 25) return '#198754'
  if (score <= 50) return '#d49a10'
  if (score <= 75) return '#e47823'
  return '#d74444'
}

function ComparisonCard({ locality }) {
  const score = Math.max(0, Math.min(100, Number(locality.chgsScore) || 0))
  const color = scoreColor(score)
  const matched = (locality.matchedResources || []).filter((resource) => resource.name || resource.resourceName || resource.id)
  return (
    <article className="comparison-card">
      <header className="comparison-card-header">
        <div><span className="eyebrow">Community profile</span><h2>{locality.name}</h2></div>
        <div className="score-gauge" style={{ background: `conic-gradient(${color} ${score}%, #e7eef0 0)` }} aria-label={`CHGS score ${score} out of 100`}>
          <span><strong>{score}</strong><small>CHGS</small></span>
        </div>
      </header>
      <div className="comparison-summary">
        <span className="comparison-band" style={{ color, backgroundColor: `${color}15` }}>{locality.gapBand || 'Gap band unavailable'}</span>
        <span>{locality.responseCount ?? 0} responses</span>
        {locality.lowConfidence && <span className="tiny-badge confidence-badge">Low confidence</span>}
        {locality.demoData && <span className="tiny-badge demo-badge">Demo data</span>}
      </div>
      <div className="comparison-factor-list"><h3>Six factor scores</h3>{factors.map(([key, label]) => {
        const value = Number(locality.factorScores?.[key]) || 0
        return <div key={key} className="comparison-factor"><span>{label}</span><span className="comparison-track"><i style={{ width: `${value}%`, background: color }} /></span><strong>{value}</strong></div>
      })}</div>
      {locality.detectedGaps?.length > 0 && <div className="comparison-detail"><h3>Detected gaps</h3><div className="tag-list">{locality.detectedGaps.map((gap) => <span className="gap-tag" key={gap}>{gap}</span>)}</div></div>}
      <div className="comparison-detail comparison-concerns"><div><span>Top concern</span><strong>{locality.topConcern || 'Not enough responses yet'}</strong></div><div><span>Top support</span><strong>{locality.topSupport || 'Not enough responses yet'}</strong></div></div>
      <div className="comparison-detail"><h3>Matched verified resources</h3>{matched.length ? <ul className="matched-list">{matched.map((resource, index) => <li key={resource.id || index}>{resource.name || resource.resourceName || resource.recommendation}</li>)}</ul> : <p className="review-notice">No verified matching resource currently available — flagged for admin review.</p>}</div>
    </article>
  )
}

export default function ComparePage() {
  const [localityOptions, setLocalityOptions] = useState([])
  const [selected, setSelected] = useState([])
  const [results, setResults] = useState([])
  const [includeDemo, setIncludeDemo] = useState(true)
  const [loadingOptions, setLoadingOptions] = useState(true)
  const [loadingResults, setLoadingResults] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getLocalities().then((data) => { if (active) setLocalityOptions(data) }).catch((requestError) => {
      if (active) setError(requestError.message || 'Unable to load locality options.')
    })
      .finally(() => { if (active) setLoadingOptions(false) })
    return () => { active = false }
  }, [])

  const chartData = useMemo(() => factors.map(([key, factor]) => {
    const row = { factor }
    results.forEach((locality) => { row[locality.name] = Number(locality.factorScores?.[key]) || 0 })
    return row
  }), [results])

  function toggleLocality(name) {
    setError('')
    if (selected.includes(name)) {
      setSelected(selected.filter((item) => item !== name))
    } else if (selected.length >= 4) {
      setError('Choose no more than four localities to compare.')
    } else {
      setSelected([...selected, name])
    }
  }

  async function compareLocalities(event) {
    event.preventDefault()
    if (selected.length < 2 || selected.length > 4) {
      setError('Select between two and four localities.')
      return
    }
    setLoadingResults(true)
    setError('')
    try {
      const query = queryString({ localities: selected.join(','), includeDemo })
      const response = await apiRequest(`/api/analytics/compare${query}`)
      setResults(unwrapCollection(response))
    } catch (requestError) {
      setError(requestError.message || 'Unable to compare the selected localities.')
      setResults([])
    } finally {
      setLoadingResults(false)
    }
  }

  return (
    <section className="page-shell page-section compare-page">
      <header className="page-heading">
        <span className="eyebrow">Locality-level insights</span>
        <h1>Compare communities</h1>
        <p>Compare reported gap indicators side by side to support transparent, context-aware planning.</p>
      </header>
      <form className="compare-picker-card" onSubmit={compareLocalities}>
        <div className="compare-picker-heading"><span className="compare-icon"><GitCompareArrows size={20} /></span><div><h2>Select 2–4 localities</h2><p>{loadingOptions ? 'Loading live locality data…' : `${selected.length} selected`}</p></div></div>
        {includeDemo && <div className="demo-included-banner compact-banner">Demo Data Included</div>}
        <div className="locality-picker">{localityOptions.map((item) => (
          <label className={selected.includes(item.name) ? 'is-selected' : ''} key={item.name}>
            <input type="checkbox" checked={selected.includes(item.name)} onChange={() => toggleLocality(item.name)} disabled={!selected.includes(item.name) && selected.length >= 4} />
            <span>{item.name}</span>
            {item.demoData && <small>Demo</small>}
          </label>
        ))}</div>
        <div className="compare-picker-footer">
          <label className="dashboard-demo-toggle"><input type="checkbox" checked={includeDemo} onChange={(event) => setIncludeDemo(event.target.checked)} /><span>Include Demo Data</span></label>
          <button type="submit" className="button button-primary" disabled={loadingResults || selected.length < 2 || selected.length > 4}>{loadingResults ? 'Comparing…' : 'Compare selected'} <ArrowRight size={16} /></button>
        </div>
      </form>
      {error && <div className="inline-alert" role="alert">{error}</div>}
      {loadingResults ? <div className="loading-panel" role="status">Loading locality comparison…</div> : results.length > 0 ? (
        <>
          <div className="comparison-results-heading"><div><span className="eyebrow">Live comparison</span><h2>{results.length} localities</h2></div><p>Scores describe reported community patterns; low response counts should be interpreted carefully.</p></div>
          <div className="comparison-cards-grid">{results.map((locality) => <ComparisonCard key={locality.name} locality={locality} />)}</div>
          <article className="chart-card comparison-chart-card"><h2>Six-factor score comparison</h2><div className="chart-frame">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 15, left: -15, bottom: 10 }}>
                <CartesianGrid stroke="#e9eff1" vertical={false} />
                <XAxis dataKey="factor" tick={{ fontSize: 10, fill: '#71828b' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#71828b' }} />
                <Tooltip /><Legend />
                {results.map((locality, index) => <Bar key={locality.name} dataKey={locality.name} fill={['#0f766e', '#e47823', '#3875be', '#905eb0'][index]} radius={[4, 4, 0, 0]} maxBarSize={30} />)}
              </BarChart>
            </ResponsiveContainer>
          </div></article>
          <p className="map-disclaimer">Community Health Gap Scores are planning indicators—not clinical assessments. Comparisons depend on the volume and recency of community responses.</p>
        </>
      ) : <div className="empty-panel compare-empty"><span className="eyebrow">Compare localities</span><h2>Choose communities to begin</h2><p>Select two to four localities above, then compare their CHGS scores, factor breakdowns, and reported needs.</p></div>}
    </section>
  )
}
