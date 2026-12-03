import { useState } from 'react'
import { BookOpen, Database, KeyRound, Network, ShieldCheck } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './browser-boundary-lab.css'
import './routing-trust-lab.css'
import './architecture-synthesis-lab.css'
import './finale-workshops.css'

type Activity={report:ReportActivity}
const records=[
  {id:'contract',label:'API test report',fact:'The owner read passed. An authenticated non-owner was denied before storage access.',type:'Verified behavior'},
  {id:'cache',label:'Provider outage note',fact:'The team expects warm cached keys to work in a provider outage. No outage test ran.',type:'Unperformed check'},
  {id:'plan',label:'Backlog entry',fact:'A multi-node key rotation exercise has an owner and awaits an isolated environment.',type:'Future improvement'},
] as const
export function DocumentationEvidence({report}:Activity) {
  const [active,setActive]=useState<(typeof records)[number]['id']>('contract')
  const [selection,setSelection]=useState('')
  const [ran,setRan]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const item=records.find(row=>row.id===active)!
  return <div className="mx-canvas browser-boundary-lab routing-lab synthesis-lab finale-lab" data-work="docs-evidence">
    <LabHeading label="README evidence desk" title="Decide what the README can claim">
      Classify each fictional source. Keep tested behavior, unperformed checks and planned work separate in the public handoff.
    </LabHeading>
    <Switcher label="Source record" options={records} value={active} onChange={v=>{setActive(v);setSelection('');setRan(false);report()}}/>
    <p className="routing-note">{item.fact}</p>
    <label>Evidence category<select value={selection} onChange={e=>{setSelection(e.currentTarget.value);setRan(false);report()}}>
      <option value="">Choose a category</option>{records.map(row=><option key={row.id}>{row.type}</option>)}
    </select></label>
    <button type="button" className="primary-button" disabled={!selection} onClick={()=>{
      const next=selection===item.type?[...new Set([...seen,active])]:seen
      setSeen(next);setRan(true);report(next.length===records.length)
    }}>Classify source record</button>
    {ran&&<Feedback title={selection===item.type?'README evidence classified':'Claim exceeds the evidence'} tone={selection===item.type?'trusted':'pending'}>
      This record belongs under {item.type.toLowerCase()}. Preserve the scope and result of any actual test.
    </Feedback>}
  </div>
}

const views=[{id:'topology',label:'Architecture topology'},{id:'owner',label:'Owner request'},{id:'denied',label:'Non-owner request'}] as const
export function DocumentationFlow({report}:Activity) {
  const [view,setView]=useState<(typeof views)[number]['id']>('topology')
  const [seen,setSeen]=useState<string[]>([])
  const [position,setPosition]=useState(0)
  const sequence=view==='topology'?
    [{label:'Web client',value:'Browser entry',icon:Network},{label:'Reports API',value:'Validates access evidence and enforces ownership',icon:ShieldCheck},{label:'PostgreSQL',value:'Authoritative report records',icon:Database}]:
    [{label:'Credential verifier',value:'Validated bearer evidence mapped to a subject',icon:KeyRound},{label:'Resource policy',value:view==='owner'?'Current owner matched':'Ownership denied',icon:ShieldCheck},{label:'PostgreSQL',value:'Authorized record read',icon:Database}]
  const end=view==='denied'?2:sequence.length
  const result=view==='topology'?'Topology connections reviewed':view==='owner'?'Authorized flow reaches storage':'Denied flow stops before storage'
  return <div className="mx-canvas browser-boundary-lab routing-lab finale-lab" data-work="docs-flow">
    <LabHeading label="Diagram workshop" title="Show both topology and execution">
      The configured identity provider issues access evidence outside the protected request. Inspect static links, then step through both request paths.
    </LabHeading>
    <Switcher label="Diagram view" options={views} value={view} onChange={v=>{setView(v);setPosition(0);report()}}/>
    <TechnicalPath label="Documentation diagram" nodes={sequence.map((node,i)=>({...node,id:node.label,boundary:i===1,
      value:i<position?node.value:position===end?'Skipped':'Not inspected',tone:i>=position?'quiet':view==='denied'&&i===1?'rejected':'trusted'}))}/>
    <button type="button" className="primary-button" disabled={position===end} onClick={()=>{
      const nextStep=position+1, next=nextStep===end?[...new Set([...seen,view])]:seen
      setPosition(nextStep);setSeen(next);report(next.length===views.length)
    }}>Advance diagram evidence</button>
    {position===end&&<Feedback title={result} tone={view==='denied'?'pending':'trusted'}>Draw independent issuance and make the denied path’s missing data-store effect visible.</Feedback>}
  </div>
}

const exchanges=[
  {id:'owner',label:'Authenticated owner',status:'200',request:'Authorization: Bearer <access-token>',response:'200 OK · sanitized report body'},
  {id:'missing',label:'Missing credential',status:'401',request:'Authorization header absent',response:'401 Unauthorized · Bearer challenge'},
  {id:'denied',label:'Authenticated non-owner',status:'403',request:'Authorization: Bearer <access-token>',response:'403 Forbidden · no report body'},
] as const
export function ApiContractWorkshop({report}:Activity) {
  const [fixture,setFixture]=useState<(typeof exchanges)[number]['id']>('owner')
  const [status,setStatus]=useState('')
  const [shown,setShown]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const row=exchanges.find(item=>item.id===fixture)!
  return <div className="mx-canvas browser-boundary-lab routing-lab synthesis-lab finale-lab" data-work="docs-api">
    <LabHeading label="HTTP contract inspector" title="Document how each request actually ends">
      Review the fictional contract for GET /reports/17. Choose the response for each fixture before revealing its approved example.
    </LabHeading>
    <Switcher label="HTTP fixture" options={exchanges} value={fixture} onChange={v=>{setFixture(v);setStatus('');setShown(false);report()}}/>
    <pre className="finale-code">{'GET /reports/17\n'+row.request}</pre>
    <label>Documented status<select value={status} onChange={e=>{setStatus(e.currentTarget.value);setShown(false);report()}}>
      <option value="">Select status</option><option>200</option><option>401</option><option>403</option>
    </select></label>
    <button type="button" className="primary-button" disabled={!status} onClick={()=>{
      const next=status===row.status?[...new Set([...seen,fixture])]:seen
      setSeen(next);setShown(true);report(next.length===exchanges.length)
    }}>Review HTTP example</button>
    {shown&&<Feedback title={status===row.status?'Contract example verified':'Example contradicts the API contract'} tone={status===row.status?'trusted':'pending'}>{row.response}</Feedback>}
  </div>
}

const decisions=[
  {id:'scope',label:'Current ownership policy',risk:'Unintended report disclosure',proof:'Verified owner and non-owner regression; denial has no record effect.'},
  {id:'refresh',label:'Transactional refresh rotation',risk:'Concurrent reuse after renewal',proof:'Concurrent integration evidence checks one committed successor. Existing offline access has a separate lifetime.'},
  {id:'secret',label:'External signing-key custody',risk:'Signing key exposure',proof:'Review of restricted custody and renewal ownership. Recovery rehearsal remains outstanding.'},
] as const
export function DecisionEvidenceWorkshop({report}:Activity) {
  const [active,setActive]=useState<(typeof decisions)[number]['id']>('scope')
  const [risk,setRisk]=useState('')
  const [shown,setShown]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const item=decisions.find(row=>row.id===active)!
  return <div className="mx-canvas browser-boundary-lab routing-lab synthesis-lab finale-lab" data-work="docs-decisions">
    <LabHeading label="Decision and threat workspace" title="Connect a control to its risk and evidence">
      Attach the primary risk for each documented control. A decision record describes intent and trade-offs. The cited verification establishes what ran.
    </LabHeading>
    <Switcher label="Security decision" options={decisions} value={active} onChange={v=>{setActive(v);setRisk('');setShown(false);report()}}/>
    <label>Primary risk<select value={risk} onChange={e=>{setRisk(e.currentTarget.value);setShown(false);report()}}>
      <option value="">Choose the primary risk</option>{decisions.map(row=><option key={row.id}>{row.risk}</option>)}
    </select></label>
    <button type="button" className="primary-button" disabled={!risk} onClick={()=>{
      const next=risk===item.risk?[...new Set([...seen,active])]:seen
      setSeen(next);setShown(true);report(next.length===decisions.length)
    }}>Evaluate decision evidence</button>
    {shown&&<Feedback title={risk===item.risk?'Risk and evidence linked':'Risk mapping needs review'} tone={risk===item.risk?'trusted':'pending'}>{item.proof}</Feedback>}
  </div>
}

const parts=[
  {title:'Setup order',choices:['Start the API before PostgreSQL','Provision ignored local variables, verify PostgreSQL, migrate, then start the API'],chosen:1},
  {title:'Regression evidence',choices:['Record unit and PostgreSQL integration results separately','Describe any passing build as complete verification'],chosen:0},
  {title:'Known limitation',choices:['State that provider-outage recovery passed','Provider outage and cache expiry have not been exercised'],chosen:1},
  {title:'Future improvement',choices:['Schedule an isolated warm and cold cache exercise','Treat the provider outage hypothesis as solved'],chosen:0},
] as const
export function DocumentationPreview({report}:Activity) {
  const [values,setValues]=useState<string[]>([])
  const [reviewed,setReviewed]=useState(false)
  const complete=parts.every((row,i)=>values[i]===row.choices[row.chosen])
  return <div className="mx-canvas browser-boundary-lab routing-lab synthesis-lab finale-lab routing-case" data-work="docs-final">
    <LabHeading label="Documentation package preview" title="Assemble a reproducible handoff">
      Choose evidence-supported statements, inspect the read-only preview, and run the consistency check. No files are exported.
    </LabHeading>
    <div className="finale-grid">{parts.map((row,i)=><label key={row.title}>{row.title}<select value={values[i]??''} onChange={e=>{
      const next=[...values];next[i]=e.currentTarget.value;setValues(next);setReviewed(false);report()
    }}><option value="">Choose a statement</option>{row.choices.map(choice=><option key={choice}>{choice}</option>)}</select></label>)}</div>
    <article className="finale-preview" aria-label="Documentation preview"><h4><BookOpen size={17} aria-hidden="true"/> Reports backend README</h4>
      <p>Console → Reports API → PostgreSQL · Identity provider issues access evidence separately.</p>
      <dl>{parts.map((row,i)=><div key={row.title}><dt>{row.title}</dt><dd>{values[i]||'Statement needed'}</dd></div>)}</dl>
    </article>
    <button type="button" className="primary-button" onClick={()=>{setReviewed(true);report(complete)}}>Check documentation package</button>
    {reviewed&&<Feedback title={complete?'Documentation package verified':'Documentation package has gaps'} tone={complete?'trusted':'pending'}>
      {complete?'Each claim reflects the project evidence or is explicitly marked as future work.':'Review setup ordering, fixture test scope, unperformed checks and planned improvements.'}
    </Feedback>}
  </div>
}
