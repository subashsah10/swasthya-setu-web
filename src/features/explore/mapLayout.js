export function computeFitPadding(mapRect, overlayRects = [], margin = 20) {
  if (!mapRect?.width || !mapRect?.height) {
    return { paddingTopLeft: [48, 48], paddingBottomRight: [48, 48] }
  }
  let top = margin
  let right = margin
  let bottom = margin
  let left = margin
  for (const rect of overlayRects.filter(Boolean)) {
    const intersects = rect.right > mapRect.left && rect.left < mapRect.right
      && rect.bottom > mapRect.top && rect.top < mapRect.bottom
    if (!intersects) continue
    const horizontal = rect.width >= rect.height * 1.15
    const vertical = rect.height >= rect.width * 1.15
    if (horizontal || (!vertical && rect.top <= mapRect.top + 100)) {
      if (rect.top <= mapRect.top + 100) top = Math.max(top, rect.bottom - mapRect.top + margin)
      if (rect.bottom >= mapRect.bottom - 100) bottom = Math.max(bottom, mapRect.bottom - rect.top + margin)
    }
    if (vertical || (!horizontal && rect.left <= mapRect.left + 100)) {
      if (rect.left <= mapRect.left + 100) left = Math.max(left, rect.right - mapRect.left + margin)
      if (rect.right >= mapRect.right - 100) right = Math.max(right, mapRect.right - rect.left + margin)
    }
  }
  return { paddingTopLeft: [left, top], paddingBottomRight: [right, bottom] }
}

export function computeGaugeOffsets(points, zoom, minimumZoom = 11) {
  if (zoom >= minimumZoom) return new Map()
  const crowded = points.filter((point, index) => points.some((other, otherIndex) => {
    if (index === otherIndex) return false
    const radius = (point.radius || 34) + (other.radius || 34) + 8
    return Math.hypot(point.x - other.x, point.y - other.y) < radius
  }))
  if (!crowded.length) return new Map()
  const center = crowded.reduce((result, point) => ({ x: result.x + point.x / crowded.length, y: result.y + point.y / crowded.length }), { x: 0, y: 0 })
  const offsets = new Map()
  for (const [index, point] of crowded.entries()) {
    let dx = point.x - center.x
    let dy = point.y - center.y
    if (Math.hypot(dx, dy) < 1) {
      const angle = (index / crowded.length) * Math.PI * 2
      dx = Math.cos(angle)
      dy = Math.sin(angle)
    }
    const magnitude = Math.hypot(dx, dy)
    const distance = Math.min(40, 26 + crowded.length * 2)
    offsets.set(point.name, { x: dx / magnitude * distance, y: dy / magnitude * distance })
  }
  return offsets
}

export function leafletControlBottomOffset(timelineHeight = 56, gap = 8) {
  return timelineHeight + gap
}
