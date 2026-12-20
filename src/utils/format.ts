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
  if (kopecks % 100 === 0) return wholeRubles.format(kopecks / 100)
  return rublesWithKopecks.format(kopecks / 100)
}

export function positionCount(count: number): string {
  const form = plurals.select(count)
  if (form === 'one') return `${count} позиция`
  if (form === 'few') return `${count} позиции`
  return `${count} позиций`
}
