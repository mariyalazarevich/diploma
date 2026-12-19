import { configureStore } from '@reduxjs/toolkit'
import authReducer from './authSlice'
import favoritesReducer from './favoritesSlice'
import usersReducer from './usersSlice'

export const store = configureStore({
  reducer: {
    auth: authReducer,
    users: usersReducer,
    favorites: favoritesReducer,
  },
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
