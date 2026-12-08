import { useState } from 'react'
import { ArrowRight, Blocks } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './account-recovery.css'
import './user-details-composer.css'

type Props = { report: ReportActivity }
const sourceFields = ['Canonical key','Mapped grant set','Stored locked flag','Inverse lock predicate'] as const
const destinations = ['getUsername()','getAuthorities()','isAccountNonLocked()'] as const
const correct = [0,1,3]

export function SnapshotAssembly({ report }: Props) {
  const [selection,setSelection] = useState<number>()
  const [wires,setWires] = useState<Array<number | null>>([null,null,null])
  const [locked,setLocked] = useState(true)
  const [verdict,setVerdict] = useState<string>()
  const [observations,setObservations] = useState<boolean[]>([])
  const values = ['ren@example.test','ROLE_SUPPORT · ticket:read',String(locked),String(!locked)]
  const good = wires.every((source,index) => source === correct[index])
  function attach(destination:number) {
    if(selection === undefined) return
    setWires(wires.map((source,index) => index === destination ? selection : source))
    setVerdict(undefined)
    report()
  }
  function inspect() {
    if(!good) {
      setVerdict(wires[2] === 2 ? 'The raw locked flag reverses the provider’s interpretation.' :
        'A destination is blank or reads from the wrong source.')
      report(false)
      return
    }
    setVerdict(locked ? 'Provider eligibility check: locked.' : 'Provider eligibility check: eligible. Password proof remains separate.')
    const next = [...new Set([...observations,locked])]
    setObservations(next)
    report(next.length === 2)
  }
  return <section className="als ud-assembly" aria-label="UserDetails object assembly">
    <h3><Blocks className="als-workbench-icon" aria-hidden="true"/> Build the snapshot the provider receives.</h3>
    <p>Pick a source field, then attach it to a destination. Probe a locked and an unlocked record.</p>
    <div className="ud-object">
      <div className="ud-source"><h4>Trusted repository row</h4>{sourceFields.map((field,index) =>
        <button key={field} type="button" aria-pressed={selection === index} onClick={() => setSelection(index)}>
          <span>{field}</span><code>{values[index]}</code></button>)}</div>
      <svg viewBox="0 0 80 230" preserveAspectRatio="none" aria-hidden="true">
        {wires.map((source,index) => source === null ? null :
          <path key={index} d={`M0 ${38+source*50} C40 ${38+source*50} 40 ${54+index*67} 80 ${54+index*67}`}
            data-focus={source === selection}/>)}
      </svg>
      <div className="ud-target"><h4>Detached UserDetails</h4>{destinations.map((destination,index) => {
        const source=wires[index]
        return <button type="button" key={destination} onClick={() => attach(index)} disabled={selection === undefined}
          data-wire={source !== null} data-focus={source !== null && source === selection}>
          <code>{destination}</code>{source == null ? <span>Empty</span> : <code className="ud-mapped">{values[source]}</code>}</button>
      })}</div>
    </div>
    <div className="als-controls">
      <button type="button" aria-pressed={locked} onClick={() => {setLocked(!locked);setVerdict(undefined);report()}}>
        {locked ? 'Use unlocked row' : 'Use locked row'}</button>
      <button type="button" onClick={inspect}>Probe mapped account</button>
    </div>
    <p role="status">{verdict ?? 'A lookup can succeed while the returned account remains ineligible.'}</p>
  </section>
}

const boundaries = ['Fetch before close','Retain lazy association'] as const
const lookupCases = ['Active','Locked','Missing'] as const

export function PersistenceMembrane({ report }: Props) {
  const [before,setBefore] = useState(false)
  const [sample,setSample] = useState<typeof lookupCases[number]>('Active')
  const [seen,setSeen] = useState<string[]>([])
  const [probe,setProbe] = useState('')
  function cross() {
    const result = sample === 'Missing' ? 'No row. UsernameNotFoundException.' :
      before ? sample === 'Locked' ? 'Snapshot readable. Provider would reject the locked account.' :
        'Snapshot readable. Authority strings are already materialized.' : 'Provider touched a deferred association after the context closed.'
    const next = [...new Set([...seen,!before && sample === 'Active' ? 'deferred' :
      before ? sample.toLowerCase() : ''])].filter(Boolean)
    setProbe(result)
    setSeen(next)
    report(next.length === 4)
  }
  return <section className="als ud-membrane" aria-label="Persistence boundary experiment">
    <h3>Move the fetch across the transaction boundary.</h3>
    <div className="als-controls" role="group" aria-label="Lookup fixture">
      {lookupCases.map(kind => <button key={kind} type="button" aria-pressed={sample === kind}
        onClick={() => {setSample(kind);setProbe('');report()}}>{kind}</button>)}
    </div>
    <div className="ud-crossing" data-probe={Boolean(probe)}>
      <div><h4>Context open</h4><code>{sample === 'Missing' ? 'findByKey → empty' : 'findByKey → row'}</code>
        <button type="button" aria-pressed={before} onClick={() => {setBefore(true);setProbe('');report()}}>{boundaries[0]}</button>
        {before && sample !== 'Missing' && <strong>Copied authority strings</strong>}</div>
      <span className="ud-boundary"><ArrowRight aria-hidden="true"/> close()</span>
      <div><h4>Context closed</h4><code>getAuthorities()</code>
        <button type="button" aria-pressed={!before} onClick={() => {setBefore(false);setProbe('');report()}}>{boundaries[1]}</button>
        {!before && sample !== 'Missing' && <strong>Deferred collection reference</strong>}</div>
    </div>
    <div className="als-controls"><button type="button" onClick={cross}>Follow the lookup</button></div>
    <p role="status">{probe || 'Compare a detached snapshot with a deferred collection, then check the locked and missing records.'}</p>
  </section>
}
