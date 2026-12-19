import { Icon } from './icons/Icon'

export type DayTone = 'muted' | 'plain' | 'busy' | 'partial' | 'free' | 'selected' | 'today' | 'soft'

export type CalendarCell = {
  label: string
  tone: DayTone
  mark?: boolean
  date: Date
  key: string
}

const MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь']
const GENITIVE = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря']

function startOfDay(value: Date) {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate())
}

function keyOf(value: Date) {
  const month = String(value.getMonth() + 1).padStart(2, '0')
  const day = String(value.getDate()).padStart(2, '0')
  return `${value.getFullYear()}-${month}-${day}`
}

export function monthTitle(month: number) {
  return MONTHS[month] ?? ''
}

export function calendarDateLabel(date: Date) {
  return `${date.getDate()} ${GENITIVE[date.getMonth()]}`
}

export function buildMonthCells(
  year: number,
  month: number,
  options: {
    selected?: Date | null
    today?: Date
    tones?: Record<string, DayTone>
    marks?: Set<string>
  } = {},
): CalendarCell[] {
  const first = new Date(year, month, 1)
  const startOffset = (first.getDay() + 6) % 7
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const prevDays = new Date(year, month, 0).getDate()
  const today = startOfDay(options.today ?? new Date())
  const selectedKey = options.selected ? keyOf(options.selected) : ''
  const cells: CalendarCell[] = []

  for (let index = 0; index < startOffset; index += 1) {
    const day = prevDays - startOffset + index + 1
    const date = new Date(year, month - 1, day)
    cells.push({ label: String(day), tone: 'muted', date, key: keyOf(date) })
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = new Date(year, month, day)
    const key = keyOf(date)
    const isToday = startOfDay(date).getTime() === today.getTime()
    const tone = options.tones?.[key] ?? (isToday ? 'today' : 'plain')
    cells.push({
      label: String(day),
      tone: selectedKey === key ? 'selected' : tone,
      mark: options.marks?.has(key),
      date,
      key,
    })
  }

  while (cells.length % 7 !== 0) {
    const day = cells.length - (startOffset + daysInMonth) + 1
    const date = new Date(year, month + 1, day)
    cells.push({ label: String(day), tone: 'muted', date, key: keyOf(date) })
  }

  return cells
}

export function Calendar({
  year,
  month,
  cells,
  legend = false,
  selectedKey,
  onSelect,
  onMonthChange,
}: {
  year: number
  month: number
  cells: CalendarCell[]
  legend?: boolean
  selectedKey?: string
  onSelect?: (cell: CalendarCell) => void
  onMonthChange?: (year: number, month: number) => void
}) {
  const shift = (delta: number) => {
    const next = new Date(year, month + delta, 1)
    onMonthChange?.(next.getFullYear(), next.getMonth())
  }

  return (
    <div className="calendar-wrap">
      <div className="calendar">
        <div className="calendar__head">
          <button type="button" className="month-select">
            {year}
            <Icon name="chevron-down" size={16} />
          </button>
          <div className="month-switch">
            <button type="button" aria-label="Предыдущий месяц" onClick={() => shift(-1)}>
              <Icon name="chevron-left" size={18} />
            </button>
            <strong>{monthTitle(month)}</strong>
            <button type="button" aria-label="Следующий месяц" onClick={() => shift(1)}>
              <Icon name="chevron-right" size={18} />
            </button>
          </div>
        </div>
        <div className="calendar__main">
          <div className="calendar__sheet">
            <div className="calendar__weekdays">
              {['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'].map((day) => (
                <span key={day}>{day}</span>
              ))}
            </div>
            <div className="calendar__grid">
              {cells.map((cell) => {
                const picked = cell.key === selectedKey
                const tone = cell.tone === 'selected' ? 'plain' : cell.tone
                return (
                  <button
                    key={cell.key}
                    type="button"
                    aria-pressed={picked}
                    className={`day day--${tone}${picked ? ' is-picked' : ''}${cell.mark ? ' day--mark' : ''}`}
                    onClick={() => onSelect?.(cell)}
                  >
                    {cell.label}
                  </button>
                )
              })}
            </div>
          </div>
          {legend ? (
            <ul className="legend">
              <li><i className="swatch swatch--busy" /> Нет мест</li>
              <li><i className="swatch swatch--partial" /> Частично свободно</li>
              <li><i className="swatch swatch--free" /> Свободно</li>
              <li><i className="swatch swatch--today" /> Сегодня</li>
              <li><i className="swatch swatch--selected" /> Выбранная дата</li>
            </ul>
          ) : null}
        </div>
      </div>
    </div>
  )
}
