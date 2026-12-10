import { useState } from 'react'
import type { ReportActivity } from './missionIds'
import './security-operations.css'
import './audit-evidence-board.css'

type Props = { report: ReportActivity }
export function AuditCommitBoard({ report }: Props) {
  const [state,setState]=useState<'idle'|'staged'|'committed'|'rolled back'>('idle')
  const [published,setPublished]=useState(false)
  const [observed,setObserved]=useState<string[]>([])
  const [remark,setRemark]=useState<string>()
  function change(action:()=>void) { action();setRemark(undefined);report() }
  function inspect() {
    const key=published?'published':state==='committed'?'durable':state==='rolled back'?'abort':state==='staged'?'private':''
    const next=key?[...new Set([...observed,key])]:observed
    setObserved(next)
    setRemark(published?'One committed success is available to the scoped reader.':state==='committed'?
      'The audit intent is durable with the change. The reader waits for delivery.':state==='staged'?
      'Provisional evidence is visible only to its transaction.':state==='rolled back'?'No success audit record survived rollback.':'No administrative change was attempted.')
    report(['private','abort','durable','published'].every(value=>next.includes(value)))
  }
  return (
    <section className="so audit-commit" aria-label="Evidence ownership across committing and publishing">
      <h3>Follow when a successful change becomes an audit record.</h3>
      <p>Inspect the staged change, roll one attempt back, then commit another and deliver its evidence.</p>
      <div className="so-controls">
        <button type="button" disabled={state!=='idle'} onClick={()=>change(()=>setState('staged'))}>Stage membership change</button>
        <button type="button" disabled={state!=='staged'} onClick={()=>change(()=>setState('rolled back'))}>Roll back change</button>
        <button type="button" disabled={state!=='staged'} onClick={()=>change(()=>setState('committed'))}>Commit change and audit intent</button>
        <button type="button" disabled={state!=='committed'||published} onClick={()=>change(()=>setPublished(true))}>Deliver committed event</button>
      </div>
      <div className="audit-stations">
        <div><small>Private transaction</small><b>{state==='staged'?'Change + event staged':'No provisional change'}</b></div>
        <div data-held={state==='committed'}><small>Durable intent</small><b>{state==='committed'?'One event · commit confirmed':'None committed'}</b></div>
        <div data-held={published}><small>Scoped audit reader</small><b>{published?'One success · delivered':'No published success'}</b></div>
      </div>
      <div className="so-controls">
        <button type="button" onClick={inspect}>Inspect current evidence</button>
        <button type="button" onClick={()=>change(()=>{setState('idle');setPublished(false)})}>Start new attempt</button>
      </div>
      <p className="so-note" role="status">{remark??'Inspect what each observer can establish from the current state.'} {observed.length}/4 observations.</p>
    </section>
  )
}

const auditFields = [
  { name:'Decision', value:'Denied', approved:true },
  { name:'Policy revision', value:'Workspace policy v3', approved:true },
  { name:'Opaque correlation reference', value:'Report case 27', approved:true },
  { name:'Contact address', value:'Omitted in safe event', approved:false },
  { name:'Complete credential', value:'Omitted in safe event', approved:false },
  { name:'Raw request body', value:'Omitted in safe event', approved:false },
] as const
export function AuditProjectionBoard({ report }: Props) {
  const [included,setIncluded]=useState<string[]>([])
  const [result,setResult]=useState<string>()
  function verify() {
    const excess=auditFields.find(field=>!field.approved&&included.includes(field.name))
    const absent=auditFields.find(field=>field.approved&&!included.includes(field.name))
    setResult(excess?excess.name+' exceeds the purpose of the event. The record is held.':absent?
      absent.name+' is needed to interpret the decision.': 'Projection verified. A scoped reader can correlate the decision without receiving sensitive request data.')
    report(!excess&&!absent)
  }
  return (
    <section className="so audit-evidence-projection" aria-label="Minimal security audit projection">
      <h3>Build the event that an incident reviewer actually needs.</h3>
      <p>Keep the evidence needed to interpret one report denial. Exclude values unnecessary for that purpose.</p>
      <div className="audit-evidence-workbench">
        <div className="audit-fields" role="group" aria-label="Available event fields">{auditFields.map(field=><button key={field.name} type="button" aria-pressed={included.includes(field.name)}
          onClick={()=>{setIncluded(included.includes(field.name)?included.filter(name=>name!==field.name):[...included,field.name]);setResult(undefined);report()}}>{field.name}</button>)}</div>
        <div className="audit-projection-doc"><small>Candidate event · {included.length} fields</small>
          <dl>{auditFields.filter(field=>included.includes(field.name)).map(field=><div key={field.name}><dt>{field.name}</dt><dd>{field.value}</dd></div>)}</dl></div>
      </div>
      <button type="button" onClick={verify}>Review event against its purpose</button>
      <p className="so-note" role="status">{result??'Candidate records are local and synthetic.'}</p>
    </section>
  )
}
