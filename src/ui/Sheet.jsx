import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import './ui.css'

/** Props: open, onClose, title, children. Closes on Escape and traps focus. */
export function Sheet({ open, onClose, title, children }) {
  const panelRef = useRef(null)
  useEffect(() => {
    if (!open) return undefined
    const previous = document.activeElement
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
      if (event.key !== 'Tab') return
      const elements = panelRef.current?.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
      if (!elements?.length) return
      const first = elements[0]
      const last = elements[elements.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', handleKeyDown)
    panelRef.current?.querySelector('button')?.focus()
    return () => { document.removeEventListener('keydown', handleKeyDown); previous?.focus?.() }
  }, [open, onClose])
  if (!open) return null
  return <div className="sheet-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><aside className="ui-sheet" role="dialog" aria-modal="true" aria-label={title} ref={panelRef}><div className="ui-sheet-header"><h2>{title}</h2><button type="button" className="icon-button" onClick={onClose} aria-label={`Close ${title}`}><X size={20} /></button></div><div className="ui-sheet-body">{children}</div></aside></div>
}
