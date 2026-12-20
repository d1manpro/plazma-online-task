import { useEffect, useState } from 'react'
import { getOrder, getScenario, getScenarioOptions, OrderApiError } from '../api/orderApi'
import { defaultStage } from '../domain/order'
import type { Order, Scenario, ScenarioOption, Stage } from '../domain/order'

type Request = { kind: 'initial' } | { kind: 'scenario'; id: Stage }
interface DashboardData {
  order: Order
  snapshot: Scenario
  options: ScenarioOption[]
}
interface State {
  data: DashboardData | null
  request: Request | null
  failure: { request: Request; message: string } | null
}

export function useOrderDashboard() {
  const [state, setState] = useState<State>({ data: null, request: { kind: 'initial' }, failure: null })
  const { request } = state

  useEffect(() => {
    if (!request) return
    const controller = new AbortController()
    const { signal } = controller
    // Compare request identity as well as aborting, including when a transport ignores cancellation.
    function settle(update: (previous: State) => State) {
      if (!signal.aborted) setState((previous) => previous.request === request ? update(previous) : previous)
    }

    async function load(target: Request) {
      try {
        if (target.kind === 'initial') {
          const [order, snapshot, options] = await Promise.all([getOrder(signal), getScenario(defaultStage, signal), getScenarioOptions(signal)])
          settle(() => ({ data: { order, snapshot, options }, request: null, failure: null }))
        } else {
          const snapshot = await getScenario(target.id, signal)
          settle((previous) => ({
            data: previous.data && { ...previous.data, snapshot },
            request: null,
            failure: null,
          }))
        }
      } catch (error) {
        const message = error instanceof OrderApiError ? error.message : 'Не удалось загрузить данные заявки.'
        settle((previous) => ({ ...previous, request: null, failure: { request: target, message } }))
      }
    }

    void load(request)
    return () => controller.abort()
  }, [request])

  function selectScenario(id: Stage) {
    setState((previous) => {
      if (!previous.data) return previous
      if (previous.request?.kind === 'scenario' && previous.request.id === id) return previous
      return {
        ...previous,
        request: id === previous.data.snapshot.stage ? null : { kind: 'scenario', id },
        failure: null,
      }
    })
  }

  function retry() {
    setState((previous) => previous.failure
      ? { ...previous, request: { ...previous.failure.request }, failure: null }
      : previous)
  }

  return { ...state, selectScenario, retry }
}
