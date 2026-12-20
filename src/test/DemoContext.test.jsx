import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { DemoProvider } from '../context/DemoProvider.jsx'
import { useDemo } from '../context/DemoContext.js'

function Probe() {
  const { includeDemo, setIncludeDemo } = useDemo()
  const location = useLocation()
  return (
    <>
      <button type="button" onClick={() => setIncludeDemo(true)}>Demo: {String(includeDemo)}</button>
      <output>{location.search}</output>
    </>
  )
}

describe('DemoProvider', () => {
  it('restores demo=0 from the URL and updates the URL when toggled', () => {
    render(
      <MemoryRouter initialEntries={['/map?demo=0']}>
        <DemoProvider><Probe /></DemoProvider>
      </MemoryRouter>,
    )
    expect(screen.getByRole('button')).toHaveTextContent('Demo: false')
    fireEvent.click(screen.getByRole('button'))
    expect(screen.getByRole('button')).toHaveTextContent('Demo: true')
    expect(screen.getByText('?demo=1')).toBeInTheDocument()
  })
})
