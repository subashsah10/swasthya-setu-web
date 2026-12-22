const bands = {
  LOW: '#2a9d8f',
  MODERATE: '#e9c46a',
  HIGH: '#f4a261',
  CRITICAL: '#c1121f',
}

export function bandColor(band) {
  return bands[String(band ?? '').toUpperCase()] ?? '#87939e'
}

function hexToRgb(hex) {
  const value = hex.replace('#', '')
  return [0, 2, 4].map((offset) => Number.parseInt(value.slice(offset, offset + 2), 16))
}

export function needColor(rate) {
  if (typeof rate !== 'number' || !Number.isFinite(rate)) return '#87939e'
  if (rate < 0.4) return bands.LOW
  if (rate < 0.7) return bands.MODERATE
  return bands.CRITICAL
}

export function readableTextColor(hex) {
  const luminance = hexToRgb(hex).map((channel) => {
    const normalized = channel / 255
    return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4
  }).reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0)
  return luminance > 0.42 ? '#172b3b' : '#ffffff'
}

export function bandTextColor(band) {
  return readableTextColor(bandColor(band))
}
