import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { DemoContext } from '../context/DemoContext.js'
import CommandPalette from '../ui/CommandPalette.jsx'
import { filterPaletteCommands } from '../features/paletteModel.js'

vi.mock('../hooks/useData.js', () => ({ useLocalities: () => ({ data: [{ name: 'Kengeri', need: { barrierShares: { COST: 0.4 } } }], isPending: false, isError: false }) }))
afterEach(cleanup)

function renderPalette() {
  const close = vi.fn(), toggleTheme = vi.fn(), toast = vi.fn(), setIncludeDemo = vi.fn()
  const view = render(<MemoryRouter initialEntries={['/map?layer=need']}><DemoContext.Provider value={{ includeDemo: true, setIncludeDemo }}><CommandPalette open onClose={close} user={null} theme="light" onToggleTheme={toggleTheme} onToast={toast}/></DemoContext.Provider></MemoryRouter>)
  return { ...view, close, toggleTheme, toast, setIncludeDemo }
}

describe('command palette', () => {
  it('filters commands by label and keywords', () => {
    expect(filterPaletteCommands([{ label: 'Explore map', keywords: 'locality' }, { label: 'Resources' }], 'locality')).toHaveLength(1)
    expect(filterPaletteCommands([{ label: 'Explore map' }, { label: 'Resources' }], 'no match')).toHaveLength(0)
  })

  it('moves with arrows, executes the highlighted command with Enter, and closes on Escape', () => {
    const { close } = renderPalette()
    const input = screen.getByRole('combobox', { name: 'Search commands' })
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(close).toHaveBeenCalledOnce()
    fireEvent.keyDown(input, { key: 'Escape' })
    expect(close).toHaveBeenCalledTimes(2)
  })

  it('runs demo and theme actions from filtered choices', () => {
    const { setIncludeDemo, toggleTheme } = renderPalette()
    const input = screen.getByRole('combobox', { name: 'Search commands' })
    fireEvent.change(input, { target: { value: 'Turn demo data off' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(setIncludeDemo).toHaveBeenCalledWith(false)
    cleanup()
    const next = renderPalette()
    fireEvent.change(screen.getByRole('combobox', { name: 'Search commands' }), { target: { value: 'Switch to dark theme' } })
    fireEvent.keyDown(screen.getByRole('combobox', { name: 'Search commands' }), { key: 'Enter' })
    expect(next.toggleTheme).toHaveBeenCalledOnce()
    expect(toggleTheme).not.toHaveBeenCalled()
  })
})
