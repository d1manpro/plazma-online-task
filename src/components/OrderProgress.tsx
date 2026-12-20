import { Check, ClipboardList } from 'lucide-react'
import { processingStages, stageState } from '../domain/order'
import type { Stage } from '../domain/order'
import type { OrderSummary } from '../domain/totals'

export function OrderProgress({ stage, summary }: { stage: Stage; summary: OrderSummary }) {
  const progressMax = summary.count || 1
  const progressRatio = summary.matched / progressMax

  return (
    <section className="panel progress-panel" aria-labelledby="processing-heading">
      <div className="panel-heading">
        <ClipboardList size={19} aria-hidden="true" />
        <h2 id="processing-heading">Обработка заявки</h2>
      </div>

      <ol className="timeline" aria-label="Этапы обработки">
        {processingStages.map(({ id, label }, index) => {
          const state = stageState(stage, id)
          return (
            <li key={id} data-state={state} aria-current={state === 'current' ? 'step' : undefined}>
              <span className="stage-marker" aria-hidden="true">
                {state === 'done' ? <Check size={16} /> : index + 1}
              </span>
              <span className="stage-label">{label}</span>
              <span className="sr-only">
                {state === 'done' ? 'Пройдено' : state === 'current' ? 'Текущий этап' : 'Предстоящий этап'}
              </span>
            </li>
          )
        })}
      </ol>

      <div className="progress-meter">
        <div className="flex items-center justify-between gap-3">
          <label htmlFor="matched-progress">Подобрано товаров</label>
          <span className="progress-value">{summary.matched} из {summary.count}</span>
        </div>
        <progress className="sr-only" id="matched-progress" value={summary.matched} max={progressMax} />
        <div className="progress-track" aria-hidden="true">
          <div className="progress-fill" style={{ transform: `scaleX(${progressRatio})` }} />
        </div>
      </div>
    </section>
  )
}
