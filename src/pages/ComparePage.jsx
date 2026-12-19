import { useEffect, useState } from 'react'
import { ArrowRight, GitCompareArrows } from 'lucide-react'
import { getV2Compare, getV2Localities } from '../api/client.js'

function formatRate(rate) {
  return typeof rate === 'number' && Number.isFinite(rate) ? `${(rate * 100).toFixed(1)}%` : '—'
}

function ComparisonCard({ locality }) {
  const need = locality.need || {}
  const context = locality.context || {}
  const barrierShares = Object.entries(need.barrierShares || {})
  const reportedFacilities = Object.entries(context.reportedFacilities || {})
  return (
    <article className="comparison-card">
      <header className="comparison-card-header">
        <div><span className="eyebrow">Community profile</span><h2>{locality.name}</h2></div>
        <span className="comparison-band">{need.band || need.status || 'No estimate'}</span>
      </header>
      <div className="comparison-summary">
        <span>{need.status || 'Status unavailable'}</span>
        <span>{need.count ?? 0} responses</span>
        <span>{need.confidence ? `${need.confidence} confidence` : 'Confidence unavailable'}</span>
      </div>
      {need.status === 'INSUFFICIENT_DATA' && <p className="sparse-data-note">There is not enough survey data to estimate a reliable unmet-need rate for this locality.</p>}
      <div className="need-comparison-grid">
        <div><span>Smoothed unmet-need rate</span><strong>{formatRate(need.smoothedRate)}</strong></div>
        <div><span>Raw rate</span><strong>{formatRate(need.rawRate)}</strong></div>
        <div><span>Confidence interval</span><strong>{formatRate(need.ciLow)} – {formatRate(need.ciHigh)}</strong></div>
        <div><span>Effective sample size</span><strong>{need.effectiveN ?? '—'}</strong></div>
        <div><span>Average travel minutes</span><strong>{need.avgTravelMinutes ?? '—'}</strong></div>
        <div><span>Coordinates</span><strong>{locality.latitude ?? '—'}, {locality.longitude ?? '—'}</strong></div>
      </div>
      {barrierShares.length > 0 && <div className="comparison-detail"><h3>Barrier shares</h3><div className="tag-list">{barrierShares.map(([barrier, share]) => <span className="gap-tag" key={barrier}>{barrier.replaceAll('_', ' ')} · {formatRate(share)}</span>)}</div></div>}
      <div className="comparison-detail">
        <h3>Community context</h3>
        <div className="need-comparison-grid">
          <div><span>Respondents</span><strong>{context.respondentCount ?? '—'}</strong></div>
          <div><span>Context status</span><strong>{context.status || '—'}</strong></div>
          <div><span>Awareness gap share</span><strong>{formatRate(context.awarenessGapShare)}</strong></div>
          <div><span>No facility reported</span><strong>{formatRate(context.noFacilityReportedShare)}</strong></div>
          <div><span>Average travel minutes</span><strong>{context.avgTravelMinutes ?? '—'}</strong></div>
        </div>
        {context.topSupportRequests?.length > 0 && <p className="need-context-note">Top support requests: {context.topSupportRequests.map((item) => `${item.supportPreference} (${formatRate(item.share)})`).join(', ')}</p>}
        {reportedFacilities.length > 0 && <p className="need-context-note">Reported facilities: {reportedFacilities.map(([facility, share]) => `${facility} (${formatRate(share)})`).join(', ')}</p>}
      </div>
    </article>
  )
}

export default function ComparePage() {
  const [localityOptions, setLocalityOptions] = useState([])
  const [selected, setSelected] = useState([])
  const [results, setResults] = useState([])
  const [includeDemo, setIncludeDemo] = useState(false)
  const [loadingOptions, setLoadingOptions] = useState(true)
  const [loadingResults, setLoadingResults] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getV2Localities({ includeDemo }).then((data) => {
      if (active) setLocalityOptions(data)
    }).catch((requestError) => {
      if (active) setError(requestError.message || 'Unable to load locality options.')
    })
      .finally(() => { if (active) setLoadingOptions(false) })
    return () => { active = false }
  }, [includeDemo])

  function toggleLocality(name) {
    setError('')
    setResults([])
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
      const data = await getV2Compare(selected, { includeDemo })
      setResults(data)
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
        <div className="locality-picker">{localityOptions.map((item) => (
          <label className={selected.includes(item.name) ? 'is-selected' : ''} key={item.name}>
            <input type="checkbox" checked={selected.includes(item.name)} onChange={() => toggleLocality(item.name)} disabled={!selected.includes(item.name) && selected.length >= 4} />
            <span>{item.name}</span>
          </label>
        ))}</div>
        <div className="compare-picker-footer">
          <label className="dashboard-demo-toggle"><input type="checkbox" checked={includeDemo} onChange={(event) => { setIncludeDemo(event.target.checked); setLoadingOptions(true); setError(''); setResults([]) }} /><span>Include demo data</span></label>
          <button type="submit" className="button button-primary" disabled={loadingResults || selected.length < 2 || selected.length > 4}>{loadingResults ? 'Comparing…' : 'Compare selected'} <ArrowRight size={16} /></button>
        </div>
      </form>
      {error && <div className="inline-alert" role="alert">{error}</div>}
      {loadingResults ? <div className="loading-panel" role="status">Loading locality comparison…</div> : results.length > 0 ? (
        <>
          <div className="comparison-results-heading"><div><span className="eyebrow">Live comparison</span><h2>{results.length} localities</h2></div><p>Rates describe reported community patterns; low response counts should be interpreted carefully.</p></div>
          <div className="comparison-cards-grid">{results.map((locality) => <ComparisonCard key={locality.name} locality={locality} />)}</div>
          <p className="map-disclaimer">Unmet-need estimates are based on community responses and are not clinical assessments. Review response counts and confidence before comparing localities.</p>
        </>
      ) : <div className="empty-panel compare-empty"><span className="eyebrow">Compare localities</span><h2>{selected.length >= 2 ? 'No locality comparison data' : 'Choose communities to begin'}</h2><p>{selected.length >= 2 ? 'The backend returned no comparison records for this selection.' : 'Select two to four localities above, then compare unmet-need rates, confidence, counts, and community context.'}</p></div>}
    </section>
  )
}
