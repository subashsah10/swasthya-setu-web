import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Sheet } from '../ui/Sheet.jsx'

afterEach(cleanup)

describe('Sheet', () => {
  it('closes on Escape', () => {
    const onClose = vi.fn()
    render(<Sheet open title="More" onClose={onClose}><button type="button">Action</button></Sheet>)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('keeps focus in the sheet and returns it when closed', () => {
    const opener = document.createElement('button')
    document.body.append(opener)
    opener.focus()
    const view = render(<Sheet open title="More" onClose={() => {}}><button type="button">Action</button></Sheet>)
    const closeButton = view.getByRole('button', { name: 'Close More' })
    expect(closeButton).toHaveFocus()
    const outside = document.createElement('button')
    document.body.append(outside)
    outside.focus()
    expect(closeButton).toHaveFocus()
    view.rerender(<Sheet open={false} title="More" onClose={() => {}} />)
    expect(opener).toHaveFocus()
    opener.remove()
    outside.remove()
  })
})
