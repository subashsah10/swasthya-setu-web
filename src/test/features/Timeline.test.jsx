import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Timeline } from '../../features/explore/Timeline.jsx'

afterEach(cleanup)

const dates = ['2026-10-05', '2026-10-12', '2026-10-19']

describe('Explore timeline', () => {
  it('selects a week from the slider and returns to live', () => {
    const onSelectDate = vi.fn()
    const onLive = vi.fn()
    render(<Timeline dates={dates} selectedDate={dates[1]} latestDate={dates[2]} query={{ isPending: false, isError: false }} isPlaying={false} onPlayPause={vi.fn()} speed={1} onSpeedChange={vi.fn()} onSelectDate={onSelectDate} onLive={onLive} onRetry={vi.fn()}/>)
    fireEvent.change(screen.getByRole('slider'), { target: { value: '0' } })
    expect(onSelectDate).toHaveBeenCalledWith(dates[0])
    fireEvent.click(screen.getByRole('button', { name: /live/i }))
    expect(onLive).toHaveBeenCalledOnce()
  })

  it('exposes play and playback speed controls', () => {
    const onPlayPause = vi.fn()
    const onSpeedChange = vi.fn()
    render(<Timeline dates={dates} selectedDate={dates[0]} latestDate={dates[2]} query={{ isPending: false, isError: false }} isPlaying={false} onPlayPause={onPlayPause} speed={1} onSpeedChange={onSpeedChange} onSelectDate={vi.fn()} onLive={vi.fn()} onRetry={vi.fn()}/>)
    fireEvent.click(screen.getByRole('button', { name: 'Play timeline' }))
    expect(onPlayPause).toHaveBeenCalledOnce()
    fireEvent.click(screen.getByRole('button', { name: /playback speed 1x/i }))
    expect(onSpeedChange).toHaveBeenCalledWith(2)
  })
})
