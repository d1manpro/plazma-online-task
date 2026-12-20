import { originalScenarioId } from '../domain/order'
import type { Order, Scenario } from '../domain/order'
import { isOrder, isScenario, isScenarioId, isScenarioList } from './validation'

const orderNumber = '853933'
const endpoint = (resource: string) => `/api/orders/${orderNumber}/${resource}.json`

type ErrorKind = 'network' | 'not-found' | 'http' | 'json' | 'schema'

export class OrderApiError extends Error {
  constructor(readonly kind: ErrorKind) {
    super({
      network: 'Не удалось связаться с сервером. Проверьте подключение.',
      'not-found': 'Данные заявки не найдены.',
      http: 'Сервер временно не может загрузить данные заявки.',
      json: 'Сервер вернул нечитаемые данные заявки.',
      schema: 'Ответ сервера содержит некорректные данные заявки.',
    }[kind])
  }
}

async function get<T>(resource: string, validate: (data: unknown) => data is T, signal: AbortSignal): Promise<T> {
  let response: Response
  try {
    response = await fetch(endpoint(resource), { signal, cache: 'no-store', headers: { Accept: 'application/json' } })
  } catch (error) {
    if (signal.aborted) throw error
    throw new OrderApiError('network')
  }
  if (!response.ok) throw new OrderApiError(response.status === 404 ? 'not-found' : 'http')

  let data: unknown
  try {
    data = await response.json()
  } catch (error) {
    if (signal.aborted) throw error
    throw new OrderApiError('json')
  }
  if (!validate(data)) throw new OrderApiError('schema')
  return data
}

export function getOrder(signal: AbortSignal) {
  return get('order', (value): value is Order => isOrder(value) && value.number === orderNumber, signal)
}

export function getScenarioOptions(signal: AbortSignal) {
  return get('scenarios', isScenarioList, signal)
}

export async function getScenario(id: string, signal: AbortSignal): Promise<Scenario> {
  if (!isScenarioId(id)) throw new OrderApiError('not-found')
  if (id === originalScenarioId) return (await getOrder(signal)).snapshot
  return get(`scenarios/${id}`, (value): value is Scenario => isScenario(value) && value.id === id, signal)
}
