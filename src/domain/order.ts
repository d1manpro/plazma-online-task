export const demoOrderNumber = '853933'

export interface RequestedItem {
  readonly id: number
  readonly clientName: string
  readonly quantity: number
  readonly unit: string
}

export type PendingItem = RequestedItem & {
  readonly status: 'pending'
}

export type MatchedItem = RequestedItem & {
  readonly status: 'matched'
  readonly supplierName: string
  readonly supplierSku: string | null
  readonly unitPriceKopecks: number
  readonly shippingEta: string | null
}

type UnmatchedItem = RequestedItem & {
  readonly status: 'unmatched'
}

export type OrderItem = PendingItem | MatchedItem | UnmatchedItem

export const processingStages = [
  { id: 'created', label: 'Создана' },
  { id: 'in_progress', label: 'В работе' },
  { id: 'awaiting_payment', label: 'Ожидает оплаты' },
  { id: 'completed', label: 'Завершена' },
] as const

export type Stage = typeof processingStages[number]['id']
export const defaultStage: Stage = 'in_progress'

export function stageState(stage: Stage, entry: Stage): 'done' | 'current' | 'future' {
  const current = processingStages.findIndex(({ id }) => id === stage)
  const position = processingStages.findIndex(({ id }) => id === entry)
  if (stage === 'completed' || position < current) return 'done'
  return position === current ? 'current' : 'future'
}

export const invoicePath = '/documents/invoice-demo.pdf'

interface IssuedInvoice {
  readonly state: 'issued'
  readonly number: string
  readonly amountKopecks: number
}

export type Invoice = { readonly state: 'not-issued' } | IssuedInvoice

export function invoiceDownloadUrl(stage: Stage, invoice: Invoice): string | undefined {
  return stage === 'awaiting_payment' && invoice.state === 'issued' ? invoicePath : undefined
}

export type PaymentStatus = 'not-due' | 'unpaid' | 'paid'

export interface Payer {
  readonly name: string
  readonly inn: string
  readonly kpp: string
  readonly address: string
  readonly email: string
  readonly isFictional: boolean
  readonly note: string
}

export interface ScenarioOption {
  readonly id: Stage
  readonly label: string
}

export interface Order {
  readonly number: string
  readonly payer: Payer
}

export interface Scenario {
  readonly stage: Stage
  readonly items: readonly OrderItem[]
  readonly invoice: Invoice
  readonly paymentStatus: PaymentStatus
}
