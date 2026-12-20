import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiRequest, AUTH_EXPIRED_EVENT } from '../api/client.js'

describe('apiRequest authentication expiry', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    localStorage.clear()
  })

  it('clears stored auth and notifies AuthProvider on an authenticated 401', async () => {
    localStorage.setItem('swasthya-setu-auth', JSON.stringify({ token: 'expired-token' }))
    const expired = vi.fn()
    window.addEventListener(AUTH_EXPIRED_EVENT, expired)
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      status: 401,
      ok: false,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({ error: 'Unauthorized' }),
    }))

    await expect(apiRequest('/api/protected')).rejects.toMatchObject({ status: 401 })
    expect(localStorage.getItem('swasthya-setu-auth')).toBeNull()
    expect(expired).toHaveBeenCalledTimes(1)
    window.removeEventListener(AUTH_EXPIRED_EVENT, expired)
  })
})
