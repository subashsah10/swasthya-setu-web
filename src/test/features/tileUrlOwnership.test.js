import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const sourceRoot = join(process.cwd(), 'src')
const tileUrl = /(?:basemaps\.cartocdn\.com|tile\.openstreetmap\.org)/

function sourceFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) return entry.name === 'test' ? [] : sourceFiles(path)
    return /\.(?:js|jsx)$/.test(entry.name) && !entry.name.includes('.test.') ? [path] : []
  })
}

describe('tile URL ownership', () => {
  it('keeps tile URLs centralized in explore/tiles.js', () => {
    const offenders = sourceFiles(sourceRoot)
      .filter((path) => !path.endsWith(join('features', 'explore', 'tiles.js')))
      .filter((path) => tileUrl.test(readFileSync(path, 'utf8')))
    expect(offenders).toEqual([])
  })
})
