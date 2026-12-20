import { ChevronDown, FlaskConical } from 'lucide-react'
import { isScenarioId, scenarioIds, scenarios } from '../data/scenarios'
import type { ScenarioId } from '../data/scenarios'

interface Props {
  value: ScenarioId
  onChange: (value: ScenarioId) => void
}

export function ScenarioPicker({ value, onChange }: Props) {
  return (
    <div className="scenario-picker">
      <label htmlFor="scenario"><FlaskConical size={16} aria-hidden="true" /> Демо-сценарий</label>
      <div className="select-wrap">
        <select
          id="scenario"
          value={value}
          onChange={(event) => {
            if (isScenarioId(event.target.value)) onChange(event.target.value)
          }}
        >
          {scenarioIds.map((id) => <option key={id} value={id}>{scenarios[id].label}</option>)}
        </select>
        <ChevronDown size={16} aria-hidden="true" />
      </div>
    </div>
  )
}
