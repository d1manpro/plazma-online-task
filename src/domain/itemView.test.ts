import { describe, expect, it } from 'vitest'
import type { MatchedItem, OrderItem } from './order'
import { filterItems, sortItems } from './itemView'

const request = { id: 8, clientName: 'Запрос', quantity: 3, unit: 'шт.' } as const
const offer: MatchedItem = {
  ...request, status: 'matched', supplierName: 'Товар', supplierSku: null, shippingEta: null, unitPriceKopecks: 55,
}
const items: readonly OrderItem[] = Object.freeze([
  Object.freeze({ ...request, id: 9, status: 'pending' } as const),
  Object.freeze(offer),
  Object.freeze({ ...offer, id: 7, quantity: 1, unitPriceKopecks: 100 }),
  Object.freeze({ ...offer, id: 6 }),
  Object.freeze({ ...offer, id: 5, unitPriceKopecks: 0 }),
  Object.freeze({ ...request, id: 4, status: 'pending' } as const),
])

describe('item view', () => {
  it.each([
    ['original', [9, 8, 7, 6, 5, 4]],
    ['price-asc', [5, 8, 6, 7, 9, 4]],
    ['price-desc', [7, 8, 6, 5, 9, 4]],
    ['sum-asc', [5, 7, 8, 6, 9, 4]],
    ['sum-desc', [8, 6, 7, 5, 9, 4]],
    ['status', [9, 4, 8, 7, 6, 5]],
  ] as const)('sorts by %s with stable ties and no mutations', (sort, expected) => {
    expect(sortItems(items, sort).map(({ id }) => id)).toEqual(expected)
    expect(items.map(({ id }) => id)).toEqual([9, 8, 7, 6, 5, 4])
  })

  it('combines filtering and sorting', () => {
    expect(sortItems(filterItems(items, 'matched'), 'price-desc').map(({ id }) => id)).toEqual([7, 8, 6, 5])
    expect(sortItems(filterItems(items, 'pending'), 'sum-asc').map(({ id }) => id)).toEqual([9, 4])
  })

  it('distinguishes unsuccessful results from active sourcing and keeps both after known prices', () => {
    const finalized = [{ ...request, id: 10, status: 'unmatched' } as const, ...items]
    expect(filterItems(items, 'unmatched')).toEqual([])
    expect(filterItems(finalized, 'unmatched').map(({ id }) => id)).toEqual([10])
    expect(filterItems(finalized, 'all').map(({ id }) => id)).toContain(10)
    expect(filterItems(finalized, 'matched').map(({ id }) => id)).not.toContain(10)
    expect(filterItems(finalized, 'pending').map(({ id }) => id)).toEqual([9, 4])
    expect(sortItems(finalized, 'price-asc').slice(-3).map(({ id }) => id)).toEqual([10, 9, 4])
    expect(sortItems(finalized, 'sum-desc').slice(-3).map(({ id }) => id)).toEqual([10, 9, 4])
    expect(sortItems(finalized, 'status').slice(0, 3).map(({ id }) => id)).toEqual([9, 4, 10])
  })
})
