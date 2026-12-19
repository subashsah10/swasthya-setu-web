import { fireEvent, render } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Sheet } from '../ui/Sheet.jsx'

describe('Sheet', () => {
  it('closes on Escape', () => {
    const onClose = vi.fn()
    render(<Sheet open title="More" onClose={onClose}><button type="button">Action</button></Sheet>)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledOnce()
  })
})
