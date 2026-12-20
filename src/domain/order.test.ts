import { describe, expect, it } from 'vitest'
import source from '../../docs/order.json'
import { createMockData, createMockFiles } from '../../mock-api/generate'
import { isScenario, isScenarioList } from '../api/validation'
import { formatMoney, positionCount } from '../utils/format'
import { defaultStage, invoicePath, invoiceDownloadUrl, processingStages, stageState } from './order'
import type { MatchedItem } from './order'
import { lineTotal, summarize } from './totals'

const data = createMockData(new URL('../../', import.meta.url).href)
const { order, scenarios } = data
const stages = processingStages.map(({ id }) => id)

describe('order lifecycle', () => {
  it('uses the four sequential stages with the teaching data shown by default', () => {
    expect(stages).toEqual(['created', 'in_progress', 'awaiting_payment', 'completed'])
    expect(defaultStage).toBe('in_progress')
    const files = createMockFiles(data)
    expect(isScenarioList(JSON.parse(files.get('api/orders/853933/scenarios.json') ?? 'null'))).toBe(true)
    expect([...files.keys()]).toEqual(['api/orders/853933/order.json', 'api/orders/853933/scenarios.json',
      ...stages.map((id) => `api/orders/853933/scenarios/${id}.json`)])
    for (const stage of stages) expect(isScenario(scenarios[stage])).toBe(true)
  })

  it('moves the current stage forward and shows four checks when completed', () => {
    expect(stages.map((stage) => stages.map((entry) => stageState(stage, entry)))).toEqual([
      ['current', 'future', 'future', 'future'],
      ['done', 'current', 'future', 'future'],
      ['done', 'done', 'current', 'future'],
      ['done', 'done', 'done', 'done'],
    ])
  })

  it('keeps the original requests and buyer without prices before processing', () => {
    expect(order.number).toBe('853933')
    expect(order.payer.inn).toBe('0000000000')
    expect(order.payer.kpp).toBe('000000000')
    expect(scenarios.created.items.map(({ id, clientName, quantity, unit }) => ({ id, clientName, quantity, unit })))
      .toEqual(source.items.map(({ id, clientName, quantity, unit }) => ({ id, clientName, quantity, unit })))
    expect(summarize(scenarios.created.items)).toEqual({ count: 10, matched: 0, pending: 10, unmatched: 0, amountKopecks: null })
  })

  it('preserves the preliminary original total and keeps the pending item unpriced', () => {
    const { items } = scenarios.in_progress
    expect(summarize(items)).toEqual({ count: 10, matched: 9, pending: 1, unmatched: 0, amountKopecks: 13_178_600 })
    expect(items.map(lineTotal)).toEqual(source.items.map((row) => row.lineTotalKopecks))
    expect(items.find(({ status }) => status === 'pending')).toEqual({
      id: 10, clientName: 'Тройник DN160/110 45°', quantity: 4, unit: 'шт.', status: 'pending',
    })
  })

  it('keeps the invoice and composition unchanged after payment', () => {
    const { awaiting_payment: awaiting, completed } = scenarios
    expect(summarize(awaiting.items)).toEqual({ count: 10, matched: 9, pending: 0, unmatched: 1, amountKopecks: 13_178_600 })
    expect(awaiting.invoice).toEqual({ state: 'issued', number: source.invoice.number, amountKopecks: source.totalKopecks })
    expect(completed.invoice).toEqual(awaiting.invoice)
    expect(completed.items).toEqual(awaiting.items)
    expect(stages.map((stage) => scenarios[stage].paymentStatus)).toEqual(['not-due', 'not-due', 'unpaid', 'paid'])
    expect(stages.map((stage) => scenarios[stage].invoice.state)).toEqual(['not-issued', 'not-issued', 'issued', 'issued'])
    expect(stages.map((stage) => invoiceDownloadUrl(stage, scenarios[stage].invoice)))
      .toEqual([undefined, undefined, invoicePath, undefined])
  })

  it('finalizes the tenth position without creating an offer or price', () => {
    const { items } = scenarios.awaiting_payment
    expect(items.filter(({ status }) => status === 'matched')).toEqual(
      scenarios.in_progress.items.filter(({ status }) => status === 'matched'),
    )
    expect(items.map(lineTotal)).toEqual(source.items.map((row) => row.lineTotalKopecks))
    expect(items.find(({ status }) => status === 'unmatched')).toEqual({
      id: 10, clientName: 'Тройник DN160/110 45°', quantity: 4, unit: 'шт.', status: 'unmatched',
    })
  })
})

describe('money and empty data', () => {
  const item: MatchedItem = {
    id: 1, clientName: 'Запрос', supplierName: 'Товар поставщика', quantity: 3, unit: 'шт.',
    status: 'matched', supplierSku: null, shippingEta: null, unitPriceKopecks: 135,
  }
  it('keeps kopecks integer during calculation', () => {
    expect(lineTotal(item)).toBe(405)
    expect(formatMoney(405)).toBe('4,05\u00a0₽')
    expect(formatMoney(13_178_600)).toBe('131\u00a0786\u00a0₽')
  })
  it('preserves kopecks at the upper limit accepted by the API', () => {
    expect(formatMoney(Number.MAX_SAFE_INTEGER)).toBe('90\u00a0071\u00a0992\u00a0547\u00a0409,91\u00a0₽')
  })
  it('distinguishes a zero price from unknown prices', () => {
    expect(summarize([{ ...item, unitPriceKopecks: 0 }]).amountKopecks).toBe(0)
    expect(summarize([]).amountKopecks).toBeNull()
  })
  it('uses Russian plural forms for position counts', () => {
    expect([1, 2, 5, 11, 21].map(positionCount)).toEqual([
      '1 позиция', '2 позиции', '5 позиций', '11 позиций', '21 позиция',
    ])
  })
})
