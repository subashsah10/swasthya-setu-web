import { useCallback, useState } from 'react'
import { ToastContext } from './toastContext.js'
import './ui.css'

/** Provider for useToast. */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const showToast = useCallback((message) => {
    const id = `${Date.now()}-${Math.random()}`
    setToasts((items) => [...items, { id, message }])
    window.setTimeout(() => setToasts((items) => items.filter((item) => item.id !== id)), 4000)
  }, [])
  return <ToastContext.Provider value={showToast}>{children}<div className="toast-region" aria-live="polite">{toasts.map((toast) => <div className="ui-toast" key={toast.id}>{toast.message}</div>)}</div></ToastContext.Provider>
}

