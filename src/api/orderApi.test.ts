import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMockFiles } from '../../mock-api/generate'
import { getOrder, getScenario, getScenarioOptions } from './orderApi'

const files = createMockFiles(new URL('../../', import.meta.url).href)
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

  it('loads options and falls back to the original endpoint for the original scenario', async () => {
    mock(files.get('api/orders/853933/scenarios.json') ?? '')
    expect((await getScenarioOptions(signal)).map(({ id }) => id)).toEqual(['received', 'accepted', 'original', 'offered'])
    mock(source())
    expect(await getScenario('original', signal)).toMatchObject({ id: 'original' })
  })

  it('requests a simulation and rejects a different valid snapshot', async () => {
    const received = files.get('api/orders/853933/scenarios/received.json') ?? ''
    mock(received)
    expect(await getScenario('received', signal)).toMatchObject({ stage: 'received' })
    expect(fetch).toHaveBeenCalledWith('/api/orders/853933/scenarios/received.json', expect.anything())
    mock(received)
    await expect(getScenario('accepted', signal)).rejects.toMatchObject({ kind: 'schema' })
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

  it.each(['payer', 'amount', 'quantity', 'duplicate'])('rejects invalid %s in the order', async (field) => {
    const data = JSON.parse(source())
    if (field === 'payer') data.payer.inn = 0
    if (field === 'amount') data.snapshot.invoice.amountKopecks += 1
    if (field === 'quantity') data.snapshot.items[0].quantity = 0.5
    if (field === 'duplicate') data.snapshot.items.push(data.snapshot.items[0])
    mock(JSON.stringify(data))
    await expect(getOrder(signal)).rejects.toMatchObject({ kind: 'schema' })
  })

  it('rejects a scenario list without the original option', async () => {
    mock('[{"id":"received","label":"Получена"}]')
    await expect(getScenarioOptions(signal)).rejects.toMatchObject({ kind: 'schema' })
  })
})
