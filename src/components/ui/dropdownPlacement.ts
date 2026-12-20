const gutter = 8
const gap = 6

export function placeDropdown(
  anchor: { left: number; top: number; bottom: number; width: number },
  viewport: { left: number; top: number; width: number; height: number },
  contentHeight: number,
) {
  const width = Math.min(Math.max(anchor.width, 192), viewport.width - 2 * gutter)
  const left = Math.max(viewport.left + gutter, Math.min(anchor.left, viewport.left + viewport.width - gutter - width))
  const below = viewport.top + viewport.height - gutter - anchor.bottom - gap
  const above = anchor.top - viewport.top - gutter - gap
  const opensAbove = contentHeight > below && above > below
  const height = Math.max(0, Math.min(contentHeight, opensAbove ? above : below))
  return { left, width, height, top: opensAbove ? anchor.top - gap - height : anchor.bottom + gap, opensAbove }
}
