import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ErrorBoundary } from '../ui/ErrorBoundary.jsx'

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
})
