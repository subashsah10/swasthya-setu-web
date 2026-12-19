import { useEffect, useState } from 'react'
import { Download, RotateCw } from 'lucide-react'
import { apiRequest, getV2Localities, getV2LocalityTrend, getV2Summary, queryString } from '../api/client.js'
import { useAuth } from '../context/useAuth.js'

function formatRate(rate) {
  return typeof rate === 'number' && Number.isFinite(rate) ? `${(rate * 100).toFixed(1)}%` : '—'
}

function formatChange(change) {
  if (typeof change !== 'number' || !Number.isFinite(change)) return 'Not available'
  const percentagePoints = change * 100
  return `${percentagePoints > 0 ? '+' : ''}${percentagePoints.toFixed(1)} percentage points`
}

function displayLabel(value) {
  return value ? String(value).replaceAll('_', ' ') : 'Not available'
}

function TrendChart({ series, selectedIndex }) {
  const points = series.map((point, index) => ({ ...point, sourceIndex: index }))
    .filter((point) => typeof point.smoothedRate === 'number' && Number.isFinite(point.smoothedRate))
  if (!points.length) return <div className="chart-empty">No numeric trend points are available for this locality.</div>

  const values = points.flatMap((point) => [point.smoothedRate, point.ciLow, point.ciHigh])
    .filter((value) => typeof value === 'number' && Number.isFinite(value))
  const padding = Math.max((Math.max(...values) - Math.min(...values)) * 0.15, 0.02)
  const minRate = Math.max(0, Math.min(...values) - padding)
  const maxRate = Math.min(1, Math.max(...values) + padding)
  const width = 720
  const height = 220
  const inset = 24
  const range = maxRate - minRate || 1
  const x = (index) => inset + index * ((width - inset * 2) / Math.max(points.length - 1, 1))
  const y = (rate) => height - inset - ((rate - minRate) / range) * (height - inset * 2)
  const line = points.map((point, index) => `${index ? 'L' : 'M'} ${x(index)} ${y(point.smoothedRate)}`).join(' ')
  const hasIntervals = points.every((point) =>
    typeof point.ciLow === 'number' && Number.isFinite(point.ciLow)
    && typeof point.ciHigh === 'number' && Number.isFinite(point.ciHigh))
  const intervalArea = hasIntervals
    ? [
      ...points.map((point, index) => `${x(index)},${y(point.ciHigh)}`),
      ...points.map((point, index) => {
        const reverseIndex = points.length - index - 1
        return `${x(reverseIndex)},${y(points[reverseIndex].ciLow)}`
      }),
    ].join(' ')
    : ''

  return (
    <div className="dashboard-trend-chart">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="12-week smoothed unmet-need trend">
        {hasIntervals && <polygon points={intervalArea} fill="#0f766e" fillOpacity=".13" />}
        <path d={line} fill="none" stroke="#0f766e" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {points.map((point, index) => (
          <circle
            key={point.date}
            cx={x(index)}
            cy={y(point.smoothedRate)}
            r={point.sourceIndex === selectedIndex ? '7' : '4'}
            fill={point.sourceIndex === selectedIndex ? '#e47823' : '#0f766e'}
          >
            <title>{point.date}: {formatRate(point.smoothedRate)}, {formatRate(point.ciLow)}–{formatRate(point.ciHigh)}, {point.responseCount ?? '—'} responses</title>
          </circle>
        ))}
      </svg>
      <div className="trend-chart-labels"><span>{points[0].date}</span><span>{points[points.length - 1].date}</span></div>
    </div>
  )
}

function LocalityBreakdown({ locality }) {
  const need = locality.need || {}
  const context = locality.context || {}
  const barrierShares = Object.entries(need.barrierShares || {})
  const supportRequests = context.topSupportRequests || []

  return (
    <article className="chart-card dashboard-locality-card">
      <div className="dashboard-section-heading">
        <div><span className="eyebrow">Selected locality</span><h2>{locality.name}</h2></div>
        <span className={`need-status-badge ${need.status === 'INSUFFICIENT_DATA' ? 'is-sparse' : ''}`}>
          {displayLabel(need.band || need.status)}
        </span>
      </div>
      {need.status === 'INSUFFICIENT_DATA' && <p className="sparse-data-note">There is not enough survey data to estimate a reliable unmet-need rate. Treat this locality as sparse, not as zero need.</p>}

      <div className="dashboard-need-grid">
        <div><span>Status</span><strong>{displayLabel(need.status)}</strong></div>
        <div><span>Responses</span><strong>{need.count ?? '—'}</strong></div>
        <div><span>Effective sample size</span><strong>{need.effectiveN ?? '—'}</strong></div>
        <div><span>Smoothed unmet-need rate</span><strong>{formatRate(need.smoothedRate)}</strong></div>
        <div><span>Confidence interval</span><strong>{formatRate(need.ciLow)} – {formatRate(need.ciHigh)}</strong></div>
        <div><span>Confidence</span><strong>{displayLabel(need.confidence)}</strong></div>
        <div><span>Band</span><strong>{displayLabel(need.band)}</strong></div>
        <div><span>Average travel minutes</span><strong>{need.avgTravelMinutes ?? '—'}</strong></div>
      </div>

      <div className="dashboard-context-section">
        <h3>Community context</h3>
        <div className="dashboard-need-grid">
          <div><span>Respondents</span><strong>{context.respondentCount ?? '—'}</strong></div>
          <div><span>Context status</span><strong>{displayLabel(context.status)}</strong></div>
          <div><span>Awareness gap share</span><strong>{formatRate(context.awarenessGapShare)}</strong></div>
          <div><span>No facility reported</span><strong>{formatRate(context.noFacilityReportedShare)}</strong></div>
        </div>
        {supportRequests.length > 0 && (
          <div className="dashboard-data-list">
            <h4>Top support requests</h4>
            <div className="tag-list">{supportRequests.map((item) => (
              <span className="gap-tag" key={item.supportPreference}>
                {displayLabel(item.supportPreference)} · {formatRate(item.share)}
              </span>
            ))}</div>
          </div>
        )}
      </div>

      {barrierShares.length > 0 && (
        <div className="dashboard-data-list">
          <h3>Barrier shares</h3>
          <div className="tag-list">{barrierShares.map(([barrier, share]) => (
            <span className="gap-tag" key={barrier}>{displayLabel(barrier)} · {formatRate(share)}</span>
          ))}</div>
        </div>
      )}
    </article>
  )
}

export default function DashboardPage() {
  const { user } = useAuth()
  const [includeDemo, setIncludeDemo] = useState(false)
  const [summary, setSummary] = useState(null)
  const [summaryState, setSummaryState] = useState('loading')
  const [localities, setLocalities] = useState([])
  const [localitiesState, setLocalitiesState] = useState('loading')
  const [selectedName, setSelectedName] = useState('')
  const [trend, setTrend] = useState(null)
  const [trendState, setTrendState] = useState('idle')
  const [trendError, setTrendError] = useState('')
  const [selectedTrendIndex, setSelectedTrendIndex] = useState(0)
  const [refreshKey, setRefreshKey] = useState(0)
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState('')
  const [error, setError] = useState('')
  const canExport = user && ['NGO', 'ADMIN'].includes(user.role)

  useEffect(() => {
    let active = true
    getV2Summary({ includeDemo }).then((data) => {
      if (!active) return
      setSummary(data)
      setSummaryState('ready')
    }).catch((requestError) => {
      if (!active) return
      setError(requestError.message || 'Unable to load the v2 analytics summary.')
      setSummaryState('error')
    })
    return () => { active = false }
  }, [includeDemo, refreshKey])

  useEffect(() => {
    let active = true
    getV2Localities({ includeDemo }).then((data) => {
      if (!active) return
      setLocalities(data)
      setLocalitiesState('ready')
      setSelectedName((current) => data.some((locality) => locality.name === current)
        ? current
        : data[0]?.name || '')
      setTrendState(data.length ? 'loading' : 'idle')
    }).catch((requestError) => {
      if (!active) return
      setError(requestError.message || 'Unable to load locality analytics.')
      setLocalitiesState('error')
    })
    return () => { active = false }
  }, [includeDemo, refreshKey])

  useEffect(() => {
    let active = true
    if (!selectedName) return () => { active = false }
    getV2LocalityTrend(selectedName, { weeks: 12, includeDemo }).then((data) => {
      if (!active) return
      const series = [...(data.series || [])].sort((a, b) => a.date.localeCompare(b.date))
      setTrend({ ...data, series })
      setSelectedTrendIndex(Math.max(0, series.length - 1))
      setTrendState(series.length ? 'ready' : 'empty')
      setTrendError('')
    }).catch((requestError) => {
      if (!active) return
      setTrendError(requestError.message || 'Unable to load the locality trend.')
      setTrendState('error')
    })
    return () => { active = false }
  }, [selectedName, includeDemo, refreshKey])

  const selectedLocality = localities.find((locality) => locality.name === selectedName)
  const series = trend?.series || []
  const selectedWeek = series[selectedTrendIndex]
  const kpis = [
    { label: 'Localities mapped', value: summary?.localityCount },
    { label: 'Survey responses', value: summary?.responseCount },
    { label: 'City-wide unmet need', value: formatRate(summary?.cityWideRate) },
    { label: 'Top barrier', value: displayLabel(summary?.topBarrier) },
    { label: 'Insufficient-data localities', value: summary?.insufficientDataLocalities },
  ]

  function changeIncludeDemo(event) {
    setIncludeDemo(event.target.checked)
    setSummaryState('loading')
    setLocalitiesState('loading')
    setTrend(null)
    setTrendState(selectedName ? 'loading' : 'idle')
    setTrendError('')
    setError('')
  }

  function selectLocality(event) {
    setSelectedName(event.target.value)
    setTrend(null)
    setSelectedTrendIndex(0)
    setTrendState(event.target.value ? 'loading' : 'idle')
    setTrendError('')
  }

  function refreshDashboard() {
    setError('')
    setSummaryState('loading')
    setLocalitiesState('loading')
    setTrend(null)
    setTrendState(selectedName ? 'loading' : 'idle')
    setTrendError('')
    setRefreshKey((current) => current + 1)
  }

  async function exportCsv(event) {
    event.preventDefault()
    if (fromDate && toDate && fromDate > toDate) {
      setExportError('The From Date must be on or before the To Date.')
      return
    }
    setExporting(true)
    setExportError('')
    try {
      const query = queryString({ includeDemo, fromDate, toDate })
      const csv = await apiRequest(`/api/analytics/export/csv${query}`)
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'chgs-locality-report.csv'
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
    } catch (requestError) {
      setExportError(requestError.message || 'CSV export could not be downloaded.')
    } finally {
      setExporting(false)
    }
  }

  return (
    <section className="page-shell page-section analytics-page">
      <header className="page-heading dashboard-heading">
        <span className="eyebrow">Community health &amp; NGO analytics</span>
        <h1>Community insights dashboard</h1>
        <p>V2 locality-level unmet-need estimates, confidence, and community context.</p>
      </header>

      <div className="dashboard-v2-toolbar">
        <label className="dashboard-demo-toggle">
          <input type="checkbox" checked={includeDemo} onChange={changeIncludeDemo} />
          <span>Include demo data</span>
        </label>
        {includeDemo && <span className="demo-included-banner compact-banner">Demo records are included in these estimates.</span>}
      </div>
      {error && <div className="inline-alert" role="alert">{error}</div>}

      <div className="dashboard-section-heading">
        <div><span className="eyebrow">All localities</span><h2>At a glance</h2></div>
        {canExport && <button className="button button-outline" onClick={() => document.getElementById('dashboard-csv-from')?.focus()} type="button"><Download size={16} /> Export CSV</button>}
      </div>
      <div className="kpi-grid dashboard-v2-kpis">
        {kpis.map((item) => (
          <article className="kpi-card" key={item.label}>
            <span>{item.label}</span>
            {summaryState === 'loading' ? <i className="kpi-skeleton" /> :
              summaryState === 'error' ? <strong className="kpi-unavailable">Unavailable</strong> :
                <strong>{typeof item.value === 'number' ? item.value.toLocaleString() : item.value}</strong>}
          </article>
        ))}
      </div>

      <section className="dashboard-locality-section">
        <div className="dashboard-section-heading">
          <div><span className="eyebrow">Locality detail</span><h2>Unmet need &amp; context</h2></div>
          <label className="dashboard-locality-select">Select locality
            <select value={selectedName} onChange={selectLocality} disabled={localitiesState !== 'ready' || !localities.length}>
              <option value="">Choose a locality</option>
              {localities.map((locality) => <option value={locality.name} key={locality.name}>{locality.name}</option>)}
            </select>
          </label>
        </div>
        {localitiesState === 'loading' ? <div className="loading-panel" role="status">Loading v2 locality data…</div> :
          localitiesState === 'error' ? <div className="empty-panel"><h2>Locality data unavailable</h2><p>Try refreshing the dashboard.</p></div> :
            selectedLocality ? <LocalityBreakdown locality={selectedLocality} /> :
              <div className="empty-panel"><h2>No locality data available</h2><p>The selected data set has no localities to display.</p></div>}
      </section>

      {selectedLocality && (
        <section className="dashboard-trend-section">
          <div className="dashboard-section-heading">
            <div><span className="eyebrow">Weekly snapshots</span><h2>12-week unmet-need trend</h2></div>
            <p className="trend-change">4-week change <strong>{formatChange(trend?.change4w)}</strong></p>
          </div>
          <article className="chart-card">
            {trendState === 'loading' ? <div className="chart-empty">Loading locality trend…</div> :
              trendState === 'error' ? <div className="inline-alert" role="alert">{trendError}</div> :
                trendState === 'empty' ? <div className="chart-empty">No trend snapshots are available for this locality.</div> :
                  <>
                    <TrendChart series={series} selectedIndex={selectedTrendIndex} />
                    {selectedWeek && (
                      <div className="selected-week-card">
                        <div><span>Selected week</span><strong>{selectedWeek.date}</strong></div>
                        <div><span>Smoothed rate</span><strong>{formatRate(selectedWeek.smoothedRate)}</strong></div>
                        <div><span>Confidence band</span><strong>{formatRate(selectedWeek.ciLow)} – {formatRate(selectedWeek.ciHigh)}</strong></div>
                        <div><span>Responses</span><strong>{selectedWeek.responseCount ?? '—'}</strong></div>
                      </div>
                    )}
                    {series.length > 0 && (
                      <label className="week-range-control">
                        <span>Scrub through weeks</span>
                        <input
                          type="range"
                          min="0"
                          max={series.length - 1}
                          step="1"
                          value={selectedTrendIndex}
                          disabled={series.length < 2}
                          onChange={(event) => setSelectedTrendIndex(Number(event.target.value))}
                        />
                        <span>{selectedWeek?.date || 'No week selected'}</span>
                      </label>
                    )}
                  </>}
          </article>
        </section>
      )}

      {canExport && (
        <form className="dashboard-export-form" onSubmit={exportCsv}>
          <div><span className="eyebrow">CSV report</span><h2>Export aggregated analytics</h2><p>Date range applies to the CSV export; v2 dashboard figures show current aggregates.</p></div>
          <label>From date<input id="dashboard-csv-from" type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} /></label>
          <label>To date<input type="date" value={toDate} min={fromDate || undefined} onChange={(event) => setToDate(event.target.value)} /></label>
          <button className="button button-outline" type="submit" disabled={exporting}>{exporting ? 'Preparing CSV…' : 'Download CSV'} <Download size={15} /></button>
          {exportError && <p className="dashboard-alert" role="alert">{exportError}</p>}
        </form>
      )}

      <div className="dashboard-refresh">
        <span>Analytics are fetched live from the SwasthyaSetu backend.</span>
        <button type="button" className="text-button" onClick={refreshDashboard}>
          <RotateCw size={13} /> Refresh dashboard
        </button>
      </div>
    </section>
  )
}
