import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api } from '../api/client'
import { roleLabel, type CatalogService, type CatalogUser } from '../data/catalog'
import { categoryOptions } from '../data/mock'

export const PAGE_SIZE = 4

export const BUDGETS = [
  { id: 'to100', label: 'До 100 $', min: 0, max: 100 },
  { id: '100-300', label: '100–300 $', min: 100, max: 300 },
  { id: '300-600', label: '300–600 $', min: 300, max: 600 },
  { id: 'from600', label: 'От 600 $', min: 600, max: Number.POSITIVE_INFINITY },
] as const

export const EXPERIENCE = [
  { id: 'reviews', label: 'Есть отзывы', min: 1 },
  { id: 'over5', label: 'Более 5 отзывов', min: 6 },
  { id: 'over10', label: 'Более 10 отзывов', min: 11 },
] as const

export const SORTS = [
  { id: 'relevance', label: 'По релевантности' },
  { id: 'rating', label: 'По рейтингу' },
  { id: 'price-asc', label: 'Сначала дешевле' },
  { id: 'price-desc', label: 'Сначала дороже' },
  { id: 'experience', label: 'По опыту' },
] as const

export type SortId = (typeof SORTS)[number]['id']
export type CatalogTab = 'photographers' | 'videographers' | 'shoots'

export type CatalogQuery = {
  q: string
  cities: string[]
  styles: string[]
  budgets: string[]
  experience: string
  sort: SortId
  page: number
}

const USD_RATES: Record<string, number> = {
  USD: 1,
  EUR: 1.08,
  BYN: 0.31,
}

const VIDEO_WORDS = ['видео', 'видеограф', 'фильм', 'клип', 'монтаж']
const PHOTO_WORDS = ['фото', 'фотограф', 'фотосессия']

export const emptyCatalogQuery: CatalogQuery = {
  q: '',
  cities: [],
  styles: [],
  budgets: [],
  experience: '',
  sort: 'relevance',
  page: 1,
}

type WeightedText = { text: string; weight: number }

type Ranked<T> = {
  item: T
  score: number
  rating: number
  reviews: number
  price: number | null
  name: string
}

export function normalize(value: string) {
  return value.toLowerCase().replaceAll('ё', 'е').replace(/\s+/g, ' ').trim()
}

export function mergeOptions(preferred: string[], extra: string[]) {
  const seen = new Set<string>()
  const result: string[] = []
  for (const value of [...preferred, ...extra]) {
    const label = value.trim()
    if (!label) continue
    const key = normalize(label)
    if (seen.has(key)) continue
    seen.add(key)
    result.push(label)
  }
  return result
}

export function cityOptions(values: string[]) {
  return mergeOptions([], values).sort((left, right) => left.localeCompare(right, 'ru'))
}

export function styleOptions(values: string[]) {
  return mergeOptions(categoryOptions, values)
}

export function hasValue(selected: string[], value: string) {
  const key = normalize(value)
  return selected.some((item) => normalize(item) === key)
}

export function toggleValue(selected: string[], value: string) {
  const key = normalize(value)
  if (selected.some((item) => normalize(item) === key)) {
    return selected.filter((item) => normalize(item) !== key)
  }
  return [...selected, value]
}

function isSort(value: string | null): value is SortId {
  return SORTS.some((item) => item.id === value)
}

export function parseCatalogQuery(params: URLSearchParams): CatalogQuery {
  const experience = params.get('experience') ?? ''
  const page = Number(params.get('page'))
  const sort = params.get('sort')
  return {
    q: params.get('q') ?? '',
    cities: mergeOptions([], params.getAll('city')),
    styles: mergeOptions([], params.getAll('style')),
    budgets: mergeOptions([], params.getAll('budget')).filter((id) => BUDGETS.some((item) => item.id === id)),
    experience: EXPERIENCE.some((item) => item.id === experience) ? experience : '',
    sort: isSort(sort) ? sort : 'relevance',
    page: Number.isInteger(page) && page > 0 ? page : 1,
  }
}

export function serializeCatalogQuery(query: CatalogQuery) {
  const params = new URLSearchParams()
  if (query.q) params.set('q', query.q)
  for (const city of query.cities) params.append('city', city)
  for (const style of query.styles) params.append('style', style)
  for (const budget of query.budgets) params.append('budget', budget)
  if (query.experience) params.set('experience', query.experience)
  if (query.sort !== 'relevance') params.set('sort', query.sort)
  if (query.page > 1) params.set('page', String(query.page))
  return params
}

export function catalogHref(tab: CatalogTab, patch: Partial<CatalogQuery> = {}) {
  const path = tab === 'shoots' ? '/shoots' : `/${tab}`
  const params = serializeCatalogQuery({ ...emptyCatalogQuery, ...patch, page: patch.page ?? 1 })
  const text = params.toString()
  return text ? `${path}?${text}` : path
}

export function useCatalogQuery() {
  const [params, setParams] = useSearchParams()
  const query = useMemo(() => parseCatalogQuery(params), [params])

  const update = useCallback((patch: Partial<CatalogQuery>) => {
    setParams((current) => {
      const next: CatalogQuery = {
        ...parseCatalogQuery(current),
        ...patch,
        page: patch.page ?? 1,
      }
      return serializeCatalogQuery(next)
    }, { replace: true })
  }, [setParams])

  const reset = useCallback(() => {
    setParams(new URLSearchParams(), { replace: true })
  }, [setParams])

  return { query, update, reset }
}

export function pageOf<T>(items: T[], page: number, size = PAGE_SIZE) {
  const pages = Math.max(1, Math.ceil(items.length / size))
  const current = Math.min(Math.max(page, 1), pages)
  const start = (current - 1) * size
  return { pages, page: current, items: items.slice(start, start + size) }
}

function amountUsd(price: { amount: number; currency: string }) {
  if (!Number.isFinite(price.amount)) return null
  return price.amount * (USD_RATES[price.currency] ?? 1)
}

function inBudget(amount: number, budgets: string[]) {
  return budgets.some((id) => {
    const range = BUDGETS.find((item) => item.id === id)
    return range ? amount >= range.min && amount <= range.max : false
  })
}

function passExperience(count: number, experience: string) {
  if (!experience) return true
  const rule = EXPERIENCE.find((item) => item.id === experience)
  return rule ? count >= rule.min : true
}

function passAny(values: string[], selected: string[]) {
  if (selected.length === 0) return true
  return selected.some((item) => values.some((value) => normalize(value) === normalize(item)))
}

function wordsOf(query: string) {
  return normalize(query).split(' ').filter(Boolean)
}

function bestWeight(fields: WeightedText[], word: string) {
  let best = 0
  for (const field of fields) {
    const text = normalize(field.text)
    if (!text) continue
    if (text === word) best = Math.max(best, field.weight + 4)
    else if (text.startsWith(word)) best = Math.max(best, field.weight + 2)
    else if (text.includes(word)) best = Math.max(best, field.weight)
  }
  return best
}

function matchScore(fields: WeightedText[], query: string) {
  const words = wordsOf(query)
  if (words.length === 0) return { ok: true, score: 0 }
  let score = 0
  for (const word of words) {
    const weight = bestWeight(fields, word)
    if (weight === 0) return { ok: false, score: 0 }
    score += weight
  }
  return { ok: true, score }
}

function compareText(left: string, right: string) {
  return left.localeCompare(right, 'ru')
}

function comparePrice(left: number | null, right: number | null, direction: 1 | -1) {
  if (left == null && right == null) return 0
  if (left == null) return 1
  if (right == null) return -1
  return (left - right) * direction
}

function compareRanked<T>(sort: SortId) {
  return (left: Ranked<T>, right: Ranked<T>) => {
    if (sort === 'rating') {
      return right.rating - left.rating || right.reviews - left.reviews || compareText(left.name, right.name)
    }
    if (sort === 'experience') {
      return right.reviews - left.reviews || right.rating - left.rating || compareText(left.name, right.name)
    }
    if (sort === 'price-asc' || sort === 'price-desc') {
      const byPrice = comparePrice(left.price, right.price, sort === 'price-asc' ? 1 : -1)
      return byPrice || right.rating - left.rating || compareText(left.name, right.name)
    }
    return right.score - left.score || right.rating - left.rating || right.reviews - left.reviews || compareText(left.name, right.name)
  }
}

function groupByProvider(services: CatalogService[]) {
  const grouped = new Map<string, CatalogService[]>()
  for (const service of services) {
    const list = grouped.get(service.providerId)
    if (list) list.push(service)
    else grouped.set(service.providerId, [service])
  }
  return grouped
}

function lowestPrice(services: CatalogService[]) {
  let lowest: number | null = null
  for (const service of services) {
    const amount = amountUsd(service.price)
    if (amount == null) continue
    if (lowest == null || amount < lowest) lowest = amount
  }
  return lowest
}

function specialistFields(user: CatalogUser): WeightedText[] {
  return [
    { text: user.profile.displayName, weight: 8 },
    { text: user.login, weight: 5 },
    { text: roleLabel(user.role), weight: 4 },
    { text: user.profile.city, weight: 4 },
    { text: user.profile.country, weight: 2 },
    { text: user.profile.bio, weight: 2 },
    ...user.profile.languages.map((text) => ({ text, weight: 3 })),
    ...user.profile.categories.map((text) => ({ text, weight: 6 })),
  ]
}

function shootFields(service: CatalogService): WeightedText[] {
  const provider = service.provider
  return [
    { text: service.title, weight: 8 },
    { text: service.category, weight: 6 },
    { text: service.description, weight: 2 },
    { text: service.details, weight: 2 },
    { text: service.city, weight: 4 },
    { text: service.departure, weight: 2 },
    { text: service.duration, weight: 2 },
    { text: service.readiness, weight: 1 },
    { text: service.resultFormat, weight: 1 },
    { text: service.bookingTerms, weight: 1 },
    { text: service.price.label ?? '', weight: 3 },
    { text: String(service.price.amount), weight: 3 },
    { text: provider?.displayName ?? '', weight: 6 },
    { text: provider ? roleLabel(provider.role) : '', weight: 3 },
    { text: provider?.city ?? '', weight: 4 },
  ]
}

export function filterSpecialists(users: CatalogUser[], services: CatalogService[], query: CatalogQuery) {
  const grouped = groupByProvider(services)
  const ranked: Ranked<CatalogUser>[] = []

  for (const user of users) {
    const own = grouped.get(user.id) ?? []
    const found = matchScore(specialistFields(user), query.q)
    if (!found.ok) continue
    if (!passAny([user.profile.city], query.cities)) continue
    if (!passAny(user.profile.categories, query.styles)) continue
    if (query.budgets.length > 0) {
      const priced = own.some((service) => {
        const amount = amountUsd(service.price)
        return amount != null && inBudget(amount, query.budgets)
      })
      if (!priced) continue
    }
    if (!passExperience(user.profile.reviewCount, query.experience)) continue
    ranked.push({
      item: user,
      score: found.score,
      rating: user.profile.ratingAvg,
      reviews: user.profile.reviewCount,
      price: lowestPrice(own),
      name: user.profile.displayName || user.login,
    })
  }

  ranked.sort(compareRanked(query.sort))
  return ranked.map((entry) => entry.item)
}

export function filterShoots(services: CatalogService[], query: CatalogQuery) {
  const ranked: Ranked<CatalogService>[] = []

  for (const service of services) {
    const provider = service.provider
    const found = matchScore(shootFields(service), query.q)
    if (!found.ok) continue
    if (!passAny([service.city || provider?.city || ''], query.cities)) continue
    if (!passAny([service.category], query.styles)) continue
    const amount = amountUsd(service.price)
    if (query.budgets.length > 0 && (amount == null || !inBudget(amount, query.budgets))) continue
    if (!passExperience(provider?.reviewCount ?? 0, query.experience)) continue
    ranked.push({
      item: service,
      score: found.score,
      rating: provider?.ratingAvg ?? 0,
      reviews: provider?.reviewCount ?? 0,
      price: amount,
      name: service.title,
    })
  }

  ranked.sort(compareRanked(query.sort))
  return ranked.map((entry) => entry.item)
}

function roleHint(query: string, words: string[]) {
  const q = normalize(query)
  return words.some((word) => q === word || q.startsWith(`${word} `) || (q.startsWith(word) && q.length <= word.length + 2))
}

function phraseScore(fields: WeightedText[], query: string) {
  const phrase = normalize(query)
  if (!phrase) return 0
  const direct = bestWeight(fields, phrase)
  if (direct > 0) return direct
  const scored = matchScore(fields, query)
  return scored.ok ? scored.score : 0
}

function tabScore(scores: number[], hint: number) {
  const hits = scores.filter((score) => score > 0)
  if (hits.length === 0) return hint
  return Math.max(...hits) + hint
}

export function pickCatalogTab(query: string, users: CatalogUser[], services: CatalogService[]): CatalogTab {
  const photoHint = roleHint(query, PHOTO_WORDS) && !roleHint(query, VIDEO_WORDS)
  const videoHint = roleHint(query, VIDEO_WORDS) && !roleHint(query, PHOTO_WORDS)
  const photoScores: number[] = []
  const videoScores: number[] = []

  for (const user of users) {
    const score = phraseScore(specialistFields(user), query)
    if (user.role === 'videographer') videoScores.push(score)
    else photoScores.push(score)
  }

  const shootScores = services.map((service) => phraseScore(shootFields(service), query))
  const photo = tabScore(photoScores, photoHint ? 6 : 0)
  const video = tabScore(videoScores, videoHint ? 6 : 0)
  const shoot = tabScore(shootScores, 0)

  if (shoot > photo && shoot > video) return 'shoots'
  if (video > photo && video >= shoot) return 'videographers'
  if (photoHint) return 'photographers'
  if (videoHint) return 'videographers'
  return 'photographers'
}

export async function openCatalogSearch(raw: string, navigate: (to: string) => void) {
  const q = raw.trim()
  if (!q) return
  try {
    const [usersBody, servicesBody] = await Promise.all([
      api<{ users: CatalogUser[] }>('/users'),
      api<{ services: CatalogService[] }>('/services'),
    ])
    navigate(catalogHref(pickCatalogTab(q, usersBody.users, servicesBody.services), { q }))
  } catch {
    navigate(catalogHref('photographers', { q }))
  }
}
