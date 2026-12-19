import { useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Order, OrderStatus } from '../data/models'
import { formatMoney, formatWhen } from '../lib/format'
import { Icon } from './icons/Icon'
import { Button, StatusBadge } from './ui'

const tabs: { id: 'all' | OrderStatus; label: string }[] = [
  { id: 'all', label: 'Все' },
  { id: 'pending', label: 'Ожидают' },
  { id: 'confirmed', label: 'Подтверждены' },
  { id: 'done', label: 'Завершены' },
  { id: 'cancelled', label: 'Отменены' },
]

export function BookingBoard({
  items,
  role,
  empty,
  messagesTo,
  busyId,
  error,
  onStatus,
  onDeliver,
  onReview,
}: {
  items: Order[]
  role: 'photographer' | 'user'
  empty: string
  messagesTo: string
  busyId: string | null
  error: string
  onStatus: (id: string, status: OrderStatus) => Promise<void> | void
  onDeliver: (id: string, delivery: Order['delivery']) => Promise<void> | void
  onReview?: (order: Order) => void
}) {
  const [tab, setTab] = useState<(typeof tabs)[number]['id']>('all')
  const [openId, setOpenId] = useState<string | null>(null)
  const visible = items.filter((item) => tab === 'all' || item.status === tab)

  return (
    <section className="bookings">
      <h1>Бронирования и заказы</h1>
      <div className="tabs" role="tablist">
        {tabs.map((item) => (
          <button key={item.id} type="button" className={tab === item.id ? 'is-active' : ''} onClick={() => setTab(item.id)}>
            {item.label}
          </button>
        ))}
      </div>
      {error ? <p className="form-error">{error}</p> : null}
      {items.length === 0 ? <p className="section__lead">{empty}</p> : null}
      {items.length > 0 && visible.length === 0 ? <p className="section__lead">В этом разделе пока пусто</p> : null}
      <div className="booking-list">
        {visible.map((item) => {
          const peer = role === 'photographer' ? item.client : item.provider
          const canDeliver = role === 'photographer' && item.status === 'done'
          const open = canDeliver && openId === item.id
          const busy = busyId === item.id

          return (
            <article key={item.id} className={canDeliver ? 'booking-card booking-card--done' : 'booking-card'}>
              <span className="booking-card__avatar">
                {peer.avatarUrl ? <img src={peer.avatarUrl} alt="" /> : <Icon name="user-circle" size={40} />}
              </span>
              <div className="booking-card__body">
                <strong>{peer.displayName}</strong>
                <p className="booking-card__service">{item.serviceTitle}</p>
                <p className="booking-card__when">{formatWhen(item.startsAt, item.endsAt, item.location)}</p>
                <p className="booking-card__price">{formatMoney(item.price.amount, item.price.currency)}</p>
              </div>
              <div className="booking-card__side">
                <div className="booking-card__status">
                  <StatusBadge status={item.status} />
                  {canDeliver ? (
                    <button
                      type="button"
                      className={open ? 'booking-card__expand is-open' : 'booking-card__expand'}
                      aria-expanded={open}
                      aria-label={open ? 'Свернуть заказ' : 'Развернуть заказ'}
                      onClick={() => setOpenId(open ? null : item.id)}
                    >
                      <Icon name="chevron-down" />
                    </button>
                  ) : null}
                </div>
                <div className="booking-card__actions">
                  {role === 'photographer' && item.status === 'pending' ? (
                    <>
                      <Button variant="primary" disabled={busy} onClick={() => void onStatus(item.id, 'confirmed')}>
                        Подтвердить
                      </Button>
                      <Button variant="ghost" disabled={busy} onClick={() => void onStatus(item.id, 'cancelled')}>
                        Отклонить
                      </Button>
                    </>
                  ) : null}
                  {role === 'photographer' && item.status === 'confirmed' ? (
                    <>
                      <Link to={messagesTo} className="btn btn--ghost">
                        Написать
                      </Link>
                      <Button variant="primary" disabled={busy} onClick={() => void onStatus(item.id, 'done')}>
                        Завершить
                      </Button>
                      <Button variant="danger" disabled={busy} onClick={() => void onStatus(item.id, 'cancelled')}>
                        Отменить
                      </Button>
                    </>
                  ) : null}
                  {item.status === 'confirmed' && role === 'user' ? (
                    <>
                      <Link to={messagesTo} className="btn btn--ghost">
                        Написать
                      </Link>
                      <Button variant="danger" disabled={busy} onClick={() => void onStatus(item.id, 'cancelled')}>
                        Отменить
                      </Button>
                    </>
                  ) : null}
                  {role === 'user' && item.status === 'pending' ? (
                    <>
                      <Link to={messagesTo} className="btn btn--ghost">
                        Написать
                      </Link>
                      <Button variant="danger" disabled={busy} onClick={() => void onStatus(item.id, 'cancelled')}>
                        Отменить
                      </Button>
                    </>
                  ) : null}
                  {role === 'user' && item.status === 'done' && !item.reviewId && onReview ? (
                    <Button variant="primary" onClick={() => onReview(item)}>
                      Оставить отзыв
                    </Button>
                  ) : null}
                </div>
              </div>
              {open ? (
                <DeliveryPanel
                  delivery={item.delivery}
                  busy={busy}
                  onSave={(delivery) => onDeliver(item.id, delivery)}
                />
              ) : null}
            </article>
          )
        })}
      </div>
    </section>
  )
}

function ClipIcon() {
  return (
    <svg className="attach-choice__clip" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M16.5 7.4v8.4a4.5 4.5 0 0 1-9 0V6.7a3 3 0 0 1 6 0v8.3a1.5 1.5 0 0 1-3 0V8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  )
}

function DeliveryPanel({
  delivery,
  busy,
  onSave,
}: {
  delivery: Order['delivery']
  busy: boolean
  onSave: (delivery: Order['delivery']) => Promise<void> | void
}) {
  const fileId = useId()
  const linkRef = useRef<HTMLInputElement>(null)
  const zipLinkRef = useRef<HTMLInputElement>(null)
  const [fileName, setFileName] = useState(delivery.zip.fileName)
  const [zipUrl, setZipUrl] = useState(delivery.zip.url)
  const [zipOpen, setZipOpen] = useState(Boolean(delivery.zip.fileName || delivery.zip.url))
  const [linkOpen, setLinkOpen] = useState(Boolean(delivery.diskUrl))
  const [link, setLink] = useState(delivery.diskUrl)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState('')

  const trimmedLink = link.trim()
  const trimmedZip = zipUrl.trim()
  const ready = Boolean((fileName && trimmedZip) || trimmedLink)

  const openZip = () => {
    setZipOpen(true)
    setSaved('')
    window.setTimeout(() => zipLinkRef.current?.focus(), 0)
  }

  const openLink = () => {
    setLinkOpen(true)
    setSaved('')
    window.setTimeout(() => linkRef.current?.focus(), 0)
  }

  const attach = async () => {
    if (!ready) {
      setError('Укажите ссылку на ZIP-архив или на диск')
      return
    }
    if (trimmedZip && !/^https?:\/\/\S+$/i.test(trimmedZip)) {
      setError('Ссылка на архив должна начинаться с http:// или https://')
      return
    }
    if (trimmedLink && !/^https?:\/\/\S+$/i.test(trimmedLink)) {
      setError('Ссылка должна начинаться с http:// или https://')
      return
    }
    if (fileName && !fileName.toLowerCase().endsWith('.zip')) {
      setError('Можно прикрепить только ZIP-архив')
      return
    }
    setError('')
    await onSave({
      zip: {
        fileName: fileName || (trimmedZip ? 'archive.zip' : ''),
        url: trimmedZip,
        size: delivery.zip.size,
      },
      diskUrl: trimmedLink,
      diskLabel: delivery.diskLabel,
    })
    setSaved('Материалы сохранены')
  }

  return (
    <div className="booking-delivery">
      <h3>Изображения и видео</h3>
      <div className="booking-delivery__row">
        <button type="button" className={fileName || trimmedZip ? 'attach-choice is-filled' : 'attach-choice'} onClick={openZip}>
          <ClipIcon />
          <span>
            <strong>{fileName || 'Прикрепить ZIP-файл'}</strong>
            <small>Нужна ссылка на архив</small>
          </span>
        </button>
        <input id={fileId} className="booking-delivery__file" type="hidden" />
        <span className="booking-delivery__or">Или</span>
        <button type="button" className={linkOpen || trimmedLink ? 'attach-choice is-filled' : 'attach-choice'} onClick={openLink}>
          <ClipIcon />
          <span>Добавить ссылку на диск</span>
        </button>
        <button type="button" className="booking-delivery__submit" disabled={busy} onClick={() => void attach()}>
          Прикрепить
        </button>
      </div>
      {zipOpen ? (
        <div className="booking-delivery__fields">
          <input
            className="booking-delivery__link"
            type="text"
            placeholder="имя-архива.zip"
            value={fileName}
            onChange={(event) => {
              setFileName(event.target.value)
              setSaved('')
              setError('')
            }}
          />
          <input
            ref={zipLinkRef}
            className="booking-delivery__link"
            type="url"
            inputMode="url"
            placeholder="https:// ссылка на ZIP"
            value={zipUrl}
            onChange={(event) => {
              setZipUrl(event.target.value)
              setSaved('')
              setError('')
            }}
          />
        </div>
      ) : null}
      {linkOpen ? (
        <input
          ref={linkRef}
          className="booking-delivery__link"
          type="url"
          inputMode="url"
          placeholder="https://"
          value={link}
          onChange={(event) => {
            setLink(event.target.value)
            setSaved('')
            setError('')
          }}
        />
      ) : null}
      {error ? <p className="booking-delivery__error">{error}</p> : null}
      {saved ? <p className="booking-delivery__saved">{saved}</p> : null}
    </div>
  )
}
