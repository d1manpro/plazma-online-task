import { originalScenarioId, processingStages } from '../domain/order'
import type { Invoice, Order, OrderItem, Payer, Scenario, ScenarioOption } from '../domain/order'
import { lineTotal, summarize } from '../domain/totals'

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
  if (value.status === 'pending') return !('unitPriceKopecks' in value)
  return value.status === 'matched' && text(value.supplierName) && optionalText(value.supplierSku) &&
    optionalText(value.shippingEta) && integer(value.unitPriceKopecks, 0) &&
    Number.isSafeInteger(value.quantity * value.unitPriceKopecks)
}

function invoice(value: unknown): value is Invoice {
  return record(value) && (value.state === 'not-issued' || value.state === 'preparing' ||
    (value.state === 'available' && text(value.number) && value.filename === 'invoice-demo.pdf' &&
      integer(value.amountKopecks, 0)))
}

export function isScenarioId(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z][a-z-]*$/.test(value)
}

export function isScenario(value: unknown): value is Scenario {
  if (!record(value) || !isScenarioId(value.id) || !processingStages.some(({ id }) => id === value.stage) ||
      !Array.isArray(value.items) || !value.items.every(item) || !invoice(value.invoice)) return false
  const items: OrderItem[] = value.items
  if (items.length === 0 || new Set(items.map(({ id }) => id)).size !== items.length) return false
  const sum = summarize(items).amountKopecks
  if (sum !== null && !Number.isSafeInteger(sum)) return false
  if (value.id === originalScenarioId) {
    return value.source === 'original' && value.stage === 'matching' && value.invoice.state === 'available' &&
      value.invoice.amountKopecks === sum && (value.paymentStatus === 'unpaid' || value.paymentStatus === 'paid')
  }
  if (value.source !== 'simulation' || value.paymentStatus !== 'not-due') return false
  if (value.stage === 'offered') return value.invoice.state === 'preparing' && items.every((entry) => lineTotal(entry) !== null)
  return (value.stage === 'received' || value.stage === 'accepted') && value.invoice.state === 'not-issued' && sum === null
}

export function isOrder(value: unknown): value is Order {
  return record(value) && typeof value.number === 'string' && /^\d+$/.test(value.number) && payer(value.payer) &&
    isScenario(value.snapshot) && value.snapshot.id === originalScenarioId
}

export function isScenarioList(value: unknown): value is ScenarioOption[] {
  return Array.isArray(value) &&
    value.every((entry) => record(entry) && isScenarioId(entry.id) && text(entry.label)) &&
    new Set(value.map(({ id }) => id)).size === value.length &&
    value.some(({ id }) => id === originalScenarioId)
}
