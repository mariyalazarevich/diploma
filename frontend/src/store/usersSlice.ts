import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { ApiError, api } from '../api/client'
import { logout, setUser, type User } from './authSlice'

type UsersState = {
  items: User[]
  current: User | null
  status: 'idle' | 'loading'
  error: string | null
}

type UserUpdate = {
  id: string
  login?: string
  email?: string
  password?: string
  profile?: Partial<
    Pick<
      User['profile'],
      | 'displayName'
      | 'avatarUrl'
      | 'bio'
      | 'phone'
      | 'city'
      | 'country'
      | 'languages'
      | 'categories'
      | 'readiness'
      | 'resultFormat'
      | 'bookingTerms'
    >
  >
}

const initialState: UsersState = {
  items: [],
  current: null,
  status: 'idle',
  error: null,
}

function readError(error: unknown) {
  if (error instanceof ApiError) return error.message
  if (error instanceof Error && error.message) return error.message
  return 'Не удалось выполнить запрос'
}

function accessToken(getState: () => unknown) {
  const token = (getState() as { auth: { accessToken: string | null } }).auth.accessToken
  if (!token) throw new ApiError('Нет access-токена', 401)
  return token
}

export const fetchUsers = createAsyncThunk<User[], void, { rejectValue: string }>(
  'users/list',
  async (_, { getState, rejectWithValue }) => {
    try {
      const data = await api<{ users: User[] }>('/users', {}, accessToken(getState))
      return data.users
    } catch (error) {
      return rejectWithValue(readError(error))
    }
  },
)

export const fetchUser = createAsyncThunk<User, string, { rejectValue: string }>(
  'users/get',
  async (id, { getState, rejectWithValue }) => {
    try {
      const data = await api<{ user: User }>(`/users/${id}`, {}, accessToken(getState))
      return data.user
    } catch (error) {
      return rejectWithValue(readError(error))
    }
  },
)

export const createUser = createAsyncThunk<
  User,
  { login: string; email: string; password: string },
  { rejectValue: string }
>('users/create', async (body, { rejectWithValue }) => {
  try {
    const data = await api<{ user: User }>('/users', { method: 'POST', body: JSON.stringify(body) })
    return data.user
  } catch (error) {
    return rejectWithValue(readError(error))
  }
})

export const updateUser = createAsyncThunk<User, UserUpdate, { rejectValue: string }>(
  'users/update',
  async ({ id, ...body }, { dispatch, getState, rejectWithValue }) => {
    try {
      const data = await api<{ user: User }>(`/users/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      }, accessToken(getState))
      const currentId = (getState() as { auth: { user: User | null } }).auth.user?.id
      if (currentId === data.user.id) dispatch(setUser(data.user))
      return data.user
    } catch (error) {
      return rejectWithValue(readError(error))
    }
  },
)

export const deleteUser = createAsyncThunk<string, string, { rejectValue: string }>(
  'users/delete',
  async (id, { dispatch, getState, rejectWithValue }) => {
    try {
      await api(`/users/${id}`, { method: 'DELETE' }, accessToken(getState))
      const currentId = (getState() as { auth: { user: User | null } }).auth.user?.id
      if (currentId === id) await dispatch(logout())
      return id
    } catch (error) {
      return rejectWithValue(readError(error))
    }
  },
)

const usersSlice = createSlice({
  name: 'users',
  initialState,
  reducers: {
    clearUsersError(state) {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    const requests = [fetchUsers, fetchUser, createUser, updateUser, deleteUser] as const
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
      .addCase(fetchUsers.fulfilled, (state, action) => {
        state.status = 'idle'
        state.items = action.payload
      })
      .addCase(fetchUser.fulfilled, (state, action) => {
        state.status = 'idle'
        state.current = action.payload
      })
      .addCase(createUser.fulfilled, (state, action) => {
        state.status = 'idle'
        state.current = action.payload
        state.items.unshift(action.payload)
      })
      .addCase(updateUser.fulfilled, (state, action) => {
        state.status = 'idle'
        state.current = action.payload
        state.items = state.items.map((user) => (user.id === action.payload.id ? action.payload : user))
      })
      .addCase(deleteUser.fulfilled, (state, action) => {
        state.status = 'idle'
        state.items = state.items.filter((user) => user.id !== action.payload)
        if (state.current?.id === action.payload) state.current = null
      })
  },
})

export const { clearUsersError } = usersSlice.actions
export default usersSlice.reducer
