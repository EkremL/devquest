import { useState } from 'react'
import { Database, GitBranch, KeyRound } from 'lucide-react'
import { CodeSample } from './CodeSample'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './authorization-lab.css'
import './architecture-lifecycle-lab.css'
import './refresh-issuer-lab.css'
import './session-revocation-lab.css'

type Activity = { report: ReportActivity }

export function RotationTransition({ report }: Activity) {
  const [staged, setStaged] = useState(false)
  const [state, setState] = useState<'initial' | 'rolledBack' | 'committed'>('initial')
  const [compared, setCompared] = useState(false)

  return <div className="mx-canvas auth-workbench rotation-lab" data-work="rotation-transition">
    <LabHeading label="State transition" title="When does the old refresh record lose eligibility?">
      Stage both changes, then inspect a rollback. Try again and commit successfully. Only the committed transition can make the successor active.
    </LabHeading>
    <TechnicalPath label="One-time transition" nodes={[
      { id: 'original', label: 'Predecessor A1', value: state === 'committed' ? 'Replaced · renewal denied' : 'Active · renewal eligible', icon: KeyRound, tone: state === 'committed' ? 'quiet' : 'trusted' },
      { id: 'write', label: 'Atomic replacement', value: staged ? 'Both changes staged' : state === 'initial' ? 'Awaiting staging' : state === 'committed' ? 'Committed' : 'Rolled back', icon: Database, boundary: true, tone: staged ? 'pending' : 'identity' },
      { id: 'successor', label: 'Successor A2', value: state === 'committed' ? 'Active · renewal eligible' : 'No durable successor', icon: GitBranch, tone: state === 'committed' ? 'trusted' : 'quiet' },
    ]}/>
    <div className="lifetime-actions">
      <button type="button" className="secondary-button" disabled={staged || state === 'committed'} onClick={() => { setStaged(true); setState('initial'); report() }}>Stage replacement</button>
      <button type="button" className="secondary-button" disabled={!staged} onClick={() => { setStaged(false); setState('rolledBack'); setCompared(true); report() }}>Roll back staged changes</button>
      <button type="button" className="primary-button" disabled={!staged} onClick={() => { setStaged(false); setState('committed'); report(compared) }}>Commit replacement</button>
      {state === 'committed' && !compared && <button type="button" className="secondary-button" onClick={() => { setState('initial'); report() }}>Restart the fixture</button>}
    </div>
    {state !== 'initial' && <Feedback title={state === 'committed' ? 'Exactly one successor is active' : 'Rollback kept the predecessor active'} tone={state === 'committed' ? 'trusted' : 'pending'}>
      {state === 'committed' ? 'The predecessor is historical, so a later renewal with it cannot succeed.' : 'The staged successor never appeared in durable state.'}
    </Feedback>}
  </div>
}

const rows = [
  { id: 'a1', label: 'A1 · replaced', evidence: 'Family A · historical predecessor of A2' },
  { id: 'a2', label: 'A2 · active', evidence: 'Family A · current successor to A1' },
  { id: 'b1', label: 'B1 · active', evidence: 'Family B · independent grant' },
] as const

export function RotationLineage({ report }: Activity) {
  const [record, setRecord] = useState<(typeof rows)[number]>(rows[0])
  const [seen, setSeen] = useState<string[]>([])
  function inspect(id: string) {
    const item = rows.find((entry) => entry.id === id)
    if (!item) return
    const next = [...new Set([...seen, id])]
    setRecord(item); setSeen(next)
    report(next.length === rows.length)
  }
  return <div className="mx-canvas auth-workbench rotation-lab" data-work="rotation-lineage">
    <LabHeading label="Lineage inspector" title="Which record belongs to the grant being investigated?">
      Inspect the predecessor, its successor, and the separately issued grant.
    </LabHeading>
    <TechnicalPath label="Family A replacement" nodes={[
      { id: 'a1', label: rows[0].label, value: 'Renewal denied', icon: KeyRound, tone: 'quiet' },
      { id: 'a2', label: rows[1].label, value: 'Renewal eligible', icon: KeyRound, tone: 'trusted' },
    ]} selected={record.id} onSelect={inspect}/>
    <button className="secondary-button" type="button" aria-pressed={record.id === 'b1'} onClick={() => inspect('b1')}>B1 · independent family</button>
    <div className="lab-inspect" aria-live="polite"><strong>{record.label}</strong><span>{record.evidence}</span></div>
  </div>
}

const signals = [{ id: 'failed', label: 'Known row · proof failed' }, { id: 'matched', label: 'Replaced row · proof verified' }] as const
export function RotationReuse({ report }: Activity) {
  const [signal, setSignal] = useState<'failed' | 'matched'>('failed')
  const [inspected, setInspected] = useState(false)
  const [failed, setFailed] = useState(false)
  const [contained, setContained] = useState(false)

  return <div className="mx-canvas auth-workbench rotation-lab" data-work="rotation-reuse">
    <LabHeading label="Containment console" title="Is there enough evidence to withdraw the active grant?">
      Compare an invalid grant attempt with verified reuse of a replaced row. Apply the strict policy only when proof establishes the affected family.
    </LabHeading>
    <Switcher label="Sanitized verification event" options={signals} value={signal} onChange={(next) => { setSignal(next); setInspected(false); setContained(false); report() }}/>
    <div className="lifetime-actions">
      <button className="secondary-button" type="button" onClick={() => {
        setInspected(true)
        if (signal === 'failed') setFailed(true)
        report()
      }}>Classify the evidence</button>
      <button className="primary-button" type="button" disabled={!inspected || signal !== 'matched' || contained} onClick={() => { setContained(true); report(failed) }}>Withdraw the affected family</button>
    </div>
    {inspected && <Feedback title={signal === 'failed' ? 'No verified family reuse' : contained ? 'Family A renewal withdrawn' : 'Verified reuse · actor unresolved'} tone={signal === 'failed' || contained ? 'trusted' : 'pending'}>
      {signal === 'failed' ? 'Failed proof cannot establish grant membership for containment.'
        : contained ? 'A2 is no longer eligible. The fixture keeps independent family B active.' : 'Classify the event without assigning a person. This strict policy can now contain the affected grant.'}
    </Feedback>}
  </div>
}

const orders = [{ id: 'a', label: 'Writer A first' }, { id: 'b', label: 'Writer B first' }] as const
export function RotationRace({ report }: Activity) {
  const [first, setFirst] = useState<'a' | 'b'>('a')
  const [step, setStep] = useState(0)
  const [observed, setObserved] = useState<string[]>([])
  const winner = first.toUpperCase()
  const other = first === 'a' ? 'B' : 'A'
  return <div className="mx-canvas auth-workbench rotation-lab" data-work="rotation-race">
    <LabHeading label="Write-boundary scheduler" title="Both operations observed version 1. Which can commit?">
      Run the protected write schedule in both orders. The earlier read supplies an expected version. Only the guarded write authorizes a successor.
    </LabHeading>
    <Switcher label="First write attempt" options={orders} value={first} onChange={(next) => { setFirst(next); setStep(0); report() }}/>
    <ol className="issuer-timeline" aria-label="Guarded write schedule">
      <li><strong>Observed</strong><span>A and B read version 1</span></li>
      <li><strong>First · writer {winner}</strong><span>{step > 0 ? 'One row changed · version 2' : 'Pending'}</span></li>
      <li data-event={step === 2}><strong>Second · writer {other}</strong><span>{step === 2 ? 'Zero rows · issuance stopped' : 'Pending'}</span></li>
    </ol>
    <CodeSample language="java" wrap text={'if (store.retireIfCurrent(expectedVersion) != 1) {\n    return RenewalResult.ineligible();\n}'}/>
    <button className="primary-button" type="button" disabled={step === 2} onClick={() => {
      const nextStep = step + 1
      const next = nextStep === 2 ? [...new Set([...observed, first])] : observed
      setStep(nextStep); setObserved(next)
      report(next.length === orders.length)
    }}>{step ? 'Evaluate the second writer' : 'Let the first writer commit'}</button>
    {step === 2 && <Feedback title={'Writer ' + winner + ' committed the only successor'} tone="trusted">
      The second writer’s expected version no longer matches. It issues nothing and must classify the result separately.
    </Feedback>}
  </div>
}

export function RotationResponse({ report }: Activity) {
  const [evidence, setEvidence] = useState(false)
  const [scope, setScope] = useState(false)
  const [recovery, setRecovery] = useState(false)
  const [checked, setChecked] = useState(false)
  const [sawGap, setSawGap] = useState(false)
  const ready = evidence && scope && recovery
  function changed() { setChecked(false); report() }
  return <div className="mx-canvas auth-workbench rotation-lab" data-work="rotation-response">
    <LabHeading label="Incident review" title="A committed renewal lost its response. What can the issuer prove?">
      Review the incomplete response plan. Add evidence handling, targeted containment and a legitimate recovery path without widening grant privileges.
    </LabHeading>
    <div className="lab-inspect"><strong>Sanitized timeline</strong><code>commit A2 → delivery unknown → verified A1 reuse</code></div>
    <div className="auth-controls">
      <label><input type="checkbox" checked={evidence} onChange={(event) => { setEvidence(event.target.checked); changed() }}/> Classify reuse without attributing the actor</label>
      <label><input type="checkbox" checked={scope} onChange={(event) => { setScope(event.target.checked); changed() }}/> Contain family A and preserve independent grants</label>
      <label><input type="checkbox" checked={recovery} onChange={(event) => { setRecovery(event.target.checked); changed() }}/> Require fresh authorization and coordinate future client renewals</label>
    </div>
    {checked && <ul className="auth-tests" aria-label="Incident plan evidence">
      <li><span>Verified event, uncertain cause</span><span>Evidence</span><strong>{evidence ? 'Attribution remains open' : 'Classification incomplete'}</strong></li>
      <li><span>Independent family B</span><span>Scope</span><strong>{scope ? 'B unchanged' : 'Containment scope missing'}</strong></li>
      <li><span>Lost-response retry</span><span>Recovery</span><strong>{recovery ? 'Fresh authorization required' : 'Recovery path missing'}</strong></li>
    </ul>}
    <button className="primary-button" type="button" onClick={() => {
      setChecked(true)
      if (!ready) setSawGap(true)
      report(ready && sawGap)
    }}>Review incident plan</button>
    {checked && <Feedback title={ready ? 'Rotation incident plan verified' : 'Rotation incident plan incomplete'} tone={ready ? 'trusted' : 'pending'}>
      {ready ? 'The plan contains reuse without assuming theft. Client coordination reduces accidental duplicates while the issuer keeps strict consistency.' : 'Check what the evidence establishes, which grant to withdraw and how legitimate access can resume.'}
    </Feedback>}
  </div>
}
