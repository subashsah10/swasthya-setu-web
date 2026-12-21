import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { LegendHelp } from '../../features/explore/ExplorePage.jsx'

afterEach(cleanup)

describe('Explore legend help', () => {
  it('reveals the explanation from an accessible toggle button', () => {
    render(<LegendHelp/>)
    const button = screen.getByRole('button', { name: 'How to read this' })
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByText(/Unmet need is the share/)).not.toBeInTheDocument()

    fireEvent.click(button)

    expect(button).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText(/Unmet need is the share/)).toBeInTheDocument()
  })
})
