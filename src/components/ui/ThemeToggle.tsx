import { Moon, Sun } from 'lucide-react'
import type { Theme } from '../../theme/preferences'

export function ThemeToggle({ theme, onToggle }: { theme: Theme; onToggle: () => void }) {
  const Icon = theme === 'dark' ? Sun : Moon
  const label = theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'

  return (
    <button type="button" className="theme-toggle" aria-label={label} title={label} onClick={onToggle}>
      <Icon size={18} aria-hidden="true" />
    </button>
  )
}
