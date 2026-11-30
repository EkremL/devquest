import { useState } from 'react'
import { Database, FileInput, GitCommitHorizontal, ShieldCheck } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './identity-storage-lab.css'
import './module-three-lab.css'

type Activity = { report: ReportActivity }
const requests = [{id:'valid',label:'Valid request'},{id:'blank',label:'Blank password'},{id:'extra',label:'Extra role field'}] as const
type RequestCase = typeof requests[number]['id']
const wire = {
  valid:'{"email":"iris@example.test","password":"[fixture]"}',
  blank:'{"email":"iris@example.test","password":""}',
  extra:'{"email":"iris@example.test","password":"[fixture]","role":"ADMIN"}',
}
export function RegistrationBinding({report}:Activity) {
  const [fixture,setFixture]=useState<RequestCase>('extra')
  const [seen,setSeen]=useState<RequestCase[]>([])
  const [sent,setSent]=useState(false)
  const result=fixture==='valid'?'202 · request-received':fixture==='blank'?'400 · validation rejected':'400 · unknown property'
  return <div className="mx-canvas m3-lab" data-work="registration-binding">
    <LabHeading label="HTTP intake" title="Which request reaches the enrollment queue?">
      Send all three fictional requests through strict DTO binding and Bean Validation. Compare the queue outcome with the public response.
    </LabHeading>
    <Switcher label="Request fixture" options={requests} value={fixture} onChange={value=>{setFixture(value);setSent(false);report()}}/>
    <div className="ir-split">
      <pre className="ir-code" aria-label="Request preview">{'POST /registrations\n'+wire[fixture]}</pre>
      <pre className="ir-code" aria-label="Response preview">{sent?result:'Awaiting dispatch'}</pre>
    </div>
    <button className="primary-button" type="button" onClick={()=>{
      const next=[...new Set([...seen,fixture])]
      setSent(true);setSeen(next);report(next.length===requests.length)
    }}>Dispatch fixture</button>
    {sent&&<Feedback title={result} tone={fixture==='valid'?'trusted':'rejected'}>
      {fixture==='valid'?'The validated command reached the queue. Account creation is deferred.':
        fixture==='blank'?'The command bound successfully, then validation blocked it before controller entry.':'The body could not bind under the strict property policy. Role assignment stays server-owned.'}
    </Feedback>}
  </div>
}

export function RegistrationRace({report}:Activity) {
  const [canonical,setCanonical]=useState(false)
  const [stage,setStage]=useState(0)
  const [saw,setSaw]=useState<boolean[]>([])
  const rows = [
    ['Request A',canonical?'iris@example.test':'Iris@example.test','Committed'],
    ['Request B','iris@example.test',canonical?'Duplicate rejected':'Committed as a distinct key'],
  ]
  return <div className="mx-canvas m3-lab" data-work="registration-race">
    <LabHeading label="Transaction lanes" title="Both pre-checks read an empty table">
      Advance both writers to commit. Compare a unique constraint on raw keys against the same constraint on canonical keys.
    </LabHeading>
    <label className="m3-toggle"><input type="checkbox" checked={canonical} onChange={event=>{setCanonical(event.target.checked);setStage(0);report()}}/> Normalize before lookup and insert</label>
    <div className="m3-lanes">{rows.map(([label,key,result])=><div key={label}>
      <strong>{label}</strong><code>{key}</code>
      <span>{stage===0?'Ready':stage===1?'Pre-check found no row':result}</span>
    </div>)}</div>
    <button className="primary-button" type="button" disabled={stage===2} onClick={()=>{
      const nextStage=stage+1, next=nextStage===2?[...new Set([...saw,canonical])]:saw
      setStage(nextStage);setSaw(next);report(next.length===2)
    }}>Advance both writers</button>
    {stage===2&&<Feedback title={canonical?'One account committed':'Two logical duplicates committed'} tone={canonical?'trusted':'rejected'}>
      {canonical?'Identical canonical keys collide at the unique constraint.':'Raw keys differ under this fixture’s case-sensitive database comparison.'}
    </Feedback>}
  </div>
}

export function RegistrationWrite({report}:Activity) {
  const [role,setRole]=useState(true)
  const [failure,setFailure]=useState(false)
  const [atomic,setAtomic]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const [result,setResult]=useState('')
  function clear(){setResult('');report()}
  const outcome=!role?'Role unavailable':failure?(atomic?'Rolled back':'Partial account committed'):'Account and membership committed'
  return <div className="mx-canvas m3-lab" data-work="registration-write">
    <LabHeading label="Account write" title="Keep the account and its membership together">
      Inspect a happy path, then simulate a membership write failure with and without a shared transaction.
    </LabHeading>
    <div className="ir-split"><div className="ir-controls">
      <label><input type="checkbox" checked={role} onChange={e=>{setRole(e.target.checked);clear()}}/> Server MEMBER role exists</label>
      <label><input type="checkbox" checked={failure} onChange={e=>{setFailure(e.target.checked);clear()}}/> Membership write fails</label>
      <label><input type="checkbox" checked={atomic} onChange={e=>{setAtomic(e.target.checked);clear()}}/> Shared service transaction</label>
    </div><dl className="ir-display">
      <div><dt>Stored password field</dt><dd>Encoded verifier only</dd></div>
      <div><dt>Membership source</dt><dd>Server policy · MEMBER</dd></div>
      <div><dt>Commit boundary</dt><dd>{atomic?'Account and membership':'Independent writes'}</dd></div>
    </dl></div>
    <button className="primary-button" type="button" onClick={()=>{
      const next=[...new Set([...seen,outcome])]
      setResult(outcome);setSeen(next)
      report(['Account and membership committed','Partial account committed','Rolled back'].every(item=>next.includes(item)))
    }}>Run account write</button>
    {result&&<Feedback title={result} tone={result==='Partial account committed'||!role?'rejected':'trusted'}>
      {!role?'The worker resolves the required role first. No account is written.':
        failure?(atomic?'The membership failure invalidated both writes.':'The independent account commit survives the association failure.'):
          'The repository stored a verifier and a server-owned membership.'}
    </Feedback>}
  </div>
}

const layers = [
  {id:'bind',label:'MVC adapter',value:'Validated Request → command',icon:FileInput,tone:'identity'},
  {id:'service',label:'Registration service',value:'Canonical key · encode · choose MEMBER',icon:ShieldCheck,tone:'identity'},
  {id:'repository',label:'Repository',value:'Write account and association',icon:Database,tone:'pending'},
  {id:'commit',label:'Database',value:'Enforce keys and commit',icon:GitCommitHorizontal,tone:'trusted'},
] as const
export function RegistrationLayers({report}:Activity) {
  const [step,setStep]=useState(-1)
  const [inspected,setInspected]=useState<string[]>([])
  const [selected,setSelected]=useState('')
  return <div className="mx-canvas m3-lab" data-work="registration-layers">
    <LabHeading label="Execution trace" title="Follow a queued registration end to end">
      Advance the successful fixture and inspect the handoff at each reached layer. The controller returns acceptance before the worker commits.
    </LabHeading>
    <TechnicalPath label="MVC → worker service → repository → database" nodes={layers.map((layer,i)=>i<=step?layer:{...layer,value:'Waiting',tone:'quiet'})}
      selected={selected} onSelect={id=>{
        const index=layers.findIndex(layer=>layer.id===id)
        if(index>step){setSelected('');return}
        const next=[...new Set([...inspected,id])]
        setSelected(id);setInspected(next);report(next.length===layers.length)
      }}/>
    <button className="primary-button" type="button" disabled={step===3} onClick={()=>{setStep(step+1);report()}}>Advance registration</button>
    <Feedback title={inspected.length+' of 4 handoffs inspected'} tone={inspected.length===4?'trusted':'identity'}>
      {layers.find(layer=>layer.id===selected)?.value??'Select a reached layer to inspect its responsibility.'}
    </Feedback>
  </div>
}

export function RegistrationReceipt({report}:Activity) {
  const [neutral,setNeutral]=useState(false)
  const [project,setProject]=useState(false)
  const [diagnostics,setDiagnostics]=useState(false)
  const [checked,setChecked]=useState(false)
  function clear(){setChecked(false);report()}
  const ready=neutral&&project&&diagnostics
  return <div className="mx-canvas m3-lab" data-work="registration-receipt">
    <LabHeading label="Release check" title="Keep enrollment observable without exposing account state">
      Repair duplicate handling, the response projection and the failure diagnostic. Compare the old and new intake outcomes.
    </LabHeading>
    <div className="ir-split"><div className="ir-controls">
      <label><input type="checkbox" checked={neutral} onChange={e=>{setNeutral(e.target.checked);clear()}}/> Unify eligible intake receipts</label>
      <label><input type="checkbox" checked={project} onChange={e=>{setProject(e.target.checked);clear()}}/> Use the public receipt DTO</label>
      <label><input type="checkbox" checked={diagnostics} onChange={e=>{setDiagnostics(e.target.checked);clear()}}/> Keep storage details internal</label>
    </div><dl className="ir-display">
      <div><dt>Eligible new / existing</dt><dd>{neutral?'202 / 202':'202 / 409'}</dd></div>
      <div><dt>Accepted payload</dt><dd>{project?'status':'account fields'}</dd></div>
      <div><dt>Queue unavailable</dt><dd>{diagnostics?'503 · retry later':'503 · storage diagnostic'}</dd></div>
    </dl></div>
    <button className="primary-button" type="button" onClick={()=>{setChecked(true);report(ready)}}>Run receipt contract checks</button>
    {checked&&<Feedback title={ready?'Receipt contract verified':'Receipt contract needs repair'} tone={ready?'trusted':'rejected'}>
      {ready?'Status, body and failure projection pass these fixtures. Timing and side effects still need separate review.':
        [neutral?'':'Status differs by account state.',project?'':'Account fields cross the public boundary.',diagnostics?'':'Storage details reach the response.'].filter(Boolean).join(' ')}
    </Feedback>}
  </div>
}
