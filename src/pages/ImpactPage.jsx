import { HeartPulse } from 'lucide-react'
import { EmptyState } from '../ui/EmptyState.jsx'
import { strings } from '../strings.js'

export default function ImpactPage() {
  return (
    <section className="workspace-page">
      <div className="workspace-panel">
        <EmptyState
          icon={<HeartPulse size={24} />}
          title={strings.impact.emptyTitle}
          description={strings.impact.emptyDescription}
        />
      </div>
    </section>
  )
}
