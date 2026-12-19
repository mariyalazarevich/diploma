import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { ApiError, api } from '../api/client'

export type UserRole = 'client' | 'photographer' | 'videographer'

export type UserProfile = {
  displayName: string
  avatarUrl: string
  bio: string
  phone: string
  city: string
  country: string
  languages: string[]
  categories: string[]
  readiness: string
  resultFormat: string
  bookingTerms: string
  ratingAvg: number
  reviewCount: number
}

export type User = {
  id: string
  login: string
  email: string
  role: UserRole
  profile: UserProfile
}

export type Session = {
  user: User
  accessToken: string
  refreshToken: string
}

type AuthState = {
  user: User | null
  accessToken: string | null
  refreshToken: string | null
  resetEmail: string | null
  resetToken: string | null
  status: 'idle' | 'loading'
  error: string | null
}

const ACCESS_KEY = 'accessToken'
const REFRESH_KEY = 'refreshToken'
const RESET_EMAIL_KEY = 'resetEmail'
const RESET_TOKEN_KEY = 'resetToken'

function readStorage(storage: Storage, key: string) {
  try {
    return storage.getItem(key)
  } catch {
    return null
  }
}

function writeStorage(storage: Storage, key: string, value: string) {
  try {
    storage.setItem(key, value)
  } catch {
    /* storage can be unavailable */
  }
}

function removeStorage(storage: Storage, key: string) {
  try {
    storage.removeItem(key)
  } catch {
    /* storage can be unavailable */
  }
}

function saveTokens(accessToken: string, refreshToken: string) {
  writeStorage(localStorage, ACCESS_KEY, accessToken)
  writeStorage(localStorage, REFRESH_KEY, refreshToken)
}

function clearTokens() {
  removeStorage(localStorage, ACCESS_KEY)
  removeStorage(localStorage, REFRESH_KEY)
}

function clearReset() {
  removeStorage(sessionStorage, RESET_EMAIL_KEY)
  removeStorage(sessionStorage, RESET_TOKEN_KEY)
}

function syncStoredTokens(state: AuthState) {
  state.accessToken = readStorage(localStorage, ACCESS_KEY)
  state.refreshToken = readStorage(localStorage, REFRESH_KEY)
  if (!state.accessToken && !state.refreshToken) state.user = null
}

function readError(error: unknown) {
  if (error instanceof ApiError) return error.message
  if (error instanceof Error && error.message) return error.message
  return 'Не удалось выполнить запрос'
}

const initialState: AuthState = {
  user: null,
  accessToken: readStorage(localStorage, ACCESS_KEY),
  refreshToken: readStorage(localStorage, REFRESH_KEY),
  resetEmail: readStorage(sessionStorage, RESET_EMAIL_KEY),
  resetToken: readStorage(sessionStorage, RESET_TOKEN_KEY),
  status: 'idle',
  error: null,
}

export const registerUser = createAsyncThunk<
  { user: User },
  { login: string; email: string; password: string; role?: UserRole },
  { rejectValue: string }
>('auth/register', async (body, { rejectWithValue }) => {
  try {
    return await api('/auth/register', { method: 'POST', body: JSON.stringify(body) })
  } catch (error) {
    return rejectWithValue(readError(error))
  }
})

export const loginUser = createAsyncThunk<Session, { login: string; password: string }, { rejectValue: string }>(
  'auth/login',
  async (body, { rejectWithValue }) => {
    try {
      const session = await api<Session>('/auth/login', { method: 'POST', body: JSON.stringify(body) })
      saveTokens(session.accessToken, session.refreshToken)
      clearReset()
      return session
    } catch (error) {
      return rejectWithValue(readError(error))
    }
  },
)

export const refreshSession = createAsyncThunk<Session, void, { rejectValue: string; state: { auth: AuthState } }>(
  'auth/refresh',
  async (_, { getState, rejectWithValue }) => {
    const refreshToken = getState().auth.refreshToken
    if (!refreshToken) return rejectWithValue('Нет refresh-токена')
    try {
      const session = await api<Session>('/auth/refresh', {
        method: 'POST',
        body: JSON.stringify({ refreshToken }),
      })
      saveTokens(session.accessToken, session.refreshToken)
      return session
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) clearTokens()
      return rejectWithValue(readError(error))
    }
  },
)

export const fetchMe = createAsyncThunk<User | null, void, { rejectValue: string; state: { auth: AuthState } }>(
  'auth/me',
  async (_, { getState, dispatch, rejectWithValue }) => {
    let { accessToken, refreshToken } = getState().auth
    if (!accessToken && !refreshToken) return null

    const load = (token: string) => api<{ user: User }>('/auth/me', {}, token)

    try {
      if (!accessToken) throw new ApiError('Нет access-токена', 401)
      return (await load(accessToken)).user
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 401) {
        return rejectWithValue(readError(error))
      }
      const refreshed = await dispatch(refreshSession())
      if (!refreshSession.fulfilled.match(refreshed)) {
        clearTokens()
        return rejectWithValue('Сессия истекла')
      }
      accessToken = refreshed.payload.accessToken
      return (await load(accessToken)).user
    }
  },
)

export const sendResetCode = createAsyncThunk<{ message: string }, string, { rejectValue: string }>(
  'auth/forgot',
  async (email, { rejectWithValue }) => {
    try {
      const result = await api<{ message: string }>('/auth/forgot', {
        method: 'POST',
        body: JSON.stringify({ email }),
      })
      writeStorage(sessionStorage, RESET_EMAIL_KEY, email)
      return result
    } catch (error) {
      return rejectWithValue(readError(error))
    }
  },
)

export const verifyResetCode = createAsyncThunk<
  { resetToken: string },
  { email: string; code: string },
  { rejectValue: string }
>('auth/forgot/verify', async (body, { rejectWithValue }) => {
  try {
    const result = await api<{ resetToken: string }>('/auth/forgot/verify', {
      method: 'POST',
      body: JSON.stringify(body),
    })
    writeStorage(sessionStorage, RESET_TOKEN_KEY, result.resetToken)
    return result
  } catch (error) {
    return rejectWithValue(readError(error))
  }
})

export const resetPassword = createAsyncThunk<
  { message: string },
  { resetToken: string; password: string },
  { rejectValue: string }
>('auth/reset', async (body, { rejectWithValue }) => {
  try {
    const result = await api<{ message: string }>('/auth/reset', {
      method: 'POST',
      body: JSON.stringify(body),
    })
    clearReset()
    return result
  } catch (error) {
    return rejectWithValue(readError(error))
  }
})

export const logout = createAsyncThunk('auth/logout', async () => {
  clearTokens()
})

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearAuthError(state) {
      state.error = null
    },
    setUser(state, action: PayloadAction<User>) {
      state.user = action.payload
    },
  },
  extraReducers: (builder) => {
    const requests = [registerUser, loginUser, sendResetCode, verifyResetCode, resetPassword] as const
    for (const request of requests) {
      builder
        .addCase(request.pending, (state) => {
          state.status = 'loading'
          state.error = null
        })
        .addCase(request.rejected, (state, action) => {
          state.status = 'idle'
          state.error = action.payload ?? 'Ошибка запроса'
        })
    }

    builder
      .addCase(registerUser.fulfilled, (state) => {
        state.status = 'idle'
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.status = 'idle'
        state.user = action.payload.user
        state.accessToken = action.payload.accessToken
        state.refreshToken = action.payload.refreshToken
        state.resetEmail = null
        state.resetToken = null
      })
      .addCase(refreshSession.fulfilled, (state, action) => {
        state.user = action.payload.user
        state.accessToken = action.payload.accessToken
        state.refreshToken = action.payload.refreshToken
      })
      .addCase(refreshSession.rejected, (state) => {
        syncStoredTokens(state)
      })
      .addCase(fetchMe.fulfilled, (state, action) => {
        if (action.payload) state.user = action.payload
      })
      .addCase(fetchMe.rejected, (state) => {
        syncStoredTokens(state)
      })
      .addCase(sendResetCode.fulfilled, (state, action) => {
        state.status = 'idle'
        state.resetEmail = action.meta.arg
      })
      .addCase(verifyResetCode.fulfilled, (state, action) => {
        state.status = 'idle'
        state.resetToken = action.payload.resetToken
      })
      .addCase(resetPassword.fulfilled, (state) => {
        state.status = 'idle'
        state.resetEmail = null
        state.resetToken = null
      })
      .addCase(logout.fulfilled, (state) => {
        state.user = null
        state.accessToken = null
        state.refreshToken = null
      })
  },
})

export const { clearAuthError, setUser } = authSlice.actions
export default authSlice.reducer
