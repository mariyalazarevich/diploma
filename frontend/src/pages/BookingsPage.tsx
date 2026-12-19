import { useEffect, useState } from 'react'
import { ApiError } from '../api/client'
import { authedApi } from '../api/session'
import { AccountShell } from '../components/AccountShell'
import { BookingBoard } from '../components/BookingBoard'
import type { Order, OrderStatus } from '../data/models'

export function BookingsPage({ role }: { role: 'photographer' | 'user' }) {
  const [items, setItems] = useState<Order[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [reviewOrder, setReviewOrder] = useState<Order | null>(null)
  const [rating, setRating] = useState(5)
  const [text, setText] = useState('')

  async function load() {
    setStatus('loading')
    try {
      const query = role === 'photographer' ? 'as=provider' : 'as=client'
      const body = await authedApi<{ orders: Order[] }>(`/orders?${query}`)
      setItems(body.orders)
      setStatus('ready')
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Не удалось загрузить бронирования')
      setStatus('error')
    }
  }

  useEffect(() => {
    void load()
  }, [role])

  async function changeStatus(id: string, next: OrderStatus) {
    setBusyId(id)
    setError('')
    try {
      const body = await authedApi<{ order: Order }>(`/orders/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: next }),
      })
      setItems((current) => current.map((item) => (item.id === id ? body.order : item)))
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Не удалось обновить заказ')
    } finally {
      setBusyId(null)
    }
  }

  async function deliver(id: string, delivery: Order['delivery']) {
    setBusyId(id)
    setError('')
    try {
      const body = await authedApi<{ order: Order }>(`/orders/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ delivery }),
      })
      setItems((current) => current.map((item) => (item.id === id ? body.order : item)))
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Не удалось сохранить материалы')
      throw reason
    } finally {
      setBusyId(null)
    }
  }

  async function sendReview() {
    if (!reviewOrder) return
    setBusyId(reviewOrder.id)
    setError('')
    try {
      await authedApi('/reviews', {
        method: 'POST',
        body: JSON.stringify({ orderId: reviewOrder.id, rating, text }),
      })
      setReviewOrder(null)
      setText('')
      await load()
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Не удалось сохранить отзыв')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <AccountShell role={role}>
      {status === 'loading' ? <p className="section__lead">Загрузка бронирований...</p> : null}
      {status === 'error' ? <p className="section__lead">{error}</p> : null}
      {status === 'ready' ? (
        <BookingBoard
          items={items}
          role={role}
          empty={role === 'photographer' ? 'Пока нет заявок' : 'У вас пока нет бронирований'}
          messagesTo={role === 'photographer' ? '/account/photographer/messages' : '/account/user/messages'}
          busyId={busyId}
          error={error}
          onStatus={changeStatus}
          onDeliver={deliver}
          onReview={role === 'user' ? setReviewOrder : undefined}
        />
      ) : null}
      {reviewOrder ? (
        <form
          className="panel panel--spaced"
          onSubmit={(event) => {
            event.preventDefault()
            void sendReview()
          }}
        >
          <h2>Отзыв о съёмке «{reviewOrder.serviceTitle}»</h2>
          <label className="field-label">
            <span>Оценка</span>
            <select value={rating} onChange={(event) => setRating(Number(event.target.value))} aria-label="Оценка">
              {[5, 4, 3, 2, 1].map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
          <textarea
            className="profile-edit profile-edit--area"
            rows={4}
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Расскажите, как прошла съёмка"
            aria-label="Текст отзыва"
          />
          <div className="settings-actions">
            <button type="button" className="btn btn--outline" onClick={() => setReviewOrder(null)}>
              Отмена
            </button>
            <button type="submit" className="btn" disabled={!text.trim() || busyId === reviewOrder.id}>
              Сохранить отзыв
            </button>
          </div>
        </form>
      ) : null}
    </AccountShell>
  )
}
