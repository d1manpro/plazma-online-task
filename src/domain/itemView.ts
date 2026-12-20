import type { OrderItem } from './order'
import { lineTotal } from './totals'

export type ItemFilter = 'all' | 'matched' | 'pending'

export const itemSorts = [
  { id: 'original', label: 'Как в заявке' },
  { id: 'price-asc', label: 'Цена по возрастанию' },
  { id: 'price-desc', label: 'Цена по убыванию' },
  { id: 'sum-asc', label: 'Сумма по возрастанию' },
  { id: 'sum-desc', label: 'Сумма по убыванию' },
  { id: 'status', label: 'Сначала в подборе' },
] as const

export type ItemSort = typeof itemSorts[number]['id']

export function filterItems(items: readonly OrderItem[], filter: ItemFilter): readonly OrderItem[] {
  return filter === 'all' ? items : items.filter(({ status }) => status === filter)
}

function compareAmounts(a: number | null, b: number | null, direction: number): number {
  if (a === null) return b === null ? 0 : 1
  if (b === null) return -1
  return (a - b) * direction
}

function unitPrice(item: OrderItem) {
  return item.status === 'matched' ? item.unitPriceKopecks : null
}

const statusOrder: Record<OrderItem['status'], number> = { pending: 0, unmatched: 1, matched: 2 }

export function sortItems(items: readonly OrderItem[], sort: ItemSort): readonly OrderItem[] {
  if (sort === 'original') return items
  if (sort === 'status') return [...items].sort((a, b) => statusOrder[a.status] - statusOrder[b.status])

  const amount = sort.startsWith('price') ? unitPrice : lineTotal
  const direction = sort.endsWith('asc') ? 1 : -1
  // Stable Array.sort keeps the incoming order for equal and unknown amounts.
  return [...items].sort((a, b) => compareAmounts(amount(a), amount(b), direction))
}
