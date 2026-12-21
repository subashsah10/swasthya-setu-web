import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import AdminPage from '../pages/AdminPage.jsx'
import { AuthContext } from '../context/AuthContext.js'
import { DemoContext } from '../context/DemoContext.js'

const mocks = vi.hoisted(() => ({ apiRequest: vi.fn() }))

vi.mock('../api/client.js', () => ({
  apiRequest: mocks.apiRequest,
  unwrapCollection: (response) => response,
}))
vi.mock('../hooks/useData.js', () => ({
  useLocalities: () => ({ data: [], isPending: false, isError: false, refetch: vi.fn() }),
}))
vi.mock('../ui/useToast.js', () => ({ useToast: () => vi.fn() }))

afterEach(cleanup)
beforeEach(() => mocks.apiRequest.mockResolvedValue([]))

function renderAdmin() {
  const auth = {
    user: { role: 'ADMIN', organizationName: 'Admin', email: 'admin@example.org' },
    openLoginModal: vi.fn(),
    login: vi.fn(),
    logout: vi.fn(),
    loginModalOpen: false,
    closeLoginModal: vi.fn(),
  }
  return render(<AuthContext.Provider value={auth}><DemoContext.Provider value={{ includeDemo: false, setIncludeDemo: vi.fn() }}><AdminPage/></DemoContext.Provider></AuthContext.Provider>)
}

describe('Admin tabs', () => {
  it('uses roving focus and supports arrow, Home, and End navigation', () => {
    renderAdmin()
    const surveysTab = screen.getByRole('tab', { name: 'Surveys & Moderation' })
    const resourcesTab = screen.getByRole('tab', { name: 'Resources CRUD' })
    const toolsTab = screen.getByRole('tab', { name: 'System tools' })

    expect(surveysTab).toHaveAttribute('tabindex', '0')
    expect(resourcesTab).toHaveAttribute('tabindex', '-1')
    fireEvent.keyDown(surveysTab, { key: 'ArrowRight' })
    expect(document.activeElement).toBe(resourcesTab)
    expect(resourcesTab).toHaveAttribute('aria-selected', 'true')

    fireEvent.keyDown(resourcesTab, { key: 'End' })
    expect(document.activeElement).toBe(toolsTab)
    expect(toolsTab).toHaveAttribute('aria-selected', 'true')
    expect(resourcesTab).toHaveAttribute('tabindex', '-1')

    fireEvent.keyDown(toolsTab, { key: 'Home' })
    expect(document.activeElement).toBe(surveysTab)
    expect(surveysTab).toHaveAttribute('aria-selected', 'true')
  })

  it('identifies the retired scoring configuration and explains its public-page status', async () => {
    renderAdmin()
    fireEvent.click(screen.getByRole('tab', { name: 'Legacy scoring (old)' }))

    expect(await screen.findByText(/public pages no longer use it/)).toBeInTheDocument()
  })
})
