import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import SurveyPage from '../pages/SurveyPage.jsx'
import { DemoContext } from '../context/DemoContext.js'

const mocks = vi.hoisted(() => ({ getSurveyLocalities: vi.fn() }))
vi.mock('../api/client.js', () => ({
  getSurveyLocalities: mocks.getSurveyLocalities,
  submitSurveyV2: vi.fn(),
}))

let originalScrollIntoView
let originalMatchMedia

beforeEach(() => {
  localStorage.clear()
  mocks.getSurveyLocalities.mockResolvedValue([{ name: 'Avalahalli' }])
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
    <DemoContext.Provider value={{ includeDemo: true, setIncludeDemo: vi.fn() }}>
      <MemoryRouter><SurveyPage /></MemoryRouter>
    </DemoContext.Provider>,
  )
}

async function startSurvey() {
  renderSurvey()
  fireEvent.click(await screen.findByRole('button', { name: 'Start' }))
  await screen.findByRole('option', { name: 'Avalahalli' })
  return screen.findByText('Locality', { selector: 'legend' })
}

describe('SurveyPage question navigation', () => {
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
