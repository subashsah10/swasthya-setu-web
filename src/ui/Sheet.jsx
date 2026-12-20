import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { useFocusTrap } from '../hooks/useFocusTrap.js'
import './ui.css'

/** Props: open, onClose, title, children. Closes on Escape and traps focus. */
export function Sheet({ open, onClose, title, children }) {
  const panelRef = useRef(null)
  const onCloseRef = useRef(onClose)
  useEffect(() => { onCloseRef.current = onClose }, [onClose])
  useFocusTrap(panelRef, open)
  useEffect(() => {
    if (!open) return undefined
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onCloseRef.current()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open])
  if (!open) return null
  return <div className="sheet-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><aside className="ui-sheet" role="dialog" aria-modal="true" aria-label={title} ref={panelRef} tabIndex={-1}><div className="ui-sheet-header"><h2>{title}</h2><button type="button" className="icon-button" onClick={onClose} aria-label={`Close ${title}`}><X size={20} /></button></div><div className="ui-sheet-body">{children}</div></aside></div>
}
