export const shootTypes = [
  'Свадебная фотосессия',
  'Портретная съемка',
  'Семейная съемка',
  'Предметная съемка',
  'Бьюти-съемка',
  'Репортаж',
  'Свадебное видео',
]

export const currencies = ['$', '€', 'Br']

export function currencyCode(symbol: string) {
  if (symbol === '€') return 'EUR'
  if (symbol === 'Br') return 'BYN'
  return 'USD'
}

export function currencySymbol(code: string) {
  if (code === 'EUR') return '€'
  if (code === 'BYN') return 'Br'
  return '$'
}
