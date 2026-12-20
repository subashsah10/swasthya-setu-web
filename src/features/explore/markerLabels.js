const overlaps = (first, second) => first.left < second.right
  && first.right > second.left
  && first.top < second.bottom
  && first.bottom > second.top

function coversGaugeLabel(box, gauge) {
  return overlaps(box, { left: gauge.x - 34, right: gauge.x + 34, top: gauge.y - 34, bottom: gauge.y + 34 })
}

export function selectNonOverlappingLabels(points, zoom, selectedName = '', hoveredName = '', minimumZoom = 10) {
  const forced = [...new Set([selectedName, hoveredName].filter(Boolean))]
  const byName = new Map(points.map((point) => [point.name, point]))
  const ordered = [...forced.map((name) => byName.get(name)).filter(Boolean), ...points.filter((point) => !forced.includes(point.name))]
  const accepted = []
  const visible = new Set()
  for (const point of ordered) {
    if (!forced.includes(point.name) && zoom < minimumZoom) continue
    const width = Math.max(44, point.name.length * 6.2 + 14)
    const box = { left: point.x - width / 2, right: point.x + width / 2, top: point.y + 36, bottom: point.y + 58 }
    if (points.some((gauge) => gauge.name !== point.name && coversGaugeLabel(box, gauge))) continue
    if (accepted.some((item) => overlaps(item.box, box))) continue
    accepted.push({ name: point.name, box })
    visible.add(point.name)
  }
  return visible
}
