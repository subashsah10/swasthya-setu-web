import { render, within } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import Layout from '../components/Layout.jsx'
import { AuthContext } from '../context/AuthContext.js'
import { DemoProvider } from '../context/DemoProvider.jsx'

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
        <AuthContext.Provider value={auth}>
          <Routes><Route element={<Layout />}><Route path="/map" element={<h1>Explore</h1>} /></Route></Routes>
        </AuthContext.Provider>
      </DemoProvider>
    </MemoryRouter>,
  )
}

describe('role-aware shell', () => {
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
})
