import { Building2 } from 'lucide-react'
import { BuyerDetails } from './components/BuyerDetails'
import { InvoiceSummary } from './components/InvoiceSummary'
import { OrderItems } from './components/OrderItems'
import { OrderProgress } from './components/OrderProgress'
import { SiteFooter } from './components/layout/SiteFooter'
import { SiteHeader } from './components/layout/SiteHeader'
import { OrderSkeleton, RequestError } from './components/ui/RequestFeedback'
import { summarize } from './domain/totals'
import { useOrderDashboard } from './hooks/useOrderDashboard'

export default function App() {
  const { data, request, failure, retry, selectScenario } = useOrderDashboard()
  const order = data?.order
  const scenario = order?.snapshot
  const summary = scenario && summarize(scenario.items)
  const requestedId = request?.kind === 'scenario' ? request.id : undefined
  const activeLabel = data?.options.find(({ id }) => id === scenario?.id)?.label

  return (
    <>
      <SiteHeader options={data?.options} scenarioId={requestedId ?? scenario?.id} onScenarioChange={selectScenario} />
      <main className="frame dashboard" id="main">
        {data && order && scenario && summary ? (
          <>
            <div className="order-heading">
              <h1>Заявка №{order.number}</h1>
              <p className="order-buyer"><Building2 size={17} aria-hidden="true" /> {order.payer.name}</p>
            </div>
            <div className="order-update" role="status">
              {requestedId
                ? <>Обновляем… <span className="sr-only">Сейчас показан «{activeLabel}».</span></>
                : <span className="sr-only">{activeLabel}. Подобрано {summary.matched} из {summary.count}.</span>}
            </div>
            {failure && <RequestError message={failure.message} retry={retry} context={`Сохранён сценарий «${activeLabel}».`} />}
            <div aria-busy={Boolean(requestedId)}>
              <div className="overview">
                <OrderProgress stage={scenario.stage} summary={summary} />
                <InvoiceSummary summary={summary} invoice={scenario.invoice} paymentStatus={scenario.paymentStatus} />
              </div>
              <BuyerDetails payer={order.payer} />
              <OrderItems items={scenario.items} summary={summary} />
            </div>
          </>
        ) : failure ? (
          <section aria-labelledby="order-error">
            <h1 id="order-error">Заявка недоступна</h1>
            <RequestError message={failure.message} retry={retry} />
          </section>
        ) : <OrderSkeleton />}
      </main>
      <SiteFooter />
    </>
  )
}
