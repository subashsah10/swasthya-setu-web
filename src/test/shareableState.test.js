import { describe, expect, it, vi } from 'vitest'
import { copyShareableView, normalizeShareableSearch, shareableViewUrl } from '../features/shareableState.js'

describe('shareable view state', () => {
  it('keeps current filters and forces the explicit demo setting', () => {
    expect(shareableViewUrl({ pathname: '/map', search: '?locality=Kengeri&layer=barrier&barrier=COST&week=2026-12-01&password=no', includeDemo: true, origin: 'https://site.test' }))
      .toBe('https://site.test/map?locality=Kengeri&layer=barrier&barrier=COST&week=2026-12-01&demo=1')
  })

  it('preserves non-map view parameters and repeated filters while excluding credential-like names', () => {
    expect(normalizeShareableSearch('?tab=plan&l=A%2CB&status=OPEN&status=RESOLVED&access_token=secret'))
      .toBe('tab=plan&l=A%2CB&status=OPEN&status=RESOLVED')
  })

  it('copies the generated URL', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    const link = await copyShareableView({ pathname: '/compare', search: '?l=A%2CB', includeDemo: false, origin: 'https://site.test', clipboard: { writeText } })
    expect(link).toBe('https://site.test/compare?l=A%2CB&demo=0')
    expect(writeText).toHaveBeenCalledWith(link)
  })
})
