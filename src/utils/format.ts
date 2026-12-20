const wholeRubles = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  maximumFractionDigits: 0,
})

const rublesWithKopecks = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
})

const plurals = new Intl.PluralRules('ru-RU')

export function formatMoney(kopecks: number): string {
  const rubles = Math.trunc(kopecks / 100)
  const remainder = Math.abs(kopecks % 100)
  if (remainder === 0) return wholeRubles.format(rubles)

  // Keep the original kopecks even when the fractional ruble value cannot be represented exactly.
  const fraction = String(remainder).padStart(2, '0')
  return rublesWithKopecks.formatToParts(rubles)
    .map((part) => part.type === 'fraction' ? fraction : part.value)
    .join('')
}

export function positionCount(count: number): string {
  const form = plurals.select(count)
  if (form === 'one') return `${count} позиция`
  if (form === 'few') return `${count} позиции`
  return `${count} позиций`
}
