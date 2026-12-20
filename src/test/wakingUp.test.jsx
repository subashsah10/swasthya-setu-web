import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { WakingUpMessage } from '../ui/WakingUpMessage.jsx'

describe('WakingUpMessage', () => {
  afterEach(() => vi.useRealTimers())

  it('appears after five seconds of pending and clears when the request completes', () => {
    vi.useFakeTimers()
    const view = render(<WakingUpMessage isPending />)
    expect(screen.queryByText('Server is waking up, this can take up to a minute')).not.toBeInTheDocument()
    act(() => vi.advanceTimersByTime(5_000))
    expect(screen.getByRole('status')).toHaveTextContent('Server is waking up, this can take up to a minute')
    view.rerender(<WakingUpMessage isPending={false} />)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})
