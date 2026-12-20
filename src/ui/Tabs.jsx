import './ui.css'

/** Props: tabs [{id,label}], activeId, onChange. */
export function Tabs({ tabs, activeId, onChange }) {
  return (
    <div className="ui-tabs" role="tablist">
      {tabs.map((tab) => <button key={tab.id} type="button" role="tab" aria-selected={activeId === tab.id} onClick={() => onChange(tab.id)}>{tab.label}</button>)}
    </div>
  )
}
