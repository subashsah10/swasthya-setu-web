import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import CampsPage from '../../pages/CampsPage.jsx'
import { AuthContext } from '../../context/AuthContext.js'
import { DemoContext } from '../../context/DemoContext.js'

const mocks = vi.hoisted(() => ({ localities: [], camps: [] }))
vi.mock('../../hooks/useData.js', () => ({
  useLocalities: () => ({ data: mocks.localities, isPending: false, isError: false, refetch: vi.fn() }),
  useCamps: () => ({ data: mocks.camps, isPending: false, isError: false, refetch: vi.fn() }),
}))
vi.mock('../../ui/useToast.js', () => ({ useToast: () => vi.fn() }))

afterEach(cleanup)

function renderCamps(user, initialPath = '/camps') {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const auth = { user, openLoginModal: vi.fn(), login: vi.fn(), logout: vi.fn(), loginModalOpen: false, closeLoginModal: vi.fn() }
  return { ...render(<QueryClientProvider client={queryClient}><MemoryRouter initialEntries={[initialPath]}><DemoContext.Provider value={{ includeDemo: true, setIncludeDemo: vi.fn() }}><AuthContext.Provider value={auth}><CampsPage/></AuthContext.Provider></DemoContext.Provider></MemoryRouter></QueryClientProvider>), auth }
}

describe('CampsPage tabs and access', () => {
  it('defaults public users to Schedule and prompts login on Plan', () => {
    const { auth } = renderCamps(null)
    expect(screen.getByRole('tab', { name: 'Schedule' })).toHaveAttribute('aria-selected', 'true')
    fireEvent.click(screen.getByRole('tab', { name: 'Plan' }))
    expect(screen.getByText('Log in as an NGO or admin to plan camps and report outcomes.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))
    expect(auth.openLoginModal).toHaveBeenCalledOnce()
  })

  it('defaults NGO users to Plan and provides a Schedule tab', () => {
    renderCamps({ role: 'NGO', email: 'ngo@example.org' })
    expect(screen.getByRole('tab', { name: 'Plan' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('button', { name: 'Generate plan' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Schedule' })).toBeInTheDocument()
  })
})
