import { useEffect } from 'react'

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** Props: elementRef and enabled; keeps keyboard focus inside an open modal surface. */
export function useFocusTrap(elementRef, enabled) {
  useEffect(() => {
    const element = elementRef.current
    if (!enabled || !element) return undefined
    const previous = document.activeElement
    const focusables = () => [...element.querySelectorAll(FOCUSABLE)].filter((node) => node.getAttribute('aria-hidden') !== 'true')
    ;(focusables()[0] || element).focus()
    function keepFocus(event) {
      if (!element.contains(event.target)) (focusables()[0] || element).focus()
    }
    function wrapTab(event) {
      if (event.key !== 'Tab') return
      const items = focusables()
      if (!items.length) { event.preventDefault(); element.focus(); return }
      const first = items[0]
      const last = items[items.length - 1]
      if (event.shiftKey && (document.activeElement === first || !element.contains(document.activeElement))) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && (document.activeElement === last || !element.contains(document.activeElement))) { event.preventDefault(); first.focus() }
    }
    document.addEventListener('focusin', keepFocus)
    element.addEventListener('keydown', wrapTab)
    return () => {
      document.removeEventListener('focusin', keepFocus)
      element.removeEventListener('keydown', wrapTab)
      if (previous?.isConnected) previous.focus?.()
    }
  }, [elementRef, enabled])
}
