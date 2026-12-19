export type CatalogProfile = {
  displayName: string
  avatarUrl: string
  bio: string
  city: string
  country: string
  languages: string[]
  categories: string[]
  readiness: string
  resultFormat: string
  bookingTerms: string
  ratingAvg: number
  reviewCount: number
}

export type CatalogUser = {
  id: string
  login: string
  role: 'photographer' | 'videographer'
  profile: CatalogProfile
}

export type CatalogProvider = {
  id: string
  role: 'client' | 'photographer' | 'videographer'
  displayName: string
  avatarUrl: string
  city: string
  ratingAvg: number
  reviewCount: number
}

export type CatalogPhoto = {
  url: string
  sortOrder: number
}

export type CatalogService = {
  id: string
  providerId: string
  title: string
  category: string
  description: string
  details: string
  duration: string
  departure: string
  city: string
  readiness: string
  resultFormat: string
  bookingTerms: string
  price: { amount: number; currency: string; label?: string }
  photos: CatalogPhoto[]
  isActive: boolean
  provider: CatalogProvider | null
}

export type PhotographerCardData = {
  id: string
  name: string
  role: string
  rating: string
  reviews: string
  tags: string[]
  bio: string
  avatarUrl: string
  photos: string[]
}

export type ShootCardData = {
  id: string
  title: string
  price: string
  priceNote: string
  description: string
  photos: string[]
  author: {
    id: string
    name: string
    role: string
    rating: string
    reviews: string
    avatarUrl: string
  } | null
}

export function isObjectId(id: string | undefined): id is string {
  return typeof id === 'string' && /^[a-f\d]{24}$/i.test(id)
}

export function roleLabel(role: string) {
  if (role === 'videographer') return 'Видеограф'
  if (role === 'photographer') return 'Фотограф'
  return 'Специалист'
}

export function ratingLabel(value: number) {
  if (!Number.isFinite(value) || value <= 0) return '0'
  return value.toFixed(1)
}

export function reviewCountLabel(count: number) {
  const safe = Number.isFinite(count) ? Math.max(0, Math.trunc(count)) : 0
  const n = safe % 100
  const n1 = safe % 10
  let word = 'отзывов'
  if (n < 11 || n > 14) {
    if (n1 === 1) word = 'отзыв'
    else if (n1 >= 2 && n1 <= 4) word = 'отзыва'
  }
  return `(${safe} ${word})`
}

export function priceLabel(price: { amount: number; currency: string; label?: string }) {
  if (price.label?.trim()) return price.label.trim()
  const amount = Number.isInteger(price.amount) ? String(price.amount) : price.amount.toFixed(2)
  const currency = price.currency === 'USD' ? '$' : price.currency
  return `${amount} ${currency}`
}

export function sortedPhotoUrls(photos: CatalogPhoto[], limit?: number) {
  const urls = [...photos]
    .sort((left, right) => left.sortOrder - right.sortOrder)
    .map((photo) => photo.url)
    .filter((url, index, list) => Boolean(url) && list.indexOf(url) === index)
  return limit === undefined ? urls : urls.slice(0, limit)
}

export function photosForProvider(providerId: string, services: CatalogService[], limit?: number) {
  const urls = services
    .filter((service) => service.providerId === providerId)
    .flatMap((service) => sortedPhotoUrls(service.photos))
  const unique = [...new Set(urls)]
  return limit === undefined ? unique : unique.slice(0, limit)
}

export function photographerCardData(user: CatalogUser, services: CatalogService[]): PhotographerCardData {
  return {
    id: user.id,
    name: user.profile.displayName || user.login,
    role: roleLabel(user.role),
    rating: ratingLabel(user.profile.ratingAvg),
    reviews: reviewCountLabel(user.profile.reviewCount),
    tags: user.profile.categories.slice(0, 3),
    bio: user.profile.bio,
    avatarUrl: user.profile.avatarUrl,
    photos: photosForProvider(user.id, services),
  }
}

export function shootCardData(service: CatalogService): ShootCardData {
  const provider = service.provider
  return {
    id: service.id,
    title: service.title,
    price: priceLabel(service.price),
    priceNote: service.details,
    description: service.description,
    photos: sortedPhotoUrls(service.photos, 4),
    author: provider
      ? {
          id: provider.id,
          name: provider.displayName,
          role: roleLabel(provider.role),
          rating: ratingLabel(provider.ratingAvg),
          reviews: reviewCountLabel(provider.reviewCount),
          avatarUrl: provider.avatarUrl,
        }
      : null,
  }
}
