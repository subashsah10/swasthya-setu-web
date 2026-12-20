import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import ImpactPage from '../../pages/ImpactPage.jsx'
import { DemoContext } from '../../context/DemoContext.js'

const mocks = vi.hoisted(() => ({ data: [] }))
vi.mock('../../hooks/useData.js', () => ({ useImpactFeed: () => ({ data: mocks.data, isPending: false, isError: false, refetch: vi.fn() }) }))
vi.mock('../../ui/useToast.js', () => ({ useToast: () => vi.fn() }))

afterEach(cleanup)

function renderImpact() {
  return render(<DemoContext.Provider value={{ includeDemo: true, setIncludeDemo: vi.fn() }}><MemoryRouter initialEntries={['/impact?demo=1']}><ImpactPage/></MemoryRouter></DemoContext.Provider>)
}

describe('ImpactPage demo feed totals', () => {
  it('shows completed demo camp count and hides totals unsupported by sparse fields', () => {
    mocks.data = [
      { campId: 1, title: '[Demo] Avalahalli camp', locality: 'Avalahalli', campDate: '2026-10-01', attendees: 90, campStatus: 'COMPLETED', impactStatus: 'MEASURED', beforeRate: 0.5, afterRate: 0.4 },
      { campId: 2, title: '[Demo] Whitefield camp', locality: 'Whitefield', campDate: '2026-11-01', attendees: 110, campStatus: 'COMPLETED', impactStatus: 'MEASURED', beforeRate: 0.5, afterRate: 0.4 },
      { campId: 3, title: '[Demo] Kengeri camp', campDate: '2026-12-01', attendees: null, campStatus: 'COMPLETED', impactStatus: 'INSUFFICIENT_SNAPSHOTS' },
      { campId: 4, title: '[Demo] Planned camp', locality: 'Planned area', attendees: 80, campStatus: 'PLANNED', impactStatus: 'PENDING_FOLLOW_UP' },
    ]
    renderImpact()
    expect(screen.getByText('Demo data')).toBeInTheDocument()
    expect(screen.getByText('Completed camps').nextElementSibling).toHaveTextContent('3')
    expect(screen.queryByText('People reached')).not.toBeInTheDocument()
    expect(screen.queryByText('Localities served')).not.toBeInTheDocument()
    expect(screen.getByText('[Demo] Avalahalli camp')).toBeInTheDocument()
  })

  it('shows zero completed camps and the empty state for an empty demo feed', () => {
    mocks.data = []
    renderImpact()
    expect(screen.getByText('Completed camps').nextElementSibling).toHaveTextContent('0')
    expect(screen.queryByText('People reached')).not.toBeInTheDocument()
    expect(screen.queryByText('Localities served')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'No completed camps yet' })).toBeInTheDocument()
    expect(screen.getByText('When a camp finishes, its outcome appears here.')).toBeInTheDocument()
  })
})
