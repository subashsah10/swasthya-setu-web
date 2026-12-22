import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import AdminPage from '../pages/AdminPage.jsx'
import { AuthContext } from '../context/AuthContext.js'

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
  return render(<AuthContext.Provider value={auth}><AdminPage/></AuthContext.Provider>)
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

  it('does not expose demo reset controls in Admin', async () => {
    renderAdmin()
    fireEvent.click(screen.getByRole('tab', { name: 'System tools' }))
    expect(await screen.findByRole('heading', { name: 'Change my password' })).toBeInTheDocument()
    expect(screen.queryByText(/reset demo/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/demo data controls/i)).not.toBeInTheDocument()
  })

  it('confirms and deletes an individual survey row, then reports success', async () => {
    const survey = { id: 41, submissionRef: 'SS-41', locality: 'Kengeri', reviewStatus: 'APPROVED', status: 'OPEN' }
    let deleted = false
    mocks.apiRequest.mockImplementation(async (path, options = {}) => {
      if (options.method === 'DELETE') { deleted = true; return {} }
      if (path === '/api/admin/surveys') return deleted ? [] : [survey]
      return []
    })
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    renderAdmin()
    const remove = await screen.findByRole('button', { name: 'Delete survey SS-41' })
    fireEvent.click(remove)
    expect(await screen.findByText('Survey SS-41 deleted.')).toHaveAttribute('role', 'status')
    expect(mocks.apiRequest).toHaveBeenCalledWith('/api/admin/surveys/41', { method: 'DELETE' })
    expect(screen.queryByText('SS-41')).not.toBeInTheDocument()
    window.confirm.mockRestore()
  })

  it('keeps the row and shows an error when survey deletion fails', async () => {
    const survey = { id: 42, submissionRef: 'SS-42', locality: 'Kengeri', reviewStatus: 'APPROVED', status: 'OPEN' }
    mocks.apiRequest.mockImplementation(async (path, options = {}) => {
      if (options.method === 'DELETE') throw new Error('Delete failed')
      if (path === '/api/admin/surveys') return [survey]
      return []
    })
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    renderAdmin()
    fireEvent.click(await screen.findByRole('button', { name: 'Delete survey SS-42' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Delete failed')
    expect(screen.getByText('SS-42')).toBeInTheDocument()
    window.confirm.mockRestore()
  })

  it('shows a saved cue beside the disabled review Save button', async () => {
    mocks.apiRequest.mockImplementation(async (path) => path === '/api/admin/surveys'
      ? [{ id: 43, submissionRef: 'SS-43', reviewStatus: 'Approved', status: 'OPEN' }]
      : [])
    renderAdmin()

    expect(await screen.findByRole('status', { name: 'Review status saved' })).toHaveTextContent('Saved')
    const save = screen.getAllByRole('button', { name: 'Save', exact: true })[0]
    expect(save).toBeDisabled()
  })
})
