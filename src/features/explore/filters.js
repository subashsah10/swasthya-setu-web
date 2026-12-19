export function filterLocalities(localities, { search = '', bands = [], barrier = '' } = {}) {
  const term = search.trim().toLowerCase()
  return localities.filter((locality) => {
    const matchesSearch = !term || locality.name.toLowerCase().includes(term)
    const matchesBand = bands.length === 0 || bands.includes(locality.need?.band)
    const topBarriers = Object.entries(locality.need?.barrierShares || {})
      .sort((a, b) => b[1] - a[1]).slice(0, 3).map(([key]) => key)
    const matchesBarrier = !barrier || topBarriers.includes(barrier)
    return matchesSearch && matchesBand && matchesBarrier
  })
}
