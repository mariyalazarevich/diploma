import { useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { fetchMe } from './store/authSlice'
import { clearFavorites, fetchFavorites } from './store/favoritesSlice'
import { useAppDispatch, useAppSelector } from './store/hooks'
import { BookingPage, OrderPage } from './pages/BookingPages'
import { HomePage, PhotographersPage, ShootsPage, VideographersPage } from './pages/CatalogPages'
import { PhotographerPublicPage, ShootPublicPage } from './pages/DetailPages'
import { ForgotCodePage, ForgotPasswordPage, LoginPage, RegisterPage, ResetPasswordPage } from './pages/AuthPages'
import {
  PhotographerBookingsPage,
  PhotographerCalendarPage,
  PhotographerChatPage,
  PhotographerProfilePage,
  PhotographerReviewsPage,
  PhotographerSettingsPage,
  PhotographerShootsPage,
  PortfolioPage,
  ShootFormPage,
} from './pages/PhotographerPages'
import {
  FavoritesPage,
  ReviewsPage,
  UserBookingsPage,
  UserChatPage,
  UserProfilePage,
  UserSettingsPage,
} from './pages/UserPages'

export default function App() {
  const dispatch = useAppDispatch()
  const accessToken = useAppSelector((state) => state.auth.accessToken)

  useEffect(() => {
    void dispatch(fetchMe())
  }, [dispatch])

  useEffect(() => {
    if (accessToken) void dispatch(fetchFavorites())
    else dispatch(clearFavorites())
  }, [accessToken, dispatch])

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot" element={<ForgotPasswordPage />} />
      <Route path="/forgot/code" element={<ForgotCodePage />} />
      <Route path="/reset" element={<ResetPasswordPage />} />

      <Route path="/" element={<HomePage />} />
      <Route path="/photographers" element={<PhotographersPage />} />
      <Route path="/photographers/:id" element={<PhotographerPublicPage />} />
      <Route path="/videographers" element={<VideographersPage />} />
      <Route path="/shoots" element={<ShootsPage />} />
      <Route path="/shoots/:id" element={<ShootPublicPage />} />
      <Route path="/booking" element={<BookingPage />} />
      <Route path="/order" element={<OrderPage />} />

      <Route path="/account/photographer" element={<PhotographerProfilePage />} />
      <Route path="/account/photographer/portfolio" element={<PortfolioPage />} />
      <Route path="/account/photographer/bookings" element={<PhotographerBookingsPage />} />
      <Route path="/account/photographer/messages" element={<PhotographerChatPage />} />
      <Route path="/account/photographer/shoots/new" element={<ShootFormPage />} />
      <Route path="/account/photographer/shoots/:id/edit" element={<ShootFormPage />} />
      <Route path="/account/photographer/shoots" element={<PhotographerShootsPage />} />
      <Route path="/account/photographer/calendar" element={<PhotographerCalendarPage />} />
      <Route path="/account/photographer/reviews" element={<PhotographerReviewsPage />} />
      <Route path="/account/photographer/settings" element={<PhotographerSettingsPage />} />

      <Route path="/account/user" element={<UserProfilePage />} />
      <Route path="/account/user/bookings" element={<UserBookingsPage />} />
      <Route path="/account/user/favorites" element={<FavoritesPage />} />
      <Route path="/account/user/messages" element={<UserChatPage />} />
      <Route path="/account/user/reviews" element={<ReviewsPage />} />
      <Route path="/account/user/settings" element={<UserSettingsPage />} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
