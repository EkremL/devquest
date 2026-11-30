import { useState } from 'react'
import { AppWindow, Fingerprint, KeyRound, ShieldCheck } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './identity-storage-lab.css'
import './module-three-lab.css'
import './jwt-module-lab.css'

type Activity = { report: ReportActivity }
const fixtures = [
  {id:'access',label:'Support access',purpose:'Access token',issuer:'Primary issuer',audience:'support-api',result:'Purpose and recipient match'},
  {id:'dashboard',label:'Dashboard sign-in',purpose:'ID token',issuer:'Primary issuer',audience:'dashboard',result:'Wrong token purpose'},
  {id:'billing',label:'Billing access',purpose:'Access token',issuer:'Primary issuer',audience:'billing-api',result:'Wrong audience'},
  {id:'other',label:'Unconfigured issuer',purpose:'Access token',issuer:'Other issuer',audience:'support-api',result:'Issuer outside the trust policy'},
] as const
type Fixture = typeof fixtures[number]
export function TokenPurpose({report}: Activity) {
  const [fixture,setFixture]=useState<Fixture>(fixtures[0])
  const [checked,setChecked]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  return <div className="mx-canvas m3-lab jwt-lab" data-work="token-purpose">
    <LabHeading label="Acceptance policy" title="Which credential belongs at the support API?">
      Inspect and evaluate each fictional claim envelope. The accepted fixture assumes integrity verification by the pinned issuer configuration.
    </LabHeading>
    <Switcher label="Claim envelope" options={fixtures} value={fixture.id} onChange={id=>{
      setFixture(fixtures.find(candidate=>candidate.id===id)!);setChecked(false);report()
    }}/>
    <div className="ir-split"><dl className="ir-display jwt-envelope">
      <div><dt>Purpose</dt><dd>{fixture.purpose}</dd></div><div><dt>Claimed issuer</dt><dd>{fixture.issuer}</dd></div>
      <div><dt>Intended recipient</dt><dd>{fixture.audience}</dd></div>
    </dl><dl className="ir-display jwt-envelope">
      <div><dt>Expected purpose</dt><dd>Access token</dd></div><div><dt>Trusted issuer</dt><dd>Primary issuer</dd></div>
      <div><dt>Local resource</dt><dd>support-api</dd></div>
    </dl></div>
    <button className="primary-button" type="button" onClick={()=>{
      const next=[...new Set([...seen,fixture.id])]
      setSeen(next);setChecked(true);report(next.length===fixtures.length)
    }}>Apply support API policy</button>
    {checked&&<Feedback title={fixture.result} tone={fixture.id==='access'?'trusted':'rejected'}>
      {fixture.id==='access'?'The verified delivery fits this resource. Resource authorization is a separate step.':
        'Keep the boundary tied to the configured issuer, the intended artifact and the expected recipient.'}
    </Feedback>}
  </div>
}

export function TokenClaims({report}:Activity) {
  const [opaque,setOpaque]=useState(false)
  const [expiry,setExpiry]=useState(false)
  const [privateData,setPrivateData]=useState(true)
  const [checked,setChecked]=useState(false)
  const good=opaque&&expiry&&!privateData
  function clear(){setChecked(false);report()}
  return <div className="mx-canvas m3-lab jwt-lab" data-work="token-claims">
    <LabHeading label="Claims workbench" title="Keep only what the resource needs">
      Repair subject stability, expiry and unnecessary exposure. The fixture's access-token profile is deliberately small.
    </LabHeading>
    <div className="ir-split"><div className="ir-controls">
      <label><input type="checkbox" checked={opaque} onChange={e=>{setOpaque(e.target.checked);clear()}}/> Use an opaque subject</label>
      <label><input type="checkbox" checked={expiry} onChange={e=>{setExpiry(e.target.checked);clear()}}/> Supply required expiration</label>
      <label><input type="checkbox" checked={privateData} onChange={e=>{setPrivateData(e.target.checked);clear()}}/> Include private recovery metadata</label>
    </div><pre className="ir-code" aria-label="Illustrated claims payload">{JSON.stringify({
      iss:'https://issuer.example.test',aud:['support-api'],sub:opaque?'acct-42':'iris@example.test',iat:100,
      ...(expiry?{exp:160}:{}),scope:'ticket:read',...(privateData?{recovery:'[private fixture]'}:{})
    },null,2)}</pre></div>
    <button className="primary-button" type="button" onClick={()=>{setChecked(true);report(good)}}>Review claims profile</button>
    {checked&&<Feedback title={good?'Minimal profile accepted':'Claims profile needs repair'} tone={good?'trusted':'rejected'}>
      {good?'The subject is stable, expiry is explicit, and private metadata stays server-side.':
        [opaque?'':'The subject changes with the email.',expiry?'':'The required expiry is absent.',privateData?'Private recovery data is visible in the payload.':''].filter(Boolean).join(' ')}
    </Feedback>}
  </div>
}

const times=[{id:'early',label:'Before nbf',seconds:95},{id:'start',label:'At nbf',seconds:100},
  {id:'expiry',label:'At exp',seconds:160},{id:'beyond',label:'At exp + 5',seconds:165}] as const
type Boundary = typeof times[number]
export function TokenClock({report}:Activity) {
  const [time,setTime]=useState<Boundary>(times[0])
  const [leeway,setLeeway]=useState(false)
  const [checked,setChecked]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const allowance=leeway?5:0
  const accepts=time.seconds>=100-allowance&&time.seconds<160+allowance
  function clear(){setChecked(false);report()}
  return <div className="mx-canvas m3-lab jwt-lab" data-work="token-clock">
    <LabHeading label="Time boundary" title="Test the verifier at the exact boundary">
      Check before issuance validity, at nbf, and at exp with zero leeway. Turn on five seconds of leeway and test exp and exp + 5.
    </LabHeading>
    <Switcher label="Verifier time" options={times} value={time.id} onChange={id=>{setTime(times.find(t=>t.id===id)!);clear()}}/>
    <label className="m3-toggle"><input type="checkbox" checked={leeway} onChange={e=>{setLeeway(e.target.checked);clear()}}/> Allow five seconds of clock disagreement</label>
    <div className="jwt-window" aria-label="Half-open acceptance interval">
      <span>Start {100-allowance}s · inclusive</span><strong>Now {time.seconds}s</strong><span>End {160+allowance}s · exclusive</span>
    </div>
    <button className="primary-button" type="button" onClick={()=>{
      const next=[...new Set([...seen,time.id+':'+allowance])]
      setSeen(next);setChecked(true);report(['early:0','start:0','expiry:0','expiry:5','beyond:5'].every(x=>next.includes(x)))
    }}>Check token time</button>
    {checked&&<Feedback title={accepts?'Time policy accepts':'Time policy rejects'} tone={accepts?'trusted':'rejected'}>
      {accepts?'The clock value is inside the configured interval.':time.seconds<100-allowance?'The clock is earlier than the allowed start.':'The clock is at or beyond the allowed expiry.'}
    </Feedback>}
  </div>
}

export function RevocationTrace({report}:Activity) {
  const [retired,setRetired]=useState(false)
  const [online,setOnline]=useState(false)
  const [tested,setTested]=useState<string[]>([])
  const [checked,setChecked]=useState(false)
  const revoked=retired&&online
  function clear(){setChecked(false);report()}
  return <div className="mx-canvas m3-lab jwt-lab" data-work="token-trust">
    <LabHeading label="Verifier boundary" title="What can a verifier learn after logout?">
      The fixture token signature and expiry checks pass. Revoke refresh and compare a local verifier with one that also checks token revocation state.
    </LabHeading>
    <div className="ir-controls">
      <label><input type="checkbox" checked={retired} onChange={e=>{setRetired(e.target.checked);clear()}}/> Log out and mark this access token revoked in central state</label>
      <label><input type="checkbox" checked={online} onChange={e=>{setOnline(e.target.checked);clear()}}/> Consult central access-token state</label>
    </div>
    <TechnicalPath label="Issuer signing authority to resource checks" nodes={[
      {id:'issuer',label:'Issuer',value:'Trusted private signer',icon:KeyRound,tone:'identity'},
      {id:'api',label:'Verifier',value:'Pinned public key',icon:Fingerprint,tone:'identity',boundary:true},
      {id:'revocation',label:'Revocation',value:online?'Check access-token record':'Local time and integrity only',icon:ShieldCheck,tone:online?'trusted':'quiet'},
    ]}/>
    <button className="primary-button" type="button" onClick={()=>{
      const next=[...new Set([...tested,(retired?'revoked':'active')+':' +(online?'state':'local')])]
      setTested(next);setChecked(true);report(['active:local','revoked:local','revoked:state'].every(x=>next.includes(x)))
    }}>Check verifier decision</button>
    {checked&&<Feedback title={revoked?'Revocation state rejected the token':'Verifier accepts the current token'} tone={revoked?'rejected':'trusted'}>
      {revoked?'This verifier sees the recorded access-token revocation.':
        retired?'Local verification does not observe logout or changes in central state.':'The token has a trusted signature and remains within the accepted lifetime.'}
    </Feedback>}
  </div>
}

export function TokenContractReview({report}:Activity) {
  const [bound,setBound]=useState(false)
  const [keys,setKeys]=useState(false)
  const [ack,setAck]=useState(false)
  const [checked,setChecked]=useState(false)
  const good=bound&&keys&&ack
  function clear(){setChecked(false);report()}
  return <div className="mx-canvas m3-lab jwt-lab" data-work="token-contract">
    <LabHeading label="Release incident" title="A service trusts decoded claims from the wrong recipient">
      Repair the verifier boundary and the logout promise. The final check also requires resource authorization after a verified token.
    </LabHeading>
    <div className="ir-controls">
      <label><input type="checkbox" checked={bound} onChange={e=>{setBound(e.target.checked);clear()}}/> Require issuer, access purpose and support audience</label>
      <label><input type="checkbox" checked={keys} onChange={e=>{setKeys(e.target.checked);clear()}}/> Verify against pinned issuer keys</label>
      <label><input type="checkbox" checked={ack} onChange={e=>{setAck(e.target.checked);clear()}}/> Document local lifetime after logout</label>
    </div>
    <TechnicalPath label="Token delivery, policy and resource decision" nodes={[
      {id:'delivery',label:'Bearer delivery',value:'Claims are untrusted at intake',icon:AppWindow,tone:'identity'},
      {id:'verify',label:'Verifier',value:keys&&bound?'Integrity and expected profile':'Trust contract incomplete',icon:Fingerprint,tone:keys&&bound?'trusted':'pending',boundary:true},
      {id:'policy',label:'Resource policy',value:keys&&bound?'Evaluate scope and resource independently':'Wait for verified context',icon:ShieldCheck,tone:keys&&bound?'trusted':'quiet'},
    ]}/>
    <button className="primary-button" type="button" onClick={()=>{setChecked(true);report(good)}}>Verify token release</button>
    {checked&&<Feedback title={good?'Token contract verified':'Token release blocked'} tone={good?'trusted':'rejected'}>
      {good?'The verifier checks its own trust policy, then hands a verified context to resource authorization.':
        [bound?'':'The token can be accepted outside its intended profile.',keys?'':'The deployment has no pinned verification trust.',ack?'':'The logout promise exceeds local-verifier guarantees.'].filter(Boolean).join(' ')}
    </Feedback>}
  </div>
}
