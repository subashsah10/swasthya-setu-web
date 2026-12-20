import { describe, expect, it, vi } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'
import { CampRecommendationCard } from '../../features/CampRecommendationCard.jsx'

afterEach(cleanup)

describe('CampRecommendationCard', () => {
  it('renders safely when recommendation fields are missing', () => {
    const onSchedule = vi.fn()
    render(<CampRecommendationCard recommendation={{}} rank={1} total={1} onSchedule={onSchedule}/> )
    expect(screen.getByText('No additional reasons were supplied.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Schedule this camp/ })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Schedule this camp/ }))
    expect(onSchedule).toHaveBeenCalledWith({})
  })
})
