import type { OrderItem } from './order.ts'

export function lineTotal(item: OrderItem): number | null {
  return item.status === 'matched' ? item.unitPriceKopecks * item.quantity : null
}

export function summarize(items: readonly OrderItem[]) {
  let matched = 0
  let sum = 0
  let pending = 0
  for (const item of items) {
    const total = lineTotal(item)
    if (total !== null) {
      matched += 1
      sum += total
    } else if (item.status === 'pending') {
      pending += 1
    }
  }

  return {
    matched,
    count: items.length,
    pending,
    unmatched: items.length - matched - pending,
    amountKopecks: matched === 0 ? null : sum,
  }
}

export type OrderSummary = ReturnType<typeof summarize>
