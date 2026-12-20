import { readFileSync } from 'node:fs'
import { processingStages } from '../src/domain/order.ts'
import type { Order, OrderItem, RequestedItem, PendingItem, Scenario, Stage } from '../src/domain/order.ts'
import { lineTotal, summarize } from '../src/domain/totals.ts'

type Source = typeof import('../docs/order.json')

function pendingItem({ id, clientName, quantity, unit }: RequestedItem): PendingItem {
  return { id, clientName, quantity, unit, status: 'pending' }
}

export function createMockData(root: string) {
  const source: Source = JSON.parse(readFileSync(new URL('docs/order.json', root), 'utf8'))
  const items = source.items.map((row): OrderItem => {
    const request = pendingItem(row)
    if (row.status === 'pending') return request
    if (row.status !== 'matched' || row.supplierName === null || row.unitPriceKopecks === null) {
      throw new Error(`Invalid teaching data for item ${row.id}`)
    }
    const { supplierName, supplierSku, unitPriceKopecks, shippingEta } = row
    return { ...request, status: 'matched', supplierName, supplierSku, unitPriceKopecks, shippingEta }
  })

  const { amountKopecks, count, matched } = summarize(items)
  if (amountKopecks === null || amountKopecks !== source.totalKopecks || count !== source.totalCount ||
      matched !== source.processedCount || items.some((item, index) => lineTotal(item) !== source.items[index]?.lineTotalKopecks) ||
      source.paymentStatus !== 'unpaid') {
    throw new Error('Teaching data and invoice metadata disagree')
  }

  const fullItems = items.map((item) => item.status === 'matched' ? item : ({
    ...item, status: 'matched',
    supplierName: 'Тройник ПВХ переходной DN160/110, 45°',
    supplierSku: 'SIM-010', unitPriceKopecks: 145000, shippingEta: '5–7 рабочих дней после оплаты',
  } as const))
  const { amountKopecks: fullAmount } = summarize(fullItems)
  if (fullAmount === null) throw new Error('Missing full proposal amount')
  const invoice = { state: 'issued', number: `${source.invoice.number}-FULL`, amountKopecks: fullAmount } as const
  const awaitingPayment = { stage: 'awaiting_payment', items: fullItems, invoice, paymentStatus: 'unpaid' } as const
  const scenarios = {
    created: { stage: 'created', items: items.map(pendingItem), invoice: { state: 'not-issued' }, paymentStatus: 'not-due' },
    in_progress: { stage: 'in_progress', items, invoice: { state: 'not-issued' }, paymentStatus: 'not-due' },
    awaiting_payment: awaitingPayment,
    completed: { ...awaitingPayment, stage: 'completed', paymentStatus: 'paid' },
  } satisfies Record<Stage, Scenario>
  const order: Order = { number: source.number, payer: source.payer }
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
