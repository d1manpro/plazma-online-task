import { describe, expect, it } from 'vitest'
import { placeDropdown } from './dropdownPlacement'

const viewport = { left: 0, top: 0, width: 320, height: 480 }

describe('dropdown placement', () => {
  it('opens below when the list fits', () => {
    expect(placeDropdown({ left: 40, top: 40, bottom: 84, width: 208 }, viewport, 150))
      .toEqual({ left: 40, top: 90, width: 208, height: 150, opensAbove: false })
  })

  it('opens above near the bottom edge', () => {
    expect(placeDropdown({ left: 40, top: 400, bottom: 444, width: 208 }, viewport, 150))
      .toEqual({ left: 40, top: 244, width: 208, height: 150, opensAbove: true })
  })

  it('clamps both axes and leaves overflowing options scrollable', () => {
    expect(placeDropdown({ left: 170, top: 208, bottom: 252, width: 280 }, viewport, 500))
      .toEqual({ left: 32, top: 258, width: 280, height: 214, opensAbove: false })
  })

  it('respects visual viewport offsets', () => {
    expect(placeDropdown({ left: 0, top: 140, bottom: 184, width: 350 },
      { left: 24, top: 112, width: 150, height: 340 }, 160))
      .toEqual({ left: 32, top: 190, width: 134, height: 160, opensAbove: false })
  })
})
