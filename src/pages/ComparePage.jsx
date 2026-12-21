import { useState } from 'react'
import { ArrowDown, ArrowRight, ArrowUp, Clipboard, GitCompareArrows, Minus, Printer, X } from 'lucide-react'
import { useLocation, useSearchParams, Link } from 'react-router-dom'
import {
  Bar, BarChart, CartesianGrid, ErrorBar, Legend, PolarAngleAxis, PolarGrid, PolarRadiusAxis,
  Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { useDemo } from '../context/DemoContext.js'
import { useAllTrends, useLocalities } from '../hooks/useData.js'
import { useWakingUp } from '../hooks/useWakingUp.js'
import { minutes, percent } from '../lib/format.js'
import { barrierLabel, confidenceLabel } from '../lib/labels.js'
import { strings } from '../strings.js'
import { DemoChip } from '../ui/DemoChip.jsx'
import { BandBadge } from '../ui/BandBadge.jsx'
import { TrendBadge } from '../ui/TrendBadge.jsx'
import { ErrorState } from '../ui/ErrorState.jsx'
import { Skeleton } from '../ui/Skeleton.jsx'
import { WakingUpMessage } from '../ui/WakingUpMessage.jsx'
import { useToast } from '../ui/useToast.js'
import { buildBarrierRadarData, buildDifferenceSummary, comparisonRows, readCompareSelection, writeCompareSelection } from '../features/compareModel.js'
import { copyShareableView } from '../features/shareableState.js'
import './compare.css'

const chartColors = ['#176b61', '#415ca8', '#b45b20']
const finite = (value) => typeof value === 'number' && Number.isFinite(value)

function valueText(row, value) {
  if (!finite(value)) return strings.compare.insufficient
  if (row.unit === 'minutes') return minutes(value)
  return percent(value)
}

function RateComparisonChart({ localities, rows }) {
  const data = rows.map((row) => {
    const entry = { metric: row.label }
    localities.forEach((locality, index) => {
      const value = row.values[index]
      entry[locality.name] = finite(value) ? value * 100 : null
      if (row.label === strings.compare.unmetNeed && finite(value) && finite(locality.need?.ciLow) && finite(locality.need?.ciHigh)) {
        entry[`${locality.name}Error`] = [
          Math.max(0, (value - locality.need.ciLow) * 100),
          Math.max(0, (locality.need.ciHigh - value) * 100),
        ]
      }
    })
    return entry
  })
  if (!data.some((row) => localities.some((locality) => finite(row[locality.name])))) return <p className="compare-chart-empty">{strings.compare.insufficient}</p>
  return <div className="compare-chart" role="img" aria-label={strings.compare.ratesTitle}>
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} margin={{ top: 16, right: 12, bottom: 6, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="metric" tick={{ fontSize: 10 }}/><YAxis domain={[0, 100]} tickFormatter={(value) => `${value}%`} tick={{ fontSize: 10 }}/><Tooltip formatter={(value) => finite(value) ? `${Number(value).toFixed(1)}%` : strings.compare.insufficient}/><Legend/>
        {localities.map((locality, index) => <Bar key={locality.name} dataKey={locality.name} fill={chartColors[index]} maxBarSize={32} connectNulls={false}>
          <ErrorBar dataKey={`${locality.name}Error`} direction="y" strokeWidth={1.5} width={5}/>
        </Bar>)}
      </BarChart>
    </ResponsiveContainer>
  </div>
}

function TravelComparisonChart({ localities, rows }) {
  const data = rows.map((row) => ({
    metric: row.label,
    ...Object.fromEntries(localities.map((locality, index) => [locality.name, finite(row.values[index]) ? row.values[index] : null])),
  }))
  if (!data.some((row) => localities.some((locality) => finite(row[locality.name])))) return <p className="compare-chart-empty">{strings.compare.unavailable}</p>
  return <div className="compare-chart" role="img" aria-label={strings.compare.travelTitle}>
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 16, right: 12, bottom: 6, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="metric" tick={{ fontSize: 9 }}/><YAxis unit=" min" tick={{ fontSize: 10 }}/><Tooltip formatter={(value) => finite(value) ? minutes(Number(value)) : strings.compare.unavailable}/><Legend/>
        {localities.map((locality, index) => <Bar key={locality.name} dataKey={locality.name} fill={chartColors[index]} maxBarSize={32}/>) }
      </BarChart>
    </ResponsiveContainer>
  </div>
}

function DifferenceTable({ localities, rateRows, minuteRows }) {
  const rows = [...rateRows, ...minuteRows]
  const reference = localities[0]
  return <div className="compare-table-scroll"><table className="compare-difference-table">
    <thead><tr><th scope="col">{strings.compare.indicator}</th>{localities.map((item) => <th scope="col" key={item.name}>{item.name}</th>)}</tr></thead>
    <tbody>{rows.map((row) => {
      const referenceValue = row.values[0]
      return <tr key={row.label}><th scope="row">{row.label}</th>{localities.map((locality, index) => {
        const value = row.values[index]
        if (!finite(value)) return <td key={locality.name}><span className="compare-no-value">{strings.compare.needsResponses}</span></td>
        if (index === 0 || !finite(referenceValue)) return <td key={locality.name}>{valueText(row, value)}</td>
        const difference = value - referenceValue
        const isMinutes = row.unit === 'minutes'
        const amount = isMinutes ? `${Math.abs(Math.round(difference))} ${strings.compare.minutesShort}` : `${Math.abs(difference * 100).toFixed(1)} ${strings.compare.pp}`
        return <td key={locality.name}><span className="compare-difference-value">{valueText(row, value)}</span><span className={`compare-direction${difference > 0 ? ' is-higher' : difference < 0 ? ' is-lower' : ''}`}>
          {difference > 0 ? <><ArrowUp size={13}/>{amount} {strings.compare.higherThan.replace('{name}', reference.name)}</> : difference < 0 ? <><ArrowDown size={13}/>{amount} {strings.compare.lowerThan.replace('{name}', reference.name)}</> : <><Minus size={13}/>{strings.compare.sameAs.replace('{name}', reference.name)}</>}
        </span></td>
      })}</tr>
    })}</tbody>
  </table></div>
}

export default function ComparePage() {
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const { includeDemo } = useDemo()
  const query = useLocalities(includeDemo)
  const trendsQuery = useAllTrends(12, includeDemo)
  const showWakingUp = useWakingUp(query.isPending)
  const showToast = useToast()
  const [candidate, setCandidate] = useState('')
  const localities = query.data || []
  const selectedNames = readCompareSelection(params, localities)
  const selected = selectedNames.map((name) => localities.find((item) => item.name === name)).filter(Boolean)
  const trendChanges = new Map((trendsQuery.data?.localities || [])
    .filter((item) => typeof item.locality === 'string')
    .map((item) => [item.locality.toLowerCase(), item.change4w]))
  const available = localities.filter((item) => !selectedNames.includes(item.name))
  const radarData = buildBarrierRadarData(selected)
  const { rates, minutes: minuteRows } = comparisonRows(selected)
  const summary = buildDifferenceSummary(selected)

  function updateSelection(names) {
    setParams(writeCompareSelection(params, names), { replace: false })
  }

  function addCandidate(event) {
    event.preventDefault()
    if (!candidate || selectedNames.length >= 3) return
    updateSelection([...selectedNames, candidate])
    setCandidate('')
  }

  async function copyLink() {
    try {
      await copyShareableView({ pathname: location.pathname, search: location.search, includeDemo, origin: window.location.origin })
      showToast(strings.compare.copied)
    } catch {
      showToast(strings.compare.copyError)
    }
  }

  return <section className="page-shell page-section compare-page">
    <header className="compare-heading">
      <div><span className="eyebrow">{strings.compare.eyebrow}</span><h1>{strings.compare.title}</h1><p>{strings.compare.description}</p></div>
      <div className="compare-heading-actions">{includeDemo && <DemoChip/>}<button type="button" onClick={copyLink}><Clipboard size={16}/>{strings.compare.copy}</button><button type="button" onClick={() => window.print()}><Printer size={16}/>{strings.compare.print}</button></div>
    </header>
    {query.isPending && !query.data ? <div className="compare-loading" role="status"><Skeleton width="100%" height="54px"/><Skeleton width="100%" height="110px"/><WakingUpMessage isPending={showWakingUp}/></div> : query.isError && !query.data ? <ErrorState title={strings.compare.loadError} message={query.error?.message || strings.compare.loadError} onRetry={() => query.refetch()}/> : <>
      {query.isError && query.data && <div className="compare-inline-error" role="alert">{query.error?.message || strings.compare.loadError}<button type="button" onClick={() => query.refetch()}>{strings.retry}</button></div>}
      <section className="compare-picker-card" aria-labelledby="compare-picker-title">
        <div className="compare-picker-title"><GitCompareArrows size={20}/><div><h2 id="compare-picker-title">{strings.compare.pickerTitle}</h2><p>{strings.compare.selectedCount.replace('{count}', String(selected.length))}</p></div></div>
        <div className="compare-selected-chips" aria-label={strings.compare.selected}>{selected.map((item) => <span className="compare-locality-chip" key={item.name}><strong>{item.name}</strong><span>{item.need?.status === 'OK' ? `${finite(item.need.count) ? `${item.need.count} ${strings.compare.responseCount}` : strings.compare.responseCountUnavailable} · ${confidenceLabel(item.need.confidence)}` : strings.compare.needsResponses}</span><BandBadge band={item.need?.status === 'OK' ? item.need.band : 'NO_DATA'}/><TrendBadge change={trendChanges.get(item.name.toLowerCase())}/><button type="button" aria-label={`${strings.compare.remove} ${item.name}`} onClick={() => updateSelection(selectedNames.filter((name) => name !== item.name))}><X size={14}/></button></span>)}</div>
        <form className="compare-add-form" onSubmit={addCandidate}>
          <label htmlFor="compare-locality-select">{strings.compare.addLocality}</label><select id="compare-locality-select" value={candidate} onChange={(event) => setCandidate(event.target.value)} disabled={!available.length || selected.length >= 3}><option value="">{strings.compare.addLocality}</option>{available.map((item) => <option key={item.name} value={item.name}>{item.name}</option>)}</select><button type="submit" disabled={!candidate || selected.length >= 3}>{strings.compare.add}<ArrowRight size={15}/></button>
        </form>
      </section>
      {localities.length === 0 ? <div className="compare-empty"><span className="eyebrow">{strings.compare.differenceTitle}</span><h2>{strings.compare.noLocalities}</h2><Link to={`/map?demo=${includeDemo ? '1' : '0'}`}>{strings.compare.mapLink}</Link></div> : selected.length < 2 ? <div className="compare-empty"><span className="eyebrow">{strings.compare.differenceTitle}</span><h2>{strings.compare.notEnoughSelected}</h2><p>{strings.compare.maxThree}</p><Link to={`/map?demo=${includeDemo ? '1' : '0'}`}>{strings.compare.mapLink}</Link></div> : selected.length && <>
        <section className="compare-summary-card" aria-labelledby="compare-summary-title"><div><span className="eyebrow">{strings.compare.summaryTitle}</span><h2 id="compare-summary-title">{summary}</h2></div><p>{strings.compare.caution}</p></section>
        <div className="compare-section-heading"><h2>{strings.compare.radarTitle}</h2><p>{strings.compare.radarNote}</p></div>
        {radarData.length ? <section className="compare-panel">
          <div className="compare-radar-chart" role="img" aria-label={strings.compare.radarTitle}><ResponsiveContainer width="100%" height={340}><RadarChart data={radarData} outerRadius="72%"><PolarGrid/><PolarAngleAxis dataKey="barrier" tick={{ fontSize: 10 }}/><PolarRadiusAxis domain={[0, 100]} tickFormatter={(value) => `${value}%`} tick={{ fontSize: 9 }}/>{selected.map((item, index) => <Radar key={item.name} name={item.name} dataKey={item.name} stroke={chartColors[index]} fill={chartColors[index]} fillOpacity={0.12} connectNulls={false}/>) }<Legend/><Tooltip formatter={(value) => finite(value) ? `${Number(value).toFixed(1)}%` : strings.compare.insufficient}/></RadarChart></ResponsiveContainer></div>
          <details className="compare-chart-table"><summary>{strings.compare.viewBarrierTable}</summary><div className="compare-table-scroll"><table><thead><tr><th>{strings.compare.barrier}</th>{selected.map((item) => <th key={item.name}>{item.name}</th>)}</tr></thead><tbody>{radarData.map((row) => <tr key={row.barrierKey}><th>{barrierLabel(row.barrierKey)}</th>{selected.map((item) => <td key={item.name}>{finite(row[item.name]) ? percent(row[item.name] / 100) : strings.compare.needsResponses}</td>)}</tr>)}</tbody></table></div></details>
        </section> : <p className="compare-chart-empty">{strings.compare.insufficient}</p>}
        <section className="compare-panel"><h2>{strings.compare.ratesTitle}</h2><RateComparisonChart localities={selected} rows={rates}/><h2>{strings.compare.travelTitle}</h2><TravelComparisonChart localities={selected} rows={minuteRows}/></section>
        <section className="compare-panel"><h2>{strings.compare.differenceTitle}</h2><DifferenceTable localities={selected} rateRows={rates} minuteRows={minuteRows}/></section>
      </>}
    </>}
  </section>
}
