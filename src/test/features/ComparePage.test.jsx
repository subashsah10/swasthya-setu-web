import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import ComparePage from '../../pages/ComparePage.jsx'
import { DemoContext } from '../../context/DemoContext.js'

const mocks = vi.hoisted(() => ({ data: [] }))
vi.mock('../../hooks/useData.js', () => ({ useLocalities: () => ({ data: mocks.data, isPending: false, isError: false, refetch: vi.fn() }) }))
vi.mock('../../ui/useToast.js', () => ({ useToast: () => vi.fn() }))

afterEach(cleanup)

describe('ComparePage', () => {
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
    expect(document.body.textContent).not.toContain('63.0%')
  })
})
