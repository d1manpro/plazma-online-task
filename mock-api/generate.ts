import { readFileSync } from 'node:fs'
import { originalScenarioId } from '../src/domain/order.ts'
import type { Order, OrderItem, RequestedItem, PendingItem, Scenario, ScenarioOption } from '../src/domain/order.ts'
import { lineTotal, summarize } from '../src/domain/totals.ts'

type Source = typeof import('../docs/order.json')

function pendingItem({ id, clientName, quantity, unit }: RequestedItem): PendingItem {
  return { id, clientName, quantity, unit, status: 'pending' }
}

export function createMockFiles(root: string) {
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

  const original: Scenario = {
    id: originalScenarioId,
    stage: 'matching',
    source: 'original',
    items,
    invoice: {
      state: 'available', number: source.invoice.number, filename: source.invoice.filename, amountKopecks,
    },
    paymentStatus: source.paymentStatus,
  }
  const simulations = {
    received: {
      id: 'received', stage: 'received', source: 'simulation', items: items.map(pendingItem),
      invoice: { state: 'not-issued' }, paymentStatus: 'not-due',
    },
    accepted: {
      id: 'accepted', stage: 'accepted', source: 'simulation', items: items.map(pendingItem),
      invoice: { state: 'not-issued' }, paymentStatus: 'not-due',
    },
    offered: {
      id: 'offered', stage: 'offered', source: 'simulation',
      items: items.map((item): OrderItem => item.status === 'matched' ? item : {
        ...item, status: 'matched', supplierName: 'Тройник ПВХ переходной DN160/110, 45°',
        supplierSku: 'SIM-010', unitPriceKopecks: 145000, shippingEta: '5–7 рабочих дней после оплаты',
      }),
      invoice: { state: 'preparing' }, paymentStatus: 'not-due',
    },
  } satisfies Record<string, Scenario>
  const options: ScenarioOption[] = [
    { id: 'received', label: 'Заявка получена' },
    { id: 'accepted', label: 'Принята в работу' },
    { id: originalScenarioId, label: 'Исходная заявка' },
    { id: 'offered', label: 'Предложение готово' },
  ]
  const order: Order = { number: source.number, payer: source.payer, snapshot: original }
  const files = new Map<string, string>()
  const base = `api/orders/${source.number}`
  const add = (path: string, value: unknown) => files.set(`${base}/${path}.json`, JSON.stringify(value, null, 2) + '\n')
  add('order', order)
  add('scenarios', options)
  for (const snapshot of Object.values(simulations)) add(`scenarios/${snapshot.id}`, snapshot)
  return files
}
