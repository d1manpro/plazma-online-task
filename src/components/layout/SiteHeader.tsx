import { Layers3 } from 'lucide-react'
import type { ScenarioOption } from '../../domain/order'
import { useTheme } from '../../hooks/useTheme'
import { Dropdown } from '../ui/Dropdown'
import { ThemeToggle } from '../ui/ThemeToggle'

export function SiteHeader({ options, scenarioId, onScenarioChange }: {
  options?: readonly ScenarioOption[]
  scenarioId?: string
  onScenarioChange: (id: string) => void
}) {
  const { theme, toggleTheme } = useTheme()

  return (
    <>
      <a className="skip-link" href="#main">К содержанию</a>
      <header className="site-header">
        <div className="frame header-inner">
          <div className="cabinet-name">
            <span className="cabinet-icon"><Layers3 size={21} strokeWidth={2.2} aria-hidden="true" /></span>
            Кабинет покупателя
          </div>
          <div className="header-actions">
            <div className="scenario-picker">
              <Dropdown id="scenario" label="Демо-сценарий" value={scenarioId ?? ''}
                disabled={!options} options={options ?? []} onChange={onScenarioChange} />
            </div>
            <ThemeToggle theme={theme} onToggle={toggleTheme} />
          </div>
        </div>
      </header>
    </>
  )
}
