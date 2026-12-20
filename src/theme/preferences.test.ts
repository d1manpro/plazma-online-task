import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { applyTheme, currentTheme } from './preferences'

const bootstrap = readFileSync(new URL('../../public/theme-init.js', import.meta.url), 'utf8')

afterEach(() => vi.unstubAllGlobals())

describe('theme preference', () => {
  it.each([[null, 'dark'], ['unknown', 'dark'], ['dark', 'dark'], ['light', 'light']])(
    'applies %s before React using the default when needed', (stored, expected) => {
      const root = { dataset: { theme: 'dark' } }
      const getItem = vi.fn(() => stored)
      runInNewContext(bootstrap, { document: { documentElement: root }, localStorage: { getItem } })
      expect(root.dataset.theme).toBe(expected)
      expect(getItem).toHaveBeenCalledWith('buyer-theme')
    },
  )

  it('falls back to dark when accessing storage throws during bootstrap', () => {
    const root = { dataset: { theme: 'dark' } }
    runInNewContext(bootstrap, {
      document: { documentElement: root },
      get localStorage() { throw new Error('Storage disabled') },
    })
    expect(root.dataset.theme).toBe('dark')
  })

  it('reads the bootstrapped theme and persists a change', () => {
    const root = { dataset: { theme: 'light' } }
    const setItem = vi.fn()
    vi.stubGlobal('document', { documentElement: root })
    vi.stubGlobal('localStorage', { setItem })
    expect(currentTheme()).toBe('light')
    applyTheme('dark')
    expect(currentTheme()).toBe('dark')
    expect(setItem).toHaveBeenCalledWith('buyer-theme', 'dark')
  })

  it('changes the current theme even when persistence fails', () => {
    vi.stubGlobal('document', { documentElement: { dataset: {} } })
    vi.stubGlobal('localStorage', { setItem() { throw new Error('Storage disabled') } })
    expect(currentTheme()).toBe('dark')
    applyTheme('light')
    expect(currentTheme()).toBe('light')
  })
})
