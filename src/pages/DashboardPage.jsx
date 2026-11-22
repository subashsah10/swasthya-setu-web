import { useEffect, useMemo, useState } from 'react'
import {
  Bar, BarChart, CartesianGrid, Cell, PolarAngleAxis, PolarGrid,
  PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { Download, Filter, RotateCw } from 'lucide-react'
import { apiRequest, getLocalities, queryString, unwrapCollection } from '../api/client.js'
import { useAuth } from '../context/useAuth.js'

const factorFields = [
  ['needs', 'Needs'],
  ['accessibility', 'Accessibility'],
  ['affordability', 'Affordability'],
  ['transportation', 'Transportation'],
  ['resourceShortage', 'Resource shortage'],
  ['awareness', 'Awareness'],
]

const bandColor = (score) => {
  if (score <= 25) return '#198754'
  if (score <= 50) return '#d49a10'
  if (score <= 75) return '#e47823'
  return '#d74444'
}

function ChartEmpty({ message = 'No data is available for this selection.' }) {
  return <div className="chart-empty">{message}</div>
}

function DistributionChart({ title, data, color }) {
  return (
    <article className="chart-card">
      <h2>{title}</h2>
      {data.length ? (
        <div className="chart-frame">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 12, right: 12, left: -18, bottom: 42 }}>
              <CartesianGrid stroke="#e9eff1" vertical={false} />
              <XAxis dataKey="name" interval={0} angle={-24} textAnchor="end" height={66} tick={{ fontSize: 10, fill: '#71828b' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#71828b' }} />
              <Tooltip />
              <Bar dataKey="value" fill={color} radius={[5, 5, 0, 0]} maxBarSize={44} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : <ChartEmpty />}
    </article>
  )
}

function isValidDateRange(fromDate, toDate) {
  return !fromDate || !toDate || fromDate <= toDate
}

export default function DashboardPage() {
  const { user } = useAuth()
  const [filters, setFilters] = useState({ locality: '', fromDate: '', toDate: '', includeDemo: true })
  const [appliedFilters, setAppliedFilters] = useState(filters)
  const [localityOptions, setLocalityOptions] = useState([])
  const [summary, setSummary] = useState(null)
  const [localities, setLocalities] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filterError, setFilterError] = useState('')
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    getLocalities({ signal: controller.signal }).then(setLocalityOptions).catch((requestError) => {
      if (requestError.name !== 'AbortError') setFilterError(requestError.message || 'Locality options could not be loaded.')
    })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const params = {
      includeDemo: appliedFilters.includeDemo,
      locality: appliedFilters.locality,
      fromDate: appliedFilters.fromDate,
      toDate: appliedFilters.toDate,
    }
    const query = queryString(params)
    Promise.all([
      apiRequest(`/api/analytics/summary${query}`, { signal: controller.signal }),
      apiRequest(`/api/analytics/localities${query}`, { signal: controller.signal }),
    ]).then(([summaryData, localityResponse]) => {
      setSummary(summaryData)
      setLocalities(unwrapCollection(localityResponse))
    }).catch((requestError) => {
      if (requestError.name !== 'AbortError') setError(requestError.message || 'Unable to load the live analytics dashboard.')
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false)
    })
    return () => controller.abort()
  }, [appliedFilters])

  const concernData = useMemo(() => Object.entries(summary?.concernDistribution || {}).map(([name, value]) => ({ name, value })), [summary])
  const supportData = useMemo(() => Object.entries(summary?.supportDistribution || {}).map(([name, value]) => ({ name, value })), [summary])
  const factorData = useMemo(() => factorFields.map(([key, name]) => ({ factor: name, score: Number(summary?.factorAverages?.[key]) || 0 })), [summary])
  const localityData = useMemo(() => [...localities]
    .sort((a, b) => Number(b.chgsScore) - Number(a.chgsScore))
    .map((locality) => ({ name: locality.name, score: locality.chgsScore, band: locality.gapBand })), [localities])

  function applyFilters(event) {
    event.preventDefault()
    if (!isValidDateRange(filters.fromDate, filters.toDate)) {
      setFilterError('The From Date must be on or before the To Date.')
      return
    }
    setFilterError('')
    setError('')
    setLoading(true)
    setAppliedFilters({ ...filters })
  }

  async function exportCsv() {
    setExporting(true)
    setExportError('')
    try {
      const query = queryString({
        includeDemo: appliedFilters.includeDemo,
        fromDate: appliedFilters.fromDate,
        toDate: appliedFilters.toDate,
      })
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

  const activeWeights = summary?.activeWeights || {}
  const totalSubmissions = summary?.totals?.approvedReports ?? summary?.totals?.reports ?? 0
  const kpis = [
    { label: 'Total valid submissions', value: totalSubmissions },
    { label: 'Localities represented', value: summary?.localityCount ?? localities.length },
    { label: 'Most reported concern', value: summary?.topConcern || 'No reports yet' },
    { label: 'Most requested support', value: summary?.topSupport || 'No requests yet' },
    { label: 'Verified healthcare resources', value: summary?.verifiedResourceCount ?? 0 },
  ]
  const canExport = user && ['NGO', 'ADMIN'].includes(user.role)

  return (
    <section className="page-shell page-section analytics-page">
      <header className="page-heading dashboard-heading">
        <span className="eyebrow">Community health &amp; NGO analytics</span>
        <h1>Community insights dashboard</h1>
        <p>Aggregated, locality-level indicators from live community submissions and the verified resource directory.</p>
      </header>

      <form className="dashboard-filter-bar" onSubmit={applyFilters}>
        <label className="dashboard-filter-locality">Locality
          <select value={filters.locality} onChange={(event) => setFilters({ ...filters, locality: event.target.value })}>
            <option value="">All localities</option>
            {localityOptions.map((item) => <option value={item.name} key={item.name}>{item.name}</option>)}
          </select>
        </label>
        <label>From Date<input type="date" value={filters.fromDate} onChange={(event) => setFilters({ ...filters, fromDate: event.target.value })} /></label>
        <label>To Date<input type="date" value={filters.toDate} min={filters.fromDate || undefined} onChange={(event) => setFilters({ ...filters, toDate: event.target.value })} /></label>
        <label className="dashboard-demo-toggle"><input type="checkbox" checked={filters.includeDemo} onChange={(event) => setFilters({ ...filters, includeDemo: event.target.checked })} /><span>Include Demo Data</span></label>
        <button className="button button-primary dashboard-apply" type="submit"><Filter size={15} /> Apply filters</button>
      </form>
      {filterError && <p className="dashboard-alert" role="alert">{filterError}</p>}
      {appliedFilters.includeDemo && <div className="demo-included-banner" role="status"><span>Demo Data Included</span> Demo records are included in these aggregated planning indicators.</div>}
      {error && <div className="inline-alert" role="alert">{error}</div>}

      <div className="dashboard-section-heading"><div><span className="eyebrow">Selected period &amp; locality</span><h2>At a glance</h2></div>
        {canExport && <button className="button button-outline" onClick={exportCsv} disabled={exporting || loading} type="button"><Download size={16} />{exporting ? 'Preparing CSV…' : 'Export Aggregated CSV'}</button>}
      </div>
      {exportError && <p className="dashboard-alert" role="alert">{exportError}</p>}
      <div className="kpi-grid">
        {kpis.map((item) => <article className="kpi-card" key={item.label}><span>{item.label}</span>{loading ? <i className="kpi-skeleton" /> : <strong>{typeof item.value === 'number' ? item.value.toLocaleString() : item.value}</strong>}</article>)}
      </div>

      <div className="dashboard-charts-grid">
        <DistributionChart title="Healthcare concerns by category" data={concernData} color="#0f766e" />
        <DistributionChart title="Requested support categories" data={supportData} color="#378b69" />
        <article className="chart-card">
          <h2>6-factor CHGS breakdown</h2>
          {summary && factorData.length ? <div className="chart-frame">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={factorData} outerRadius="72%">
                <PolarGrid stroke="#e5edef" />
                <PolarAngleAxis dataKey="factor" tick={{ fontSize: 10, fill: '#647985' }} />
                <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 8, fill: '#8b9aa2' }} />
                <Tooltip />
                <Radar dataKey="score" stroke="#0f766e" fill="#34a68b" fillOpacity={0.28} />
              </RadarChart>
            </ResponsiveContainer>
          </div> : <ChartEmpty />}
        </article>
        <article className="chart-card">
          <h2>Locality CHGS scores</h2>
          {localityData.length ? <div className="chart-frame">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={localityData} margin={{ top: 12, right: 12, left: -18, bottom: 42 }}>
                <CartesianGrid stroke="#e9eff1" vertical={false} />
                <XAxis dataKey="name" interval={0} angle={-24} textAnchor="end" height={66} tick={{ fontSize: 9, fill: '#71828b' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#71828b' }} />
                <Tooltip formatter={(value, _name, item) => [`${value} · ${item.payload.band || 'CHGS'}`, 'Score']} />
                <Bar dataKey="score" name="CHGS" radius={[5, 5, 0, 0]} maxBarSize={44}>
                  {localityData.map((item) => <Cell key={item.name} fill={bandColor(Number(item.score) || 0)} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div> : <ChartEmpty />}
          <div className="band-legend"><span><i className="band-dot green" />0–25</span><span><i className="band-dot yellow" />26–50</span><span><i className="band-dot orange" />51–75</span><span><i className="band-dot red" />76–100</span></div>
        </article>
      </div>

      <details className="methodology-card">
        <summary><span><span className="eyebrow">Transparency &amp; context</span><strong>CHGS methodology &amp; data limitations</strong></span><span className="methodology-chevron">+</span></summary>
        <div className="methodology-content">
          <p>{summary?.chgsFormula || 'CHGS is a weighted aggregate of six community-reported planning factors.'}</p>
          <div className="methodology-columns">
            <div><h3>Active backend weights</h3><div className="weight-list">
              {factorFields.map(([key, label]) => {
                const weightKey = key === 'resourceShortage' ? 'resourceAvailability' : key
                return <div key={key}><span>{label}</span><strong>{activeWeights[weightKey] ?? activeWeights[`${weightKey}Weight`] ?? '—'}{(activeWeights[weightKey] ?? activeWeights[`${weightKey}Weight`]) !== undefined ? '%' : ''}</strong></div>
              })}
            </div></div>
            <div><h3>CHGS score bands</h3><div className="method-bands"><span><i className="band-dot green" />0–25 · Lower reported gap</span><span><i className="band-dot yellow" />26–50 · Moderate reported gap</span><span><i className="band-dot orange" />51–75 · High reported gap</span><span><i className="band-dot red" />76–100 · Very high reported gap</span></div></div>
            <div><h3>Confidence &amp; limitations</h3><p>Localities below the backend minimum response threshold ({summary?.minResponseThreshold ?? '—'} responses) are marked low confidence. Scores reflect reported community patterns and resource records, not population-level prevalence or clinical need.</p><p className="planning-disclaimer">CHGS is a planning indicator only. It is not a diagnosis, clinical assessment, or guarantee of service availability.</p></div>
          </div>
        </div>
      </details>
      <div className="dashboard-refresh"><span>Analytics are fetched live from the SwasthyaSetu backend.</span><button type="button" className="text-button" onClick={() => { setError(''); setLoading(true); setAppliedFilters({ ...appliedFilters }) }}><RotateCw size={13} /> Refresh dashboard</button></div>
    </section>
  )
}
