import { useState } from 'react'
import { AppWindow, Fingerprint, KeyRound, ShieldCheck } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './identity-storage-lab.css'
import './module-three-lab.css'
import './jwt-module-lab.css'
import './bearer-filter-lab.css'

type Activity = { report: ReportActivity }
const carriers=[
  {id:'valid',label:'Bearer credential',text:'Authorization: Bearer [fictional evidence]',outcome:'Send to credential verification'},
  {id:'missing',label:'Missing header',text:'No Authorization header',outcome:'No bearer evidence'},
  {id:'scheme',label:'Different scheme',text:'Authorization: Basic [unrelated evidence]',outcome:'Unsupported by this bearer resolver'},
  {id:'empty',label:'Empty bearer value',text:'Authorization: Bearer [empty]',outcome:'Malformed bearer presentation'},
] as const
type Carrier=typeof carriers[number]
export function BearerCarrier({report}:Activity) {
  const [carrier,setCarrier]=useState<Carrier>(carriers[0])
  const [seen,setSeen]=useState<string[]>([])
  const [done,setDone]=useState(false)
  return <div className="mx-canvas m3-lab jwt-lab bearer-lab" data-work="bearer-carrier">
    <LabHeading label="Header console" title="What evidence actually reaches the verifier?">
      Resolve all four fictional requests. The accepted carrier is only a candidate for verification.
    </LabHeading>
    <Switcher label="Authorization header fixture" options={carriers} value={carrier.id} onChange={id=>{
      setCarrier(carriers.find(c=>c.id===id)!);setDone(false);report()
    }}/>
    <pre className="ir-code" aria-label="Illustrative request header">{'GET /tickets/17 HTTP/1.1\n'+carrier.text}</pre>
    <button className="primary-button" type="button" onClick={()=>{
      const next=[...new Set([...seen,carrier.id])]
      setSeen(next);setDone(true);report(next.length===carriers.length)
    }}>Resolve bearer carrier</button>
    {done&&<Feedback title={carrier.outcome} tone={carrier.id==='valid'?'trusted':carrier.id==='empty'?'rejected':'pending'}>
      {carrier.id==='valid'?'The resolver extracted a candidate. No principal exists yet.':
        carrier.id==='empty'?'The scheme lacks a credential. Verification cannot start.':'This request supplies no usable Bearer evidence to this mechanism.'}
    </Feedback>}
  </div>
}

export function BearerProof({report}:Activity) {
  const [proof,setProof]=useState(true)
  const [step,setStep]=useState(-1)
  const [seen,setSeen]=useState<boolean[]>([])
  const final=proof?2:1
  return <div className="mx-canvas m3-lab jwt-lab bearer-lab" data-work="bearer-proof">
    <LabHeading label="Identity handoff" title="Stop before creating an identity when verification fails">
      Advance the accepted and rejected fixtures. The decoder policy is predetermined, and the model never processes a real token.
    </LabHeading>
    <label className="m3-toggle"><input type="checkbox" checked={proof} onChange={e=>{setProof(e.target.checked);setStep(-1);report()}}/> Fixture passes configured verification</label>
    <TechnicalPath label="Candidate to verified identity" nodes={[
      {id:'candidate',label:'Evidence',value:step<0?'Waiting':'Unverified candidate',icon:KeyRound,tone:'identity'},
      {id:'proof',label:'Decoder and policy',value:step<1?'Waiting':proof?'Integrity and claims passed':'Rejected',icon:Fingerprint,tone:step>=1&&!proof?'rejected':'pending',boundary:true},
      {id:'identity',label:'Principal',value:step===2?'acct-42 · verified':!proof&&step===1?'Skipped':'Waiting',icon:ShieldCheck,tone:step===2?'trusted':'quiet'},
    ]}/>
    <button className="primary-button" type="button" disabled={step===final} onClick={()=>{
      const next=step+1, observed=next===final?[...new Set([...seen,proof])]:seen
      setStep(next);setSeen(observed);report(observed.length===2)
    }}>Advance evidence flow</button>
    {step===final&&<Feedback title={proof?'Verified identity created':'No authenticated identity created'} tone={proof?'trusted':'rejected'}>
      {proof?'The provider returns a trusted result; resource authorization is still separate.':'Failure prevents an unverified subject from reaching authority mapping.'}
    </Feedback>}
  </div>
}

export function BearerGrants({report}:Activity) {
  const [read,setRead]=useState(false)
  const [expected,setExpected]=useState(true)
  const [seen,setSeen]=useState<string[]>([])
  const [checked,setChecked]=useState(false)
  const allowed=read&&expected
  function clear(){setChecked(false);report()}
  return <div className="mx-canvas m3-lab jwt-lab bearer-lab" data-work="bearer-grants">
    <LabHeading label="Authority map" title="A verified identity can still lack the required authority">
      Compare verified credentials with and without the read scope. Try testing against a route that expects the wrong authority string.
    </LabHeading>
    <div className="ir-split"><div className="ir-controls">
      <label><input type="checkbox" checked={read} onChange={e=>{setRead(e.target.checked);clear()}}/> Include verified ticket:read scope</label>
      <label><input type="checkbox" checked={expected} onChange={e=>{setExpected(e.target.checked);clear()}}/> Match the converter's SCOPE_ prefix</label>
    </div><dl className="ir-display">
      <div><dt>Mapped authority</dt><dd>{read?'SCOPE_ticket:read':'SCOPE_ticket:list'}</dd></div>
      <div><dt>Route requires</dt><dd>{expected?'SCOPE_ticket:read':'ticket:read'}</dd></div>
    </dl></div>
    <button className="primary-button" type="button" onClick={()=>{
      const next=[...new Set([...seen,read+':'+expected])]
      setSeen(next);setChecked(true);report(['false:true','true:false','true:true'].every(item=>next.includes(item)))
    }}>Check route authority</button>
    {checked&&<Feedback title={allowed?'Route authority satisfied':'Verified caller denied'} tone={allowed?'trusted':'rejected'}>
      {allowed?'The exact mapped authority matches. This fixture assumes resource scope already permits access.':'Valid evidence did not supply the exact authority required by the route.'}
    </Feedback>}
  </div>
}

const paths=[{id:'guest',label:'No accepted evidence'},{id:'denied',label:'Verified without grant'},{id:'ready',label:'Verified with grant'}] as const
type RequestPath=typeof paths[number]['id']
export function BearerDispatch({report}:Activity) {
  const [path,setPath]=useState<RequestPath>('guest')
  const [checked,setChecked]=useState(false)
  const [seen,setSeen]=useState<RequestPath[]>([])
  const outcome={guest:'401 · bearer challenge',denied:'403 · access denied',ready:'200 · controller ran'}[path]
  return <div className="mx-canvas m3-lab jwt-lab bearer-lab" data-work="bearer-dispatch">
    <LabHeading label="Request handoff" title="Follow the context into the protected endpoint">
      Compare absence, a verified denial, and an authorized request. The route has no alternate mechanism.
    </LabHeading>
    <Switcher label="Protected request fixture" options={paths} value={path} onChange={id=>{setPath(id);setChecked(false);report()}}/>
    <TechnicalPath label="Context → authorization → controller" nodes={[
      {id:'context',label:'Current context',value:checked?(path==='guest'?'No verified principal':'Verified acct-42'):'Waiting',icon:Fingerprint,tone:'identity'},
      {id:'policy',label:'Route policy',value:checked?outcome:'Waiting',icon:ShieldCheck,tone:checked&&path!=='ready'?'rejected':'pending'},
      {id:'dispatch',label:'Controller',value:checked?(path==='ready'?'Reached':'Skipped'):'Waiting',icon:AppWindow,tone:checked&&path==='ready'?'trusted':'quiet'},
    ]}/>
    <button className="primary-button" type="button" onClick={()=>{
      const next=[...new Set([...seen,path])]
      setSeen(next);setChecked(true);report(next.length===paths.length)
    }}>Dispatch protected request</button>
    {checked&&<Feedback title={path==='ready'?'Controller reached':'Controller skipped'} tone={path==='ready'?'trusted':'rejected'}>{outcome}</Feedback>}
  </div>
}

export function BearerCleanup({report}:Activity) {
  const [failure,setFailure]=useState(false)
  const [finallyClear,setFinallyClear]=useState(false)
  const [checked,setChecked]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  function clear(){setChecked(false);report()}
  const leaks=failure&&!finallyClear
  return <div className="mx-canvas m3-lab jwt-lab bearer-lab" data-work="bearer-cleanup">
    <LabHeading label="Incident investigation" title="Why did the next request see the previous identity?">
      Reproduce a downstream exception under a broken lifecycle. Repair cleanup and verify both exit paths on the same worker thread.
    </LabHeading>
    <div className="ir-controls">
      <label><input type="checkbox" checked={failure} onChange={e=>{setFailure(e.target.checked);clear()}}/> Downstream handler throws</label>
      <label><input type="checkbox" checked={finallyClear} onChange={e=>{setFinallyClear(e.target.checked);clear()}}/> Clear the context on all exits</label>
    </div>
    <div className="m3-lanes">
      <div><strong>Request 1</strong><code>{failure?'Verified caller · handler error':'Verified caller · response completed'}</code></div>
      <div><strong>Same worker thread, request 2</strong><code>{checked?(leaks?'Stale acct-42 retained':'No previous identity'):'Awaiting probe'}</code></div>
    </div>
    <button className="primary-button" type="button" onClick={()=>{
      const next=[...new Set([...seen,failure+':'+finallyClear])]
      setSeen(next);setChecked(true);report(['true:false','true:true','false:true'].every(item=>next.includes(item)))
    }}>Probe thread reuse</button>
    {checked&&<Feedback title={leaks?'Request isolation failed':'Request isolation preserved'} tone={leaks?'rejected':'trusted'}>
      {leaks?'A success-only cleanup skipped the exceptional exit.':'Cleanup is verified for the selected exit. Complete both exit cases to prove the repair.'}
    </Feedback>}
  </div>
}
