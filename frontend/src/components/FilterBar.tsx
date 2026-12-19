import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  BUDGETS,
  EXPERIENCE,
  SORTS,
  hasValue,
  toggleValue,
  type CatalogQuery,
} from '../lib/catalogQuery'
import { Icon } from './icons/Icon'

type MenuId = 'city' | 'style' | 'budget' | 'experience' | 'sort'

function summary(title: string, selected: string[], labelOf: (id: string) => string) {
  if (selected.length === 0) return title
  if (selected.length === 1) return labelOf(selected[0])
  return `${title} · ${selected.length}`
}

function budgetLabel(id: string) {
  return BUDGETS.find((item) => item.id === id)?.label ?? id
}

function experienceLabel(id: string) {
  return EXPERIENCE.find((item) => item.id === id)?.label ?? id
}

export function FilterBar({
  placeholder,
  query,
  cities,
  styles,
  onChange,
  onReset,
}: {
  placeholder: string
  query: CatalogQuery
  cities: string[]
  styles: string[]
  onChange: (patch: Partial<CatalogQuery>) => void
  onReset: () => void
}) {
  const [menu, setMenu] = useState<MenuId | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menu) return
    const close = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setMenu(null)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenu(null)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', onKey)
    }
  }, [menu])

  function toggleMenu(id: MenuId) {
    setMenu((current) => (current === id ? null : id))
  }

  return (
    <div className="filters" ref={rootRef}>
      <label className="filters__search">
        <Icon name="search" size={18} />
        <input
          value={query.q}
          placeholder={placeholder}
          aria-label={placeholder}
          autoComplete="off"
          onChange={(event) => onChange({ q: event.target.value })}
        />
      </label>
      <button type="button" className="filters__reset" onClick={onReset}>
        Сбросить
        <span aria-hidden="true">×</span>
      </button>
      <div className="filters__row">
        <FilterMenu
          label={summary('Локация', query.cities, (city) => city)}
          title="Локация"
          open={menu === 'city'}
          active={query.cities.length > 0}
          onToggle={() => toggleMenu('city')}
        >
          <Checks
            options={cities.map((city) => ({ id: city, label: city }))}
            selected={query.cities}
            empty="Города пока не указаны"
            onToggle={(city) => onChange({ cities: toggleValue(query.cities, city) })}
          />
        </FilterMenu>
        <FilterMenu
          label={summary('Стиль', query.styles, (style) => style)}
          title="Стиль"
          open={menu === 'style'}
          active={query.styles.length > 0}
          onToggle={() => toggleMenu('style')}
        >
          <Checks
            options={styles.map((style) => ({ id: style, label: style }))}
            selected={query.styles}
            empty="Стили пока не указаны"
            onToggle={(style) => onChange({ styles: toggleValue(query.styles, style) })}
          />
        </FilterMenu>
        <FilterMenu
          label={summary('Бюджет', query.budgets, budgetLabel)}
          title="Бюджет"
          open={menu === 'budget'}
          active={query.budgets.length > 0}
          onToggle={() => toggleMenu('budget')}
        >
          <Checks
            options={BUDGETS.map((item) => ({ id: item.id, label: item.label }))}
            selected={query.budgets}
            empty="Диапазоны не заданы"
            onToggle={(budget) => onChange({ budgets: toggleValue(query.budgets, budget) })}
          />
        </FilterMenu>
        <FilterMenu
          label={query.experience ? experienceLabel(query.experience) : 'Опыт'}
          title="Опыт"
          open={menu === 'experience'}
          active={Boolean(query.experience)}
          onToggle={() => toggleMenu('experience')}
        >
          {EXPERIENCE.map((item) => (
            <button
              key={item.id}
              type="button"
              className={query.experience === item.id ? 'filter-option is-selected' : 'filter-option'}
              aria-pressed={query.experience === item.id}
              onClick={() => {
                onChange({ experience: query.experience === item.id ? '' : item.id })
                setMenu(null)
              }}
            >
              {item.label}
            </button>
          ))}
        </FilterMenu>
        <span className="filters__sort">
          Сортировка:
          <div className="select filters__sort-select">
            <button
              type="button"
              className="filter-chip"
              aria-haspopup="listbox"
              aria-expanded={menu === 'sort'}
              onClick={() => toggleMenu('sort')}
            >
              <span>{SORTS.find((item) => item.id === query.sort)?.label}</span>
              <Icon name="chevron-down" size={16} />
            </button>
            {menu === 'sort' ? (
              <ul className="select__menu" role="listbox">
                {SORTS.map((option) => (
                  <li key={option.id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={option.id === query.sort}
                      onClick={() => {
                        setMenu(null)
                        if (query.sort !== option.id) onChange({ sort: option.id })
                      }}
                    >
                      {option.label}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </span>
      </div>
    </div>
  )
}

function FilterMenu({
  label,
  title,
  open,
  active,
  onToggle,
  children,
}: {
  label: string
  title: string
  open: boolean
  active: boolean
  onToggle: () => void
  children: ReactNode
}) {
  return (
    <div className="filter-menu">
      <button
        type="button"
        className={active ? 'filter-chip is-active' : 'filter-chip'}
        aria-haspopup="true"
        aria-expanded={open}
        title={label === title ? undefined : label}
        onClick={onToggle}
      >
        <span>{label}</span>
        <Icon name="chevron-down" size={16} />
      </button>
      {open ? <div className="filter-menu__panel">{children}</div> : null}
    </div>
  )
}

function Checks({
  options,
  selected,
  empty,
  onToggle,
}: {
  options: { id: string; label: string }[]
  selected: string[]
  empty: string
  onToggle: (id: string) => void
}) {
  if (options.length === 0) return <p className="filter-menu__empty">{empty}</p>
  return options.map((option) => (
    <label key={option.id} className="filter-option">
      <input type="checkbox" checked={hasValue(selected, option.id)} onChange={() => onToggle(option.id)} />
      <span>{option.label}</span>
    </label>
  ))
}
