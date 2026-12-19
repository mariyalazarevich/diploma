import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ApiError, api } from '../api/client'
import { Header } from '../components/Header'
import { FilterBar } from '../components/FilterBar'
import { PhotographerCard, ShootCard } from '../components/cards'
import { Icon } from '../components/icons/Icon'
import { Button, Pagination } from '../components/ui'
import {
  photographerCardData,
  shootCardData,
  type CatalogService,
  type CatalogUser,
} from '../data/catalog'
import { directions } from '../data/mock'
import {
  cityOptions,
  filterShoots,
  filterSpecialists,
  openCatalogSearch,
  pageOf,
  styleOptions,
  useCatalogQuery,
} from '../lib/catalogQuery'
import { specialistsLabel } from '../lib/format'

function CatalogFrame({ children }: { children: ReactNode }) {
  return (
    <div className="shell">
      <Header />
      <main className="page">{children}</main>
    </div>
  )
}

export function HomePage() {
  const navigate = useNavigate()
  const [photographers, setPhotographers] = useState<CatalogUser[]>([])
  const [services, setServices] = useState<CatalogService[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [pending, setPending] = useState(false)

  async function find(event: FormEvent) {
    event.preventDefault()
    if (!search.trim() || pending) return
    setPending(true)
    try {
      await openCatalogSearch(search, navigate)
    } finally {
      setPending(false)
    }
  }

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const [usersBody, servicesBody] = await Promise.all([
          api<{ users: CatalogUser[] }>('/users'),
          api<{ services: CatalogService[] }>('/services'),
        ])
        if (cancelled) return
        setPhotographers(usersBody.users)
        setServices(servicesBody.services)
        setStatus('ready')
      } catch (reason) {
        if (cancelled) return
        setError(reason instanceof ApiError ? reason.message : 'Не удалось загрузить каталог')
        setStatus('error')
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <CatalogFrame>
      <section className="hero">
        <div className="hero__copy">
          <h1>
            Найдите своего
            <br />
            фотографа или видеографа
          </h1>
          <p>
            Профессионалы для свадьбы, портрета, событий и рекламы. Сравнивайте портфолио, цены и отзывы в одном месте.
          </p>
          <form className="hero__search" onSubmit={(event) => void find(event)}>
            <input
              value={search}
              placeholder="Например: свадьба, портрет, реклама..."
              aria-label="Поиск специалиста"
              autoComplete="off"
              onChange={(event) => setSearch(event.target.value)}
            />
            <Button type="submit" disabled={pending}>
              Найти
            </Button>
          </form>
        </div>
        <aside className="hero__note">
          <h2>{status === 'ready' ? specialistsLabel(photographers.length) : 'Специалисты'}</h2>
          <p>Фото, видео и готовые съёмки в Минске и по Беларуси. Живые кадры, понятная цена, прямая связь.</p>
        </aside>
      </section>

      <section className="section">
        <h2>Направления</h2>
        <div className="directions">
          {directions.map((item) => (
            <Link key={item.label} to={item.to} className="direction">
              <Icon name={item.icon} />
              <span className={item.label.length > 8 ? 'direction__label direction__label--long' : 'direction__label'}>
                {item.label}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {status === 'loading' ? <p className="section__lead">Загрузка каталога...</p> : null}
      {status === 'error' ? <p className="section__lead">{error}</p> : null}

      {status === 'ready' ? (
        <>
          <section className="section">
            <h2>Популярные специалисты</h2>
            <p className="section__lead">Фотографы и видеографы с рейтингом и портфолио</p>
            {photographers.length === 0 ? <p className="section__lead">Пока нет специалистов</p> : null}
            {photographers.length > 0 ? (
              <div className="card-grid">
                {photographers.map((user) => (
                  <PhotographerCard key={user.id} person={photographerCardData(user, services)} />
                ))}
              </div>
            ) : null}
          </section>

          <section className="section">
            <h2>Услуги</h2>
            <p className="section__lead">Съёмки и пакеты, которые специалисты предлагают прямо сейчас</p>
            {services.length === 0 ? <p className="section__lead">Пока нет услуг</p> : null}
            {services.length > 0 ? (
              <div className="card-grid">
                {services.map((service) => (
                  <ShootCard key={service.id} offer={shootCardData(service)} />
                ))}
              </div>
            ) : null}
          </section>
        </>
      ) : null}
    </CatalogFrame>
  )
}

function useSpecialists(role: 'photographer' | 'videographer') {
  const [users, setUsers] = useState<CatalogUser[]>([])
  const [services, setServices] = useState<CatalogService[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const [usersBody, servicesBody] = await Promise.all([
          api<{ users: CatalogUser[] }>(`/users?role=${role}`),
          api<{ services: CatalogService[] }>('/services'),
        ])
        if (cancelled) return
        const ids = new Set(usersBody.users.map((user) => user.id))
        setUsers(usersBody.users)
        setServices(servicesBody.services.filter((service) => ids.has(service.providerId)))
        setStatus('ready')
      } catch (reason) {
        if (cancelled) return
        setError(reason instanceof ApiError ? reason.message : 'Не удалось загрузить каталог')
        setStatus('error')
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [role])

  return { users, services, status, error }
}

function CatalogNote({
  status,
  error,
  total,
  shown,
  empty,
}: {
  status: 'loading' | 'ready' | 'error'
  error: string
  total: number
  shown: number
  empty: string
}) {
  if (status === 'loading') return <p className="section__lead">Загрузка...</p>
  if (status === 'error') return <p className="section__lead">{error}</p>
  if (total === 0) return <p className="section__lead">{empty}</p>
  if (shown === 0) return <p className="section__lead">Ничего не найдено</p>
  return null
}

function SpecialistsPage({
  role,
  placeholder,
  empty,
}: {
  role: 'photographer' | 'videographer'
  placeholder: string
  empty: string
}) {
  const { users, services, status, error } = useSpecialists(role)
  const { query, update, reset } = useCatalogQuery()
  const ready = status === 'ready'
  const filtered = useMemo(
    () => (ready ? filterSpecialists(users, services, query) : []),
    [ready, users, services, query],
  )
  const view = useMemo(() => pageOf(filtered, ready ? query.page : 1), [filtered, ready, query.page])
  const cities = useMemo(
    () => cityOptions([...users.map((user) => user.profile.city), ...query.cities]),
    [users, query.cities],
  )
  const styles = useMemo(
    () => styleOptions([...users.flatMap((user) => user.profile.categories), ...query.styles]),
    [users, query.styles],
  )

  useEffect(() => {
    if (!ready) return
    if (query.page !== view.page) update({ page: view.page })
  }, [ready, query.page, view.page, update])

  return (
    <CatalogFrame>
      <FilterBar placeholder={placeholder} query={query} cities={cities} styles={styles} onChange={update} onReset={reset} />
      <CatalogNote status={status} error={error} total={users.length} shown={filtered.length} empty={empty} />
      {view.items.length > 0 ? (
        <div className="card-grid">
          {view.items.map((user) => (
            <PhotographerCard key={user.id} person={photographerCardData(user, services)} />
          ))}
        </div>
      ) : null}
      <Pagination page={view.page} pages={view.pages} onPage={(page) => update({ page })} />
    </CatalogFrame>
  )
}

export function PhotographersPage() {
  return (
    <SpecialistsPage
      role="photographer"
      placeholder="Искать фотографов, жанры, стиль..."
      empty="Пока нет фотографов"
    />
  )
}

export function VideographersPage() {
  return (
    <SpecialistsPage
      role="videographer"
      placeholder="Искать видеографов, жанры, стиль..."
      empty="Пока нет видеографов"
    />
  )
}

export function ShootsPage() {
  const [services, setServices] = useState<CatalogService[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState('')
  const { query, update, reset } = useCatalogQuery()
  const ready = status === 'ready'
  const filtered = useMemo(() => (ready ? filterShoots(services, query) : []), [ready, services, query])
  const view = useMemo(() => pageOf(filtered, ready ? query.page : 1), [filtered, ready, query.page])
  const cities = useMemo(
    () => cityOptions([...services.map((service) => service.city || service.provider?.city || ''), ...query.cities]),
    [services, query.cities],
  )
  const styles = useMemo(
    () => styleOptions([...services.map((service) => service.category), ...query.styles]),
    [services, query.styles],
  )

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const body = await api<{ services: CatalogService[] }>('/services')
        if (cancelled) return
        setServices(body.services)
        setStatus('ready')
      } catch (reason) {
        if (cancelled) return
        setError(reason instanceof ApiError ? reason.message : 'Не удалось загрузить съёмки')
        setStatus('error')
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!ready) return
    if (query.page !== view.page) update({ page: view.page })
  }, [ready, query.page, view.page, update])

  return (
    <CatalogFrame>
      <FilterBar
        placeholder="Искать съёмки, жанры, стиль..."
        query={query}
        cities={cities}
        styles={styles}
        onChange={update}
        onReset={reset}
      />
      <CatalogNote status={status} error={error} total={services.length} shown={filtered.length} empty="Пока нет съемок" />
      {view.items.length > 0 ? (
        <div className="card-grid">
          {view.items.map((service) => (
            <ShootCard key={service.id} offer={shootCardData(service)} />
          ))}
        </div>
      ) : null}
      <Pagination page={view.page} pages={view.pages} onPage={(page) => update({ page })} />
    </CatalogFrame>
  )
}
