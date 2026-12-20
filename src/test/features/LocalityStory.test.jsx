import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { LocalityStory } from '../../features/explore/LocalityStory.jsx'

describe('LocalityStory insufficient-data state', () => {
  it('shows the response count and survey link without rendering a rate', () => {
    render(<MemoryRouter><LocalityStory
      locality={{ name: 'Kengeri', need: { status: 'INSUFFICIENT_DATA', count: 3, smoothedRate: 0.63 } }}
      rank={1}
      total={4}
      trend={null}
      resources={[]}
      camps={[]}
    /></MemoryRouter>)
    expect(screen.getByText('3 responses')).toBeInTheDocument()
    expect(screen.getByText(/Not enough responses yet/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Take the survey' })).toHaveAttribute('href', '/survey?locality=Kengeri')
    expect(document.querySelector('.explore-big-rate')).not.toBeInTheDocument()
    expect(document.body.textContent).not.toContain('63%')
  })
})
