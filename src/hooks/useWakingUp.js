import { useEffect, useState, useSyncExternalStore } from 'react'

function createPendingTimer() {
  const listeners = new Set()
  let isPending = false
  let isWakingUp = false
  let timer = null
  const notify = () => listeners.forEach((listener) => listener())

  return {
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    getSnapshot() {
      return isWakingUp
    },
    setPending(nextPending) {
      if (nextPending === isPending) return
      isPending = nextPending
      if (timer !== null) window.clearTimeout(timer)
      timer = null
      isWakingUp = false
      notify()
      if (isPending) {
        timer = window.setTimeout(() => {
          timer = null
          isWakingUp = true
          notify()
        }, 5_000)
      }
    },
    dispose() {
      if (timer !== null) window.clearTimeout(timer)
      timer = null
      isPending = false
      isWakingUp = false
      listeners.clear()
    },
  }
}

export function useWakingUp(isPending) {
  const [timer] = useState(createPendingTimer)
  const isWakingUp = useSyncExternalStore(timer.subscribe, timer.getSnapshot, timer.getSnapshot)

  useEffect(() => {
    timer.setPending(isPending)
  }, [isPending, timer])

  useEffect(() => () => timer.dispose(), [timer])

  return isPending && isWakingUp
}
