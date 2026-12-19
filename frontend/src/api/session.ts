import { ApiError, api } from './client'
import type { Session } from '../store/authSlice'

const ACCESS_KEY = 'accessToken'
const REFRESH_KEY = 'refreshToken'

function readStorage(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function writeStorage(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* storage can be unavailable */
  }
}

export function accessToken() {
  return readStorage(ACCESS_KEY)
}

async function refreshAccessToken() {
  const refreshToken = readStorage(REFRESH_KEY)
  if (!refreshToken) throw new ApiError('Нет refresh-токена', 401)
  const session = await api<Session>('/auth/refresh', {
    method: 'POST',
    body: JSON.stringify({ refreshToken }),
  })
  writeStorage(ACCESS_KEY, session.accessToken)
  writeStorage(REFRESH_KEY, session.refreshToken)
  return session.accessToken
}

export async function authedApi<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = accessToken()
  try {
    return await api<T>(path, init, token)
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error
    const nextToken = await refreshAccessToken()
    return api<T>(path, init, nextToken)
  }
}
