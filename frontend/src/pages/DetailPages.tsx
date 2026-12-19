import { useEffect, useState, type ReactNode } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ApiError, api } from '../api/client'
import { authedApi } from '../api/session'
import {
  isObjectId,
  priceLabel,
  ratingLabel,
  reviewCountLabel,
  roleLabel,
  shootCardData,
  sortedPhotoUrls,
  type CatalogService,
  type CatalogUser,
} from '../data/catalog'
import type { Conversation, PortfolioItem, Review } from '../data/models'
import { ShootCard } from '../components/cards'
import { Header } from '../components/Header'
import { Icon } from '../components/icons/Icon'
import { Chip, Rating } from '../components/ui'
import { messagesPath } from '../lib/format'
import { useAppSelector } from '../store/hooks'

function Frame({ children }: { children: ReactNode }) {
  return (
    <div className="shell">
      <Header />
      <main className="page detail">{children}</main>
    </div>
  )
}

function BackLink({ to, label }: { to: string; label: string }) {
  return (
    <Link to={to} className="detail-back" aria-label={label}>
      <Icon name="chevron-left" size={18} />
    </Link>
  )
}

type FactIconName = 'check' | 'image' | 'calendar' | 'clock' | 'pin' | 'done' | 'format' | 'booking-rule' | 'duration' | 'departure'

function FactIcon({ name }: { name: FactIconName }) {
  if (name === 'done' || name === 'format' || name === 'booking-rule' || name === 'duration' || name === 'departure') {
    return <Icon name={name} className="fact-icon" />
  }
  if (name === 'check') {
    return (
      <svg className="fact-icon" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="M8.5 12.2l2.2 2.2 4.8-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  }
  if (name === 'image') {
    return (
      <svg className="fact-icon" viewBox="0 0 24 24" aria-hidden="true">
        <rect x="4" y="5" width="16" height="14" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="9" cy="10" r="1.4" fill="currentColor" />
        <path d="M6.5 16.5l3.2-3.2 2.3 2.2 2.2-2.4 3.3 3.4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    )
  }
  if (name === 'calendar') {
    return (
      <svg className="fact-icon" viewBox="0 0 24 24" aria-hidden="true">
        <rect x="4" y="5.5" width="16" height="14" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="M8 4.5v3M16 4.5v3M4 10h16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    )
  }
  if (name === 'clock') {
    return (
      <svg className="fact-icon" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="M12 8.5V12l2.6 1.8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  }
  return (
    <svg className="fact-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 20s6-5.1 6-9.2A6 6 0 0 0 6 10.8C6 14.9 12 20 12 20z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="12" cy="10.6" r="1.7" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  )
}

function Facts({
  items,
  layout = 'default',
}: {
  items: { icon: FactIconName; label: string; value: string }[]
  layout?: 'default' | 'shoot'
}) {
  if (items.length === 0) return null
  return (
    <aside className={layout === 'shoot' ? 'info-card info-card--shoot' : 'info-card'}>
      <h2>Важная информация</h2>
      <ul>
        {items.map((item) => (
          <li key={item.label}>
            <FactIcon name={item.icon} />
            <span>
              <strong>{item.label}</strong>
              {item.value}
            </span>
          </li>
        ))}
      </ul>
    </aside>
  )
}

function textValue(value: string | undefined) {
  return value?.trim() ?? ''
}

function shootImportantFacts(service: CatalogService) {
  const items: { icon: FactIconName; label: string; value: string }[] = []
  const duration = textValue(service.duration)
  const departure = textValue(service.departure)
  const bookingTerms = textValue(service.bookingTerms)
  const readiness = textValue(service.readiness)
  const resultFormat = textValue(service.resultFormat)
  const city = textValue(service.city)
  if (duration) items.push({ icon: 'duration', label: 'Длительность', value: duration })
  if (departure) items.push({ icon: 'departure', label: 'Выезд', value: departure })
  if (bookingTerms) items.push({ icon: 'booking-rule', label: 'Бронирование', value: bookingTerms })
  if (readiness) items.push({ icon: 'done', label: 'Готовность', value: readiness })
  if (resultFormat) items.push({ icon: 'format', label: 'Формат', value: resultFormat })
  if (city) items.push({ icon: 'pin', label: 'Город съёмки', value: city })
  return items
}

function importantFacts(user: CatalogUser) {
  const readiness = user.profile.readiness?.trim() ?? ''
  const resultFormat = user.profile.resultFormat?.trim() ?? ''
  const bookingTerms = user.profile.bookingTerms?.trim() ?? ''
  if (!readiness && !resultFormat && !bookingTerms) return []

  const items: { icon: FactIconName; label: string; value: string }[] = []
  if (readiness) items.push({ icon: 'done', label: 'Готовность', value: readiness })
  if (resultFormat) items.push({ icon: 'format', label: 'Формат', value: resultFormat })
  if (bookingTerms) items.push({ icon: 'booking-rule', label: 'Бронирование', value: bookingTerms })
  const place = [user.profile.city, user.profile.country].filter(Boolean).join(', ')
  if (place) items.push({ icon: 'pin', label: 'Город съёмки', value: place })
  return items
}

function Gallery({ images }: { images: string[] }) {
  if (images.length === 0) return <p className="section__lead">Работ пока нет</p>
  return (
    <div className="detail-gallery">
      {images.map((src) => (
        <img key={src} src={src} alt="" />
      ))}
    </div>
  )
}

function Avatar({ src }: { src?: string }) {
  if (src) return <img src={src} alt="" />
  return (
    <span className="avatar avatar--empty">
      <Icon name="user-circle" size={48} />
    </span>
  )
}

type DetailReview = {
  id: string
  name: string
  rating: string
  date: string
  text: string
}

function reviewDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('ru-RU')
}

function toDetailReview(review: Review): DetailReview {
  const rating = Number.isFinite(review.rating) ? review.rating.toFixed(1) : '0.0'
  return {
    id: review.id,
    name: review.authorName,
    rating,
    date: reviewDate(review.createdAt),
    text: review.text,
  }
}

function ReviewGrid({ reviews }: { reviews: DetailReview[] }) {
  return (
    <section className="detail-reviews">
      <h2>Отзывы</h2>
      {reviews.length === 0 ? <p className="section__lead">Пока нет отзывов</p> : null}
      {reviews.length > 0 ? (
        <div className="quote-grid">
          {reviews.map((review) => (
            <article key={review.id} className="quote-card">
              <h3>{review.name}</h3>
              <Rating value={review.rating} count={review.date} />
              <p>{review.text}</p>
            </article>
          ))}
        </div>
      ) : null}
    </section>
  )
}

function ContactButton({ participantId }: { participantId: string }) {
  const navigate = useNavigate()
  const location = useLocation()
  const user = useAppSelector((state) => state.auth.user)
  const accessToken = useAppSelector((state) => state.auth.accessToken)
  const [pending, setPending] = useState(false)

  async function contact() {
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
    <button type="button" className="btn detail-btn" disabled={pending} onClick={() => void contact()}>
      Связаться
    </button>
  )
}

function PhotographerFromDb({ id }: { id: string }) {
  const [user, setUser] = useState<CatalogUser | null>(null)
  const [images, setImages] = useState<string[]>([])
  const [services, setServices] = useState<CatalogService[]>([])
  const [reviews, setReviews] = useState<DetailReview[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading')

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const [userBody, servicesBody, reviewsBody, portfolioBody] = await Promise.all([
          api<{ user: CatalogUser }>(`/users/${id}`),
          api<{ services: CatalogService[] }>(`/services?providerId=${encodeURIComponent(id)}`),
          api<{ reviews: Review[] }>(`/reviews?providerId=${encodeURIComponent(id)}`).catch(() => ({ reviews: [] })),
          api<{ portfolioItems: PortfolioItem[] }>(`/portfolio-items?ownerId=${encodeURIComponent(id)}`).catch(() => ({
            portfolioItems: [],
          })),
        ])
        if (cancelled) return
        const portfolio = portfolioBody.portfolioItems.map((item) => item.url).filter(Boolean)
        const servicePhotos = servicesBody.services.flatMap((service) => sortedPhotoUrls(service.photos))
        setUser(userBody.user)
        setImages([...new Set(portfolio.length > 0 ? portfolio : servicePhotos)])
        setServices(servicesBody.services)
        setReviews(reviewsBody.reviews.map(toDetailReview))
        setStatus('ready')
      } catch (reason) {
        if (cancelled) return
        setStatus(reason instanceof ApiError && reason.status === 404 ? 'missing' : 'error')
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [id])

  if (status === 'missing') return <Navigate to="/photographers" replace />
  if (status !== 'ready' || !user) {
    return (
      <Frame>
        <p className="section__lead">{status === 'error' ? 'Не удалось загрузить профиль' : 'Загрузка...'}</p>
      </Frame>
    )
  }

  const listPath = user.role === 'videographer' ? '/videographers' : '/photographers'
  const facts = importantFacts(user)

  return (
    <Frame>
      <div className="detail-hero">
        <div>
          <div className="detail-person-head">
            <BackLink to={listPath} label="К списку специалистов" />
            <div className="detail-person">
              <Avatar src={user.profile.avatarUrl} />
              <div>
                <h1>{user.profile.displayName || user.login}</h1>
                <p>{roleLabel(user.role)}</p>
                <Rating value={ratingLabel(user.profile.ratingAvg)} count={reviewCountLabel(user.profile.reviewCount)} />
              </div>
            </div>
          </div>
          {user.profile.categories.length > 0 ? (
            <div className="chips">
              {user.profile.categories.map((tag) => (
                <Chip key={tag}>{tag}</Chip>
              ))}
            </div>
          ) : null}
          <ContactButton participantId={user.id} />
        </div>
        {images[0] ? <img className="detail-cover" src={images[0]} alt="" /> : null}
      </div>
      <div className="detail-split">
        <section>
          <h2>{user.role === 'videographer' ? 'О видеографе' : 'О фотографе'}</h2>
          <p>{user.profile.bio || 'Описание пока не добавлено.'}</p>
        </section>
        <Facts items={facts} />
      </div>
      <Gallery images={images} />
      {services.length > 0 ? (
        <section className="detail-shoots">
          <h2>Съёмки</h2>
          <div className="card-grid">
            {services.map((service) => (
              <ShootCard key={service.id} offer={{ ...shootCardData(service), author: null }} />
            ))}
          </div>
        </section>
      ) : null}
      <ReviewGrid reviews={reviews} />
    </Frame>
  )
}

export function PhotographerPublicPage() {
  const { id } = useParams()
  if (isObjectId(id)) return <PhotographerFromDb id={id} />
  return <Navigate to="/photographers" replace />
}

function ShootFromDb({ id }: { id: string }) {
  const [service, setService] = useState<CatalogService | null>(null)
  const [reviews, setReviews] = useState<DetailReview[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading')

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const [body, reviewsBody] = await Promise.all([
          api<{ service: CatalogService }>(`/services/${id}`),
          api<{ reviews: Review[] }>(`/reviews?serviceId=${encodeURIComponent(id)}`).catch(() => ({ reviews: [] })),
        ])
        if (cancelled) return
        setService(body.service)
        setReviews(reviewsBody.reviews.map(toDetailReview))
        setStatus('ready')
      } catch (reason) {
        if (cancelled) return
        setStatus(reason instanceof ApiError && reason.status === 404 ? 'missing' : 'error')
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [id])

  if (status === 'missing') return <Navigate to="/shoots" replace />
  if (status !== 'ready' || !service) {
    return (
      <Frame>
        <p className="section__lead">{status === 'error' ? 'Не удалось загрузить услугу' : 'Загрузка...'}</p>
      </Frame>
    )
  }

  const images = sortedPhotoUrls(service.photos)
  const provider = service.provider
  const facts = shootImportantFacts(service)

  return (
    <Frame>
      <div className="detail-hero detail-hero--shoot">
        <div>
          <div className="detail-heading">
            <BackLink to="/shoots" label="К списку съемок" />
            <h1>{service.title}</h1>
          </div>
          <p className="detail-price">{priceLabel(service.price)}</p>
          {service.details ? <p className="detail-note">{service.details}</p> : null}
          <div className="detail-actions">
            {provider ? <ContactButton participantId={provider.id} /> : null}
            <Link to={`/booking?serviceId=${service.id}`} className="btn btn--outline detail-btn">
              Посмотреть календарь
            </Link>
          </div>
        </div>
        {images[0] ? <img className="detail-cover" src={images[0]} alt="" /> : null}
      </div>
      <div className={facts.length > 0 ? 'detail-split detail-split--shoot' : 'detail-split detail-split--solo'}>
        <section>
          <h2>О съёмке</h2>
          <p>{service.description || 'Описание пока не добавлено.'}</p>
          {provider ? (
            <Link to={`/photographers/${provider.id}`} className="author detail-author">
              <Avatar src={provider.avatarUrl} />
              <span className="author__meta">
                <span className="author__name">{provider.displayName}</span>
                <span className="author__role">
                  {roleLabel(provider.role)}
                  <Rating value={ratingLabel(provider.ratingAvg)} count={reviewCountLabel(provider.reviewCount)} />
                </span>
              </span>
            </Link>
          ) : null}
        </section>
        <Facts items={facts} layout="shoot" />
      </div>
      <Gallery images={images} />
      <ReviewGrid reviews={reviews} />
    </Frame>
  )
}

export function ShootPublicPage() {
  const { id } = useParams()
  if (isObjectId(id)) return <ShootFromDb id={id} />
  return <Navigate to="/shoots" replace />
}
