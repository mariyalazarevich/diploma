import { useEffect, useState } from 'react'
import { ApiError } from '../api/client'
import { authedApi } from '../api/session'
import { AccountShell } from '../components/AccountShell'
import { Icon } from '../components/icons/Icon'
import { Rating } from '../components/ui'
import type { AccountUser, Review } from '../data/models'
import { useAppSelector } from '../store/hooks'

function reviewDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('ru-RU')
}

export function UserReviewsPage() {
  const user = useAppSelector((state) => state.auth.user)
  const [reviews, setReviews] = useState<Review[]>([])
  const [providers, setProviders] = useState<Record<string, AccountUser>>({})
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const [rating, setRating] = useState(5)

  async function load() {
    if (!user) return
    const userId = user.id
    setStatus('loading')
    try {
      const body = await authedApi<{ reviews: Review[] }>(`/reviews?authorId=${encodeURIComponent(userId)}`)
      const ids = [...new Set(body.reviews.map((item) => item.providerId))]
      const loaded = await Promise.all(
        ids.map((id) =>
          authedApi<{ user: AccountUser }>(`/users/${id}`)
            .then((item) => item.user)
            .catch(() => null),
        ),
      )
      const next: Record<string, AccountUser> = {}
      for (const item of loaded) {
        if (item) next[item.id] = item
      }
      setReviews(body.reviews)
      setProviders(next)
      setStatus('ready')
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Не удалось загрузить отзывы')
      setStatus('error')
    }
  }

  useEffect(() => {
    void load()
  }, [user])

  async function save(id: string) {
    try {
      const body = await authedApi<{ review: Review }>(`/reviews/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ text: draft, rating }),
      })
      setReviews((current) => current.map((item) => (item.id === id ? body.review : item)))
      setEditingId(null)
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Не удалось сохранить отзыв')
    }
  }

  async function remove(id: string) {
    try {
      await authedApi(`/reviews/${id}`, { method: 'DELETE' })
      setReviews((current) => current.filter((item) => item.id !== id))
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Не удалось удалить отзыв')
    }
  }

  return (
    <AccountShell role="user">
      <header className="page-head">
        <h1>Отзывы</h1>
        <p>Отзывы, которые вы оставили исполнителям</p>
      </header>
      {status === 'loading' ? <p className="section__lead">Загрузка отзывов...</p> : null}
      {status === 'error' || error ? <p className="section__lead">{error}</p> : null}
      {status === 'ready' && reviews.length === 0 ? <p className="section__lead">Вы ещё не оставляли отзывов</p> : null}
      <div className="stack">
        {reviews.map((review) => {
          const provider = providers[review.providerId]
          const editing = editingId === review.id
          return (
            <article key={review.id} className="review-card">
              <div className="review-card__top">
                <div>
                  <strong>{provider?.profile.displayName || provider?.login || 'Исполнитель'}</strong>
                  <p>
                    {review.serviceTitle} · {reviewDate(review.createdAt)}
                  </p>
                </div>
                <span className="stars" aria-label={`${review.rating} из 5`}>
                  {Array.from({ length: 5 }, (_, index) => (
                    <Icon key={index} name={index < review.rating ? 'star-fill' : 'star'} />
                  ))}
                </span>
              </div>
              {editing ? (
                <>
                  <select value={rating} onChange={(event) => setRating(Number(event.target.value))} aria-label="Оценка">
                    {[5, 4, 3, 2, 1].map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </select>
                  <textarea
                    className="profile-edit profile-edit--area"
                    rows={3}
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    aria-label="Текст отзыва"
                  />
                </>
              ) : (
                <p>{review.text}</p>
              )}
              <div className="review-card__actions">
                {editing ? (
                  <button type="button" className="btn btn--ghost" onClick={() => void save(review.id)}>
                    Сохранить
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn--ghost"
                    onClick={() => {
                      setEditingId(review.id)
                      setDraft(review.text)
                      setRating(review.rating)
                    }}
                  >
                    Изменить
                  </button>
                )}
                <button type="button" className="btn btn--danger" onClick={() => void remove(review.id)}>
                  Удалить
                </button>
              </div>
            </article>
          )
        })}
      </div>
    </AccountShell>
  )
}

export function PhotographerReviewsPage() {
  const user = useAppSelector((state) => state.auth.user)
  const [reviews, setReviews] = useState<Review[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!user) return
    const userId = user.id
    let cancelled = false
    async function load() {
      setStatus('loading')
      try {
        const body = await authedApi<{ reviews: Review[] }>(`/reviews?providerId=${encodeURIComponent(userId)}`)
        if (cancelled) return
        setReviews(body.reviews)
        setStatus('ready')
      } catch (reason) {
        if (cancelled) return
        setError(reason instanceof ApiError ? reason.message : 'Не удалось загрузить отзывы')
        setStatus('error')
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [user])

  return (
    <AccountShell role="photographer">
      <header className="page-head">
        <h1>Отзывы</h1>
        <p>Отзывы клиентов о ваших съёмках</p>
      </header>
      {status === 'loading' ? <p className="section__lead">Загрузка отзывов...</p> : null}
      {status === 'error' ? <p className="section__lead">{error}</p> : null}
      {status === 'ready' && reviews.length === 0 ? <p className="section__lead">Пока нет отзывов</p> : null}
      {reviews.length > 0 ? (
        <div className="quote-grid quote-grid--account">
          {reviews.map((review) => (
            <article key={review.id} className="quote-card">
              <h3>{review.authorName}</h3>
              <Rating value={review.rating.toFixed(1)} count={reviewDate(review.createdAt)} />
              <p>{review.text}</p>
            </article>
          ))}
        </div>
      ) : null}
    </AccountShell>
  )
}
