import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Activity, ArrowRight, BarChart3, Check, Clipboard, Compass, HeartHandshake, HeartPulse, LayoutGrid, Moon, Sun, Users, X } from 'lucide-react'
import { useDemo } from '../context/DemoContext.js'
import { useLocalities } from '../hooks/useData.js'
import { barrierLabel } from '../lib/labels.js'
import { copyShareableView } from '../features/shareableState.js'
import { filterPaletteCommands } from '../features/paletteModel.js'
import { strings } from '../strings.js'
import './command-palette.css'

const routeCommands = [
  ['home', '/', HeartPulse], ['explore', '/map', Compass], ['survey', '/survey', Activity],
  ['plan', '/camps', LayoutGrid], ['impact', '/impact', HeartHandshake], ['compare', '/compare', BarChart3],
  ['resources', '/resources', HeartPulse], ['operations', '/dashboard', BarChart3, ['NGO', 'ADMIN']], ['admin', '/admin', Users, ['ADMIN']],
]
const EMPTY_LOCALITIES = []

function commandItems({ localities, user, layerLabels, includeDemo, theme, current, onClose, onToggleDemo, onToggleTheme, navigate, toast }) {
  const items = routeCommands.filter(([, , , roles]) => !roles || roles.includes(user?.role)).map(([labelKey, path, Icon]) => ({
    id: `route-${labelKey}`, label: strings.palette.routes[labelKey], keywords: 'page navigation', Icon,
    run: () => navigate(path),
  }))
  for (const locality of localities) items.push({
    id: `locality-${locality.name}`, label: `${strings.palette.locality}: ${locality.name}`, keywords: `${locality.name} map jump`, Icon: Compass,
    run: () => {
      const params = new URLSearchParams(current.search)
      params.set('locality', locality.name)
      params.set('demo', includeDemo ? '1' : '0')
      navigate(`/map?${params}`)
    },
  })
  for (const [value, label] of Object.entries(layerLabels)) items.push({
    id: `layer-${value}`, label: `${strings.palette.layer}: ${label}`, keywords: `${label} map metric`, Icon: Activity,
    run: () => {
      const params = new URLSearchParams(current.search)
      if (value === 'need') params.delete('layer')
      else params.set('layer', value)
      if (value !== 'barrier') params.delete('barrier')
      navigate(`/map${params.size ? `?${params}` : ''}`)
    },
  })
  const barriers = [...new Set(localities.flatMap((locality) => Object.keys(locality.need?.barrierShares || {})))].sort()
  for (const key of barriers) items.push({
    id: `barrier-${key}`, label: `${strings.palette.barrier}: ${barrierLabel(key)}`, keywords: `${barrierLabel(key)} barrier layer`, Icon: Activity,
    run: () => {
      const params = new URLSearchParams(current.search)
      params.set('layer', 'barrier')
      params.set('barrier', key)
      params.set('demo', includeDemo ? '1' : '0')
      navigate(`/map?${params}`)
    },
  })
  items.push({ id: 'toggle-demo', label: includeDemo ? strings.palette.demoOff : strings.palette.demoOn, keywords: 'demo data toggle', Icon: Check, run: () => onToggleDemo(!includeDemo) })
  items.push({ id: 'toggle-theme', label: theme === 'dark' ? strings.palette.lightTheme : strings.palette.darkTheme, keywords: 'theme appearance', Icon: theme === 'dark' ? Sun : Moon, run: onToggleTheme })
  items.push({ id: 'copy-link', label: strings.palette.copyLink, keywords: 'share current view url', Icon: Clipboard, run: async () => {
    try {
      await copyShareableView({ pathname: current.pathname, search: current.search, includeDemo, origin: window.location.origin })
      toast(strings.palette.copied)
    } catch { toast(strings.palette.copyFailed) }
  } })
  items.push({ id: 'present', label: strings.palette.present, keywords: 'guided tour demo', Icon: ArrowRight, run: () => {
    const params = new URLSearchParams(current.search)
    params.set('tour', '1')
    params.set('demo', includeDemo ? '1' : '0')
    navigate(`/map?${params}`)
  } })
  return items.map((item) => ({ ...item, run: () => { item.run(); onClose() } }))
}

export default function CommandPalette({ open, onClose, user, theme, onToggleTheme, onToast }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { includeDemo, setIncludeDemo } = useDemo()
  const localitiesQuery = useLocalities(includeDemo)
  const localities = localitiesQuery.data || EMPTY_LOCALITIES
  const inputRef = useRef(null)
  const previousFocus = useRef(null)
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(0)
  const layerLabels = strings.palette.layers
  const items = useMemo(() => commandItems({ localities, user, layerLabels, includeDemo, theme, current: location, onClose, onToggleDemo: setIncludeDemo, onToggleTheme, navigate, toast: onToast }), [includeDemo, layerLabels, localities, location, navigate, onClose, onToggleTheme, onToast, setIncludeDemo, theme, user])
  const filtered = useMemo(() => filterPaletteCommands(items, query), [items, query])

  useEffect(() => {
    if (!open) return undefined
    previousFocus.current = document.activeElement
    const timer = window.setTimeout(() => inputRef.current?.focus(), 0)
    return () => {
      window.clearTimeout(timer)
      previousFocus.current?.focus?.()
    }
  }, [open])

  if (!open) return null

  function onKeyDown(event) {
    if (event.key === 'Escape') { event.preventDefault(); onClose(); return }
    if (event.key === 'ArrowDown') { event.preventDefault(); setSelected((index) => filtered.length ? (index + 1) % filtered.length : 0) }
    if (event.key === 'ArrowUp') { event.preventDefault(); setSelected((index) => filtered.length ? (index - 1 + filtered.length) % filtered.length : 0) }
    if (event.key === 'Enter' && filtered[selected]) { event.preventDefault(); filtered[selected].run() }
    if (event.key === 'Tab') {
      const focusable = [...event.currentTarget.querySelectorAll('input,button:not([disabled])')]
      const first = focusable[0], last = focusable.at(-1)
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
    }
  }

  return <div className="command-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section className="command-dialog" role="dialog" aria-modal="true" aria-labelledby="command-title" onKeyDown={onKeyDown}>
      <h2 className="sr-only" id="command-title">{strings.palette.title}</h2>
      <div className="command-input-wrap"><Activity size={19}/><input ref={inputRef} role="combobox" aria-expanded="true" aria-controls="command-list" aria-activedescendant={filtered[selected] ? `command-${filtered[selected].id}` : undefined} aria-autocomplete="list" aria-label={strings.palette.searchLabel} placeholder={strings.palette.placeholder} value={query} onChange={(event) => { setQuery(event.target.value); setSelected(0) }}/><kbd>ESC</kbd><button type="button" className="command-close" onClick={onClose} aria-label={strings.palette.close}><X size={18}/></button></div>
      <div className="command-options" id="command-list" role="listbox" aria-label={strings.palette.results}>
        {filtered.length ? filtered.map((item, index) => <button id={`command-${item.id}`} className="command-option" type="button" role="option" aria-selected={index === selected} key={item.id} onMouseEnter={() => setSelected(index)} onClick={item.run}><item.Icon size={17}/><span>{item.label}</span><kbd>↵</kbd></button>) : <p className="command-no-results">{strings.palette.noResults}</p>}
      </div>
      {localitiesQuery.isPending && <p className="command-footnote" role="status">{strings.palette.loadingLocalities}</p>}
      {localitiesQuery.isError && <p className="command-footnote" role="status">{strings.palette.localitiesUnavailable} <button type="button" onClick={() => localitiesQuery.refetch()}>{strings.retry}</button></p>}
      <div className="command-footer"><span>{strings.palette.keyboardHint}</span><span>{strings.palette.navigationHint}</span></div>
    </section>
  </div>
}
