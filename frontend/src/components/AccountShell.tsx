import type { ReactNode } from 'react'
import { Navigate, NavLink } from 'react-router-dom'
import { useAppSelector } from '../store/hooks'
import { Icon } from './icons/Icon'
import { Header } from './Header'
import profileBlue from '../assets/personal menu/personal_page_blue.svg'
import profileWhite from '../assets/personal menu/personal_page_white.svg'
import portfolioBlue from '../assets/personal menu/portfolio_blue.svg'
import portfolioWhite from '../assets/personal menu/portfolio_white.svg'
import bookingsBlue from '../assets/personal menu/bookings_blue.svg'
import bookingsWhite from '../assets/personal menu/bookings_white.svg'
import chatBlue from '../assets/personal menu/chat_blue.svg'
import chatWhite from '../assets/personal menu/chat_white.svg'
import calendarBlue from '../assets/personal menu/calendar_blue.svg'
import calendarWhite from '../assets/personal menu/calendar_white.svg'
import settingsBlue from '../assets/personal menu/settings_blue.svg'
import settingsWhite from '../assets/personal menu/settings_white.svg'
import reportsBlue from '../assets/personal menu/reports_blue.svg'
import reportsWhite from '../assets/personal menu/reports_white.svg'
import starBlue from '../assets/personal menu/star_blue.svg'
import starWhite from '../assets/personal menu/star_white.svg'
import cameraBlue from '../assets/personal menu/camera_blue.svg'
import cameraWhite from '../assets/personal menu/camera_white.svg'

type MenuIconName = 'profile' | 'portfolio' | 'bookings' | 'chat' | 'calendar' | 'settings' | 'reviews' | 'star' | 'camera'

const menuIcons: Record<MenuIconName, { idle: string; active: string }> = {
  profile: { idle: profileBlue, active: profileWhite },
  portfolio: { idle: portfolioBlue, active: portfolioWhite },
  bookings: { idle: bookingsBlue, active: bookingsWhite },
  chat: { idle: chatBlue, active: chatWhite },
  calendar: { idle: calendarBlue, active: calendarWhite },
  settings: { idle: settingsBlue, active: settingsWhite },
  reviews: { idle: reportsBlue, active: reportsWhite },
  star: { idle: starBlue, active: starWhite },
  camera: { idle: cameraBlue, active: cameraWhite },
}

function MenuIcon({ name, active }: { name: MenuIconName; active: boolean }) {
  const icon = menuIcons[name]
  return (
    <img
      className="icon"
      src={active ? icon.active : icon.idle}
      width={30}
      height={30}
      alt=""
      draggable={false}
    />
  )
}

type Item = { to: string; label: string; icon: MenuIconName; end?: boolean }

const photographerNav: Item[] = [
  { to: '/account/photographer', label: 'Мой профиль', icon: 'profile', end: true },
  { to: '/account/photographer/portfolio', label: 'Портфолио', icon: 'portfolio' },
  { to: '/account/photographer/bookings', label: 'Бронирования', icon: 'bookings' },
  { to: '/account/photographer/messages', label: 'Сообщения', icon: 'chat' },
  { to: '/account/photographer/shoots', label: 'Съемки', icon: 'camera' },
  { to: '/account/photographer/calendar', label: 'Календарь', icon: 'calendar' },
  { to: '/account/photographer/reviews', label: 'Отзывы', icon: 'reviews' },
  { to: '/account/photographer/settings', label: 'Настройки', icon: 'settings' },
]

const userNav: Item[] = [
  { to: '/account/user', label: 'Мой профиль', icon: 'profile', end: true },
  { to: '/account/user/bookings', label: 'Бронирования', icon: 'bookings' },
  { to: '/account/user/favorites', label: 'Избранное', icon: 'star' },
  { to: '/account/user/messages', label: 'Сообщения', icon: 'chat' },
  { to: '/account/user/reviews', label: 'Отзывы', icon: 'reviews' },
  { to: '/account/user/settings', label: 'Настройки', icon: 'settings' },
]

const roleLabel: Record<string, string> = {
  client: 'клиент',
  photographer: 'фотограф',
  videographer: 'видеограф',
}

export function AccountShell({ role, children }: { role: 'photographer' | 'user'; children: ReactNode }) {
  const user = useAppSelector((state) => state.auth.user)
  const accessToken = useAppSelector((state) => state.auth.accessToken)
  const refreshToken = useAppSelector((state) => state.auth.refreshToken)
  const items = role === 'photographer' ? photographerNav : userNav

  if (!user && (accessToken || refreshToken)) {
    return (
      <div className="shell">
        <Header />
        <main className="page">
          <p className="is-placeholder">Загрузка кабинета…</p>
        </main>
      </div>
    )
  }

  if (!user) return <Navigate to="/login" replace />
  if (role === 'user' && user.role !== 'client') return <Navigate to="/account/photographer" replace />
  if (role === 'photographer' && user.role === 'client') return <Navigate to="/account/user" replace />

  const name = user.profile.displayName.trim() || user.login
  const avatarUrl = user.profile.avatarUrl
  return (
    <div className="shell">
      <Header />
      <div className="account">
        <aside className="sidebar">
          <div className="identity">
            {avatarUrl ? (
              <img src={avatarUrl} alt="" />
            ) : (
              <span className="identity__icon">
                <Icon name="user-circle" size={36} />
              </span>
            )}
            <div>
              <strong>{name}</strong>
              <span>{roleLabel[user.role]}</span>
            </div>
          </div>
          <nav className="side-nav">
            {items.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => (isActive ? 'is-active' : '')}>
                {({ isActive }) => (
                  <>
                    <MenuIcon name={item.icon} active={isActive} />
                    {item.label}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </aside>
        <div className="account-main">{children}</div>
      </div>
    </div>
  )
}
