import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import type { AvailabilitySlot } from '../data/models'
import { formatTime } from '../lib/format'
import { Button, TextArea, TextField } from './ui'
import { Icon } from './icons/Icon'

export function OrderForm({
  title,
  slots,
  name,
  login,
  phone,
  location,
  note,
  submitting,
  error,
  success,
  onLocation,
  onNote,
  onSubmit,
}: {
  title: string
  slots: AvailabilitySlot[]
  name: string
  login: string
  phone: string
  location: string
  note: string
  submitting: boolean
  error: string
  success: string
  onLocation: (value: string) => void
  onNote: (value: string) => void
  onSubmit: (slot: AvailabilitySlot) => Promise<void> | void
}) {
  const [open, setOpen] = useState(false)
  const [slotId, setSlotId] = useState(slots[0]?.id ?? '')
  const selected = slots.find((slot) => slot.id === slotId) ?? slots[0]
  const time = selected ? `${formatTime(selected.startsAt)}–${formatTime(selected.endsAt)}` : ''

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!selected) return
    await onSubmit(selected)
  }

  return (
    <form className="order" onSubmit={(event) => void submit(event)}>
      <h2>{title}</h2>
      <p className="order__hint">После отправки заявка появится в бронированиях со статусом «Ожидает».</p>

      {slots.length === 0 ? <p className="section__lead">На эту дату свободных окон нет</p> : null}

      {slots.length > 0 ? (
        <>
          <label className="order__label">Время</label>
          <div className="select">
            <button type="button" className="select__button" onClick={() => setOpen((value) => !value)}>
              {time}
              <Icon name="chevron-down" size={16} />
            </button>
            {open ? (
              <ul className="select__menu">
                {slots.map((slot) => (
                  <li key={slot.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSlotId(slot.id)
                        setOpen(false)
                      }}
                    >
                      {formatTime(slot.startsAt)}–{formatTime(slot.endsAt)}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </>
      ) : null}

      <label className="order__label">Имя</label>
      <TextField value={name} readOnly aria-label="Имя" />
      <label className="order__label">Логин</label>
      <TextField value={login} readOnly aria-label="Логин" />
      <label className="order__label">Номер телефона</label>
      <TextField value={phone || 'Не указан'} readOnly aria-label="Номер телефона" />
      <label className="order__label">Место съёмки</label>
      <TextField value={location} onChange={(event) => onLocation(event.target.value)} aria-label="Место съёмки" />
      <label className="order__label">Комментарий</label>
      <TextArea
        placeholder="Пожелания к съёмке"
        rows={3}
        aria-label="Комментарий"
        value={note}
        onChange={(event) => onNote(event.target.value)}
      />

      {error ? <p className="form-error">{error}</p> : null}
      {success ? <p className="section__lead">{success}</p> : null}

      <div className="order__actions">
        <Button type="submit" disabled={submitting || slots.length === 0}>
          Забронировать
        </Button>
        <Link to="/account/user/messages" className="btn btn--outline">
          Написать
        </Link>
      </div>
    </form>
  )
}
