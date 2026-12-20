import { useState } from 'react'
import { applyTheme, currentTheme } from '../theme/preferences'

export function useTheme() {
  const [theme, setTheme] = useState(currentTheme)

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark'
    applyTheme(next)
    setTheme(next)
  }

  return { theme, toggleTheme }
}
