import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { AuthShell } from '../components/AuthShell'
import { Icon } from '../components/icons/Icon'
import { Button, TextField } from '../components/ui'
import { clearAuthError, loginUser, registerUser, resetPassword, sendResetCode, verifyResetCode } from '../store/authSlice'
import { useAppDispatch, useAppSelector } from '../store/hooks'

function FormError({ message }: { message: string | null }) {
  if (!message) return null
  return <p className="form-error">{message}</p>
}

export function LoginPage() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const status = useAppSelector((state) => state.auth.status)
  const authError = useAppSelector((state) => state.auth.error)
  const notice = (location.state as { notice?: string } | null)?.notice ?? null
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setFormError(null)
    dispatch(clearAuthError())
    if (!login.trim() || !password) {
      setFormError('Укажите логин и пароль')
      return
    }
    const result = await dispatch(loginUser({ login: login.trim(), password }))
    if (loginUser.fulfilled.match(result)) {
      const from = (location.state as { from?: string } | null)?.from
      navigate(from?.startsWith('/') ? from : '/')
    }
  }

  return (
    <AuthShell>
      <h1>Добро пожаловать!</h1>
      <p className="lead">Войдите в аккаунт, чтобы продолжить</p>
      {notice ? <p className="form-note">{notice}</p> : null}
      <form className="auth-form" onSubmit={onSubmit}>
        <TextField
          placeholder="Введите логин"
          aria-label="Логин"
          autoComplete="username"
          value={login}
          onChange={(event) => setLogin(event.target.value)}
        />
        <TextField
          placeholder="Введите пароль"
          aria-label="Пароль"
          autoComplete="current-password"
          type={visible ? 'text' : 'password'}
          icon={visible ? 'eye' : 'eye-off'}
          iconLabel={visible ? 'Скрыть пароль' : 'Показать пароль'}
          onIconClick={() => setVisible((value) => !value)}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <FormError message={formError || authError} />
        <Button type="submit" block disabled={status === 'loading'}>
          Войти
        </Button>
      </form>
      <Link to="/forgot" className="quiet-link">
        Забыли пароль?
      </Link>
      <Link to="/register" className="quiet-link">
        Еще нет аккаунта?
      </Link>
    </AuthShell>
  )
}

export function RegisterPage() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const status = useAppSelector((state) => state.auth.status)
  const authError = useAppSelector((state) => state.auth.error)
  const [login, setLogin] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [visible, setVisible] = useState(false)
  const [repeatVisible, setRepeatVisible] = useState(false)
  const [open, setOpen] = useState(false)
  const [role, setRole] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const roles = ['Клиент', 'Фотограф', 'Видеограф']

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setFormError(null)
    dispatch(clearAuthError())
    if (!role) {
      setFormError('Выберите роль')
      return
    }
    if (password !== repeat) {
      setFormError('Пароли не совпадают')
      return
    }
    const nextRole = role === 'Фотограф' ? 'photographer' : role === 'Видеограф' ? 'videographer' : 'client'
    const registered = await dispatch(registerUser({ login: login.trim(), email: email.trim(), password, role: nextRole }))
    if (!registerUser.fulfilled.match(registered)) return
    const session = await dispatch(loginUser({ login: login.trim(), password }))
    if (!loginUser.fulfilled.match(session)) {
      navigate('/login', { state: { notice: 'Аккаунт создан. Войдите, чтобы продолжить' } })
      return
    }
    navigate(role === 'Фотограф' || role === 'Видеограф' ? '/account/photographer' : '/account/user')
  }

  return (
    <AuthShell>
      <h1>Добро пожаловать!</h1>
      <p className="lead">Пройдите регистрацию, чтобы продолжить</p>
      <form className="auth-form" onSubmit={onSubmit}>
        <TextField
          placeholder="Введите логин"
          aria-label="Логин"
          autoComplete="username"
          value={login}
          onChange={(event) => setLogin(event.target.value)}
        />
        <TextField
          placeholder="Введите адрес эл. почты"
          aria-label="Эл. почта"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <TextField
          placeholder="Введите пароль"
          aria-label="Пароль"
          autoComplete="new-password"
          type={visible ? 'text' : 'password'}
          icon={visible ? 'eye' : 'eye-off'}
          iconLabel={visible ? 'Скрыть пароль' : 'Показать пароль'}
          onIconClick={() => setVisible((value) => !value)}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <TextField
          placeholder="Повторите пароль"
          aria-label="Повтор пароля"
          autoComplete="new-password"
          type={repeatVisible ? 'text' : 'password'}
          icon={repeatVisible ? 'eye' : 'eye-off'}
          iconLabel={repeatVisible ? 'Скрыть пароль' : 'Показать пароль'}
          onIconClick={() => setRepeatVisible((value) => !value)}
          value={repeat}
          onChange={(event) => setRepeat(event.target.value)}
        />
        <div className="select">
          <button type="button" className="select__button select__button--field" onClick={() => setOpen((value) => !value)}>
            <span className={role ? '' : 'is-placeholder'}>{role || 'Выберите роль'}</span>
            <Icon name="chevron-down" size={18} />
          </button>
          {open ? (
            <ul className="select__menu">
              {roles.map((item) => (
                <li key={item}>
                  <button
                    type="button"
                    onClick={() => {
                      setRole(item)
                      setOpen(false)
                    }}
                  >
                    {item}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <FormError message={formError || authError} />
        <Button type="submit" block disabled={status === 'loading'}>
          Зарегистрироваться
        </Button>
      </form>
      <Link to="/login" className="quiet-link">
        Уже есть аккаунт?
      </Link>
    </AuthShell>
  )
}

export function ForgotPasswordPage() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const status = useAppSelector((state) => state.auth.status)
  const authError = useAppSelector((state) => state.auth.error)
  const [email, setEmail] = useState('')
  const [formError, setFormError] = useState<string | null>(null)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setFormError(null)
    dispatch(clearAuthError())
    if (!email.trim()) {
      setFormError('Укажите почту')
      return
    }
    const result = await dispatch(sendResetCode(email.trim()))
    if (sendResetCode.fulfilled.match(result)) navigate('/forgot/code')
  }

  return (
    <AuthShell>
      <h1>Добро пожаловать!</h1>
      <p className="lead">Восстановление аккаунта</p>
      <form className="auth-form" onSubmit={onSubmit}>
        <TextField
          placeholder="Введите адрес эл. почты"
          aria-label="Эл. почта"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <FormError message={formError || authError} />
        <Button type="submit" block disabled={status === 'loading'}>
          Отправить код
        </Button>
      </form>
      <Link to="/login" className="quiet-link">
        Вернуться ко входу
      </Link>
    </AuthShell>
  )
}

export function ForgotCodePage() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const email = useAppSelector((state) => state.auth.resetEmail)
  const status = useAppSelector((state) => state.auth.status)
  const authError = useAppSelector((state) => state.auth.error)
  const [code, setCode] = useState('')
  const [formError, setFormError] = useState<string | null>(null)

  if (!email) return <Navigate to="/forgot" replace />
  const resetEmail = email

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setFormError(null)
    dispatch(clearAuthError())
    if (!/^\d{6}$/.test(code)) {
      setFormError('Код должен состоять из 6 цифр')
      return
    }
    const result = await dispatch(verifyResetCode({ email: resetEmail, code }))
    if (verifyResetCode.fulfilled.match(result)) navigate('/reset')
  }

  return (
    <AuthShell>
      <h1>Добро пожаловать!</h1>
      <p className="lead">Восстановление аккаунта</p>
      <form className="auth-form" onSubmit={onSubmit}>
        <TextField
          placeholder="Введите код"
          aria-label="Код"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={code}
          onChange={(event) => setCode(event.target.value)}
        />
        <FormError message={formError || authError} />
        <Button type="submit" block disabled={status === 'loading'}>
          Подтвердить
        </Button>
      </form>
    </AuthShell>
  )
}

export function ResetPasswordPage() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const resetToken = useAppSelector((state) => state.auth.resetToken)
  const status = useAppSelector((state) => state.auth.status)
  const authError = useAppSelector((state) => state.auth.error)
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [visible, setVisible] = useState(false)
  const [repeatVisible, setRepeatVisible] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  if (!resetToken) return <Navigate to="/forgot" replace />
  const token = resetToken

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setFormError(null)
    dispatch(clearAuthError())
    if (password !== repeat) {
      setFormError('Пароли не совпадают')
      return
    }
    const result = await dispatch(resetPassword({ resetToken: token, password }))
    if (resetPassword.fulfilled.match(result)) {
      navigate('/login', { state: { notice: result.payload.message } })
    }
  }

  return (
    <AuthShell>
      <h1>Добро пожаловать!</h1>
      <p className="lead">Сброс пароля</p>
      <form className="auth-form" onSubmit={onSubmit}>
        <TextField
          placeholder="Введите пароль"
          aria-label="Пароль"
          autoComplete="new-password"
          type={visible ? 'text' : 'password'}
          icon={visible ? 'eye' : 'eye-off'}
          iconLabel={visible ? 'Скрыть пароль' : 'Показать пароль'}
          onIconClick={() => setVisible((value) => !value)}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <TextField
          placeholder="Повторите пароль"
          aria-label="Повтор пароля"
          autoComplete="new-password"
          type={repeatVisible ? 'text' : 'password'}
          icon={repeatVisible ? 'eye' : 'eye-off'}
          iconLabel={repeatVisible ? 'Скрыть пароль' : 'Показать пароль'}
          onIconClick={() => setRepeatVisible((value) => !value)}
          value={repeat}
          onChange={(event) => setRepeat(event.target.value)}
        />
        <FormError message={formError || authError} />
        <Button type="submit" block disabled={status === 'loading'}>
          Обновить пароль
        </Button>
      </form>
    </AuthShell>
  )
}
