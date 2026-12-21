import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { TrendBadge } from '../ui/TrendBadge.jsx'

afterEach(cleanup)

describe('TrendBadge', () => {
  it('uses explicit direction, wording, and tone for rising and falling need', () => {
    const { rerender, container } = render(<TrendBadge change={0.024}/>)
    expect(screen.getByText('Up 2.4 points in 4 weeks, more unmet need reported')).toBeInTheDocument()
    expect(container.firstChild).toHaveClass('is-rising')

    rerender(<TrendBadge change={-0.013}/>)
    expect(screen.getByText('Down 1.3 points in 4 weeks, less unmet need reported')).toBeInTheDocument()
    expect(container.firstChild).toHaveClass('is-falling')
  })

  it('keeps flat and missing trend states neutral', () => {
    const { rerender, container } = render(<TrendBadge change={0}/>)
    expect(screen.getByText('No clear change in unmet need reported over 4 weeks')).toBeInTheDocument()
    expect(container.firstChild).toHaveClass('is-neutral')

    rerender(<TrendBadge change={null}/>)
    expect(screen.getByText('Trend unavailable')).toBeInTheDocument()
    expect(container.firstChild).toHaveClass('is-neutral')
  })
})
