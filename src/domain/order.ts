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

export type OrderItem = PendingItem | MatchedItem

export const processingStages = [
  { id: 'received', label: 'Заявка получена' },
  { id: 'accepted', label: 'Принята в работу' },
  { id: 'matching', label: 'Подбираем товары' },
  { id: 'offered', label: 'Предложение готово' },
] as const

export type Stage = typeof processingStages[number]['id']

export const stageDetails = {
  received: {
    description: 'Мы получили список товаров. Следующий шаг — принять заявку в работу.',
    buyerInstruction: 'От вас пока ничего не требуется. Мы проверим заявку и начнём подбор.',
  },
  accepted: {
    description: 'Мы проверили заявку. Следующий шаг — подобрать товары поставщиков и уточнить цены.',
    buyerInstruction: 'От вас пока ничего не требуется. Мы обновим список, когда появятся предложения.',
  },
  matching: {
    description: 'Мы уточняем ассортимент, цены и сроки отгрузки. Следующий шаг — подготовить полное предложение.',
    buyerInstruction: 'От вас пока ничего не требуется. Оставшиеся позиции мы подберём со своей стороны.',
  },
  offered: {
    description: 'Подбор завершён. Цены указаны для всех позиций, счёт на полный состав готовится.',
    buyerInstruction: 'Проверьте товары, количество и сроки отгрузки. Счёт появится после оформления.',
  },
} satisfies Record<Stage, { description: string; buyerInstruction: string }>

export type Invoice =
  | { readonly state: 'not-issued' | 'preparing' }
  | {
      readonly state: 'available'
      readonly number: string
      readonly filename: string
      readonly amountKopecks: number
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

export const originalScenarioId = 'original'

export interface ScenarioOption {
  readonly id: string
  readonly label: string
}

export interface Order {
  readonly number: string
  readonly payer: Payer
  readonly snapshot: Scenario
}

export interface Scenario {
  readonly id: string
  readonly stage: Stage
  readonly source: 'original' | 'simulation'
  readonly items: readonly OrderItem[]
  readonly invoice: Invoice
  readonly paymentStatus: PaymentStatus
}
