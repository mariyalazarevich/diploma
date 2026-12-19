import type { IconName } from '../components/icons/Icon'

function catalogLink(path: string, key: 'style' | 'q', value: string) {
  const params = new URLSearchParams()
  params.set(key, value)
  return `${path}?${params.toString()}`
}

export const directions: { icon: IconName; label: string; to: string }[] = [
  { icon: 'wedding', label: 'Свадьбы', to: catalogLink('/photographers', 'style', 'Свадебная съемка') },
  { icon: 'portrait', label: 'Портреты', to: catalogLink('/photographers', 'style', 'Портретная съемка') },
  { icon: 'events', label: 'События', to: catalogLink('/photographers', 'style', 'Репортаж') },
  { icon: 'business', label: 'Бизнес', to: catalogLink('/videographers', 'style', 'Реклама') },
  { icon: 'landscape', label: 'Пейзажи', to: catalogLink('/photographers', 'q', 'пейзаж') },
  { icon: 'video', label: 'Видео', to: '/videographers' },
  { icon: 'family', label: 'Семья', to: catalogLink('/photographers', 'style', 'Семейная съемка') },
  { icon: 'food', label: 'Еда', to: catalogLink('/photographers', 'q', 'еда') },
  { icon: 'interior', label: 'Интерьер', to: catalogLink('/photographers', 'q', 'интерьер') },
  { icon: 'pregnant', label: 'Беременные', to: catalogLink('/photographers', 'q', 'беремен') },
  { icon: 'children', label: 'Дети', to: catalogLink('/photographers', 'style', 'Семейная съемка') },
  { icon: 'reportage', label: 'Репортаж', to: catalogLink('/photographers', 'style', 'Репортаж') },
  { icon: 'objects', label: 'Предметы', to: catalogLink('/photographers', 'style', 'Предметная съемка') },
  { icon: 'advertising', label: 'Реклама', to: catalogLink('/videographers', 'style', 'Реклама') },
]

export const categoryOptions = [
  'Свадебная съемка',
  'Семейная съемка',
  'Портретная съемка',
  'Предметная съемка',
  'Бьюти-съемка',
  'Репортаж',
  'Свадебное видео',
  'Реклама',
]
