import source from '../../docs/order.json'
import type { OrderItem, PendingItem, RequestedItem, Scenario } from '../domain/order'
import { summarize } from '../domain/totals'

function pendingItem({ id, clientName, quantity, unit }: RequestedItem): PendingItem {
  return { id, clientName, quantity, unit, status: 'pending' }
}

const items = source.items.map((row): OrderItem => {
  const request = pendingItem(row)
  if (row.status === 'pending') return request
  if (row.status !== 'matched' || row.supplierName === null || row.unitPriceKopecks === null) {
    throw new Error(`Invalid teaching data for item ${row.id}`)
  }

  return {
    ...request,
    status: 'matched',
    supplierName: row.supplierName,
    supplierSku: row.supplierSku,
    unitPriceKopecks: row.unitPriceKopecks,
    shippingEta: row.shippingEta,
  }
})

const pendingItems = items.map(pendingItem)
const offeredItems = items.map((item): OrderItem => item.status === 'matched' ? item : {
  ...item,
  status: 'matched',
  supplierName: 'Тройник ПВХ переходной DN160/110, 45°',
  supplierSku: 'SIM-010',
  unitPriceKopecks: 145000,
  shippingEta: '5–7 рабочих дней после оплаты',
})

const { amountKopecks } = summarize(items)
if (amountKopecks === null || source.paymentStatus !== 'unpaid') {
  throw new Error('Invalid teaching invoice or payment status')
}

export const order = { number: source.number, payer: source.payer }

export const scenarios = {
  received: {
    label: 'Заявка получена',
    stage: 'received',
    source: 'simulation',
    items: pendingItems,
    invoice: { state: 'not-issued' },
    paymentStatus: 'not-due',
  },
  accepted: {
    label: 'Принята в работу',
    stage: 'accepted',
    source: 'simulation',
    items: pendingItems,
    invoice: { state: 'not-issued' },
    paymentStatus: 'not-due',
  },
  original: {
    label: 'Исходная заявка',
    stage: 'matching',
    source: 'original',
    items,
    invoice: {
      state: 'available',
      number: source.invoice.number,
      filename: source.invoice.filename,
      amountKopecks,
    },
    paymentStatus: source.paymentStatus,
  },
  offered: {
    label: 'Предложение готово',
    stage: 'offered',
    source: 'simulation',
    items: offeredItems,
    invoice: { state: 'preparing' },
    paymentStatus: 'not-due',
  },
} satisfies Record<string, Scenario>

export type ScenarioId = keyof typeof scenarios
export const scenarioIds: readonly ScenarioId[] = ['received', 'accepted', 'original', 'offered']

export function isScenarioId(value: string): value is ScenarioId {
  return Object.hasOwn(scenarios, value)
}
