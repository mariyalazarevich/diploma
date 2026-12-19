import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { ApiError, api } from '../api/client'
import { AccountShell } from '../components/AccountShell'
import { PhotographerCard, ShootCard, type PhotographerCardData, type ShootCardData } from '../components/cards'
import {
  photographerCardData,
  shootCardData,
  type CatalogService,
  type CatalogUser,
} from '../data/catalog'
import { useAppSelector } from '../store/hooks'
import { BookingsPage } from './BookingsPage'
import { ChatPage } from './ChatPage'
import { ProfilePage } from './ProfilePage'
import { UserReviewsPage } from './ReviewsPages'
import { SettingsPage } from './SettingsPage'

export function UserProfilePage() {
  return <ProfilePage role="user" />
}

export function UserBookingsPage() {
  return <BookingsPage role="user" />
}

export function FavoritesPage() {
  const user = useAppSelector((state) => state.auth.user)
  const accessToken = useAppSelector((state) => state.auth.accessToken)
  const refreshToken = useAppSelector((state) => state.auth.refreshToken)
  const favorites = useAppSelector((state) => state.favorites.items)
  const hydrated = useAppSelector((state) => state.favorites.hydrated)
  const favoritesError = useAppSelector((state) => state.favorites.error)
  const [people, setPeople] = useState<PhotographerCardData[]>([])
  const [offers, setOffers] = useState<ShootCardData[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!user || !hydrated) return
    let cancelled = false

    async function load() {
      setStatus('loading')
      try {
        const photographerIds = favorites.filter((item) => item.targetType === 'user').map((item) => item.targetId)
        const serviceIds = new Set(favorites.filter((item) => item.targetType === 'service').map((item) => item.targetId))
        const [servicesBody, users] = await Promise.all([
          api<{ services: CatalogService[] }>('/services'),
          Promise.all(
            photographerIds.map((id) =>
              api<{ user: CatalogUser }>(`/users/${id}`)
                .then((body) => body.user)
                .catch(() => null),
            ),
          ),
        ])
        if (cancelled) return
        const services = servicesBody.services
        setPeople(users.filter((item): item is CatalogUser => item !== null).map((item) => photographerCardData(item, services)))
        setOffers(services.filter((service) => serviceIds.has(service.id)).map(shootCardData))
        setStatus('ready')
      } catch (reason) {
        if (cancelled) return
        setError(reason instanceof ApiError ? reason.message : 'Не удалось загрузить избранное')
        setStatus('error')
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [favorites, hydrated, user])

  if (!user && (accessToken || refreshToken)) {
    return (
      <AccountShell role="user">
        <p className="is-placeholder">Загрузка избранного…</p>
      </AccountShell>
    )
  }

  if (!user) return <Navigate to="/login" replace />

  const empty = status === 'ready' && people.length === 0 && offers.length === 0

  return (
    <AccountShell role="user">
      <h1>Избранное</h1>
      {favoritesError && status !== 'error' ? <p className="section__lead">{favoritesError}</p> : null}
      {status === 'loading' || !hydrated ? <p className="section__lead">Загрузка...</p> : null}
      {status === 'error' ? <p className="section__lead">{error}</p> : null}
      {empty ? <p className="section__lead">В избранном пока пусто</p> : null}
      {status === 'ready' && (people.length > 0 || offers.length > 0) ? (
        <div className="stack stack--favorites">
          {people.map((person) => (
            <PhotographerCard key={person.id} extended starred person={person} />
          ))}
          {offers.map((offer) => (
            <ShootCard key={offer.id} extended starred offer={offer} />
          ))}
        </div>
      ) : null}
    </AccountShell>
  )
}

export function UserChatPage() {
  return <ChatPage role="user" />
}

export function ReviewsPage() {
  return <UserReviewsPage />
}

export function UserSettingsPage() {
  return <SettingsPage role="user" />
}
