import { Check, ClipboardList, Info } from 'lucide-react'
import { processingStages, stageDetails } from '../domain/order'
import type { Stage } from '../domain/order'
import type { OrderSummary } from '../domain/totals'

export function OrderProgress({ stage, summary }: { stage: Stage; summary: OrderSummary }) {
  const currentIndex = processingStages.findIndex(({ id }) => id === stage)
  const detail = stageDetails[stage]

  return (
    <section className="panel progress-panel" aria-labelledby="processing-heading">
      <div className="panel-heading">
        <ClipboardList size={19} aria-hidden="true" />
        <h2 id="processing-heading">Обработка заявки</h2>
      </div>

      <ol className="timeline" aria-label="Этапы обработки">
        {processingStages.map(({ id, label }, index) => {
          const state = index < currentIndex ? 'done' : index === currentIndex ? 'current' : 'future'
          return (
            <li key={id} data-state={state} aria-current={state === 'current' ? 'step' : undefined}>
              <span className="stage-marker" aria-hidden="true">
                {state === 'done' ? <Check size={16} /> : index + 1}
              </span>
              <span className="stage-label">{label}</span>
              <span className="stage-caption">
                {state === 'done' ? 'Пройдено' : state === 'current' ? 'Текущий этап' : 'Далее'}
              </span>
            </li>
          )
        })}
      </ol>

      <div className="progress-meter">
        <div className="flex items-center justify-between gap-3">
          <label htmlFor="matched-progress">Подобрано</label>
          <span className="progress-value">{summary.matched} из {summary.count}</span>
        </div>
        <progress className="sr-only" id="matched-progress" value={summary.matched} max={summary.count || 1} />
        <div className="progress-track" aria-hidden="true">
          <div className="progress-fill" style={{ transform: `scaleX(${summary.matched / (summary.count || 1)})` }} />
        </div>
        <p key={stage} className="stage-update">{detail.description}</p>
      </div>
      <div className="buyer-instruction">
        <Info size={17} aria-hidden="true" />
        <p>{detail.buyerInstruction}</p>
      </div>
    </section>
  )
}
