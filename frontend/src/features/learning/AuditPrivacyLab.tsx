import { useState } from 'react'
import { Clock3, Database, FileCheck2, Fingerprint, ShieldCheck } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './browser-boundary-lab.css'
import './audit-privacy-lab.css'

type Activity = { report: ReportActivity }
const securityEvents = [
  { id:'success', label:'Credentials accepted', stage:'Authentication provider', event:'AUTHENTICATION_SUCCEEDED', context:'Identity was established for this operation. The resource policy is separate.' },
  { id:'failure', label:'Credentials rejected', stage:'Authentication provider', event:'AUTHENTICATION_FAILED', context:'No principal was established. The public response stays generic.' },
  { id:'denial', label:'Authenticated action denied', stage:'Authorization decision', event:'AUTHORIZATION_DENIED', context:'A principal existed, but the resource policy rejected the action.' },
] as const

export function AuditEventLedger({ report }: Activity) {
  const [scenario,setScenario]=useState<(typeof securityEvents)[number]['id']>('success')
  const [checked,setChecked]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const event=securityEvents.find(item=>item.id===scenario)!
  return <div className="mx-canvas browser-boundary-lab audit-privacy-lab" data-work="audit-ledger">
    <LabHeading label="Evidence ledger" title="Which decision produced this event?">
      Inspect success, authentication failure, and an authenticated denial. The ledger uses event codes from a fictional report application.
    </LabHeading>
    <Switcher label="Observed security outcome" value={scenario} options={securityEvents} onChange={next=>{
      setScenario(next);setChecked(false);report()
    }}/>
    <TechnicalPath label="Observed outcome to audit event" nodes={[
      {id:'decision',label:'Decision point',value:event.stage,icon:ShieldCheck,tone:'identity'},
      {id:'projection',label:'Audit adapter',value:checked?'Classified and minimized':'Awaiting inspection',icon:FileCheck2,tone:checked?'identity':'quiet',boundary:true},
      {id:'result',label:'Event family',value:checked?event.event:'Pending',icon:Database,tone:checked?'trusted':'quiet'},
    ]}/>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,scenario])]
      setSeen(next);setChecked(true);report(next.length===securityEvents.length)
    }}>Inspect security event</button>
    {checked&&<Feedback title="Event classified" tone="trusted">{event.context}</Feedback>}
  </div>
}

const mutations=[{id:'refresh',label:'Refresh rotation'},{id:'admin',label:'Administrator revocation'}] as const
export function AuditCommitTrace({ report }: Activity) {
  const [change,setChange]=useState<'refresh'|'admin'>('refresh')
  const [failed,setFailed]=useState(false)
  const [stage,setStage]=useState(0)
  const [seen,setSeen]=useState<string[]>([])
  const eventType=change==='refresh'?'REFRESH_ROTATED':'SESSION_REVOKED'
  function reset(){setStage(0);report()}
  return <div className="mx-canvas browser-boundary-lab audit-privacy-lab" data-work="audit-commit">
    <LabHeading label="Commit timeline" title="When does a security outcome become audit evidence?">
      Trace both mutations with successful commit and rollback. The audit intent is written in the same transaction as the state change.
    </LabHeading>
    <Switcher label="Security state change" value={change} options={mutations} onChange={next=>{setChange(next);reset()}}/>
    <div className="boundary-controls"><label><input type="checkbox" checked={failed} onChange={event=>{setFailed(event.target.checked);reset()}}/>Model a rollback before commit</label></div>
    <ol className="audit-commit-track" aria-label="Audit transaction stages">
      <li data-reached={stage>=1}><strong>Stage</strong><span>{stage>=1?'State update and outcome intent staged':'Awaiting update'}</span></li>
      <li data-reached={stage===2}><strong>Commit boundary</strong><span>{stage===2?failed?'Rolled back together':'Committed together':'Awaiting commit'}</span></li>
      <li data-reached={stage===2}><strong>Delivery</strong><span>{stage===2?failed?'No committed outcome to deliver':eventType:'Awaiting outcome'}</span></li>
    </ol>
    <button type="button" className="primary-button" disabled={stage===2} onClick={()=>{
      const nextStage=stage+1
      const next=nextStage===2?[...new Set([...seen,change+':'+failed])]:seen
      setStage(nextStage);setSeen(next);report(next.length===4)
    }}>Advance audit transaction</button>
    {stage===2&&<Feedback title={failed?'Committed success event withheld':'Committed event available to deliver'} tone={failed?'pending':'trusted'}>
      {failed?'A separate failure outcome can be recorded under policy. The rolled-back operation cannot generate a committed success.':'A durable outbox can retry delivery using the same event identifier. The receiver deduplicates retries.'}
    </Feedback>}
  </div>
}

const candidateFields=[
  {id:'eventType',label:'Stable event type',fixture:'AUTHORIZATION_DENIED',allowed:true},
  {id:'requestId',label:'Opaque request ID',fixture:'rq-24',allowed:true},
  {id:'resourceRef',label:'Scoped resource reference',fixture:'report-7',allowed:true},
  {id:'password',label:'Submitted password',fixture:'[excluded category]',allowed:false},
  {id:'token',label:'Complete token',fixture:'[excluded category]',allowed:false},
  {id:'profile',label:'Full account profile',fixture:'[excluded category]',allowed:false},
] as const
export function AuditSafeFields({ report }: Activity) {
  const [fields,setFields]=useState<string[]>([])
  const [checked,setChecked]=useState(false)
  const safe=candidateFields.every(item=>fields.includes(item.id)===item.allowed)
  const projection=Object.fromEntries(candidateFields.filter(item=>item.allowed&&fields.includes(item.id)).map(item=>[item.id,item.fixture]))
  return <div className="mx-canvas browser-boundary-lab audit-privacy-lab" data-work="audit-fields">
    <LabHeading label="Event schema" title="Build a minimal record for a report denial">
      Select the three fields needed by this diagnostic contract: event type, correlation handle and scoped target. Sensitive categories are represented by labels and are never projected.
    </LabHeading>
    <div className="audit-projection">
      <div className="boundary-controls">{candidateFields.map(item=><label key={item.id}><input type="checkbox" checked={fields.includes(item.id)} onChange={event=>{
        setFields(event.target.checked?[...fields,item.id]:fields.filter(id=>id!==item.id));setChecked(false);report()
      }}/>{item.label}</label>)}</div>
      <pre aria-label="Projected fixture fields">{JSON.stringify(projection,null,2)}</pre>
    </div>
    <button type="button" className="primary-button" onClick={()=>{setChecked(true);report(safe)}}>Verify event schema</button>
    {checked&&<Feedback title={safe?'Minimal schema verified':'Event schema needs revision'} tone={safe?'trusted':'pending'}>
      {safe?'The scoped event supports correlation without holding a credential or a full profile. Production also records a trusted timestamp.':'Use an approved allowlist. Remove credentials and unnecessary profile fields from the selection.'}
    </Feedback>}
  </div>
}

const ages=[{id:'29',label:'Day 29'},{id:'30',label:'Day 30'},{id:'31',label:'Day 31'}] as const
export function AuditRetentionBoard({ report }: Activity) {
  const [age,setAge]=useState<(typeof ages)[number]['id']>('29')
  const [hold,setHold]=useState(false)
  const [checked,setChecked]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const retained=hold||Number(age)<30
  function change(){setChecked(false);report()}
  return <div className="mx-canvas browser-boundary-lab audit-privacy-lab" data-work="audit-retention">
    <LabHeading label="Records lifecycle" title="Keep an integrity boundary while honoring retention">
      Evaluate the day before expiry, the exact cutoff, and a held record past that cutoff. This fictional policy keeps scoped evidence for 30 days unless an approved hold applies.
    </LabHeading>
    <Switcher label="Record age" value={age} options={ages} onChange={next=>{setAge(next);change()}}/>
    <div className="boundary-controls"><label><input type="checkbox" checked={hold} onChange={event=>{setHold(event.target.checked);change()}}/>Approved investigation hold</label></div>
    <TechnicalPath label="Evidence protection and retention disposition" nodes={[
      {id:'write',label:'Workload',value:'Append-only write permission',icon:Fingerprint,tone:'identity'},
      {id:'store',label:'Protected audit store',value:'Restricted readers · tamper monitoring',icon:ShieldCheck,tone:'identity',boundary:true},
      {id:'retention',label:'Retention worker',value:checked?retained?'Preserve record':'Eligible for policy expiry':'Awaiting policy review',icon:Clock3,tone:!checked?'quiet':retained?'trusted':'pending'},
    ]}/>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,age+':'+hold])]
      setSeen(next);setChecked(true);report(['29:false','30:false','31:true'].every(item=>next.includes(item)))
    }}>Evaluate retention policy</button>
    {checked&&<Feedback title={retained?'Retain protected evidence':'Retention window ended'} tone={retained?'trusted':'pending'}>
      {hold?'The hold is approved and takes priority. Restrict access and review when to release it.':retained?'Normal workloads cannot edit existing records. The separate retention process follows its reviewed policy.':'An authorized retention process may expire the record at the boundary. Check backups, exports and hold rules separately.'}
    </Feedback>}
  </div>
}

const tickets=[
  {id:'r1',label:'Suspicious session revocation',correlation:'rq-24',stream:'audit',fact:'SESSION_REVOKED · committed'},
  {id:'r2',label:'Slow report rendering',correlation:'rq-81',stream:'debug',fact:'RENDER_TIMEOUT · diagnostic'},
] as const
const streams=[{id:'audit',label:'Restricted audit ledger'},{id:'debug',label:'Restricted debug stream'}] as const
export function AuditIncidentReview({ report }: Activity) {
  const [ticket,setTicket]=useState<(typeof tickets)[number]['id']>('r1')
  const [stream,setStream]=useState<'audit'|'debug'>('debug')
  const [checked,setChecked]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const item=tickets.find(row=>row.id===ticket)!
  const matches=stream===item.stream
  function change(){setChecked(false);report()}
  return <div className="mx-canvas browser-boundary-lab audit-privacy-lab" data-work="audit-final">
    <LabHeading label="Incident handoff" title="Correlate the right evidence without expanding access">
      Use the opaque correlation ID to find the independently authorized stream for each ticket. The investigation needs one committed security outcome and one diagnostic observation.
    </LabHeading>
    <Switcher label="Incident ticket" value={ticket} options={tickets} onChange={next=>{setTicket(next);change()}}/>
    <p className="audit-ticket">Correlation reference <code>{item.correlation}</code></p>
    <Switcher label="Evidence destination" value={stream} options={streams} onChange={next=>{setStream(next);change()}}/>
    <button type="button" className="primary-button" onClick={()=>{
      const next=matches?[...new Set([...seen,ticket])]:seen
      setSeen(next);setChecked(true);report(matches&&next.length===tickets.length)
    }}>Correlate incident evidence</button>
    {checked&&<Feedback title={matches?'Evidence matched':'Review evidence source'} tone={matches?'trusted':'pending'}>
      {matches?item.fact:stream==='debug'?'Debug output does not establish a durable administrative outcome.':'Operational debug symptoms are not security outcomes in this event contract.'}
    </Feedback>}
  </div>
}
