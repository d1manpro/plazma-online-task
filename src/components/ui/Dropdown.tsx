import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown } from 'lucide-react'
import { placeDropdown } from './dropdownPlacement'

interface DropdownProps {
  id: string
  label: string
  value: string
  options: readonly { id: string; label: string }[]
  onChange: (value: string) => void
  disabled?: boolean
}

export function Dropdown({ id, label, value, options, onChange, disabled }: DropdownProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const labelId = `${id}-label`
  const listId = `${id}-list`
  const selectedIndex = options.findIndex((option) => option.id === value)
  const unavailable = disabled || options.length === 0
  const open = activeIndex !== null && !unavailable

  useLayoutEffect(() => {
    const trigger = triggerRef.current
    const list = listRef.current
    if (!open || !trigger || !list) return
    const visual = window.visualViewport

    function position() {
      if (!trigger || !list) return
      const viewport = {
        left: visual?.offsetLeft ?? 0, top: visual?.offsetTop ?? 0,
        width: visual?.width ?? document.documentElement.clientWidth,
        height: visual?.height ?? document.documentElement.clientHeight,
      }
      const anchor = trigger.getBoundingClientRect()
      if (anchor.bottom < viewport.top || anchor.top > viewport.top + viewport.height) {
        setActiveIndex(null)
        return
      }
      // Measure after setting the width so wrapped options determine the popup height.
      const bounds = placeDropdown(anchor, viewport, 0)
      list.style.width = `${bounds.width}px`
      const popup = placeDropdown(anchor, viewport, list.scrollHeight + 2)
      list.style.left = `${popup.left}px`
      list.style.top = `${popup.top}px`
      list.style.maxHeight = `${popup.height}px`
      list.dataset.side = popup.opensAbove ? 'top' : 'bottom'
    }

    position()
    window.addEventListener('resize', position)
    window.addEventListener('scroll', position, true)
    visual?.addEventListener('resize', position)
    visual?.addEventListener('scroll', position)
    return () => {
      window.removeEventListener('resize', position)
      window.removeEventListener('scroll', position, true)
      visual?.removeEventListener('resize', position)
      visual?.removeEventListener('scroll', position)
    }
  }, [open])

  useLayoutEffect(() => {
    const list = listRef.current
    if (!open || !list || activeIndex === null) return
    const option = list.children.item(activeIndex)
    if (!(option instanceof HTMLElement)) return
    // Keep virtual focus visible without scrolling the page itself.
    if (option.offsetTop < list.scrollTop) list.scrollTop = option.offsetTop
    const bottom = option.offsetTop + option.offsetHeight
    if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight
  }, [open, activeIndex])

  useEffect(() => {
    if (!open) return
    function dismissOutside(event: Event) {
      if (!(event.target instanceof Node)) return
      if (!triggerRef.current?.contains(event.target) && !listRef.current?.contains(event.target)) setActiveIndex(null)
    }
    document.addEventListener('pointerdown', dismissOutside)
    document.addEventListener('focusin', dismissOutside)
    return () => {
      document.removeEventListener('pointerdown', dismissOutside)
      document.removeEventListener('focusin', dismissOutside)
    }
  }, [open])

  function choose(index: number) {
    const option = options[index]
    setActiveIndex(null)
    triggerRef.current?.focus({ preventScroll: true })
    if (option && option.id !== value) onChange(option.id)
  }

  function handleKey(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'Tab') {
      setActiveIndex(null)
      return
    }
    if (event.key === 'Escape' && open) {
      event.preventDefault()
      setActiveIndex(null)
      return
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      if (open && activeIndex !== null) choose(activeIndex)
      else setActiveIndex(Math.max(0, selectedIndex))
      return
    }
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      setActiveIndex(event.key === 'Home' ? 0 : options.length - 1)
      return
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const delta = event.key === 'ArrowDown' ? 1 : -1
      setActiveIndex(activeIndex === null
        ? selectedIndex >= 0 ? selectedIndex : delta === 1 ? 0 : options.length - 1
        : Math.max(0, Math.min(options.length - 1, activeIndex + delta)))
    }
  }

  return (
    <div className="dropdown">
      <label id={labelId} htmlFor={id}>{label}</label>
      <button id={id} type="button" ref={triggerRef} role="combobox" className="dropdown-trigger"
        disabled={unavailable} aria-labelledby={labelId} aria-expanded={open} aria-controls={listId}
        aria-activedescendant={open ? `${listId}-${activeIndex}` : undefined}
        onClick={() => {
          triggerRef.current?.focus({ preventScroll: true })
          setActiveIndex(open ? null : Math.max(0, selectedIndex))
        }} onKeyDown={handleKey}>
        <span>{options[selectedIndex]?.label ?? '—'}</span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      {createPortal(
        <div role="region" aria-labelledby={labelId} aria-hidden={!open}>
          <div id={listId} ref={listRef} role="listbox" aria-labelledby={labelId}
            className="dropdown-popup" data-open={open}>
            {options.map((option, index) => (
              <div key={option.id} id={`${listId}-${index}`} role="option" aria-selected={option.id === value}
                data-active={index === activeIndex} className="dropdown-option"
                onMouseDown={(event) => event.preventDefault()} onClick={() => choose(index)}>
                <span>{option.label}</span>
                {option.id === value && <Check size={16} aria-hidden="true" />}
              </div>
            ))}
          </div>
        </div>,
        document.body,
      )}
    </div>
  )
}
