import { Link } from 'react-router-dom'
import { strings } from '../strings.js'

export default function NotFoundPage() {
  return <section className="page-shell page-section not-found-page"><span className="eyebrow">404</span><h1>{strings.errors.notFoundTitle}</h1><p>{strings.errors.notFoundDescription}</p><div className="not-found-actions"><Link className="button button-primary" to="/">{strings.errors.home}</Link><Link className="button button-outline" to="/map">{strings.errors.explore}</Link><Link className="button button-outline" to="/impact">{strings.errors.impact}</Link></div></section>
}
