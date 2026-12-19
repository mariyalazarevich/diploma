import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { AccountShell } from '../components/AccountShell'
import { Button, TextField } from '../components/ui'
import { logout } from '../store/authSlice'
import { updateUser, clearUsersError } from '../store/usersSlice'
import { useAppDispatch, useAppSelector } from '../store/hooks'

export function SettingsPage({ role }: { role: 'photographer' | 'user' }) {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const user = useAppSelector((state) => state.auth.user)
  const saving = useAppSelector((state) => state.users.status === 'loading')
  const saveError = useAppSelector((state) => state.users.error)
  const [login, setLogin] = useState(user?.login ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [phone, setPhone] = useState(user?.profile.phone ?? '')
  const [password, setPassword] = useState('')
  const [saved, setSaved] = useState('')

  useEffect(() => {
    if (!user) return
    setLogin(user.login)
    setEmail(user.email)
    setPhone(user.profile.phone)
  }, [user])

  if (!user) {
    return (
      <AccountShell role={role}>
        <p className="is-placeholder">Загрузка настроек…</p>
      </AccountShell>
    )
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!user) return
    dispatch(clearUsersError())
    setSaved('')
    const nextLogin = login.trim()
    const nextEmail = email.trim()
    const nextPhone = phone.trim()
    const body = {
      id: user.id,
      ...(nextLogin !== user.login ? { login: nextLogin } : {}),
      ...(nextEmail !== user.email ? { email: nextEmail } : {}),
      ...(nextPhone !== user.profile.phone ? { profile: { phone: nextPhone } } : {}),
      ...(password ? { password } : {}),
    }
    if (Object.keys(body).length === 1) {
      setSaved('Изменения сохранены')
      return
    }
    const result = await dispatch(updateUser(body))
    if (updateUser.fulfilled.match(result)) {
      setPassword('')
      setSaved('Изменения сохранены')
    }
  }

  async function signOut() {
    await dispatch(logout())
    navigate('/login')
  }

  return (
    <AccountShell role={role}>
      <form className="settings" onSubmit={(event) => void save(event)}>
        <header className="page-head">
          <h1>Настройки</h1>
          <p>Данные аккаунта</p>
        </header>
        <section className="panel">
          <h2>Аккаунт</h2>
          <div className="form-grid">
            <div className="field-label">
              <span>Логин</span>
              <TextField value={login} onChange={(event) => setLogin(event.target.value)} aria-label="Логин" />
            </div>
            <div className="field-label">
              <span>Эл. почта</span>
              <TextField value={email} onChange={(event) => setEmail(event.target.value)} aria-label="Эл. почта" />
            </div>
            <div className="field-label">
              <span>Телефон</span>
              <TextField value={phone} onChange={(event) => setPhone(event.target.value)} aria-label="Телефон" />
            </div>
            <div className="field-label">
              <span>Новый пароль</span>
              <TextField
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                type="password"
                aria-label="Новый пароль"
                placeholder="Оставьте пустым, если не меняете"
              />
            </div>
          </div>
        </section>
        {saveError ? <p className="form-error">{saveError}</p> : null}
        {saved ? <p className="section__lead">{saved}</p> : null}
        <div className="settings-actions">
          <Button type="submit" disabled={saving}>
            Сохранить
          </Button>
          <button type="button" className="btn btn--danger" onClick={() => void signOut()}>
            Выйти из аккаунта
          </button>
        </div>
      </form>
    </AccountShell>
  )
}
