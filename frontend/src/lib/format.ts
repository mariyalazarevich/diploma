const MONTHS_GENITIVE = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
]

export function dateKey(value: Date) {
  const year = value.getFullYear()
  const month = String(value.getMonth() + 1).padStart(2, '0')
  const day = String(value.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function parseDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

export function formatDay(value: string | Date) {
  const date = typeof value === 'string' ? parseDate(value) : value
  if (!date) return ''
  return `${date.getDate()} ${MONTHS_GENITIVE[date.getMonth()]} ${date.getFullYear()}`
}

export function formatShortDay(value: string | Date) {
  const date = typeof value === 'string' ? parseDate(value) : value
  if (!date) return ''
  return `${String(date.getDate()).padStart(2, '0')} ${MONTHS_GENITIVE[date.getMonth()]}`
}

export function formatTime(value: string | Date) {
  const date = typeof value === 'string' ? parseDate(value) : value
  if (!date) return ''
  return date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
}

export function formatWhen(startsAt: string, endsAt: string, location?: string) {
  const start = parseDate(startsAt)
  const end = parseDate(endsAt)
  if (!start || !end) return location || ''
  const when = `${formatDay(start)}  ·  ${formatTime(start)}–${formatTime(end)}`
  return location ? `${when}  ·  ${location}` : when
}

export function formatMoney(amount: number, currency: string) {
  const value = Number.isInteger(amount) ? String(amount) : amount.toFixed(2)
  const unit = currency === 'USD' ? '$' : currency
  return `${value} ${unit}`
}

export function specialistsLabel(count: number) {
  const safe = Math.max(0, Math.trunc(count))
  const n = safe % 100
  const n1 = safe % 10
  let word = 'специалистов'
  if (n < 11 || n > 14) {
    if (n1 === 1) word = 'специалист'
    else if (n1 >= 2 && n1 <= 4) word = 'специалиста'
  }
  return `${safe} ${word}`
}

export function accountPath(role: string | undefined) {
  return role === 'photographer' || role === 'videographer' ? '/account/photographer' : '/account/user'
}

export function messagesPath(role: string | undefined) {
  return `${accountPath(role)}/messages`
}
