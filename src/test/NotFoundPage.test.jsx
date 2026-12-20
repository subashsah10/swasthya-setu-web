import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import NotFoundPage from '../pages/NotFoundPage.jsx'

describe('NotFoundPage', () => {
  it('offers home, Explore, and Impact links for unknown routes', () => {
    render(<MemoryRouter><NotFoundPage /></MemoryRouter>)
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Go to home' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: 'Explore the map' })).toHaveAttribute('href', '/map')
    expect(screen.getByRole('link', { name: 'View community impact' })).toHaveAttribute('href', '/impact')
  })
})
