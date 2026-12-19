import { useEffect, useState, type FormEvent } from 'react'
import { NavLink, useNavigate, useSearchParams } from 'react-router-dom'
import { openCatalogSearch } from '../lib/catalogQuery'
import { accountPath } from '../lib/format'
import { useAppSelector } from '../store/hooks'
import { Icon } from './icons/Icon'

const links = [
  { to: '/', label: 'Главная', end: true },
  { to: '/photographers', label: 'Фотографы', end: false },
  { to: '/videographers', label: 'Видеографы', end: false },
  { to: '/shoots', label: 'Съемки', end: false },
]

export function Header() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const paramQuery = params.get('q') ?? ''
  const [search, setSearch] = useState(paramQuery)
  const [pending, setPending] = useState(false)
  const user = useAppSelector((state) => state.auth.user)
  const accessToken = useAppSelector((state) => state.auth.accessToken)
  const signedIn = Boolean(user || accessToken)
  const avatarUrl = user?.profile.avatarUrl?.trim()
  const account = !signedIn ? '/login' : accountPath(user?.role)

  useEffect(() => {
    setSearch(paramQuery)
  }, [paramQuery])

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!search.trim() || pending) return
    setPending(true)
    try {
      await openCatalogSearch(search, navigate)
    } finally {
      setPending(false)
    }
  }

  return (
    <header className="header">
      <NavLink to="/" className="logo" end>
        <Icon name="logo" size={28} />
        <span>logo</span>
      </NavLink>
      <nav className="header-nav">
        {links.map((link) => (
          <NavLink key={link.to} to={link.to} end={link.end} className={({ isActive }) => (isActive ? 'is-active' : '')}>
            {link.label}
          </NavLink>
        ))}
      </nav>
      <form className="header-search" role="search" onSubmit={(event) => void submit(event)}>
        <Icon name="search" />
        <input
          value={search}
          placeholder="Поиск..."
          aria-label="Поиск"
          autoComplete="off"
          onChange={(event) => setSearch(event.target.value)}
        />
      </form>
      <NavLink to={account} className="header-user" aria-label="Личный кабинет">
        {signedIn && avatarUrl ? <img src={avatarUrl} alt="" /> : <Icon name="user-circle" />}
      </NavLink>
    </header>
  )
}
