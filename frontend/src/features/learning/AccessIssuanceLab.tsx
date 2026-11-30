import { useState } from 'react'
import { Braces, Fingerprint, KeyRound, ShieldCheck } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './identity-storage-lab.css'
import './module-three-lab.css'
import './jwt-module-lab.css'
import './access-token-lab.css'

type Activity = { report: ReportActivity }
const parts=[
  {id:'header',label:'Protected header',icon:Braces,value:'RS256 · support-2026',tone:'identity'},
  {id:'claims',label:'Typed claims',icon:ShieldCheck,value:'Verified account and issuer policy',tone:'identity'},
  {id:'signer',label:'Configured encoder',icon:KeyRound,value:'Protected bytes + signing key',tone:'pending'},
  {id:'output',label:'Issued artifact',icon:Fingerprint,value:'Compact signed representation',tone:'trusted'},
] as const
export function IssuanceTrace({report}:Activity) {
  const [step,setStep]=useState(-1)
  const [selected,setSelected]=useState('')
  const [seen,setSeen]=useState<string[]>([])
  return <div className="mx-canvas m3-lab jwt-lab access-issue" data-work="access-issue-trace">
    <LabHeading label="Issuer assembly" title="Follow each value into the signing boundary">
      Advance the fixture and inspect the source of each reached stage. This diagram models inputs and output without producing a credential.
    </LabHeading>
    <TechnicalPath label="Protected header and claims through the configured encoder" nodes={parts.map((p,i)=>i<=step?p:{...p,value:'Waiting',tone:'quiet'})}
      selected={selected} onSelect={id=>{
        if(parts.findIndex(p=>p.id===id)>step)return
        const next=[...new Set([...seen,id])]
        setSelected(id);setSeen(next);report(next.length===parts.length)
      }}/>
    <button className="primary-button" type="button" disabled={step===3} onClick={()=>{setStep(step+1);report()}}>Advance issuance</button>
    <Feedback title={seen.length+' of 4 inputs and outputs inspected'} tone={seen.length===4?'trusted':'identity'}>
      {parts.find(p=>p.id===selected)?.value??'Choose a reached stage to inspect its responsibility.'}
    </Feedback>
  </div>
}

const budgets=[{id:'zero',label:'Zero lifetime'},{id:'short',label:'60-second lifetime'},{id:'long',label:'One-hour lifetime'}] as const
const durations={zero:0,short:60,long:3600}
export function IssuanceClaims({report}:Activity) {
  const [span,setSpan]=useState<keyof typeof durations>('zero')
  const [subject,setSubject]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const [checked,setChecked]=useState(false)
  const valid=span==='short'&&subject
  function clear(){setChecked(false);report()}
  return <div className="mx-canvas m3-lab jwt-lab access-issue" data-work="access-issue-claims">
    <LabHeading label="Claim and clock workbench" title="Build a claims set from one verified request">
      Compare a zero or excessive lifetime against the valid profile. The issuer permits at most five minutes and uses the same clock reading for both fields.
    </LabHeading>
    <Switcher label="Configured lifetime" options={budgets} value={span} onChange={id=>{setSpan(id);clear()}}/>
    <label className="m3-toggle"><input type="checkbox" checked={subject} onChange={e=>{setSubject(e.target.checked);clear()}}/> Derive subject from verified account</label>
    <pre className="ir-code" aria-label="Candidate claims">{JSON.stringify({sub:subject?'acct-42':'[caller input]',iat:100,exp:100+durations[span]},null,2)}</pre>
    <button className="primary-button" type="button" onClick={()=>{
      const next=[...new Set([...seen,valid?'approved':span==='short'?'subject':'lifetime'])]
      setSeen(next);setChecked(true);report(next.includes('approved')&&next.includes('lifetime'))
    }}>Check signing inputs</button>
    {checked&&<Feedback title={valid?'Claim inputs approved':'Claim inputs rejected'} tone={valid?'trusted':'rejected'}>
      {valid?'The issuer used the verified account and one clock reading.':span!=='short'?'The lifetime is outside the configured bound.':'The subject has no verified source.'}
    </Feedback>}
  </div>
}

export function RecipientPolicy({report}:Activity) {
  const [trusted,setTrusted]=useState(false)
  const [scoped,setScoped]=useState(false)
  const [approved,setApproved]=useState(false)
  const [checked,setChecked]=useState(false)
  const ready=trusted&&scoped&&approved
  function clear(){setChecked(false);report()}
  return <div className="mx-canvas m3-lab jwt-lab access-issue" data-work="access-issue-recipient">
    <LabHeading label="Recipient contract" title="Keep a support grant inside the support service">
      A caller requested a billing audience. Compare the draft claims and apply the issuer's intended support profile.
    </LabHeading>
    <div className="ir-split"><div className="ir-controls">
      <label><input type="checkbox" checked={trusted} onChange={e=>{setTrusted(e.target.checked);clear()}}/> Use configured issuer identity</label>
      <label><input type="checkbox" checked={approved} onChange={e=>{setApproved(e.target.checked);clear()}}/> Restrict audience to support-api</label>
      <label><input type="checkbox" checked={scoped} onChange={e=>{setScoped(e.target.checked);clear()}}/> Derive only the approved support scope</label>
    </div><pre className="ir-code" aria-label="Candidate recipient mapping">{JSON.stringify({iss:trusted?'https://issuer.example.test':'[request host]',aud:[approved?'support-api':'billing-api'],scope:scoped?'ticket:read':'ticket:read billing:write'},null,2)}</pre></div>
    <button className="primary-button" type="button" onClick={()=>{setChecked(true);report(ready)}}>Evaluate recipient policy</button>
    {checked&&<Feedback title={ready?'Recipient policy verified':'Recipient policy rejected'} tone={ready?'trusted':'rejected'}>
      {ready?'The selected identity, resource and grant now fit the issuer contract.':'Review the issuer source, allowed audiences and approved operations independently.'}
    </Feedback>}
  </div>
}

export function TokenResponse({report}:Activity) {
  const [minimal,setMinimal]=useState(false)
  const [cache,setCache]=useState(false)
  const [checked,setChecked]=useState(false)
  const ready=minimal&&cache
  function clear(){setChecked(false);report()}
  return <div className="mx-canvas m3-lab jwt-lab access-issue" data-work="access-issue-response">
    <LabHeading label="HTTP response inspection" title="A minimal response can still carry a credential">
      Reduce the response DTO and protect the response from caching. The artifact shown below is a placeholder.
    </LabHeading>
    <div className="ir-controls">
      <label><input type="checkbox" checked={minimal} onChange={e=>{setMinimal(e.target.checked);clear()}}/> Project only documented bearer response fields</label>
      <label><input type="checkbox" checked={cache} onChange={e=>{setCache(e.target.checked);clear()}}/> Add a no-store cache directive</label>
    </div>
    <pre className="ir-code" aria-label="Token response preview">{'HTTP/1.1 200 OK\n'+(cache?'Cache-Control: no-store\n':'')+'\n'+JSON.stringify({
      access_token:'[fictional bearer artifact]',token_type:'Bearer',expires_in:60,...(minimal?{}:{account:{subject:'acct-42',internalNote:'[private fixture]'}})
    },null,2)}</pre>
    <button className="primary-button" type="button" onClick={()=>{setChecked(true);report(ready)}}>Check response contract</button>
    {checked&&<Feedback title={ready?'Bearer response contract verified':'Bearer response contract incomplete'} tone={ready?'trusted':'rejected'}>
      {ready?'The response is deliberately narrow and carries no-store. Keep bearer data out of logs.':'Limit the response fields and make the caching policy explicit.'}
    </Feedback>}
  </div>
}

export function IssuanceRelease({report}:Activity) {
  const [clock,setClock]=useState(false)
  const [capture,setCapture]=useState(false)
  const [verify,setVerify]=useState(false)
  const [checked,setChecked]=useState(false)
  const ready=clock&&capture&&verify
  function clear(){setChecked(false);report()}
  return <div className="mx-canvas m3-lab jwt-lab access-issue" data-work="access-issue-release">
    <LabHeading label="Issuer incident" title="A passing token snapshot missed the incorrect signer">
      Choose evidence for deterministic claims, input policy and independent signature verification.
    </LabHeading>
    <div className="ir-split"><div className="ir-controls">
      <label><input type="checkbox" checked={clock} onChange={e=>{setClock(e.target.checked);clear()}}/> Inject a fixed clock</label>
      <label><input type="checkbox" checked={capture} onChange={e=>{setCapture(e.target.checked);clear()}}/> Capture header and claims before signing</label>
      <label><input type="checkbox" checked={verify} onChange={e=>{setVerify(e.target.checked);clear()}}/> Verify separately with a test key</label>
    </div><dl className="ir-display">
      <div><dt>Time arithmetic</dt><dd>{clock?'Comparable instants':'Uses wall time'}</dd></div>
      <div><dt>Signing input</dt><dd>{capture?'Policy fields observed':'Opaque token snapshot'}</dd></div>
      <div><dt>Cryptographic confidence</dt><dd>{verify?'Independent verification':'Shape only'}</dd></div>
    </dl></div>
    <button className="primary-button" type="button" onClick={()=>{setChecked(true);report(ready)}}>Verify issuance release</button>
    {checked&&<Feedback title={ready?'Issuance release verified':'Issuance release blocked'} tone={ready?'trusted':'rejected'}>
      {ready?'Assertions cover deterministic policy and the actual cryptographic boundary.':'The release needs observable policy, stable time and independent verification.'}
    </Feedback>}
  </div>
}
