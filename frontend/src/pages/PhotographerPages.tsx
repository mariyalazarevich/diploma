import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { ApiError } from '../api/client'
import { authedApi } from '../api/session'
import { AccountShell } from '../components/AccountShell'
import { Calendar, buildMonthCells, calendarDateLabel, type DayTone } from '../components/Calendar'
import { Icon } from '../components/icons/Icon'
import { Button, Rating, TextArea, TextField } from '../components/ui'
import { priceLabel, ratingLabel, reviewCountLabel, roleLabel, sortedPhotoUrls, type CatalogService } from '../data/catalog'
import type { AvailabilitySlot, CalendarEvent, Order, PortfolioItem } from '../data/models'
import { currencies, currencyCode, currencySymbol, shootTypes } from '../data/shoots'
import { dateKey, formatShortDay, formatTime } from '../lib/format'
import { imageFromFile } from '../lib/image'
import { useAppSelector } from '../store/hooks'
import { BookingsPage } from './BookingsPage'
import { ChatPage } from './ChatPage'
import { ProfilePage } from './ProfilePage'
import { PhotographerReviewsPage as Reviews } from './ReviewsPages'
import { SettingsPage } from './SettingsPage'

export function PhotographerProfilePage() {
  return <ProfilePage role="photographer" />
}

export function PhotographerBookingsPage() {
  return <BookingsPage role="photographer" />
}

export function PhotographerChatPage() {
  return <ChatPage role="photographer" />
}

export function PhotographerReviewsPage() {
  return <Reviews />
}

export function PhotographerSettingsPage() {
  return <SettingsPage role="photographer" />
}

export function PortfolioPage() {
  const user = useAppSelector((state) => state.auth.user)
  const fileRef = useRef<HTMLInputElement>(null)
  const [openId, setOpenId] = useState<string | null>(null)
  const [tiles, setTiles] = useState<PortfolioItem[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState('')

  async function load() {
    if (!user) return
    const userId = user.id
    setStatus('loading')
    try {
      const body = await authedApi<{ portfolioItems: PortfolioItem[] }>(`/portfolio-items?ownerId=${encodeURIComponent(userId)}`)
      setTiles(body.portfolioItems)
      setStatus('ready')
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Не удалось загрузить портфолио')
      setStatus('error')
    }
  }

  useEffect(() => {
    void load()
  }, [user])

  const pinned = tiles.filter((tile) => tile.pinned)
  const rest = tiles.filter((tile) => !tile.pinned)

  async function togglePin(id: string) {
    const tile = tiles.find((item) => item.id === id)
    if (!tile) return
    try {
      const body = await authedApi<{ portfolioItem: PortfolioItem }>(`/portfolio-items/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ pinned: !tile.pinned }),
      })
      setTiles((current) => current.map((item) => (item.id === id ? body.portfolioItem : item)))
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Не удалось обновить работу')
    }
    setOpenId(null)
  }

  async function removeTile(id: string) {
    try {
      await authedApi(`/portfolio-items/${id}`, { method: 'DELETE' })
      setTiles((current) => current.filter((item) => item.id !== id))
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Не удалось удалить работу')
    }
    setOpenId(null)
  }

  async function addFiles(files: FileList | null) {
    if (!files?.length) return
    setError('')
    try {
      for (const file of Array.from(files)) {
        const url = await imageFromFile(file)
        const body = await authedApi<{ portfolioItem: PortfolioItem }>('/portfolio-items', {
          method: 'POST',
          body: JSON.stringify({ url, kind: 'photo', pinned: false, sortOrder: tiles.length }),
        })
        setTiles((current) => [...current, body.portfolioItem])
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Не удалось добавить работу')
    }
  }

  return (
    <AccountShell role="photographer">
      <div className="portfolio">
        <h1>
          <Icon name="pin" /> Закрепленные
        </h1>
        {status === 'loading' ? <p className="section__lead">Загрузка портфолио...</p> : null}
        {error ? <p className="form-error">{error}</p> : null}
        {status === 'ready' && tiles.length === 0 ? <p className="section__lead">Портфолио пока пусто</p> : null}
        <div className="photo-grid">
          {pinned.map((tile) => (
            <PhotoTile
              key={tile.id}
              src={tile.url}
              pinned
              open={openId === tile.id}
              onToggle={() => setOpenId(openId === tile.id ? null : tile.id)}
              onPin={() => void togglePin(tile.id)}
              onDelete={() => void removeTile(tile.id)}
            />
          ))}
        </div>
        {pinned.length > 0 && rest.length > 0 ? <hr className="portfolio__divider" /> : null}
        <div className="photo-grid">
          {rest.map((tile) => (
            <PhotoTile
              key={tile.id}
              src={tile.url}
              pinned={false}
              open={openId === tile.id}
              onToggle={() => setOpenId(openId === tile.id ? null : tile.id)}
              onPin={() => void togglePin(tile.id)}
              onDelete={() => void removeTile(tile.id)}
            />
          ))}
        </div>
        <input
          ref={fileRef}
          className="avatar-edit__file"
          type="file"
          accept="image/*"
          multiple
          onChange={(event) => {
            void addFiles(event.target.files)
            event.target.value = ''
          }}
        />
        <button type="button" className="add-fab" onClick={() => fileRef.current?.click()}>
          <Icon name="add-ring" /> Добавить
        </button>
      </div>
    </AccountShell>
  )
}

function PhotoTile({
  src,
  pinned,
  open,
  onToggle,
  onPin,
  onDelete,
}: {
  src: string
  pinned: boolean
  open: boolean
  onToggle: () => void
  onPin: () => void
  onDelete: () => void
}) {
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) onToggle()
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open, onToggle])

  return (
    <figure className="photo-tile">
      <img src={src} alt="" />
      <div className="photo-tile__menu-wrap select" ref={menuRef}>
        <button
          type="button"
          className="photo-tile__menu"
          aria-label="Действия"
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={onToggle}
        >
          <Icon name="menu" />
        </button>
        {open ? (
          <ul className="select__menu photo-tile__dropdown" role="menu">
            <li>
              <button type="button" role="menuitem" onClick={onPin}>
                <Icon name={pinned ? 'unpin' : 'pin'} />
                {pinned ? 'Открепить' : 'Закрепить'}
              </button>
            </li>
            <li>
              <button type="button" role="menuitem" onClick={onDelete}>
                <Icon name="trash" />
                Удалить
              </button>
            </li>
          </ul>
        ) : null}
      </div>
    </figure>
  )
}

const hours = Array.from({ length: 14 }, (_, index) => `${String(index + 8).padStart(2, '0')}:00`)

function OptionSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: string[]
  onChange: (value: string) => void
}) {
  const [open, setOpen] = useState(false)
  return (
    <div className="select">
      <button type="button" className="select__button" aria-label={label} aria-expanded={open} onClick={() => setOpen((current) => !current)}>
        {value}
        <Icon name="chevron-down" size={16} />
      </button>
      {open ? (
        <ul className="select__menu">
          {options.map((option) => (
            <li key={option}>
              <button
                type="button"
                onClick={() => {
                  onChange(option)
                  setOpen(false)
                }}
              >
                {option}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

function clock(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '12:00'
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

function atTime(day: Date, time: string) {
  const [hoursValue, minutesValue] = time.split(':').map(Number)
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), hoursValue || 0, minutesValue || 0, 0, 0)
}

export function PhotographerCalendarPage() {
  const user = useAppSelector((state) => state.auth.user)
  const today = useMemo(() => new Date(), [])
  const [year, setYear] = useState(today.getFullYear())
  const [month, setMonth] = useState(today.getMonth())
  const [selected, setSelected] = useState(today)
  const [view, setView] = useState<'events' | 'intervals'>('events')
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [slots, setSlots] = useState<AvailabilitySlot[]>([])
  const [services, setServices] = useState<CatalogService[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState('')
  const [title, setTitle] = useState('')
  const [start, setStart] = useState('12:00')
  const [end, setEnd] = useState('16:00')
  const [note, setNote] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [serviceId, setServiceId] = useState('')
  const [slotStart, setSlotStart] = useState('12:00')
  const [slotEnd, setSlotEnd] = useState('14:00')

  async function load() {
    if (!user) return
    setStatus('loading')
    try {
      const [eventBody, orderBody, slotBody, serviceBody] = await Promise.all([
        authedApi<{ calendarEvents: CalendarEvent[] }>('/calendar-events'),
        authedApi<{ orders: Order[] }>('/orders?as=provider'),
        authedApi<{ availabilitySlots: AvailabilitySlot[] }>(`/availability-slots?providerId=${encodeURIComponent(user.id)}`),
        authedApi<{ services: CatalogService[] }>(`/services?providerId=${encodeURIComponent(user.id)}&active=all`),
      ])
      setEvents(eventBody.calendarEvents)
      setOrders(orderBody.orders)
      setSlots(slotBody.availabilitySlots)
      setServices(serviceBody.services)
      setServiceId((current) => current || serviceBody.services[0]?.id || '')
      setStatus('ready')
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Не удалось загрузить календарь')
      setStatus('error')
    }
  }

  useEffect(() => {
    void load()
  }, [user])

  const selectedKey = dateKey(selected)
  const marks = useMemo(() => {
    const next = new Set<string>()
    for (const event of events) next.add(dateKey(new Date(event.startsAt)))
    for (const order of orders) {
      if (order.status !== 'cancelled') next.add(dateKey(new Date(order.startsAt)))
    }
    for (const slot of slots) next.add(dateKey(new Date(slot.startsAt)))
    return next
  }, [events, orders, slots])

  const tones = useMemo(() => {
    const next: Record<string, DayTone> = {}
    for (const key of marks) next[key] = 'soft'
    return next
  }, [marks])

  const cells = useMemo(
    () => buildMonthCells(year, month, { selected, today, tones, marks }),
    [year, month, selected, today, tones, marks],
  )

  const upcoming = orders
    .filter((order) => order.status === 'confirmed' || order.status === 'pending')
    .filter((order) => new Date(order.endsAt).getTime() >= today.getTime())
    .sort((left, right) => new Date(left.startsAt).getTime() - new Date(right.startsAt).getTime())
    .slice(0, 5)

  const dayEvents = events.filter((event) => dateKey(new Date(event.startsAt)) === selectedKey)
  const dayOrders = orders.filter((order) => dateKey(new Date(order.startsAt)) === selectedKey && order.status !== 'cancelled')
  const daySlots = slots.filter((slot) => dateKey(new Date(slot.startsAt)) === selectedKey)

  function resetEventForm() {
    setEditingId(null)
    setTitle('')
    setStart('12:00')
    setEnd('16:00')
    setNote('')
  }

  function editEvent(event: CalendarEvent) {
    setEditingId(event.id)
    setTitle(event.title)
    setStart(clock(event.startsAt))
    setEnd(clock(event.endsAt))
    setNote(event.note)
    setView('events')
  }

  async function saveEvent(formEvent: FormEvent) {
    formEvent.preventDefault()
    setError('')
    try {
      const payload = {
        title: title.trim() || 'Событие',
        startsAt: atTime(selected, start).toISOString(),
        endsAt: atTime(selected, end).toISOString(),
        note,
      }
      if (editingId) {
        await authedApi(`/calendar-events/${editingId}`, { method: 'PATCH', body: JSON.stringify(payload) })
      } else {
        await authedApi('/calendar-events', { method: 'POST', body: JSON.stringify(payload) })
      }
      resetEventForm()
      await load()
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Не удалось сохранить событие')
    }
  }

  async function removeEvent(id: string) {
    try {
      await authedApi(`/calendar-events/${id}`, { method: 'DELETE' })
      if (editingId === id) resetEventForm()
      await load()
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Не удалось удалить событие')
    }
  }

  async function addSlot() {
    if (!serviceId) {
      setError('Сначала добавьте съёмку')
      return
    }
    try {
      await authedApi('/availability-slots', {
        method: 'POST',
        body: JSON.stringify({
          serviceId,
          startsAt: atTime(selected, slotStart).toISOString(),
          endsAt: atTime(selected, slotEnd).toISOString(),
        }),
      })
      await load()
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Не удалось добавить окно')
    }
  }

  async function removeSlot(id: string) {
    try {
      await authedApi(`/availability-slots/${id}`, { method: 'DELETE' })
      await load()
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Не удалось удалить окно')
    }
  }

  return (
    <AccountShell role="photographer">
      <div className="calendar-page">
        <section>
          <h1>Календарь</h1>
          {status === 'loading' ? <p className="section__lead">Загрузка календаря...</p> : null}
          {error ? <p className="form-error">{error}</p> : null}
          <Calendar
            year={year}
            month={month}
            cells={cells}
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
          <h2>Ближайшие записи</h2>
          {status === 'ready' && upcoming.length === 0 ? <p className="section__lead">Ближайших записей пока нет</p> : null}
          <ul className="upcoming">
            {upcoming.map((item) => (
              <li key={item.id}>
                <div>
                  <strong>{item.client.displayName}</strong>
                  <span>
                    {formatShortDay(item.startsAt)} <em>{formatTime(item.startsAt)}–{formatTime(item.endsAt)}</em>
                  </span>
                </div>
                <span className="pill">{item.status === 'confirmed' ? 'Подтверждено' : 'Ожидает'}</span>
              </li>
            ))}
          </ul>
        </section>
        <aside className="calendar-page__side">
          <div className="calendar-page__toolbar">
            <h2 className="calendar-page__date">{calendarDateLabel(selected)}</h2>
            <div className="calendar-switch" role="tablist" aria-label="Вид дня">
              <button type="button" role="tab" aria-selected={view === 'events'} className={view === 'events' ? 'is-active' : ''} onClick={() => setView('events')}>
                События
              </button>
              <button type="button" role="tab" aria-selected={view === 'intervals'} className={view === 'intervals' ? 'is-active' : ''} onClick={() => setView('intervals')}>
                Интервалы
              </button>
            </div>
          </div>
          {view === 'events' ? (
            <>
              {dayEvents.length === 0 && dayOrders.length === 0 ? <p className="section__lead">На этот день событий нет</p> : null}
              <ul className="upcoming">
                {dayOrders.map((order) => (
                  <li key={order.id}>
                    <div>
                      <strong>{order.client.displayName}</strong>
                      <span>
                        {order.serviceTitle} · {formatTime(order.startsAt)}–{formatTime(order.endsAt)}
                      </span>
                    </div>
                    <span className="pill">{order.status === 'confirmed' ? 'Подтверждено' : order.status === 'pending' ? 'Ожидает' : 'Завершено'}</span>
                  </li>
                ))}
                {dayEvents.map((event) => (
                  <li key={event.id}>
                    <div>
                      <strong>{event.title}</strong>
                      <span>
                        {formatTime(event.startsAt)}–{formatTime(event.endsAt)}
                      </span>
                    </div>
                    <span>
                      <button type="button" className="text-btn" onClick={() => editEvent(event)}>
                        Изменить
                      </button>
                      <button type="button" className="text-btn" onClick={() => void removeEvent(event.id)}>
                        Удалить
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
              <form className="event-card" onSubmit={(event) => void saveEvent(event)}>
                <div className="event-card__head">
                  <h3>{editingId ? 'Редактирование события' : 'Новое событие'}</h3>
                </div>
                <label>Название</label>
                <TextField value={title} onChange={(event) => setTitle(event.target.value)} aria-label="Название события" />
                <label>Время начала</label>
                <OptionSelect label="Время начала" value={start} options={hours.includes(start) ? hours : [start, ...hours]} onChange={setStart} />
                <label>Время окончания</label>
                <OptionSelect label="Время окончания" value={end} options={hours.includes(end) ? hours : [end, ...hours]} onChange={setEnd} />
                <label>Заметки</label>
                <TextArea placeholder="Введите текст" rows={3} aria-label="Заметки" value={note} onChange={(event) => setNote(event.target.value)} />
                <Button type="submit">Сохранить</Button>
              </form>
            </>
          ) : (
            <form
              className="event-card"
              onSubmit={(event) => {
                event.preventDefault()
                void addSlot()
              }}
            >
              <div className="event-card__head">
                <h3>Свободные интервалы</h3>
              </div>
              {services.length === 0 ? <p className="section__lead">Сначала добавьте съёмку, чтобы открыть окна</p> : null}
              {services.length > 0 ? (
                <>
                  <label>Тип съемки</label>
                  <OptionSelect
                    label="Тип съемки"
                    value={services.find((item) => item.id === serviceId)?.title || services[0].title}
                    options={services.map((item) => item.title)}
                    onChange={(titleValue) => {
                      const match = services.find((item) => item.title === titleValue)
                      if (match) setServiceId(match.id)
                    }}
                  />
                </>
              ) : null}
              <label>Интервалы</label>
              {daySlots.length === 0 ? <p className="section__lead">На этот день окон пока нет</p> : null}
              <ul className="interval-list">
                {daySlots.map((slot) => (
                  <li key={slot.id} className="interval-row">
                    <span>
                      {formatTime(slot.startsAt)} - {formatTime(slot.endsAt)}
                      {slot.status === 'booked' ? ' · занято' : ''}
                    </span>
                    {slot.status === 'open' ? (
                      <button type="button" aria-label="Удалить интервал" onClick={() => void removeSlot(slot.id)}>
                        ×
                      </button>
                    ) : null}
                  </li>
                ))}
              </ul>
              <label>Начало</label>
              <OptionSelect label="Начало интервала" value={slotStart} options={hours} onChange={setSlotStart} />
              <label>Окончание</label>
              <OptionSelect label="Окончание интервала" value={slotEnd} options={hours} onChange={setSlotEnd} />
              <button type="button" className="interval-add" onClick={() => void addSlot()}>
                <Icon name="add-ring" /> Добавить интервал
              </button>
              <Button type="submit">Сохранить</Button>
            </form>
          )}
        </aside>
      </div>
    </AccountShell>
  )
}

export function PhotographerShootsPage() {
  const user = useAppSelector((state) => state.auth.user)
  const [shoots, setShoots] = useState<CatalogService[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!user) return
    const userId = user.id
    let cancelled = false
    async function load() {
      setStatus('loading')
      try {
        const body = await authedApi<{ services: CatalogService[] }>(
          `/services?providerId=${encodeURIComponent(userId)}&active=all`,
        )
        if (cancelled) return
        setShoots(body.services)
        setStatus('ready')
      } catch (reason) {
        if (cancelled) return
        setError(reason instanceof ApiError ? reason.message : 'Не удалось загрузить съёмки')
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
      <div className="mine-shoots">
        <h1>Мои съемки</h1>
        {status === 'loading' ? <p className="section__lead">Загрузка съемок...</p> : null}
        {status === 'error' ? <p className="section__lead">{error}</p> : null}
        {status === 'ready' && shoots.length === 0 ? <p className="section__lead">Пока нет съемок</p> : null}
        {shoots.map((shoot) => (
          <article key={shoot.id} className="person-card person-card--wide mine-card">
            <div className="person-card__top shoot-card__top">
              <div className="person-card__id">
                <h3>
                  <Link to={`/shoots/${shoot.id}`}>{shoot.title}</Link>
                </h3>
                <p className="price-row">
                  <span className="price">{priceLabel(shoot.price)}</span>
                  {shoot.details ? <span className="price-note">{shoot.details}</span> : null}
                </p>
                {user ? (
                  <Link to={`/photographers/${user.id}`} className="author">
                    {user.profile.avatarUrl ? <img src={user.profile.avatarUrl} alt="" /> : null}
                    <span className="author__meta">
                      <span className="author__name">{user.profile.displayName || user.login}</span>
                      <span className="author__role">
                        {roleLabel(user.role)}
                        <Rating value={ratingLabel(user.profile.ratingAvg)} count={reviewCountLabel(user.profile.reviewCount)} />
                      </span>
                    </span>
                  </Link>
                ) : null}
              </div>
              <div className="mine-card__actions">
                <Link to={`/account/photographer/shoots/${shoot.id}/edit`} className="btn">
                  <Icon name="edit" size={14} />
                  Редактировать
                </Link>
                <Link to="/account/photographer/calendar" className="btn">
                  <Icon name="add-ring" size={16} />
                  Добавить окошки
                </Link>
              </div>
            </div>
            {shoot.description ? <p className="person-card__bio">{shoot.description}</p> : null}
            {sortedPhotoUrls(shoot.photos).length > 0 ? (
              <div className="thumbs">
                {sortedPhotoUrls(shoot.photos).map((src) => (
                  <img key={src} src={src} alt="" />
                ))}
              </div>
            ) : null}
          </article>
        ))}
        <Link to="/account/photographer/shoots/new" className="add-fab">
          <Icon name="add-ring" /> Добавить
        </Link>
      </div>
    </AccountShell>
  )
}

type Draft = {
  title: string
  category: string
  price: string
  currency: string
  city: string
  departure: string
  duration: string
  readiness: string
  resultFormat: string
  bookingTerms: string
  description: string
  photos: string[]
}

const emptyDraft = (): Draft => ({
  title: '',
  category: '',
  price: '',
  currency: '$',
  city: '',
  departure: '',
  duration: '',
  readiness: '',
  resultFormat: '',
  bookingTerms: '',
  description: '',
  photos: [],
})

function toDraft(shoot: CatalogService): Draft {
  return {
    title: shoot.title,
    category: shoot.category,
    price: String(shoot.price.amount),
    currency: currencySymbol(shoot.price.currency),
    city: shoot.city ?? '',
    departure: shoot.departure ?? '',
    duration: shoot.duration ?? '',
    readiness: shoot.readiness ?? '',
    resultFormat: shoot.resultFormat ?? '',
    bookingTerms: shoot.bookingTerms ?? '',
    description: shoot.description,
    photos: sortedPhotoUrls(shoot.photos),
  }
}

function CurrencySelect({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="select price-field__currency">
      <button type="button" className="select__button select__button--field" aria-label="Валюта" aria-expanded={open} onClick={() => setOpen((current) => !current)}>
        {value}
        <Icon name="chevron-down" size={16} />
      </button>
      {open ? (
        <ul className="select__menu">
          {currencies.map((option) => (
            <li key={option}>
              <button
                type="button"
                onClick={() => {
                  onChange(option)
                  setOpen(false)
                }}
              >
                {option}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

function FieldSelect({
  label,
  value,
  placeholder,
  options,
  onChange,
}: {
  label: string
  value: string
  placeholder: string
  options: string[]
  onChange: (value: string) => void
}) {
  const [open, setOpen] = useState(false)
  return (
    <div className="field-label">
      <span>{label}</span>
      <div className="select">
        <button
          type="button"
          className={value ? 'select__button select__button--field' : 'select__button select__button--field is-placeholder'}
          aria-expanded={open}
          onClick={() => setOpen((current) => !current)}
        >
          {value || placeholder}
          <Icon name="chevron-down" size={16} />
        </button>
        {open ? (
          <ul className="select__menu">
            {options.map((option) => (
              <li key={option}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(option)
                    setOpen(false)
                  }}
                >
                  {option}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  )
}

export function ShootFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const fileRef = useRef<HTMLInputElement>(null)
  const [draft, setDraft] = useState<Draft>(emptyDraft)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(Boolean(id))
  const [missing, setMissing] = useState(false)

  useEffect(() => {
    if (!id) {
      setDraft(emptyDraft())
      setLoading(false)
      return
    }
    let cancelled = false
    async function load() {
      try {
        const body = await authedApi<{ service: CatalogService }>(`/services/${id}`)
        if (cancelled) return
        setDraft(toDraft(body.service))
        setLoading(false)
      } catch {
        if (cancelled) return
        setMissing(true)
        setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [id])

  if (missing) return <Navigate to="/account/photographer/shoots" replace />

  const patch = (partial: Partial<Draft>) => setDraft((current) => ({ ...current, ...partial }))

  async function addPhotos(files: FileList | null) {
    if (!files?.length) return
    try {
      const next = await Promise.all(Array.from(files).map((file) => imageFromFile(file)))
      patch({ photos: [...draft.photos, ...next] })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Не удалось добавить фото')
    }
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!draft.title || !draft.price) {
      setError('Укажите тип съёмки и стоимость')
      return
    }
    const amount = Number(draft.price.replace(',', '.'))
    if (!Number.isFinite(amount) || amount < 0) {
      setError('Укажите корректную стоимость')
      return
    }
    const payload = {
      title: draft.title,
      category: draft.category || draft.title,
      description: draft.description,
      city: draft.city,
      departure: draft.departure,
      duration: draft.duration,
      readiness: draft.readiness,
      resultFormat: draft.resultFormat,
      bookingTerms: draft.bookingTerms,
      price: { amount, currency: currencyCode(draft.currency) },
      photos: draft.photos.map((url, sortOrder) => ({ url, sortOrder })),
    }
    try {
      if (id) {
        await authedApi(`/services/${id}`, { method: 'PATCH', body: JSON.stringify(payload) })
      } else {
        await authedApi('/services', { method: 'POST', body: JSON.stringify(payload) })
      }
      navigate('/account/photographer/shoots')
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Не удалось сохранить съёмку')
    }
  }

  return (
    <AccountShell role="photographer">
      {loading ? <p className="section__lead">Загрузка съёмки...</p> : null}
      {!loading ? (
        <form className="shoot-form" onSubmit={(event) => void save(event)}>
          <Link to="/account/photographer/shoots" className="shoot-form__back">
            <Icon name="chevron-left" size={18} />
            Мои съемки
          </Link>
          <p className="shoot-form__lead">{id ? 'Редактирование съемки' : 'Добавление съемки'}</p>
          <div className="shoot-form__card">
            <div className="shoot-form__row">
              <FieldSelect
                label="Тип съёмки"
                value={draft.title}
                placeholder="Например, свадебная съёмка"
                options={shootTypes}
                onChange={(title) => patch({ title, category: title })}
              />
              <div className="field-label">
                <span>Стоимость</span>
                <div className="price-field">
                  <CurrencySelect value={draft.currency} onChange={(currency) => patch({ currency })} />
                  <TextField
                    aria-label="Стоимость"
                    value={draft.price}
                    placeholder="80"
                    onChange={(event) => patch({ price: event.target.value })}
                  />
                </div>
              </div>
            </div>
            <div className="shoot-form__row">
              <div className="field-label">
                <span>Город съёмки</span>
                <TextField
                  aria-label="Город съёмки"
                  value={draft.city}
                  placeholder="Минск"
                  onChange={(event) => patch({ city: event.target.value })}
                />
              </div>
              <div className="field-label">
                <span>Выезд</span>
                <TextField
                  aria-label="Выезд"
                  value={draft.departure}
                  placeholder="По Минску бесплатно"
                  onChange={(event) => patch({ departure: event.target.value })}
                />
              </div>
            </div>
            <div className="shoot-form__row">
              <div className="field-label">
                <span>Длительность</span>
                <TextField
                  aria-label="Длительность"
                  value={draft.duration}
                  placeholder="1 час"
                  onChange={(event) => patch({ duration: event.target.value })}
                />
              </div>
              <div className="field-label">
                <span>Бронирование</span>
                <TextField
                  aria-label="Бронирование"
                  value={draft.bookingTerms}
                  placeholder="От 2 месяцев"
                  onChange={(event) => patch({ bookingTerms: event.target.value })}
                />
              </div>
            </div>
            <div className="shoot-form__row">
              <div className="field-label">
                <span>Готовность</span>
                <TextField
                  aria-label="Готовность"
                  value={draft.readiness}
                  placeholder="7–14 дней"
                  onChange={(event) => patch({ readiness: event.target.value })}
                />
              </div>
              <div className="field-label">
                <span>Формат</span>
                <TextField
                  aria-label="Формат"
                  value={draft.resultFormat}
                  placeholder="Цифровые фото (JPEG)"
                  onChange={(event) => patch({ resultFormat: event.target.value })}
                />
              </div>
            </div>
            <div className="field-label">
              <span>Описание</span>
              <TextArea
                aria-label="Описание"
                rows={4}
                placeholder="Расскажите, что входит в съёмку и какую атмосферу вы создаёте"
                value={draft.description}
                onChange={(event) => patch({ description: event.target.value })}
              />
            </div>
            <div className="field-label">
              <span>Фотографии</span>
              <p className="shoot-form__hint">Добавьте снимки с похожих съёмок — их увидят в карточке услуги</p>
              <div className="shoot-form__photos">
                {draft.photos.map((src) => (
                  <img key={src} src={src} alt="" />
                ))}
                <input
                  ref={fileRef}
                  className="avatar-edit__file"
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(event) => {
                    void addPhotos(event.target.files)
                    event.target.value = ''
                  }}
                />
                <button type="button" className="shoot-form__add" onClick={() => fileRef.current?.click()}>
                  <span>+</span>
                  Добавить
                </button>
              </div>
            </div>
            {error ? <p className="form-error">{error}</p> : null}
            <div className="shoot-form__actions">
              <Link to="/account/photographer/shoots" className="btn btn--outline">
                Отмена
              </Link>
              <Button type="submit">Сохранить</Button>
            </div>
          </div>
        </form>
      ) : null}
    </AccountShell>
  )
}
