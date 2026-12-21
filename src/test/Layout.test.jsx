import { cleanup, fireEvent, render, screen, within, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Layout from '../components/Layout.jsx'
import { AuthContext } from '../context/AuthContext.js'
import { ToastProvider } from '../ui/Toast.jsx'

vi.mock('../hooks/useData.js', () => ({ useLocalities: () => ({ data: [], isPending: false, isError: false }) }))
afterEach(cleanup)

function CurrentSearch() {
  return <output data-testid="current-search">{useLocation().search}</output>
}

function renderLayout(role, initialEntry = '/map?demo=1') {
  const auth = {
    user: role ? { role, email: 'test@example.org', organizationName: 'Test NGO' } : null,
    logout: () => {},
    loginModalOpen: false,
    openLoginModal: () => {},
    closeLoginModal: () => {},
  }
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <ToastProvider>
        <AuthContext.Provider value={auth}>
          <Routes><Route element={<Layout />}><Route path="/map" element={<><h1>Explore</h1><CurrentSearch /></>} /><Route path="/survey" element={<><h1>Survey</h1><CurrentSearch /></>} /></Route></Routes>
        </AuthContext.Provider>
      </ToastProvider>
    </MemoryRouter>,
  )
}

describe('role-aware shell', () => {
  it('defaults a new visitor to light mode', () => {
    localStorage.removeItem('swasthya-theme')
    document.documentElement.dataset.theme = 'dark'
    const view = renderLayout(null)
    expect(document.documentElement.dataset.theme).toBe('light')
    view.unmount()
    localStorage.removeItem('swasthya-theme')
    document.documentElement.dataset.theme = 'light'
  })

  it('keeps a previously saved theme choice', () => {
    localStorage.setItem('swasthya-theme', 'dark')
    const view = renderLayout(null)
    expect(document.documentElement.dataset.theme).toBe('dark')
    view.unmount()
    localStorage.removeItem('swasthya-theme')
    document.documentElement.dataset.theme = 'light'
  })

  it('shows Operations for NGO and not for public users', () => {
    const ngo = renderLayout('NGO')
    expect(within(ngo.container).getAllByText('Operations').length).toBeGreaterThan(0)
    ngo.unmount()
    const publicView = renderLayout(null)
    expect(within(publicView.container).queryByText('Operations')).not.toBeInTheDocument()
  })

  it('shows Admin only for ADMIN', () => {
    const admin = renderLayout('ADMIN')
    expect(within(admin.container).getAllByText('Admin').length).toBeGreaterThan(0)
  })

  it('removes demo URL state and exposes no demo controls or labels', async () => {
    renderLayout('ADMIN', '/survey?demo=1')
    expect(await screen.findByRole('heading', { name: 'Survey' })).toBeInTheDocument()
    expect(screen.queryByText(/demo data/i)).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/include demo data/i)).not.toBeInTheDocument()
    await waitFor(() => expect(screen.getByTestId('current-search')).toHaveTextContent(''))
  })

  it('opens the command palette with Ctrl+K and closes with Escape', () => {
    renderLayout(null)
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
    expect(screen.getByRole('dialog', { name: 'Command palette' })).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('combobox', { name: 'Search commands' }), { key: 'Escape' })
    expect(screen.queryByRole('dialog', { name: 'Command palette' })).not.toBeInTheDocument()
  })
})
