import { beforeEach, describe, expect, it } from 'vitest'
import { PUBLIC_CACHE_KEY, readPublicCache, savePublicCache } from '../lib/publicCache.js'

describe('public response cache', () => {
  beforeEach(() => localStorage.clear())

  it('stores the latest real-data payload with a timestamp', () => {
    savePublicCache('summary', { cityWideRate: 0.3 })
    const stored = JSON.parse(localStorage.getItem(PUBLIC_CACHE_KEY))
    expect(stored.summary.savedAt).toEqual(expect.any(Number))
    expect(readPublicCache('summary')).toEqual({ cityWideRate: 0.3 })
  })
})
