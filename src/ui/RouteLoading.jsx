import { strings } from '../strings.js'
import { Skeleton } from './Skeleton.jsx'

/** Props: none; stable loading fallback for lazily loaded routes. */
export default function RouteLoading() {
  return <main className="page-shell page-section route-loading" role="status" aria-label={strings.errors.loadingPage}>
    <Skeleton width="38%" height={18} />
    <Skeleton width="68%" height={42} />
    <Skeleton width="100%" height={180} />
  </main>
}
