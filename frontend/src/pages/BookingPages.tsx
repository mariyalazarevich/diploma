import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { ApiError, api } from '../api/client'
import { authedApi } from '../api/session'
import { Header } from '../components/Header'
import { Calendar, buildMonthCells, calendarDateLabel, type DayTone } from '../components/Calendar'
import { OrderForm } from '../components/OrderForm'
import { isObjectId, type CatalogService } from '../data/catalog'
import type { AvailabilitySlot, Order } from '../data/models'
import { dateKey } from '../lib/format'
import { useAppSelector } from '../store/hooks'

function slotTones(slots: AvailabilitySlot[]) {
  const byDay = new Map<string, AvailabilitySlot[]>()
  for (const slot of slots) {
    const key = dateKey(new Date(slot.startsAt))
    byDay.set(key, [...(byDay.get(key) ?? []), slot])
  }
  const tones: Record<string, DayTone> = {}
  for (const [key, daySlots] of byDay) {
    const open = daySlots.filter((slot) => slot.status === 'open').length
    if (open === 0) tones[key] = 'busy'
    else if (open < daySlots.length) tones[key] = 'partial'
    else tones[key] = 'free'
  }
  return tones
}

export function BookingPage() {
  const [params] = useSearchParams()
  const serviceId = params.get('serviceId') ?? ''
  const navigate = useNavigate()
  const user = useAppSelector((state) => state.auth.user)
  const accessToken = useAppSelector((state) => state.auth.accessToken)
  const refreshToken = useAppSelector((state) => state.auth.refreshToken)
  const today = useMemo(() => new Date(), [])
  const [year, setYear] = useState(today.getFullYear())
  const [month, setMonth] = useState(today.getMonth())
  const [selected, setSelected] = useState(today)
  const [service, setService] = useState<CatalogService | null>(null)
  const [slots, setSlots] = useState<AvailabilitySlot[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading')
  const [error, setError] = useState('')
  const [location, setLocation] = useState('')
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState('')

  useEffect(() => {
    if (!isObjectId(serviceId)) {
      setStatus('missing')
      return
    }
    let cancelled = false
    async function load() {
      setStatus('loading')
      try {
        const [serviceBody, slotsBody] = await Promise.all([
          api<{ service: CatalogService }>(`/services/${serviceId}`),
          api<{ availabilitySlots: AvailabilitySlot[] }>(`/availability-slots?serviceId=${encodeURIComponent(serviceId)}`),
        ])
        if (cancelled) return
        setService(serviceBody.service)
        setSlots(slotsBody.availabilitySlots)
        setStatus('ready')
      } catch (reason) {
        if (cancelled) return
        setStatus(reason instanceof ApiError && reason.status === 404 ? 'missing' : 'error')
        setError(reason instanceof ApiError ? reason.message : 'Не удалось загрузить календарь')
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [serviceId])

  const tones = useMemo(() => slotTones(slots), [slots])
  const cells = useMemo(() => buildMonthCells(year, month, { selected, today, tones }), [year, month, selected, today, tones])
  const selectedKey = dateKey(selected)
  const daySlots = slots.filter((slot) => dateKey(new Date(slot.startsAt)) === selectedKey && slot.status === 'open')

  if (!user && (accessToken || refreshToken) && isObjectId(serviceId)) {
    return (
      <div className="shell">
        <Header />
        <main className="page">
          <p className="section__lead">Загрузка...</p>
        </main>
      </div>
    )
  }

  if (status === 'missing' || !isObjectId(serviceId)) {
    return (
      <div className="shell">
        <Header />
        <main className="page">
          <h1>Бронирование услуги</h1>
          <p className="section__lead">Выберите съёмку, чтобы посмотреть свободные окна</p>
          <Link to="/shoots" className="btn">
            К списку съёмок
          </Link>
        </main>
      </div>
    )
  }

  if (status !== 'ready' || !service) {
    return (
      <div className="shell">
        <Header />
        <main className="page">
          <p className="section__lead">{status === 'error' ? error : 'Загрузка...'}</p>
        </main>
      </div>
    )
  }

  const providerName = service.provider?.displayName || 'специалист'

  async function book(slot: AvailabilitySlot) {
    if (!user) {
      navigate('/login', { state: { from: `/booking?serviceId=${serviceId}` } })
      return
    }
    if (!location.trim()) {
      setError('Укажите место съёмки')
      return
    }
    setSubmitting(true)
    setError('')
    setSuccess('')
    try {
      await authedApi<{ order: Order }>('/orders', {
        method: 'POST',
        body: JSON.stringify({
          serviceId,
          slotId: slot.id,
          startsAt: slot.startsAt,
          endsAt: slot.endsAt,
          location: location.trim(),
          note: note.trim(),
        }),
      })
      setSuccess('Заявка отправлена. Она появилась в бронированиях.')
      const slotsBody = await api<{ availabilitySlots: AvailabilitySlot[] }>(
        `/availability-slots?serviceId=${encodeURIComponent(serviceId)}`,
      )
      setSlots(slotsBody.availabilitySlots)
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Не удалось создать заявку')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="shell">
      <Header />
      <main className="page booking-page">
        <div>
          <h1>Бронирование услуги</h1>
          <p className="section__lead">
            {service.title} · {providerName}
          </p>
          {slots.length === 0 ? <p className="section__lead">Свободных окон пока нет</p> : null}
          <Calendar
            year={year}
            month={month}
            cells={cells}
            legend
            selectedKey={selectedKey}
            onMonthChange={(nextYear, nextMonth) => {
              setYear(nextYear)
              setMonth(nextMonth)
            }}
            onSelect={(cell) => {
              setSelected(cell.date)
              setYear(cell.date.getFullYear())
              setMonth(cell.date.getMonth())
            }}
          />
        </div>
        <div>
          <div className="booking-date">{calendarDateLabel(selected)}</div>
          {!user ? (
            <p className="section__lead">
              Чтобы отправить заявку, <Link to="/login">войдите в аккаунт</Link>
            </p>
          ) : (
            <OrderForm
              title={service.title}
              slots={daySlots}
              name={user.profile.displayName || user.login}
              login={user.login}
              phone={user.profile.phone}
              location={location}
              note={note}
              submitting={submitting}
              error={error}
              success={success}
              onLocation={setLocation}
              onNote={setNote}
              onSubmit={book}
            />
          )}
        </div>
      </main>
    </div>
  )
}

export function OrderPage() {
  return <Navigate to="/shoots" replace />
}
