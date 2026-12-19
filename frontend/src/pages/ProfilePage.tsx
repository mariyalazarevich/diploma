import { useRef, useState, type KeyboardEvent } from 'react'
import { AccountShell } from '../components/AccountShell'
import { Icon } from '../components/icons/Icon'
import { Chip } from '../components/ui'
import { categoryOptions } from '../data/mock'
import { imageFromFile } from '../lib/image'
import { ratingLabel, reviewCountLabel } from '../data/catalog'
import type { User } from '../store/authSlice'
import { updateUser, clearUsersError } from '../store/usersSlice'
import { useAppDispatch, useAppSelector } from '../store/hooks'

const FILL_IN = 'Необходимо заполнить'

const roleLabel: Record<User['role'], string> = {
  client: 'клиент',
  photographer: 'фотограф',
  videographer: 'видеограф',
}

type EditableField =
  | 'login'
  | 'name'
  | 'email'
  | 'phone'
  | 'city'
  | 'language'
  | 'bio'
  | 'categories'
  | 'readiness'
  | 'resultFormat'
  | 'bookingTerms'

const PERSONAL_FIELDS: EditableField[] = ['login', 'name', 'email', 'phone', 'city', 'language']
const EXTRA_FIELDS: EditableField[] = ['readiness', 'resultFormat', 'bookingTerms']

function filled(value: string) {
  const text = value.trim()
  if (!text) return <span className="is-placeholder">{FILL_IN}</span>
  return text
}

function cityLabel(profile: User['profile']) {
  return [profile.city, profile.country].filter(Boolean).join(', ')
}

function splitPlace(value: string) {
  const [city, ...rest] = value.split(',')
  return { city: city.trim(), country: rest.join(',').trim() }
}

function fieldValue(user: User, field: EditableField) {
  const profile = user.profile
  if (field === 'login') return user.login
  if (field === 'name') return profile.displayName
  if (field === 'email') return user.email
  if (field === 'phone') return profile.phone
  if (field === 'city') return cityLabel(profile)
  if (field === 'language') return profile.languages.join(', ')
  if (field === 'categories') return profile.categories.join(', ')
  if (field === 'readiness') return profile.readiness ?? ''
  if (field === 'resultFormat') return profile.resultFormat ?? ''
  if (field === 'bookingTerms') return profile.bookingTerms ?? ''
  return profile.bio
}

export function ProfilePage({ role }: { role: 'photographer' | 'user' }) {
  const dispatch = useAppDispatch()
  const user = useAppSelector((state) => state.auth.user)
  const saving = useAppSelector((state) => state.users.status === 'loading')
  const saveError = useAppSelector((state) => state.users.error)
  const [editing, setEditing] = useState<EditableField | null>(null)
  const [draft, setDraft] = useState('')
  const [avatarError, setAvatarError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  if (!user) {
    return (
      <AccountShell role={role}>
        <p className="is-placeholder">Загрузка профиля…</p>
      </AccountShell>
    )
  }

  const currentUser = user
  const profile = currentUser.profile
  const language = profile.languages.join(', ')
  const city = cityLabel(profile)
  const publicName = profile.displayName.trim()
  const title = publicName || user.login
  const bio = profile.bio.trim()
  const provider = user.role === 'photographer' || user.role === 'videographer'
  const extraRows = [
    ['readiness', 'Готовность', profile.readiness ?? ''],
    ['resultFormat', 'Формат', profile.resultFormat ?? ''],
    ['bookingTerms', 'Бронирование', profile.bookingTerms ?? ''],
  ] as const

  function openField(field: EditableField) {
    if (saving) return
    dispatch(clearUsersError())
    setEditing(field)
    setDraft(fieldValue(currentUser, field))
  }

  async function save(field: EditableField) {
    const value = draft.trim()
    const body =
      field === 'login'
        ? { login: value }
        : field === 'email'
          ? { email: value }
          : field === 'name'
            ? { profile: { displayName: value } }
            : field === 'phone'
              ? { profile: { phone: value } }
              : field === 'city'
                ? { profile: splitPlace(value) }
                : field === 'language'
                  ? { profile: { languages: value.split(',').map((item) => item.trim()).filter(Boolean) } }
                  : field === 'categories'
                    ? { profile: { categories: value.split(',').map((item) => item.trim()).filter(Boolean) } }
                    : field === 'readiness'
                      ? { profile: { readiness: value } }
                      : field === 'resultFormat'
                        ? { profile: { resultFormat: value } }
                        : field === 'bookingTerms'
                          ? { profile: { bookingTerms: value } }
                          : { profile: { bio: value } }
    const result = await dispatch(updateUser({ id: currentUser.id, ...body }))
    if (updateUser.fulfilled.match(result)) setEditing(null)
  }

  function onKeyDown(event: KeyboardEvent, field: EditableField, multiline = false) {
    if (event.key === 'Escape') {
      setEditing(null)
      return
    }
    if (!multiline && event.key === 'Enter') {
      event.preventDefault()
      void save(field)
    }
  }

  function placeCaret(event: { currentTarget: HTMLInputElement | HTMLTextAreaElement }) {
    const length = event.currentTarget.value.length
    event.currentTarget.setSelectionRange(length, length)
  }

  async function saveAvatar(file: File) {
    if (saving) return
    dispatch(clearUsersError())
    setAvatarError(null)
    try {
      const avatarUrl = await imageFromFile(file, 512)
      await dispatch(updateUser({ id: currentUser.id, profile: { avatarUrl } }))
    } catch (reason) {
      setAvatarError(reason instanceof Error ? reason.message : 'Не удалось загрузить фото')
    }
  }

  function editControl(field: EditableField, label: string, multiline = false) {
    const shared = {
      className: multiline ? 'profile-edit profile-edit--area' : 'profile-edit',
      value: draft,
      placeholder: FILL_IN,
      'aria-label': label,
      autoFocus: true,
      disabled: saving,
      onChange: (event: { target: { value: string } }) => setDraft(event.target.value),
      onKeyDown: (event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => onKeyDown(event, field, multiline),
      onFocus: placeCaret,
    }
    return multiline ? <textarea {...shared} rows={3} /> : <input {...shared} />
  }

  function editButton(field: EditableField, label: string) {
    const active = editing === field
    return (
      <button
        type="button"
        className={active ? 'profile-save' : undefined}
        aria-label={active ? `Сохранить: ${label}` : `Изменить: ${label}`}
        disabled={saving}
        onClick={() => (active ? void save(field) : openField(field))}
      >
        {active ? 'Сохранить' : <Icon name="edit" size={14} />}
      </button>
    )
  }

  return (
    <AccountShell role={role}>
      <article className="profile-hero">
        <div className="profile-hero__row">
          <div className="avatar-edit">
            {profile.avatarUrl ? (
              <img src={profile.avatarUrl} alt="" />
            ) : (
              <span className="avatar-edit__fallback">
                <Icon name="user-circle" size={48} />
              </span>
            )}
            <input
              ref={fileRef}
              className="avatar-edit__file"
              type="file"
              accept="image/*"
              onChange={(event) => {
                const file = event.target.files?.[0]
                event.target.value = ''
                if (file) void saveAvatar(file)
              }}
            />
            <button
              type="button"
              aria-label={profile.avatarUrl ? 'Изменить фото' : 'Добавить фото'}
              disabled={saving}
              onClick={() => fileRef.current?.click()}
            >
              <Icon name="edit" size={14} />
            </button>
          </div>
          <div className="profile-hero__meta">
            <h1>{title}</h1>
            <p className="role-label">{roleLabel[user.role]}</p>
            {provider ? (
              <p className="profile-rating">
                <Icon name="star-fill" size={18} /> {ratingLabel(profile.ratingAvg)}{' '}
                <span>{reviewCountLabel(profile.reviewCount)}</span>
              </p>
            ) : null}
            {profile.categories.length > 0 ? (
              <div className="chips">
                {profile.categories.map((tag) => (
                  <Chip key={tag}>{tag}</Chip>
                ))}
              </div>
            ) : null}
          </div>
        </div>
        {bio ? <p>{bio}</p> : null}
        {avatarError || (saveError && !editing) ? (
          <p className="form-error profile-status">{avatarError || saveError}</p>
        ) : null}
      </article>
      <div className="split">
        <section className="panel">
          <h2>Личная информация</h2>
          <dl>
            {(
              [
                ['login', 'Логин', user.login],
                ['name', 'Имя', publicName],
                ['email', 'Email', user.email],
                ['phone', 'Телефон', profile.phone],
                ['city', 'Город', city],
                ['language', 'Язык', language],
              ] as const
            ).map(([field, label, value]) => (
              <div key={field}>
                <dt>{label}</dt>
                <dd>{editing === field ? editControl(field, label) : filled(value)}</dd>
                {editButton(field, label)}
              </div>
            ))}
          </dl>
          {saveError && editing && PERSONAL_FIELDS.includes(editing) ? (
            <p className="form-error profile-status">{saveError}</p>
          ) : null}
        </section>
        <div className="split__stack">
          <section className="panel panel--about">
            <div className="panel__title">
              <h2>О себе</h2>
              {editButton('bio', 'Описание')}
            </div>
            {editing === 'bio' ? (
              editControl('bio', 'Описание', true)
            ) : (
              <p className={bio ? undefined : 'is-placeholder'}>{bio || FILL_IN}</p>
            )}
            {saveError && editing === 'bio' ? <p className="form-error profile-status">{saveError}</p> : null}
          </section>
          {provider ? (
            <section className="panel panel--extra">
              <h2>Дополнительная информация</h2>
              <dl>
                {extraRows.map(([field, label, value]) => (
                  <div key={field}>
                    <dt>{label}</dt>
                    <dd>{editing === field ? editControl(field, label) : filled(value)}</dd>
                    {editButton(field, label)}
                  </div>
                ))}
              </dl>
              {saveError && editing && EXTRA_FIELDS.includes(editing) ? (
                <p className="form-error profile-status">{saveError}</p>
              ) : null}
            </section>
          ) : null}
        </div>
      </div>
      <section className="panel panel--spaced">
        <div className="panel__title">
          <h2>{provider ? 'Категории и виды съемок' : 'Интересуют съемки'}</h2>
          {editButton('categories', 'Категории')}
        </div>
        {editing === 'categories' ? (
          <>
            {editControl('categories', 'Категории')}
            <p className="section__lead">Например: {categoryOptions.slice(0, 3).join(', ')}</p>
          </>
        ) : profile.categories.length > 0 ? (
          <div className="chips">
            {profile.categories.map((tag) => (
              <Chip key={tag}>{tag}</Chip>
            ))}
          </div>
        ) : (
          <p className="is-placeholder">{provider ? 'Категории пока не указаны' : 'Интересы пока не указаны'}</p>
        )}
        {saveError && editing === 'categories' ? <p className="form-error profile-status">{saveError}</p> : null}
      </section>
    </AccountShell>
  )
}
