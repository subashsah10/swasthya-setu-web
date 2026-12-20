import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Layout from '../components/Layout.jsx'
import { AuthContext } from '../context/AuthContext.js'
import { DemoProvider } from '../context/DemoProvider.jsx'
import { ToastProvider } from '../ui/Toast.jsx'

vi.mock('../hooks/useData.js', () => ({ useLocalities: () => ({ data: [], isPending: false, isError: false }) }))
afterEach(cleanup)

function renderLayout(role) {
  const auth = {
    user: role ? { role, email: 'test@example.org', organizationName: 'Test NGO' } : null,
    logout: () => {},
    loginModalOpen: false,
    openLoginModal: () => {},
    closeLoginModal: () => {},
  }
  return render(
    <MemoryRouter initialEntries={['/map']}>
      <DemoProvider>
        <ToastProvider>
        <AuthContext.Provider value={auth}>
          <Routes><Route element={<Layout />}><Route path="/map" element={<h1>Explore</h1>} /></Route></Routes>
        </AuthContext.Provider>
        </ToastProvider>
      </DemoProvider>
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

  it('opens the command palette with Ctrl+K and closes with Escape', () => {
    renderLayout(null)
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
    expect(screen.getByRole('dialog', { name: 'Command palette' })).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('combobox', { name: 'Search commands' }), { key: 'Escape' })
    expect(screen.queryByRole('dialog', { name: 'Command palette' })).not.toBeInTheDocument()
  })
})
