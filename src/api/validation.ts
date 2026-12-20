import { processingStages } from '../domain/order.ts'
import type { Invoice, Order, OrderItem, Payer, Scenario, ScenarioOption, Stage } from '../domain/order.ts'
import { summarize } from '../domain/totals.ts'

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function text(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function optionalText(value: unknown): value is string | null {
  return value === null || text(value)
}

function integer(value: unknown, min: number): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= min
}

function payer(value: unknown): value is Payer {
  return record(value) && text(value.name) && text(value.address) && text(value.email) && text(value.note) &&
    typeof value.isFictional === 'boolean' && typeof value.inn === 'string' && /^\d{10}(?:\d{2})?$/.test(value.inn) &&
    typeof value.kpp === 'string' && /^\d{9}$/.test(value.kpp)
}

function item(value: unknown): value is OrderItem {
  if (!record(value) || !integer(value.id, 1) || !integer(value.quantity, 1) || !text(value.clientName) || !text(value.unit)) return false
  if (value.status === 'pending' || value.status === 'unmatched') return !('unitPriceKopecks' in value) && !('supplierName' in value) &&
      !('supplierSku' in value) && !('shippingEta' in value)
  return value.status === 'matched' && text(value.supplierName) && optionalText(value.supplierSku) &&
    optionalText(value.shippingEta) && integer(value.unitPriceKopecks, 0) &&
    Number.isSafeInteger(value.quantity * value.unitPriceKopecks)
}

function invoice(value: unknown): value is Invoice {
  return record(value) && (value.state === 'not-issued' ||
    (value.state === 'issued' && text(value.number) && integer(value.amountKopecks, 0)))
}

export function isStage(value: unknown): value is Stage {
  return processingStages.some(({ id }) => id === value)
}

export function isScenario(value: unknown): value is Scenario {
  if (!record(value) || !isStage(value.stage) || !Array.isArray(value.items) ||
      !value.items.every(item) || !invoice(value.invoice)) return false
  const items: OrderItem[] = value.items
  if (items.length === 0 || new Set(items.map(({ id }) => id)).size !== items.length) return false
  const { amountKopecks, matched, pending, unmatched } = summarize(items)
  switch (value.stage) {
    case 'created':
    case 'in_progress':
      return unmatched === 0 && value.invoice.state === 'not-issued' && value.paymentStatus === 'not-due' &&
        (value.stage === 'created' ? matched === 0 : matched > 0 && pending > 0 && Number.isSafeInteger(amountKopecks))
    case 'awaiting_payment':
    case 'completed':
      return pending === 0 && Number.isSafeInteger(amountKopecks) && value.invoice.state === 'issued' &&
        value.invoice.amountKopecks === amountKopecks && value.paymentStatus === (value.stage === 'completed' ? 'paid' : 'unpaid')
  }
}

export function isOrder(value: unknown): value is Order {
  return record(value) && typeof value.number === 'string' && /^\d+$/.test(value.number) && payer(value.payer)
}

export function isScenarioList(value: unknown): value is ScenarioOption[] {
  return Array.isArray(value) && value.length === processingStages.length &&
    processingStages.every(({ id, label }, index) => {
      const entry: unknown = value[index]
      return record(entry) && entry.id === id && entry.label === label
    })
}
