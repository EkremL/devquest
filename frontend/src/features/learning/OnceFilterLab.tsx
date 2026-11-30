import { useState } from 'react'
import { AppWindow, Database, Filter, Fingerprint, ShieldCheck } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './identity-storage-lab.css'
import './module-three-lab.css'
import './jwt-module-lab.css'
import './bearer-filter-lab.css'

type Activity = { report: ReportActivity }
const dispatches=[
  {id:'nested',label:'Nested REQUEST',path:'GET /tickets/17',default:'doFilterInternal runs once'},
  {id:'async',label:'ASYNC continuation',path:'GET /tickets/17',default:'Default hook skips ASYNC'},
  {id:'error',label:'Separate ERROR',path:'GET /error',default:'Default hook skips ERROR'},
  {id:'public',label:'Exact public route',path:'GET /health',default:'Matcher skips the filter'},
  {id:'near',label:'Near-miss route',path:'POST /health',default:'Filter handles the request'},
] as const
type Dispatch=typeof dispatches[number]
export function DispatchMatrix({report}:Activity) {
  const [selected,setSelected]=useState<Dispatch>(dispatches[0])
  const [asyncOpt,setAsyncOpt]=useState(false)
  const [checked,setChecked]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const value=selected.id==='async'&&asyncOpt?'Filter participates in ASYNC':selected.default
  function clear(){setChecked(false);report()}
  return <div className="mx-canvas m3-lab jwt-lab filter-lab" data-work="once-dispatch">
    <LabHeading label="Dispatch inspector" title="Which dispatch actually enters this filter?">
      The servlet mapping admits these fixture dispatch types. Check each default case and compare ASYNC after opting in. The public matcher covers only GET /health.
    </LabHeading>
    <Switcher label="Dispatch fixture" options={dispatches} value={selected.id} onChange={id=>{setSelected(dispatches.find(d=>d.id===id)!);clear()}}/>
    <label className="m3-toggle"><input type="checkbox" checked={asyncOpt} onChange={e=>{setAsyncOpt(e.target.checked);clear()}}/> Opt in through the async dispatch hook</label>
    <div className="m3-lanes"><div><strong>Request line</strong><code>{selected.path}</code></div>
      <div><strong>Probe counters</strong><code>{checked?value:'Waiting for dispatcher'}</code></div></div>
    <button className="primary-button" type="button" onClick={()=>{
      const next=[...new Set([...seen,selected.id==='async'&&asyncOpt?'async-opt':selected.id])]
      setSeen(next);setChecked(true);report(next.length===dispatches.length+1)
    }}>Run dispatch probe</button>
    {checked&&<Feedback title={value} tone="trusted">
      {selected.id==='nested'?'Nested re-entry sees the request marker.':selected.id==='public'?'The skip decision belongs to the exact fixture matcher.':
        selected.id==='near'?'The same path on a different method is outside that matcher.':'Participation depends on both container mapping and the filter hook.'}
    </Feedback>}
  </div>
}

const evidence=[
  {id:'absent',label:'No Evidence',last:0,result:'No new authentication'},
  {id:'invalid',label:'Failed verification',last:1,result:'Evidence rejected'},
  {id:'valid',label:'Verified self-contained',last:2,result:'Verified snapshot ready'},
  {id:'lookup',label:'Verified with lookup',last:2,result:'Current account loaded'},
] as const
type Evidence=typeof evidence[number]
export function FilterEvidence({report}:Activity) {
  const [fixture,setFixture]=useState<Evidence>(evidence[0])
  const [step,setStep]=useState(-1)
  const [seen,setSeen]=useState<string[]>([])
  return <div className="mx-canvas m3-lab jwt-lab filter-lab" data-work="once-evidence">
    <LabHeading label="Credential trace" title="When is a database lookup part of the proof pipeline?">
      Trace each fixture. This application loads current account state only in the verified lookup path.
    </LabHeading>
    <Switcher label="Credential and lookup fixture" options={evidence} value={fixture.id} onChange={id=>{setFixture(evidence.find(item=>item.id===id)!);setStep(-1);report()}}/>
    <TechnicalPath label="Resolve → validate → optional account lookup" nodes={[
      {id:'extract',label:'Resolver',value:step<0?'Waiting':fixture.id==='absent'?'Nothing presented':'Evidence candidate',icon:Filter,tone:'identity'},
      {id:'trust',label:'Verifier',value:step>=1?(fixture.id==='invalid'?'Rejected':'Verified'):step===fixture.last?'Skipped':'Waiting',icon:Fingerprint,tone:step>=1&&fixture.id==='invalid'?'rejected':'pending',boundary:true},
      {id:'load',label:'Account projection',value:step===2?(fixture.id==='lookup'?'Load by verified account ID':'Use verified attributes'):step===fixture.last?'Skipped':'Waiting',icon:Database,tone:step===2?'trusted':'quiet'},
    ]}/>
    <button className="primary-button" type="button" disabled={step===fixture.last} onClick={()=>{
      const next=step+1, observed=next===fixture.last?[...new Set([...seen,fixture.id])]:seen
      setStep(next);setSeen(observed);report(observed.length===evidence.length)
    }}>Advance credential trace</button>
    {step===fixture.last&&<Feedback title={fixture.result} tone={fixture.id==='invalid'?'rejected':'trusted'}>
      {fixture.id==='lookup'?'The database lookup follows proof and uses the verified identifier.':'This path performs only the operations required by its policy.'}
    </Feedback>}
  </div>
}

export function FilterHandoff({report}:Activity) {
  const [verified,setVerified]=useState(true)
  const [previous,setPrevious]=useState(false)
  const [single,setSingle]=useState(false)
  const [checked,setChecked]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const duplicate=verified&&previous&&!single
  const title=!verified?'No chain continuation':duplicate?'Duplicate authentication':previous?'Preserved existing authentication':'Context installed once'
  function clear(){setChecked(false);report()}
  return <div className="mx-canvas m3-lab jwt-lab filter-lab" data-work="once-handoff">
    <LabHeading label="Authentication handoff" title="Preserve one owner and one downstream continuation">
      Compare failed evidence, a verified request with an empty context, and a second mechanism asked to authenticate again. This fixture rejects fresh invalid evidence and gives a verified context one owner.
    </LabHeading>
    <div className="ir-controls">
      <label><input type="checkbox" checked={verified} onChange={e=>{setVerified(e.target.checked);clear()}}/> Fixture evidence passed verification</label>
      <label><input type="checkbox" checked={previous} onChange={e=>{setPrevious(e.target.checked);clear()}}/> A trusted mechanism already populated the context</label>
      <label><input type="checkbox" checked={single} onChange={e=>{setSingle(e.target.checked);clear()}}/> Require one authentication owner</label>
    </div>
    <div className="m3-lanes"><div><strong>Filter decision</strong><code>{checked?title:'Pending'}</code></div>
      <div><strong>Downstream calls</strong><code>{checked?(verified?'1':'0'):'—'}</code></div></div>
    <button className="primary-button" type="button" onClick={()=>{
      const next=[...new Set([...seen,title])]
      setSeen(next);setChecked(true);report(['No chain continuation','Duplicate authentication','Preserved existing authentication','Context installed once'].every(item=>next.includes(item)))
    }}>Run filter handoff</button>
    {checked&&<Feedback title={title} tone={!verified||duplicate?'rejected':'trusted'}>
      {!verified?'The configured rejection owner commits a failure and the filter returns.':
        duplicate?'The request marker does not coordinate different authentication mechanisms.':
        previous?'The existing trusted decision remains in the request context.':'Only a verified result populates the new request context.'}
    </Feedback>}
  </div>
}

const positions=[{id:'early',label:'Before context setup'},{id:'right',label:'Between context and authorization'},{id:'late',label:'After authorization'}] as const
type Position=typeof positions[number]['id']
export function FilterOrdering({report}:Activity) {
  const [position,setPosition]=useState<Position>('late')
  const [handled,setHandled]=useState(false)
  const [checked,setChecked]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const ready=position==='right'&&handled
  function clear(){setChecked(false);report()}
  const path=[
    {id:'context',label:'Context setup',value:'Prepare request context',icon:Fingerprint,tone:'identity'},
    {id:'auth',label:'Custom authentication',value:handled?'Own early rejection':'Failure owner missing',icon:Filter,tone:position==='right'?'trusted':'rejected'},
    {id:'policy',label:'Authorization',value:'Read verified identity',icon:ShieldCheck,tone:'pending'},
  ] as const
  const order=position==='early'?[path[1],path[0],path[2]]:position==='late'?[path[0],path[2],path[1]]:path
  return <div className="mx-canvas m3-lab jwt-lab filter-lab" data-work="once-order">
    <LabHeading label="Chain workbench" title="Place authentication where authorization can see its result">
      Compare an incorrect position against the intended one and wire the early rejection owner.
    </LabHeading>
    <Switcher label="Custom filter placement" options={positions} value={position} onChange={id=>{setPosition(id);clear()}}/>
    <label className="m3-toggle"><input type="checkbox" checked={handled} onChange={e=>{setHandled(e.target.checked);clear()}}/> Configure the early authentication failure handler</label>
    <TechnicalPath label="Configured security chain order" nodes={[...order]}/>
    <button className="primary-button" type="button" onClick={()=>{
      const next=[...new Set([...seen,ready?'ready':position==='right'?'handler':'position'])]
      setSeen(next);setChecked(true);report(next.includes('ready')&&next.includes('position'))
    }}>Check filter placement</button>
    {checked&&<Feedback title={ready?'Chain boundary verified':'Chain boundary needs repair'} tone={ready?'trusted':'rejected'}>
      {ready?'The authentication decision precedes authorization, and this position handles its own early failures.':
        position!=='right'?'The context or authorization boundary cannot reliably consume this ordering.':'Early failures need an explicit responder.'}
    </Feedback>}
  </div>
}

export function FilterReview({report}:Activity) {
  const [one,setOne]=useState(false)
  const [standard,setStandard]=useState(false)
  const [contract,setContract]=useState(false)
  const [checked,setChecked]=useState(false)
  const ready=one&&standard&&contract
  function clear(){setChecked(false);report()}
  return <div className="mx-canvas m3-lab jwt-lab filter-lab" data-work="once-review">
    <LabHeading label="Release investigation" title="Two registrations, inconsistent failures, and no protocol gap">
      The standard bearer mechanism meets this route’s needs. Select one owner, remove unnecessary custom behavior and preserve the route contract.
    </LabHeading>
    <div className="ir-split"><div className="ir-controls">
      <label><input type="checkbox" checked={one} onChange={e=>{setOne(e.target.checked);clear()}}/> Keep exactly one intended registration</label>
      <label><input type="checkbox" checked={standard} onChange={e=>{setStandard(e.target.checked);clear()}}/> Use Spring's bearer resource-server support</label>
      <label><input type="checkbox" checked={contract} onChange={e=>{setContract(e.target.checked);clear()}}/> Check route, dispatch and failure boundaries</label>
    </div><dl className="ir-display">
      <div><dt>Registration review</dt><dd>{one?'Single owner':'Multiple owners'}</dd></div>
      <div><dt>Protocol owner</dt><dd>{standard?'Framework bearer support':'Custom code with no required gap'}</dd></div>
      <div><dt>Evidence</dt><dd>{contract?'Coverage includes negative and boundary cases':'Success-only checks'}</dd></div>
    </dl></div>
    <TechnicalPath label="One intended owner enforces the configured route" nodes={[
      {id:'owner',label:'Authentication owner',value:one&&standard?'Framework bearer mechanism':'Ownership needs review',icon:Filter,tone:one&&standard?'trusted':'pending'},
      {id:'route',label:'Protected route',value:contract?'Negative cases included':'Evidence incomplete',icon:AppWindow,tone:contract?'trusted':'pending'},
    ]}/>
    <button className="primary-button" type="button" onClick={()=>{setChecked(true);report(ready)}}>Verify authentication release</button>
    {checked&&<Feedback title={ready?'Authentication release verified':'Authentication release blocked'} tone={ready?'trusted':'rejected'}>
      {ready?'One supported mechanism owns authentication. The route tests prove rejection and dispatch boundaries.':'Resolve ownership, justify the mechanism and test the boundary cases before approval.'}
    </Feedback>}
  </div>
}
