import { strings } from '../strings.js'
import { useWakingUp } from '../hooks/useWakingUp.js'

/** Props: isPending indicates that the request is still waiting for its first result. */
export function WakingUpMessage({ isPending }) {
  const isWakingUp = useWakingUp(isPending)
  return isWakingUp
    ? <p className="muted-copy" role="status" aria-live="polite">{strings.wakingUp}</p>
    : null
}
