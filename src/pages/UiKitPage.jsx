import { useState } from 'react'
import { BandBadge } from '../ui/BandBadge.jsx'
import { Button } from '../ui/Button.jsx'
import { Card } from '../ui/Card.jsx'
import { Chip } from '../ui/Chip.jsx'
import { EmptyState } from '../ui/EmptyState.jsx'
import { ErrorState } from '../ui/ErrorState.jsx'
import { ProgressBar } from '../ui/ProgressBar.jsx'
import { SegmentedControl } from '../ui/SegmentedControl.jsx'
import { Skeleton } from '../ui/Skeleton.jsx'
import { Stat } from '../ui/Stat.jsx'
import { Tabs } from '../ui/Tabs.jsx'
import { Tooltip } from '../ui/Tooltip.jsx'

export default function UiKitPage() {
  const [active, setActive] = useState('one')
  return (
    <div className="ui-kit workspace-panel">
      <h1>UI kit</h1>
      <Card><h2>Buttons</h2><div className="ui-kit-row"><Button>Primary</Button><Button variant="secondary">Secondary</Button><Button variant="outline">Outline</Button><Button variant="text">Text</Button></div></Card>
      <Card><h2>Badges and chips</h2><div className="ui-kit-row">{['LOW', 'MODERATE', 'HIGH', 'CRITICAL'].map((band) => <BandBadge key={band} band={band} />)}<Chip selected>Selected</Chip><Chip>Default</Chip></div></Card>
      <Card><h2>Stats and progress</h2><Stat label="Responses" value="37" hint="Recent reports" /><ProgressBar value={62} label="Example progress" /></Card>
      <Card><h2>Controls</h2><SegmentedControl label="Example" options={[{ value: 'one', label: 'One' }, { value: 'two', label: 'Two' }]} value={active} onChange={setActive} /><Tabs tabs={[{ id: 'one', label: 'One' }, { id: 'two', label: 'Two' }]} activeId={active} onChange={setActive} /></Card>
      <Card><h2>Feedback</h2><Skeleton width="100%" height={32} /><EmptyState title="Empty state" description="Nothing to show." /><ErrorState onRetry={() => undefined} /></Card>
      <Card><h2>Tooltip</h2><Tooltip label="Accessible tooltip content"><button type="button" className="ui-button ui-button-outline">Hover or focus</button></Tooltip></Card>
    </div>
  )
}
