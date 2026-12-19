import './ui.css'
import { Button } from './Button.jsx'

/** Props: title='Unable to load', message, onRetry. */
export function ErrorState({ title = 'Unable to load', message = 'Please try again.', onRetry }) {
  return <div className="ui-error" role="alert"><h2>{title}</h2><p>{message}</p>{onRetry && <Button variant="outline" type="button" onClick={onRetry}>Retry</Button>}</div>
}
