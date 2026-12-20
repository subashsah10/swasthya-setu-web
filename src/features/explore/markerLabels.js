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
    .sort((first, second) => Number(forced.includes(second.name)) - Number(forced.includes(first.name))
      || (first.rank ?? Number.MAX_SAFE_INTEGER) - (second.rank ?? Number.MAX_SAFE_INTEGER))
  const accepted = []
  const visible = new Set()
  for (const point of ordered) {
    const priorityLabel = Number.isFinite(point.rank) && point.rank <= 3
    if (!forced.includes(point.name) && !priorityLabel && zoom < minimumZoom) continue
    const width = Math.max(44, point.name.length * 6.2 + 14)
    const box = { left: point.x - width / 2, right: point.x + width / 2, top: point.y + 36, bottom: point.y + 58 }
    if (!forced.includes(point.name) && points.some((gauge) => gauge.name !== point.name && coversGaugeLabel(box, gauge))) continue
    if (!forced.includes(point.name) && accepted.some((item) => overlaps(item.box, box))) continue
    accepted.push({ name: point.name, box })
    visible.add(point.name)
  }
  return visible
}
