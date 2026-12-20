import { useState } from 'react'
import { Building2, Layers3 } from 'lucide-react'
import { BuyerDetails } from './components/BuyerDetails'
import { InvoiceSummary } from './components/InvoiceSummary'
import { OrderItems } from './components/OrderItems'
import { OrderProgress } from './components/OrderProgress'
import { ScenarioPicker } from './components/ScenarioPicker'
import { order, scenarios } from './data/scenarios'
import type { ScenarioId } from './data/scenarios'
import { processingStages } from './domain/order'
import { summarize } from './domain/totals'

export default function App() {
  const [scenarioId, setScenarioId] = useState<ScenarioId>('original')
  const scenario = scenarios[scenarioId]
  const summary = summarize(scenario.items)
  const stage = processingStages.find(({ id }) => id === scenario.stage)

  return (
    <>
      <a className="skip-link" href="#main">К содержанию</a>
      <header className="site-header">
        <div className="frame header-inner">
          <div className="cabinet-name">
            <span className="cabinet-icon"><Layers3 size={21} strokeWidth={2.2} aria-hidden="true" /></span>
            Кабинет покупателя
          </div>
          <span className="training-label">Учебные данные</span>
        </div>
      </header>

      <main className="frame dashboard" id="main">
        <div className="order-heading">
          <div>
            <h1>Заявка №{order.number}</h1>
            <p className="order-buyer"><Building2 size={17} aria-hidden="true" /> {order.payer.name}</p>
          </div>
          <ScenarioPicker value={scenarioId} onChange={setScenarioId} />
        </div>

        <p className="sr-only" role="status">{stage?.label}. Подобрано {summary.matched} из {summary.count}.</p>
        {scenario.source === 'simulation' && (
          <p className="simulation-notice">Симуляция этапа обработки. Показаны демонстрационные изменения заявки.</p>
        )}

        <div className="overview">
          <OrderProgress stage={scenario.stage} summary={summary} />
          <InvoiceSummary summary={summary} invoice={scenario.invoice} paymentStatus={scenario.paymentStatus} />
        </div>

        <OrderItems items={scenario.items} summary={summary} key={scenarioId} />
        <BuyerDetails />
      </main>
    </>
  )
}
