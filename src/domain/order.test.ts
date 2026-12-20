import { describe, expect, it } from 'vitest'
import source from '../../docs/order.json'
import { createMockFiles } from '../../mock-api/generate'
import { isOrder, isScenario, isScenarioList } from '../api/validation'
import { formatMoney, positionCount } from '../utils/format'
import { processingStages } from './order'
import type { MatchedItem } from './order'
import { lineTotal, summarize } from './totals'

const files = createMockFiles(new URL('../../', import.meta.url).href)
const parse = (path: string): unknown => JSON.parse(files.get(`api/orders/853933/${path}.json`) ?? '')
const fixtureOrder = parse('order')
const options = parse('scenarios')
if (!isOrder(fixtureOrder) || !isScenarioList(options)) throw new Error('Invalid Mock API fixture')
const order = fixtureOrder
const scenarioIds = options.map(({ id }) => id)
function fixture(id: string) {
  const data = id === 'original' ? order.snapshot : parse(`scenarios/${id}`)
  if (!isScenario(data)) throw new Error('Invalid scenario fixture')
  return data
}
const scenarios = { original: fixture('original'), offered: fixture('offered'),
  received: fixture('received'), accepted: fixture('accepted') }

describe('original teaching order', () => {
  it('preserves the buyer identifiers and complete item list', () => {
    expect(order.number).toBe('853933')
    expect(order.payer.inn).toBe('0000000000')
    expect(order.payer.kpp).toBe('000000000')
    expect(scenarios.original.items.map(({ id, clientName, quantity, unit }) => ({ id, clientName, quantity, unit })))
      .toEqual(source.items.map(({ id, clientName, quantity, unit }) => ({ id, clientName, quantity, unit })))
  })

  it('calculates the original total and progress from item prices and quantities', () => {
    expect(summarize(scenarios.original.items)).toEqual({
      count: 10, matched: 9, pending: 1, amountKopecks: 13_178_600,
    })
    expect(scenarios.original.items.map(lineTotal)).toEqual(source.items.map((row) => row.lineTotalKopecks))
  })

  it('preserves the pending item and exposes the invoice during matching', () => {
    const original = scenarios.original
    const pending = original.items.find(({ status }) => status === 'pending')
    expect(pending).toEqual({ id: 10, clientName: 'Тройник DN160/110 45°', quantity: 4, unit: 'шт.', status: 'pending' })
    expect(original.stage).toBe('matching')
    expect(original.invoice).toMatchObject({
      state: 'available', number: 'DEMO-853933', filename: 'invoice-demo.pdf', amountKopecks: 13_178_600,
    })
    expect(original.paymentStatus).toBe('unpaid')
  })
})

describe('simulations', () => {
  it('walks through the processing stages in order', () => {
    expect(scenarioIds.map((id) => fixture(id).stage)).toEqual(processingStages.map(({ id }) => id))
  })

  it.each(['received', 'accepted'] as const)('has no available prices or invoice at stage %s', (stage) => {
    const scenario = scenarios[stage]
    expect(summarize(scenario.items)).toEqual({ count: 10, matched: 0, pending: 10, amountKopecks: null })
    expect(scenario.items.every((item) => lineTotal(item) === null)).toBe(true)
    expect(scenario.invoice.state).toBe('not-issued')
    expect(scenario.paymentStatus).toBe('not-due')
  })

  it('includes the synthetic offer and withholds the original invoice for the changed amount', () => {
    expect(summarize(scenarios.offered.items)).toEqual({
      count: 10, matched: 10, pending: 0, amountKopecks: 13_758_600,
    })
    expect(scenarios.offered.source).toBe('simulation')
    expect(scenarios.offered.invoice.state).toBe('preparing')
    expect(scenarios.offered.paymentStatus).toBe('not-due')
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
