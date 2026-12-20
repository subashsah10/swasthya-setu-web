import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { ImpactTimelineItem } from '../../pages/ImpactPage.jsx'

const baseItem = { campId: 1, title: 'Community camp', locality: 'Avalahalli', campDate: '2026-11-01', attendees: 90, referrals: 8 }
afterEach(cleanup)

describe('ImpactTimelineItem', () => {
  it('shows a measured before-and-after change and caution', () => {
    render(<ImpactTimelineItem item={{ ...baseItem, impactStatus: 'MEASURED', beforeRate: 0.5, afterRate: 0.38, caution: 'Reports are not clinical assessments.' }}/>)
    expect(screen.getByText('Measured')).toBeInTheDocument()
    expect(screen.getByText('Down 12 points')).toBeInTheDocument()
    expect(screen.getByText('Reports are not clinical assessments.')).toBeInTheDocument()
    expect(screen.getByLabelText(/Before: 50.0%; After: 38.0%/)).toBeInTheDocument()
  })

  it('shows the follow-up pending status', () => {
    render(<ImpactTimelineItem item={{ ...baseItem, impactStatus: 'PENDING_FOLLOW_UP' }}/>)
    expect(screen.getAllByText('Follow-up measurement pending')).toHaveLength(2)
  })

  it('shows insufficient snapshots without rates', () => {
    render(<ImpactTimelineItem item={{ ...baseItem, impactStatus: 'INSUFFICIENT_SNAPSHOTS', beforeRate: null, afterRate: null }}/>)
    expect(screen.getAllByText('Not enough data yet')).toHaveLength(2)
    expect(document.body.textContent).not.toContain('%')
  })
})
