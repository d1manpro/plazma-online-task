import { Layers3 } from 'lucide-react'
import type { ScenarioOption } from '../../domain/order'
import { Dropdown } from '../ui/Dropdown'

export function SiteHeader({ options, scenarioId, onScenarioChange }: {
  options?: readonly ScenarioOption[]
  scenarioId?: string
  onScenarioChange: (id: string) => void
}) {
  return (
    <>
      <a className="skip-link" href="#main">К содержанию</a>
      <header className="site-header">
        <div className="frame header-inner">
          <div className="cabinet-name">
            <span className="cabinet-icon"><Layers3 size={21} strokeWidth={2.2} aria-hidden="true" /></span>
            Кабинет покупателя
          </div>
          <div className="scenario-picker">
            <Dropdown id="scenario" label="Демо-сценарий" value={scenarioId ?? ''}
              disabled={!options} options={options ?? []} onChange={onScenarioChange} />
          </div>
        </div>
      </header>
    </>
  )
}
