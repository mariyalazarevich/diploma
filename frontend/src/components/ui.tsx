import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react'
import { Icon, type IconName } from './icons/Icon'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'outline' | 'ghost' | 'danger' | 'soft'
  block?: boolean
}

export function Button({ variant = 'primary', block, className, type = 'button', ...props }: ButtonProps) {
  const classes = ['btn', `btn--${variant}`, block ? 'btn--block' : '', className ?? ''].filter(Boolean).join(' ')
  return <button type={type} className={classes} {...props} />
}

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  icon?: IconName
  iconLabel?: string
  onIconClick?: () => void
}

export function TextField({ icon, iconLabel, onIconClick, className, ...props }: TextFieldProps) {
  return (
    <label className={['field', icon ? 'field--with-icon' : '', className ?? ''].filter(Boolean).join(' ')}>
      <input {...props} />
      {icon ? (
        <button
          type="button"
          className="field__icon"
          onMouseDown={(event) => event.preventDefault()}
          onClick={onIconClick}
          aria-label={iconLabel ?? icon}
        >
          <Icon name={icon} />
        </button>
      ) : null}
    </label>
  )
}

type AreaProps = TextareaHTMLAttributes<HTMLTextAreaElement>

export function TextArea({ className, ...props }: AreaProps) {
  return (
    <label className={['field', 'field--area', className ?? ''].filter(Boolean).join(' ')}>
      <textarea {...props} />
    </label>
  )
}

export function Chip({ children }: { children: ReactNode }) {
  return <span className="chip">{children}</span>
}

export function Rating({ value, count }: { value: string; count: string }) {
  return (
    <span className="rating">
      <Icon name="star-fill" />
      <span>{value}</span>
      <span className="rating__count">{count}</span>
    </span>
  )
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (value: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      className={checked ? 'toggle toggle--on' : 'toggle'}
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
    >
      <span />
    </button>
  )
}

const statusLabel = {
  pending: 'Ожидает',
  confirmed: 'Подтверждено',
  done: 'Завершено',
  cancelled: 'Отменено',
} as const

export function StatusBadge({ status }: { status: keyof typeof statusLabel }) {
  return <span className={`badge badge--${status}`}>{statusLabel[status]}</span>
}

const PAGE_BUTTON = 32
const PAGE_GAP = 6

function pageWindow(page: number, pages: number) {
  const size = 5
  if (pages <= size) return Array.from({ length: pages }, (_, index) => index + 1)
  let start = Math.max(1, page - 2)
  const end = Math.min(pages, start + size - 1)
  start = Math.max(1, end - size + 1)
  return Array.from({ length: end - start + 1 }, (_, index) => start + index)
}

export function Pagination({
  page,
  pages,
  onPage,
}: {
  page: number
  pages: number
  onPage: (page: number) => void
}) {
  if (pages < 2) return null
  const items = pageWindow(page, pages)
  const index = Math.max(0, items.indexOf(page))

  return (
    <nav className="pagination" aria-label="Страницы">
      <div className="pagination__track">
        <span
          className="pagination__marker"
          style={{ transform: `translateX(${(index + 1) * (PAGE_BUTTON + PAGE_GAP)}px)` }}
          aria-hidden="true"
        />
        <button type="button" aria-label="Назад" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          <Icon name="chevron-left" size={18} />
        </button>
        {items.map((item) => (
          <button
            key={item}
            type="button"
            className={item === page ? 'is-active' : ''}
            aria-current={item === page ? 'page' : undefined}
            onClick={() => onPage(item)}
          >
            {item}
          </button>
        ))}
        <button type="button" aria-label="Вперёд" disabled={page >= pages} onClick={() => onPage(page + 1)}>
          <Icon name="chevron-right" size={18} />
        </button>
      </div>
    </nav>
  )
}
