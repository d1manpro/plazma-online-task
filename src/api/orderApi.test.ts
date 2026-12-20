import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMockData, createMockFiles } from '../../mock-api/generate'
import { getOrder, getScenario, getScenarioOptions } from './orderApi'

const files = createMockFiles(createMockData(new URL('../../', import.meta.url).href))
const signal = new AbortController().signal
const source = () => files.get('api/orders/853933/order.json') ?? ''
const mock = (body: string, status = 200) =>
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(body, { status })))

afterEach(() => vi.unstubAllGlobals())

describe('order API', () => {
  it('loads the initial order using GET and passes the cancellation signal', async () => {
    mock(source())
    expect(await getOrder(signal)).toMatchObject({ number: '853933', payer: { inn: '0000000000' } })
    expect(fetch).toHaveBeenCalledWith('/api/orders/853933/order.json', expect.objectContaining({ signal, cache: 'no-store' }))
  })

  it('loads options in lifecycle order', async () => {
    mock(files.get('api/orders/853933/scenarios.json') ?? '')
    expect((await getScenarioOptions(signal)).map(({ id }) => id))
      .toEqual(['created', 'in_progress', 'awaiting_payment', 'completed'])
  })

  it('requests a scenario and rejects a different valid snapshot', async () => {
    const created = files.get('api/orders/853933/scenarios/created.json') ?? ''
    mock(created)
    expect(await getScenario('created', signal)).toMatchObject({ stage: 'created' })
    expect(fetch).toHaveBeenCalledWith('/api/orders/853933/scenarios/created.json', expect.anything())
    mock(created)
    await expect(getScenario('in_progress', signal)).rejects.toMatchObject({ kind: 'schema' })
  })

  it.each([[404, 'not-found'], [500, 'http']] as const)('reports HTTP %s', async (status, kind) => {
    mock('{}', status)
    await expect(getOrder(signal)).rejects.toMatchObject({ kind })
  })

  it('reports network errors', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError()))
    await expect(getOrder(signal)).rejects.toMatchObject({ kind: 'network' })
  })

  it('preserves abort errors', async () => {
    const aborted = AbortSignal.abort()
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(aborted.reason))
    await expect(getOrder(aborted)).rejects.toMatchObject({ name: 'AbortError' })
  })

  it('rejects invalid JSON', async () => {
    mock('<html>')
    await expect(getOrder(signal)).rejects.toMatchObject({ kind: 'json' })
  })

  it('rejects invalid payer identifiers', async () => {
    const data = JSON.parse(source())
    data.payer.inn = 0
    mock(JSON.stringify(data))
    await expect(getOrder(signal)).rejects.toMatchObject({ kind: 'schema' })
  })

  it.each(['amount', 'quantity', 'duplicate', 'payment', 'invoice'])('rejects invalid %s in the snapshot', async (field) => {
    const data = JSON.parse(files.get('api/orders/853933/scenarios/awaiting_payment.json') ?? '')
    if (field === 'amount') data.invoice.amountKopecks += 1
    if (field === 'quantity') data.items[0].quantity = 0.5
    if (field === 'duplicate') data.items.push(data.items[0])
    if (field === 'payment') data.paymentStatus = 'paid'
    if (field === 'invoice') data.invoice = { state: 'not-issued' }
    mock(JSON.stringify(data))
    await expect(getScenario('awaiting_payment', signal)).rejects.toMatchObject({ kind: 'schema' })
  })

  it.each([
    ['created', 'unmatched'], ['in_progress', 'unmatched'], ['awaiting_payment', 'pending'], ['completed', 'pending'],
  ] as const)('rejects an inconsistent item state on %s', async (stage, status) => {
    const data = JSON.parse(files.get(`api/orders/853933/scenarios/${stage}.json`) ?? '')
    data.items[9].status = status
    mock(JSON.stringify(data))
    await expect(getScenario(stage, signal)).rejects.toMatchObject({ kind: 'schema' })
  })

  it('rejects a price on a finalized unmatched item', async () => {
    const data = JSON.parse(files.get('api/orders/853933/scenarios/completed.json') ?? '')
    data.items[9].unitPriceKopecks = 0
    mock(JSON.stringify(data))
    await expect(getScenario('completed', signal)).rejects.toMatchObject({ kind: 'schema' })
  })

  it('rejects obsolete scenario ids and incomplete scenario lists', async () => {
    mock('[{"id":"created","label":"Создана"}]')
    await expect(getScenarioOptions(signal)).rejects.toMatchObject({ kind: 'schema' })
    await expect(getScenario('original', signal)).rejects.toMatchObject({ kind: 'not-found' })
  })
})
