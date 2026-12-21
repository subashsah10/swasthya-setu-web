import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import ComparePage from '../../pages/ComparePage.jsx'
import { DemoContext } from '../../context/DemoContext.js'

const mocks = vi.hoisted(() => ({ data: [], trends: [] }))
vi.mock('../../hooks/useData.js', () => ({
  useLocalities: () => ({ data: mocks.data, isPending: false, isError: false, refetch: vi.fn() }),
  useAllTrends: () => ({ data: { localities: mocks.trends } }),
}))
vi.mock('../../ui/useToast.js', () => ({ useToast: () => vi.fn() }))

afterEach(cleanup)

describe('ComparePage', () => {
  it('shows the empty state with demo data enabled and no localities', () => {
    mocks.data = []
    render(<DemoContext.Provider value={{ includeDemo: true, setIncludeDemo: vi.fn() }}><MemoryRouter initialEntries={['/compare?demo=1']}><ComparePage/></MemoryRouter></DemoContext.Provider>)
    expect(screen.getByText('Demo data')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'No locality data is available for this selection.' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Explore localities on the map' })).toHaveAttribute('href', '/map?demo=1')
  })

  it('restores the selected localities from the URL and masks unsupported estimates', () => {
    mocks.data = [
      { name: 'Harohalli', need: { status: 'OK', smoothedRate: 0.41, ciLow: 0.3, ciHigh: 0.5, count: 20, confidence: 'MEDIUM', band: 'HIGH', barrierShares: { COST: 0.4 } }, context: { status: 'OK', noFacilityReportedShare: 0.2, awarenessGapShare: 0.1, avgTravelMinutes: 35 } },
      { name: 'Kengeri', need: { status: 'INSUFFICIENT_DATA', smoothedRate: 0.63, count: 3, barrierShares: { COST: 0.8 } }, context: { status: 'INSUFFICIENT_DATA' } },
    ]
    render(<DemoContext.Provider value={{ includeDemo: true, setIncludeDemo: vi.fn() }}><MemoryRouter initialEntries={['/compare?demo=1&l=Harohalli,Kengeri']}><ComparePage/></MemoryRouter></DemoContext.Provider>)
    expect(screen.getByRole('button', { name: 'Remove Harohalli' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Remove Kengeri' })).toBeInTheDocument()
    expect(screen.getByText('Demo data')).toBeInTheDocument()
    expect(screen.getByText(/not enough responses for Kengeri/)).toBeInTheDocument()
    expect(screen.getByText('Plain-language summary')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Barrier fingerprint' })).toBeInTheDocument()
    expect(document.body.textContent).not.toContain('63.0%')
  })

  it('renders populated demo comparisons when supported fields exist', () => {
    mocks.trends = [
      { locality: 'Avalahalli', change4w: 0.047 },
      { locality: 'Whitefield', change4w: -0.021 },
    ]
    mocks.data = [
      { name: 'Avalahalli', need: { status: 'OK', smoothedRate: 0.45, count: 12, confidence: 'MEDIUM', band: 'HIGH', barrierShares: { COST: 0.4 } }, context: { status: 'OK', awarenessGapShare: 0.2, noFacilityReportedShare: 0.3, avgTravelMinutes: 40 } },
      { name: 'Whitefield', need: { status: 'OK', smoothedRate: 0.25, count: 18, confidence: 'HIGH', band: 'MODERATE', barrierShares: { DISTANCE: 0.2 } }, context: { status: 'OK', awarenessGapShare: 0.1, noFacilityReportedShare: 0.1, avgTravelMinutes: 20 } },
    ]
    render(<DemoContext.Provider value={{ includeDemo: true, setIncludeDemo: vi.fn() }}><MemoryRouter initialEntries={['/compare?demo=1&l=Avalahalli,Whitefield']}><ComparePage/></MemoryRouter></DemoContext.Provider>)
    expect(screen.getByText('Demo data')).toBeInTheDocument()
    expect(screen.getByText(/Reported unmet need is highest in Avalahalli/)).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Barrier fingerprint' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Reported rates' })).toBeInTheDocument()
    expect(screen.getByText('Up 4.7 points in 4 weeks, more unmet need reported')).toBeInTheDocument()
    expect(screen.getByText('Down 2.1 points in 4 weeks, less unmet need reported')).toBeInTheDocument()
  })
})
