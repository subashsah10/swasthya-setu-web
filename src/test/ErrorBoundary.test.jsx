import { fireEvent, render, screen } from '@testing-library/react'
import { lazy, Suspense } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { ErrorBoundary } from '../ui/ErrorBoundary.jsx'
import RouteLoading from '../ui/RouteLoading.jsx'

function Broken() { throw new Error('fixture failure') }

describe('ErrorBoundary', () => {
  it('shows a friendly recovery action and retries rendering', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const view = render(<ErrorBoundary><Broken /></ErrorBoundary>)
    expect(screen.getByRole('heading', { name: 'This page hit a problem' })).toBeInTheDocument()
    view.rerender(<ErrorBoundary><p>Recovered content</p></ErrorBoundary>)
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(screen.getByText('Recovered content')).toBeInTheDocument()
    errorSpy.mockRestore()
  })

  it('shows the route skeleton while a lazy page loads', () => {
    const LazyPage = lazy(() => new Promise(() => {}))
    render(<ErrorBoundary><Suspense fallback={<RouteLoading />}><LazyPage /></Suspense></ErrorBoundary>)
    expect(screen.getByRole('status', { name: 'Loading page…' })).toBeInTheDocument()
  })

  it('catches a failed lazy route and offers reload', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const BrokenPage = lazy(() => Promise.reject(new Error('chunk failed')))
    render(<ErrorBoundary><Suspense fallback={<RouteLoading />}><BrokenPage /></Suspense></ErrorBoundary>)
    expect(await screen.findByRole('heading', { name: 'This page hit a problem' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reload page' })).toBeInTheDocument()
    expect(screen.queryByText('chunk failed')).not.toBeInTheDocument()
    errorSpy.mockRestore()
  })
})
