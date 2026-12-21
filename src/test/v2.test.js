import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../api/client.js', () => {
  class MockApiError extends Error {
    constructor(message, status) {
      super(message)
      this.status = status
    }
  }
  return {
    ApiError: MockApiError,
    apiRequest: vi.fn(),
    queryString: (parameters) => {
      const query = new URLSearchParams()
      Object.entries(parameters).forEach(([key, value]) => query.set(key, String(value)))
      return `?${query.toString()}`
    },
  }
})

import { ApiError, apiRequest } from '../api/client.js'
import { getAllTrends, getSummary } from '../api/v2.js'

describe('all-trends API fallback', () => {
  beforeEach(() => vi.resetAllMocks())

  it('falls back to per-locality trends only when the bulk route is missing', async () => {
    apiRequest.mockImplementation(async (path) => {
      if (path.startsWith('/api/v2/analytics/trends')) throw new ApiError('not found', 404)
      if (path.startsWith('/api/v2/analytics/localities?')) {
        return [{ name: 'A & B' }, { name: 'Kengeri' }]
      }
      if (path.includes('A%20%26%20B')) return { change4w: '0.05', series: [{ date: '2026-12-12', responseCount: '8' }] }
      if (path.includes('Kengeri')) return { change4w: null, series: [] }
      throw new Error(`Unexpected request: ${path}`)
    })

    const result = await getAllTrends(12, { includeDemo: false })
    expect(result.weeks).toBe(12)
    expect(result.localities).toHaveLength(2)
    expect(result.localities[0].locality).toBe('A & B')
    expect(result.localities[0].change4w).toBe(0.05)
    expect(result.localities[0].series[0].responseCount).toBe(8)
    expect(apiRequest).toHaveBeenCalledTimes(4)
  })

  it('does not hide non-404 failures', async () => {
    apiRequest.mockRejectedValueOnce(new ApiError('server error', 500))
    await expect(getAllTrends()).rejects.toMatchObject({ status: 500 })
    expect(apiRequest).toHaveBeenCalledTimes(1)
  })

  it('forces real-data-only requests even when callers request demo data', async () => {
    apiRequest.mockResolvedValue({ cityWideStatus: 'OK' })
    await getSummary({ includeDemo: true })
    expect(apiRequest).toHaveBeenCalledWith('/api/v2/analytics/summary?includeDemo=false', { skipAuth: true })
  })
})
