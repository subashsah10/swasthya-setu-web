import { beforeEach, describe, expect, it } from 'vitest'
import { PUBLIC_CACHE_KEY, readPublicCache, savePublicCache } from '../lib/publicCache.js'

describe('public response cache', () => {
  beforeEach(() => localStorage.clear())

  it('stores the latest public payload with a timestamp and separates demo modes', () => {
    savePublicCache('summary', false, { cityWideRate: 0.3 })
    savePublicCache('summary', true, { cityWideRate: 0.4 })
    const stored = JSON.parse(localStorage.getItem(PUBLIC_CACHE_KEY))
    expect(stored['summary:real'].savedAt).toEqual(expect.any(Number))
    expect(readPublicCache('summary', false)).toEqual({ cityWideRate: 0.3 })
    expect(readPublicCache('summary', true)).toEqual({ cityWideRate: 0.4 })
  })
})
