import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { BandBadge } from '../ui/BandBadge.jsx'

describe('BandBadge', () => {
  it('shows band text alongside its visual style', () => {
    render(<BandBadge band="MODERATE" />)
    expect(screen.getByText('MODERATE')).toBeInTheDocument()
  })
})
