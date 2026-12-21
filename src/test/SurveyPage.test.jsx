import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import SurveyPage from '../pages/SurveyPage.jsx'

const mocks = vi.hoisted(() => ({ getSurveyLocalities: vi.fn() }))
vi.mock('../api/client.js', () => ({
  getSurveyLocalities: mocks.getSurveyLocalities,
  submitSurveyV2: vi.fn(),
}))

let originalScrollIntoView
let originalMatchMedia

beforeEach(() => {
  localStorage.clear()
  mocks.getSurveyLocalities.mockResolvedValue(['Harohalli', 'Devanahalli', 'Kengeri', 'Yelahanka', 'Whitefield', 'Avalahalli'].map((name) => ({ name })))
  originalScrollIntoView = HTMLElement.prototype.scrollIntoView
  originalMatchMedia = Object.getOwnPropertyDescriptor(window, 'matchMedia')
  HTMLElement.prototype.scrollIntoView = vi.fn()
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: vi.fn().mockReturnValue({ matches: true }),
  })
})

afterEach(() => {
  cleanup()
  if (originalScrollIntoView) HTMLElement.prototype.scrollIntoView = originalScrollIntoView
  else delete HTMLElement.prototype.scrollIntoView
  if (originalMatchMedia) Object.defineProperty(window, 'matchMedia', originalMatchMedia)
  else delete window.matchMedia
})

function renderSurvey() {
  return render(
    <MemoryRouter><SurveyPage /></MemoryRouter>,
  )
}

async function startSurvey() {
  renderSurvey()
  fireEvent.click(await screen.findByRole('button', { name: 'Start' }))
  fireEvent.focus(screen.getByRole('combobox', { name: 'Locality' }))
  await screen.findByRole('option', { name: 'Avalahalli' })
  return screen.findByText('Locality', { selector: 'legend' })
}

describe('SurveyPage question navigation', () => {
  it('shows existing locality options on focus and filters them immediately', async () => {
    renderSurvey()
    fireEvent.click(await screen.findByRole('button', { name: 'Start' }))
    const input = await screen.findByRole('combobox', { name: 'Locality' })
    fireEvent.focus(input)
    for (const name of ['Harohalli', 'Devanahalli', 'Kengeri', 'Yelahanka', 'Whitefield', 'Avalahalli']) {
      expect(await screen.findByRole('option', { name })).toBeInTheDocument()
    }
    fireEvent.change(input, { target: { value: 'Ken' } })
    expect(screen.getByRole('option', { name: 'Kengeri' })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: 'Harohalli' })).not.toBeInTheDocument()
  })

  it('uses ArrowDown and Enter to choose the active option', async () => {
    renderSurvey()
    fireEvent.click(await screen.findByRole('button', { name: 'Start' }))
    const input = await screen.findByRole('combobox', { name: 'Locality' })
    fireEvent.focus(input)
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    expect(screen.getByRole('option', { name: 'Harohalli' })).toHaveAttribute('aria-selected', 'true')
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(input).toHaveValue('Harohalli')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    fireEvent.focus(input)
    fireEvent.keyDown(input, { key: 'Escape' })
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('selects a Photon suggestion and closes the list', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ features: [{ properties: { name: 'Mysuru' } }] }) }))
    renderSurvey()
    fireEvent.click(await screen.findByRole('button', { name: 'Start' }))
    const input = await screen.findByRole('combobox', { name: 'Locality' })
    fireEvent.change(input, { target: { value: 'Mys' } })
    expect(await screen.findByRole('option', { name: 'Use "Mys"' })).toBeInTheDocument()
    expect(await screen.findByRole('option', { name: /Mysuru/ }, { timeout: 1500 })).toBeInTheDocument()
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining('https://photon.komoot.io/api/?q=Mys&limit=6&lat=12.9716&lon=77.5946'), expect.objectContaining({ signal: expect.any(AbortSignal) }))
    fireEvent.click(screen.getByRole('option', { name: /Mysuru/ }))
    expect(input).toHaveValue('Mysuru')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('always allows the typed locality as a free-text fallback', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Offline')))
    renderSurvey()
    fireEvent.click(await screen.findByRole('button', { name: 'Start' }))
    const input = await screen.findByRole('combobox', { name: 'Locality' })
    fireEvent.change(input, { target: { value: 'Jakkur' } })
    fireEvent.click(await screen.findByRole('option', { name: 'Use "Jakkur"' }))
    expect(input).toHaveValue('Jakkur')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('uses a separate intro link instead of Back on question one', async () => {
    const legend = await startSurvey()

    expect(screen.queryByRole('button', { name: 'Back' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to introduction' })).toBeInTheDocument()
    expect(document.activeElement).toBe(legend)
  })

  it('scrolls to and focuses each new question with reduced motion enabled', async () => {
    const firstLegend = await startSurvey()
    fireEvent.change(screen.getByLabelText('Locality'), { target: { value: 'Avalahalli' } })
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))

    const nextLegend = await screen.findByText('In the last 3 months, did you or anyone in your household need healthcare?', { selector: 'legend' })
    expect(document.activeElement).toBe(nextLegend)
    expect(firstLegend.scrollIntoView).toHaveBeenCalledWith({ behavior: 'auto', block: 'start' })
    expect(nextLegend.scrollIntoView).toHaveBeenCalledWith({ behavior: 'auto', block: 'start' })
  })
})
