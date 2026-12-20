import { readFileSync } from 'node:fs'
import { isOrder, isScenario } from '../src/api/validation.ts'
import { demoOrderNumber, processingStages } from '../src/domain/order.ts'
import type { Order, OrderItem, RequestedItem, PendingItem, Scenario, Stage } from '../src/domain/order.ts'
import { lineTotal, summarize } from '../src/domain/totals.ts'

type Source = typeof import('../docs/order.json')

function requestedItem({ id, clientName, quantity, unit }: RequestedItem): RequestedItem {
  return { id, clientName, quantity, unit }
}

function pendingItem(item: RequestedItem): PendingItem {
  return { ...requestedItem(item), status: 'pending' }
}

export function createMockData(root: string) {
  const source: Source = JSON.parse(readFileSync(new URL('docs/order.json', root), 'utf8'))
  const items = source.items.map((row): OrderItem => {
    if (row.status === 'pending') return pendingItem(row)
    if (row.status !== 'matched' || row.supplierName === null || row.unitPriceKopecks === null) {
      throw new Error(`Invalid teaching data for item ${row.id}`)
    }
    const { supplierName, supplierSku, unitPriceKopecks, shippingEta } = row
    return { ...requestedItem(row), status: 'matched', supplierName, supplierSku, unitPriceKopecks, shippingEta }
  })

  const { amountKopecks, count, matched } = summarize(items)
  if (amountKopecks === null || amountKopecks !== source.totalKopecks || count !== source.totalCount ||
      matched !== source.processedCount || items.some((item, index) => lineTotal(item) !== source.items[index]?.lineTotalKopecks) ||
      source.paymentStatus !== 'unpaid') {
    throw new Error('Teaching data and invoice metadata disagree')
  }

  const finalizedItems = items.map((item): OrderItem => item.status === 'pending'
    ? { ...item, status: 'unmatched' }
    : item)
  const invoice = { state: 'issued', number: source.invoice.number, amountKopecks } as const
  const awaitingPayment = { stage: 'awaiting_payment', items: finalizedItems, invoice, paymentStatus: 'unpaid' } as const
  const scenarios = {
    created: { stage: 'created', items: items.map(pendingItem), invoice: { state: 'not-issued' }, paymentStatus: 'not-due' },
    in_progress: { stage: 'in_progress', items, invoice: { state: 'not-issued' }, paymentStatus: 'not-due' },
    awaiting_payment: awaitingPayment,
    completed: { ...awaitingPayment, stage: 'completed', paymentStatus: 'paid' },
  } satisfies Record<Stage, Scenario>
  const order: Order = { number: source.number, payer: source.payer }
  if (!isOrder(order) || order.number !== demoOrderNumber || !Object.values(scenarios).every(isScenario)) {
    throw new Error('Generated teaching data does not match the order API contract')
  }
  return { order, scenarios }
}

export function createMockFiles({ order, scenarios }: ReturnType<typeof createMockData>) {
  const base = `api/orders/${order.number}`
  const files = new Map<string, string>()
  const add = (path: string, value: unknown) => files.set(`${base}/${path}.json`, JSON.stringify(value, null, 2) + '\n')
  add('order', order)
  add('scenarios', processingStages)
  for (const { id } of processingStages) add(`scenarios/${id}`, scenarios[id])
  return files
}
