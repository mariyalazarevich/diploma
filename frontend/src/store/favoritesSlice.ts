import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { ApiError, api } from '../api/client'
import { logout } from './authSlice'

export type FavoriteTargetType = 'user' | 'service'

export type Favorite = {
  id: string
  userId: string
  targetType: FavoriteTargetType
  targetId: string
}

type FavoritesState = {
  items: Favorite[]
  status: 'idle' | 'loading'
  error: string | null
  hydrated: boolean
}

type FavoriteTarget = {
  targetType: FavoriteTargetType
  targetId: string
}

const initialState: FavoritesState = {
  items: [],
  status: 'idle',
  error: null,
  hydrated: false,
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

function normalizeFavorite(favorite: Favorite): Favorite {
  return {
    id: String(favorite.id),
    userId: String(favorite.userId),
    targetType: favorite.targetType,
    targetId: String(favorite.targetId),
  }
}

function sameTarget(favorite: Favorite, target: FavoriteTarget) {
  return favorite.targetType === target.targetType && favorite.targetId === target.targetId
}

export function findFavorite(items: Favorite[], targetType: FavoriteTargetType, targetId: string) {
  return items.find((item) => item.targetType === targetType && item.targetId === targetId) ?? null
}

export const fetchFavorites = createAsyncThunk<Favorite[], void, { rejectValue: string }>(
  'favorites/list',
  async (_, { getState, rejectWithValue }) => {
    try {
      const data = await api<{ favorites: Favorite[] }>('/favorites', {}, accessToken(getState))
      return data.favorites.map(normalizeFavorite)
    } catch (error) {
      return rejectWithValue(readError(error))
    }
  },
)

export const addFavorite = createAsyncThunk<Favorite, FavoriteTarget, { rejectValue: string }>(
  'favorites/add',
  async (target, { dispatch, getState, rejectWithValue }) => {
    try {
      const data = await api<{ favorite: Favorite }>(
        '/favorites',
        { method: 'POST', body: JSON.stringify(target) },
        accessToken(getState),
      )
      return normalizeFavorite(data.favorite)
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        const listed = await dispatch(fetchFavorites())
        if (fetchFavorites.fulfilled.match(listed)) {
          const existing = findFavorite(listed.payload, target.targetType, target.targetId)
          if (existing) return existing
        }
      }
      return rejectWithValue(readError(error))
    }
  },
)

export const removeFavorite = createAsyncThunk<string, FavoriteTarget, { rejectValue: string }>(
  'favorites/remove',
  async (target, { dispatch, getState, rejectWithValue }) => {
    try {
      const state = getState() as { favorites: FavoritesState }
      let favorite = findFavorite(state.favorites.items, target.targetType, target.targetId)
      if (!favorite) {
        const listed = await dispatch(fetchFavorites())
        if (fetchFavorites.fulfilled.match(listed)) {
          favorite = findFavorite(listed.payload, target.targetType, target.targetId)
        }
      }
      if (!favorite) throw new ApiError('Запись не найдена', 404)
      await api(`/favorites/${favorite.id}`, { method: 'DELETE' }, accessToken(getState))
      return favorite.id
    } catch (error) {
      return rejectWithValue(readError(error))
    }
  },
)

const favoritesSlice = createSlice({
  name: 'favorites',
  initialState,
  reducers: {
    clearFavorites(state) {
      state.items = []
      state.status = 'idle'
      state.error = null
      state.hydrated = false
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchFavorites.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(fetchFavorites.fulfilled, (state, action) => {
        state.status = 'idle'
        state.items = action.payload
        state.hydrated = true
      })
      .addCase(fetchFavorites.rejected, (state, action) => {
        state.status = 'idle'
        state.error = action.payload ?? 'Ошибка запроса'
        state.hydrated = true
      })
      .addCase(addFavorite.fulfilled, (state, action) => {
        state.error = null
        if (!state.items.some((item) => item.id === action.payload.id || sameTarget(item, action.payload))) {
          state.items.unshift(action.payload)
        }
      })
      .addCase(addFavorite.rejected, (state, action) => {
        state.error = action.payload ?? 'Ошибка запроса'
      })
      .addCase(removeFavorite.fulfilled, (state, action) => {
        state.error = null
        state.items = state.items.filter((item) => item.id !== action.payload)
      })
      .addCase(removeFavorite.rejected, (state, action) => {
        state.error = action.payload ?? 'Ошибка запроса'
      })
      .addCase(logout.fulfilled, (state) => {
        state.items = []
        state.status = 'idle'
        state.error = null
        state.hydrated = false
      })
  },
})

export const { clearFavorites } = favoritesSlice.actions
export default favoritesSlice.reducer
