import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { authedApi } from '../api/session'
import type { PhotographerCardData, ShootCardData } from '../data/catalog'
import type { Conversation } from '../data/models'
import { messagesPath } from '../lib/format'
import { addFavorite, findFavorite, removeFavorite, type FavoriteTargetType } from '../store/favoritesSlice'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { Chip, Rating } from './ui'
import { Icon } from './icons/Icon'

export type { PhotographerCardData, ShootCardData }

type CardProps = {
  extended?: boolean
  starred?: boolean
}

function PhotoRail({ photos, layout = 'compact' }: { photos: string[]; layout?: 'compact' | 'fixed' }) {
  const trackRef = useRef<HTMLDivElement>(null)
  const [overflow, setOverflow] = useState(photos.length > 4)
  const [dragging, setDragging] = useState(false)
  const mode =
    layout === 'fixed'
      ? overflow
        ? 'scroll'
        : 'center'
      : photos.length > 4
        ? 'scroll'
        : photos.length === 4
          ? 'fill'
          : 'center'

  useLayoutEffect(() => {
    const el = trackRef.current
    if (!el || layout !== 'fixed') return

    const update = () => setOverflow(el.scrollWidth - el.clientWidth > 2)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [layout, photos])

  useEffect(() => {
    const el = trackRef.current
    if (!el || mode !== 'scroll') return

    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return
      const max = el.scrollWidth - el.clientWidth
      if (max <= 1) return
      const atStart = el.scrollLeft <= 0 && event.deltaY < 0
      const atEnd = el.scrollLeft >= max - 1 && event.deltaY > 0
      if (atStart || atEnd) return
      event.preventDefault()
      el.scrollLeft += event.deltaY
    }
    el.addEventListener('wheel', onWheel, { passive: false })

    return () => {
      el.removeEventListener('wheel', onWheel)
    }
  }, [mode, photos])

  if (photos.length === 0) return null

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (mode !== 'scroll' || event.button !== 0) return
    const el = event.currentTarget
    const startX = event.clientX
    const startScroll = el.scrollLeft
    el.setPointerCapture(event.pointerId)
    setDragging(true)

    const onMove = (ev: PointerEvent) => {
      el.scrollLeft = startScroll - (ev.clientX - startX)
    }
    const onUp = () => {
      setDragging(false)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerup', onUp)
    }
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerup', onUp)
  }

  const className = [
    'photo-rail',
    layout === 'fixed' ? 'photo-rail--fixed' : '',
    `photo-rail--${mode}`,
    dragging ? 'is-dragging' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={className}>
      <div
        className="photo-rail__track"
        ref={trackRef}
        onPointerDown={onPointerDown}
        tabIndex={mode === 'scroll' ? 0 : undefined}
        aria-label={mode === 'scroll' ? 'Фотографии, можно листать' : undefined}
      >
        {photos.map((src, index) => (
          <img key={`${src}-${index}`} src={src} alt="" draggable={false} />
        ))}
      </div>
    </div>
  )
}

function FavoriteStar({
  starred = false,
  targetType,
  targetId,
}: {
  starred?: boolean
  targetType?: FavoriteTargetType
  targetId?: string
}) {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const accessToken = useAppSelector((state) => state.auth.accessToken)
  const favorites = useAppSelector((state) => state.favorites.items)
  const hydrated = useAppSelector((state) => state.favorites.hydrated)
  const [pending, setPending] = useState(false)
  const saved = targetType && targetId ? findFavorite(favorites, targetType, targetId) : null
  const on = targetType && targetId ? (hydrated ? Boolean(saved) : starred) : false

  async function toggle() {
    if (!targetType || !targetId) return
    if (!accessToken) {
      navigate('/login', { state: { from: location.pathname } })
      return
    }
    if (pending) return
    setPending(true)
    try {
      if (saved) await dispatch(removeFavorite({ targetType, targetId }))
      else await dispatch(addFavorite({ targetType, targetId }))
    } finally {
      setPending(false)
    }
  }

  return (
    <button
      type="button"
      className={on ? 'star-btn is-on' : 'star-btn'}
      aria-pressed={on}
      aria-label={on ? 'Убрать из избранного' : 'В избранное'}
      disabled={pending}
      onClick={() => void toggle()}
    >
      <Icon name={on ? 'star-fill' : 'star'} />
    </button>
  )
}

function Avatar({ src, className }: { src?: string; className?: string }) {
  if (src) return <img className={className} src={src} alt="" />
  return (
    <span className={className ? `${className} avatar--empty` : 'avatar avatar--empty'}>
      <Icon name="user-circle" size={36} />
    </span>
  )
}

function ContactButton({ participantId, className }: { participantId?: string; className?: string }) {
  const navigate = useNavigate()
  const location = useLocation()
  const user = useAppSelector((state) => state.auth.user)
  const accessToken = useAppSelector((state) => state.auth.accessToken)
  const [pending, setPending] = useState(false)

  async function contact() {
    if (!participantId) return
    if (!accessToken || !user) {
      navigate('/login', { state: { from: location.pathname } })
      return
    }
    if (user.id === participantId) return
    setPending(true)
    try {
      const body = await authedApi<{ conversation: Conversation }>('/conversations', {
        method: 'POST',
        body: JSON.stringify({ participantId }),
      })
      navigate(`${messagesPath(user.role)}?id=${body.conversation.id}`)
    } catch {
      navigate(messagesPath(user.role))
    } finally {
      setPending(false)
    }
  }

  return (
    <button type="button" className={className ?? 'btn btn--primary'} disabled={pending} onClick={() => void contact()}>
      Связаться
    </button>
  )
}

export function PhotographerCard({ extended = false, starred = false, person }: CardProps & { person: PhotographerCardData }) {
  return (
    <article className={extended ? 'person-card person-card--wide' : 'person-card'}>
      <div className="person-card__top">
        <Avatar className="avatar" src={person.avatarUrl} />
        <div className="person-card__id">
          <Link to={`/photographers/${person.id}`}>{person.name}</Link>
          <p>{person.role}</p>
          <Rating value={person.rating} count={person.reviews} />
          {person.tags.length > 0 ? (
            <div className="chips">
              {person.tags.map((tag) => (
                <Chip key={tag}>{tag}</Chip>
              ))}
            </div>
          ) : null}
        </div>
        <div className="person-card__side">
          <FavoriteStar starred={starred} targetType="user" targetId={person.id} />
          <ContactButton participantId={person.id} className="btn btn--primary person-card__contact" />
        </div>
      </div>
      {person.bio ? <p className="person-card__bio person-card__bio--fit">{person.bio}</p> : <p className="person-card__bio is-placeholder">Описание пока не добавлено</p>}
      <PhotoRail photos={person.photos} layout={extended ? 'fixed' : 'compact'} />
    </article>
  )
}

export function ShootCard({ extended = false, starred = false, offer }: CardProps & { offer: ShootCardData }) {
  const author = offer.author

  return (
    <article className={extended ? 'person-card person-card--wide' : 'person-card'}>
      <div className="person-card__top shoot-card__top">
        <div className="person-card__id">
          <h3>
            <Link to={`/shoots/${offer.id}`}>{offer.title}</Link>
          </h3>
          {extended ? (
            <p className="price-row">
              <span className="price">{offer.price}</span>
              {offer.priceNote ? <span className="price-note">{offer.priceNote}</span> : null}
            </p>
          ) : (
            <p className="price">{offer.price}</p>
          )}
          {author ? (
            <Link to={`/photographers/${author.id}`} className="author">
              <Avatar src={author.avatarUrl} />
              <span className="author__meta">
                <span className="author__name">{author.name}</span>
                <span className="author__role">
                  {author.role}
                  <Rating value={author.rating} count={author.reviews} />
                </span>
              </span>
            </Link>
          ) : null}
        </div>
        <div className="shoot-card__side">
          <FavoriteStar starred={starred} targetType="service" targetId={offer.id} />
          <div className="shoot-card__actions">
            <ContactButton participantId={author?.id} />
            <Link to={`/booking?serviceId=${offer.id}`} className="btn btn--outline">
              Календарь
            </Link>
          </div>
        </div>
      </div>
      {offer.description ? <p className="person-card__bio">{offer.description}</p> : null}
      {extended ? (
        <PhotoRail photos={offer.photos} layout="fixed" />
      ) : offer.photos.length > 0 ? (
        <div className="thumbs">
          {offer.photos.map((src, index) => (
            <img key={`${src}-${index}`} src={src} alt="" />
          ))}
        </div>
      ) : null}
    </article>
  )
}
