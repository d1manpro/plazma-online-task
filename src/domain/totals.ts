import type { OrderItem } from './order'

export function lineTotal(item: OrderItem): number | null {
  return item.status === 'matched' ? item.unitPriceKopecks * item.quantity : null
}

export function summarize(items: readonly OrderItem[]) {
  let matched = 0
  let sum = 0
  for (const item of items) {
    const total = lineTotal(item)
    if (total !== null) {
      matched += 1
      sum += total
    }
  }

  return {
    matched,
    count: items.length,
    pending: items.length - matched,
    amountKopecks: matched === 0 ? null : sum,
  }
}

export type OrderSummary = ReturnType<typeof summarize>
