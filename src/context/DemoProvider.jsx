import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { DEFAULT_INCLUDE_DEMO } from '../config.js'
import { DemoContext } from './DemoContext.js'

export function DemoProvider({ children }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const param = searchParams.get('demo')
  const includeDemo = param === '1' ? true : param === '0' ? false : DEFAULT_INCLUDE_DEMO

  const setIncludeDemo = useCallback((nextValue) => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current)
      next.set('demo', nextValue ? '1' : '0')
      return next
    }, { replace: true })
  }, [setSearchParams])

  const value = useMemo(() => ({ includeDemo, setIncludeDemo }), [includeDemo, setIncludeDemo])
  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>
}
