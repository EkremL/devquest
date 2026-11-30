import { useState } from 'react'
import { Braces, Fingerprint, ShieldCheck } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './identity-storage-lab.css'
import './module-three-lab.css'
import './jwt-module-lab.css'
import './access-token-lab.css'

type Activity = { report: ReportActivity }
const traces=[
  {id:'valid',label:'Verified sample',end:2,result:'Verified claims available'},
  {id:'shape',label:'Malformed sample',end:0,result:'Rejected before verification'},
  {id:'integrity',label:'Integrity check fails',end:1,result:'Rejected before claims policy'},
] as const
type Trace=typeof traces[number]
export function DecoderTrace({report}:Activity) {
  const [trace,setTrace]=useState<Trace>(traces[0])
  const [step,setStep]=useState(-1)
  const [seen,setSeen]=useState<string[]>([])
  return <div className="mx-canvas m3-lab jwt-lab access-verify" data-work="access-verify-trace">
    <LabHeading label="Decoder boundary" title="Identify the first stage that can trust a claim">
      Advance each fixture. Follow the valid case to policy and compare where malformed input and failed integrity stop.
    </LabHeading>
    <Switcher label="Decoder fixture" options={traces} value={trace.id} onChange={id=>{setTrace(traces.find(t=>t.id===id)!);setStep(-1);report()}}/>
    <TechnicalPath label="Parse → trusted verification → claims policy" nodes={[
      {id:'parse',label:'Compact parser',value:step<0?'Waiting':trace.end===0?'Shape rejected':'Parsed but untrusted',icon:Braces,tone:step>=0&&trace.end===0?'rejected':'identity'},
      {id:'verify',label:'Integrity gate',value:trace.end===0&&step===0?'Skipped':step<1?'Waiting':trace.end===1?'Signature mismatch':'Trusted signature',icon:Fingerprint,tone:step>=1&&trace.end===1?'rejected':'pending',boundary:true},
      {id:'claims',label:'Claims policy',value:step===2?'All fixture checks passed':step===trace.end?'Skipped':'Waiting',icon:ShieldCheck,tone:step===2?'trusted':'quiet'},
    ]}/>
    <button className="primary-button" type="button" disabled={step===trace.end} onClick={()=>{
      const next=step+1
      const observed=next===trace.end?[...new Set([...seen,trace.id])]:seen
      setStep(next);setSeen(observed);report(observed.length===traces.length)
    }}>Advance decoder</button>
    {step===trace.end&&<Feedback title={trace.result} tone={trace.id==='valid'?'trusted':'rejected'}>
      {trace.id==='valid'?'A configured integrity check and the required policy both passed.':
        trace.id==='shape'?'The compact representation did not parse.':'The parser completed, but its output never became trusted claims.'}
    </Feedback>}
  </div>
}

const clocks=[{id:'early',label:'Before nbf',now:99},{id:'start',label:'At nbf',now:100},{id:'expiry',label:'At exp',now:160}] as const
type ClockPoint=typeof clocks[number]
export function ValidationWindow({report}:Activity) {
  const [point,setPoint]=useState<ClockPoint>(clocks[0])
  const [nbf,setNbf]=useState(true)
  const [seen,setSeen]=useState<string[]>([])
  const [checked,setChecked]=useState(false)
  const valid=point.now<160&&(!nbf||point.now>=100)
  function clear(){setChecked(false);report()}
  return <div className="mx-canvas m3-lab jwt-lab access-verify" data-work="access-verify-window">
    <LabHeading label="Timestamp probe" title="Does an omitted optional claim change the lower bound?">
      With zero skew, check both exact boundaries and an early request. Then omit nbf and rerun the early request.
    </LabHeading>
    <Switcher label="Verifier clock" options={clocks} value={point.id} onChange={id=>{setPoint(clocks.find(p=>p.id===id)!);clear()}}/>
    <label className="m3-toggle"><input type="checkbox" checked={nbf} onChange={e=>{setNbf(e.target.checked);clear()}}/> Include optional not-before claim</label>
    <div className="jwt-window"><span>{nbf?'nbf = 100s · inclusive':'No lower bound'}</span><strong>{point.now}s</strong><span>exp = 160s · exclusive</span></div>
    <button className="primary-button" type="button" onClick={()=>{
      const next=[...new Set([...seen,point.id+':'+nbf])]
      setSeen(next);setChecked(true);report(['early:true','start:true','expiry:true','early:false'].every(value=>next.includes(value)))
    }}>Evaluate timestamp claims</button>
    {checked&&<Feedback title={valid?'Timestamp checks pass':'Timestamp checks fail'} tone={valid?'trusted':'rejected'}>
      {valid?'The current time satisfies the applicable bounds.':point.now>=160?'Expiry is exclusive.':'The token is not yet eligible.'}
    </Feedback>}
  </div>
}

const profiles=[
  {id:'valid',label:'Expected profile',issuer:'Expected issuer',audience:'support-api · audit-api',subject:'acct-42',result:'Claims profile passed'},
  {id:'issuer',label:'Wrong issuer',issuer:'Different issuer',audience:'support-api',subject:'acct-42',result:'Issuer mismatch'},
  {id:'audience',label:'Wrong audience',issuer:'Expected issuer',audience:'billing-api',subject:'acct-42',result:'Audience mismatch'},
  {id:'claim',label:'Missing subject',issuer:'Expected issuer',audience:'support-api',subject:'[absent]',result:'Required subject is missing'},
] as const
type Profile=typeof profiles[number]
export function ValidationProfile({report}:Activity) {
  const [profile,setProfile]=useState<Profile>(profiles[0])
  const [shown,setShown]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  return <div className="mx-canvas m3-lab jwt-lab access-verify" data-work="access-verify-profile">
    <LabHeading label="Validated metadata inspector" title="A signature can pass while the recipient policy fails">
      Evaluate four fixture outputs from the integrity gate. An allowed multi-audience token still needs a usable subject.
    </LabHeading>
    <Switcher label="Claims fixture" options={profiles} value={profile.id} onChange={id=>{setProfile(profiles.find(p=>p.id===id)!);setShown(false);report()}}/>
    <div className="m3-lanes"><div><strong>Issuer</strong><code>{profile.issuer}</code></div>
      <div><strong>Normalized audience</strong><code>{profile.audience}</code></div>
      <div><strong>Subject</strong><code>{profile.subject}</code></div></div>
    <button className="primary-button" type="button" onClick={()=>{
      const next=[...new Set([...seen,profile.id])]
      setSeen(next);setShown(true);report(next.length===profiles.length)
    }}>Apply required profile</button>
    {shown&&<Feedback title={profile.result} tone={profile.id==='valid'?'trusted':'rejected'}>
      {profile.id==='valid'?'Audience membership, expected issuer and required identity all passed.':'Reject before mapping scope or acting on the asserted identity.'}
    </Feedback>}
  </div>
}

const incidents=[{id:'malformed',label:'Malformed structure'},{id:'signature',label:'Invalid signature'},{id:'expired',label:'Expired credential'}] as const
type Incident=typeof incidents[number]['id']
const diagnostics={malformed:'PARSE_REJECTED',signature:'INTEGRITY_REJECTED',expired:'EXPIRY_REJECTED'}
export function ValidationTriage({report}:Activity) {
  const [incident,setIncident]=useState<Incident>('malformed')
  const [neutral,setNeutral]=useState(false)
  const [shown,setShown]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  function clear(){setShown(false);report()}
  return <div className="mx-canvas m3-lab jwt-lab access-verify" data-work="access-verify-triage">
    <LabHeading label="Wire and diagnostics" title="Can operations investigate without copying the credential?">
      Compare one old response and all three corrected public responses. The diagnostics are visible only inside this illustration.
    </LabHeading>
    <Switcher label="Rejected token fixture" options={incidents} value={incident} onChange={id=>{setIncident(id);clear()}}/>
    <label className="m3-toggle"><input type="checkbox" checked={neutral} onChange={e=>{setNeutral(e.target.checked);clear()}}/> Use the generic invalid-token challenge</label>
    <div className="ir-split">
      <pre className="ir-code" aria-label="Restricted validation event">{shown?'requestId=req-example\ncategory='+diagnostics[incident]:'Waiting for diagnostics'}</pre>
      <pre className="ir-code" aria-label="Bearer response preview">{shown?
        'HTTP/1.1 401 Unauthorized\n'+(neutral?'WWW-Authenticate: Bearer error="invalid_token"':'Internal category: '+diagnostics[incident]):
        'Waiting for response'}</pre>
    </div>
    <button className="primary-button" type="button" onClick={()=>{
      const next=[...new Set([...seen,neutral?incident:'old'])]
      setSeen(next);setShown(true);report(next.length===4)
    }}>Inspect public rejection</button>
    {shown&&<Feedback title={neutral?'Safe bearer rejection shown':'Public response reveals internals'} tone={neutral?'trusted':'rejected'}>
      {neutral?'All three failures share the public response. The category and correlation ID support internal diagnosis.':'The old response reflects the internal failure category and omits the bearer challenge.'}
    </Feedback>}
  </div>
}

export function ValidationRelease({report}:Activity) {
  const [defaults,setDefaults]=useState(false)
  const [recipient,setRecipient]=useState(true)
  const [schema,setSchema]=useState(false)
  const [checked,setChecked]=useState(false)
  const ready=defaults&&recipient&&schema
  function clear(){setChecked(false);report()}
  return <div className="mx-canvas m3-lab jwt-lab access-verify" data-work="access-verify-release">
    <LabHeading label="Validator incident" title="An audience-only override removed earlier checks">
      Repair the composite policy. The configured decoder still owns the signature check.
    </LabHeading>
    <div className="ir-split"><div className="ir-controls">
      <label><input type="checkbox" checked={defaults} onChange={e=>{setDefaults(e.target.checked);clear()}}/> Retain issuer and timestamp validators</label>
      <label><input type="checkbox" checked={recipient} onChange={e=>{setRecipient(e.target.checked);clear()}}/> Require the expected audience</label>
      <label><input type="checkbox" checked={schema} onChange={e=>{setSchema(e.target.checked);clear()}}/> Require the application claims schema</label>
    </div><dl className="ir-display">
      <div><dt>Expired or wrong issuer</dt><dd>{defaults?'Rejected by preserved validators':'Required checks missing'}</dd></div>
      <div><dt>Wrong resource</dt><dd>{recipient?'Rejected by audience policy':'Recipient check missing'}</dd></div>
      <div><dt>Missing identity</dt><dd>{schema?'Rejected by claims policy':'Claim contract incomplete'}</dd></div>
    </dl></div>
    <button className="primary-button" type="button" onClick={()=>{setChecked(true);report(ready)}}>Verify combined validator policy</button>
    {checked&&<Feedback title={ready?'Combined policy verified':'Combined policy blocked'} tone={ready?'trusted':'rejected'}>
      {ready?'After signature verification, the token still has to pass all applicable claims checks before use.':
        'Keep the framework checks and add each required application condition to the same validation policy.'}
    </Feedback>}
  </div>
}
