import { useState } from 'react'
import { Database, FileKey2, KeyRound, Server, ShieldCheck } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './browser-boundary-lab.css'
import './token-trust-lab.css'
import './jwk-rotation-lab.css'

type Activity = {report:ReportActivity}
const choices=[
  {id:'approved',label:'Matching public key',result:'Signature verified'},
  {id:'different',label:'Unrelated public key',result:'Signature rejected'},
  {id:'changed',label:'Different fixture content',result:'Content integrity check failed'},
] as const

export function RsaEvidence({report}:Activity) {
  const [active,setActive]=useState<(typeof choices)[number]['id']>('approved')
  const [ran,setRan]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const current=choices.find(choice=>choice.id===active)!
  return <div className="mx-canvas browser-boundary-lab token-lab jwk-lab" data-work="jwk-rsa">
    <LabHeading label="Signature bench" title="Check what the public key can establish">
      A private key signs one fictional report envelope. Run verification with all three evidence configurations. This diagram models the operations and never generates key material.
    </LabHeading>
    <Switcher label="Verification fixture" options={choices} value={active} onChange={v=>{setActive(v);setRan(false);report()}}/>
    <TechnicalPath label="Signature lifecycle" nodes={[
      {id:'issuer',label:'Issuer',value:'Private key signs',icon:KeyRound,tone:'identity'},
      {id:'document',label:'Signed envelope',value:active==='changed'?'Different content':'Original content',icon:FileKey2,tone:'quiet'},
      {id:'verification',label:'Verifier',value:ran?current.result:active==='different'?'Unrelated public key':'Matching public key',icon:ShieldCheck,tone:!ran?'quiet':active==='approved'?'trusted':'rejected',boundary:true},
    ]}/>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,active])];setSeen(next);setRan(true);report(next.length===choices.length)
    }}>Run signature check</button>
    {ran&&<Feedback title={current.result} tone={active==='approved'?'trusted':'pending'}>
      {active==='approved'?'The known key verifies the signed bytes. Time, issuer and audience still need validation.':'The signature does not validate with these inputs. No trusted claims are produced.'}
    </Feedback>}
  </div>
}

const keys=[
  {id:'previous',label:'Signing key R1',kid:'reports-r1',alg:'RS256',use:'sig'},
  {id:'next',label:'Signing key R2',kid:'reports-r2',alg:'RS256',use:'sig'},
  {id:'other',label:'Encryption key E1',kid:'reports-e1',alg:'RSA-OAEP-256',use:'enc'},
] as const
export function PublicSetInspector({report}:Activity) {
  const [active,setActive]=useState<(typeof keys)[number]['id']>('previous')
  const [checked,setChecked]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const row=keys.find(key=>key.id===active)!
  const matches=row.kid==='reports-r2'&&row.use==='sig'
  return <div className="mx-canvas browser-boundary-lab token-lab jwk-lab" data-work="jwk-inspect">
    <LabHeading label="Public key directory" title="Resolve a key candidate inside the trusted set">
      The fixture header requests reports-r2 and the verifier allows RS256 signing keys. Inspect all three records from the configured issuer before reviewing the candidate.
    </LabHeading>
    <div className="token-record"><code>Trusted source · https://auth.example.test/keys</code><p>Header metadata · kid reports-r2 · alg RS256</p></div>
    <Switcher label="Published JWK" options={keys} value={active} onChange={v=>{setActive(v);setChecked(false);report()}}/>
    <dl className="token-ledger">
      <div><dt>Selection metadata</dt><dd>{row.kid} · RSA · {row.alg} · {row.use}</dd></div>
      <div><dt>Public parameters</dt><dd>Modulus n and exponent e · illustrative values omitted</dd></div>
    </dl>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,active])];setSeen(next);setChecked(true);report(next.length===keys.length)
    }}>Check key eligibility</button>
    {checked&&<Feedback title={matches?'Eligible verification key':'Candidate ineligible'} tone={matches?'trusted':'pending'}>
      {matches?'Selection only supplies a candidate. The signature must still verify.':'The candidate must match the key ID, expected use and accepted algorithm. Public key material alone confers no issuer trust.'}
    </Feedback>}
  </div>
}

const lookups=[{id:'warm',label:'Fresh matching key'},{id:'stale',label:'Stale set missing R2'},{id:'unknown',label:'Unknown key ID'}] as const
export function KeyCacheTrace({report}:Activity) {
  const [state,setState]=useState<(typeof lookups)[number]['id']>('warm')
  const [endpoint,setEndpoint]=useState(true)
  const [ran,setRan]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const outcome=state==='warm'?'Warm cache verified signature':!endpoint?'Verification unavailable':state==='unknown'?'Key unknown after refresh':'Refresh supplied matching key'
  return <div className="mx-canvas browser-boundary-lab token-lab jwk-lab" data-work="jwk-cache">
    <LabHeading label="Cache trace" title="Watch where lookup depends on the endpoint">
      This policy accepts a fresh matching key and attempts one trusted refresh on a miss or stale set. Compare a hit, a recovered miss, an unknown key and endpoint unavailability.
    </LabHeading>
    <Switcher label="Consumer key state" options={lookups} value={state} onChange={v=>{setState(v);setRan(false);report()}}/>
    <label><input type="checkbox" checked={endpoint} onChange={e=>{setEndpoint(e.currentTarget.checked);setRan(false);report()}}/> Trusted endpoint reachable</label>
    <TechnicalPath label="Key lookup stages" nodes={[
      {id:'cache',label:'Consumer cache',value:state==='warm'?'Matching R2 key':state==='stale'?'R1 only, stale':'Requested ID not present',icon:Database,tone:'identity'},
      {id:'endpoint',label:'Trusted key set',value:ran?(state==='warm'?'No refresh needed':endpoint?'Refresh returned R1 and R2':'Refresh failed'):'Pending',icon:Server,tone:ran&&state!=='warm'&&!endpoint?'rejected':'quiet',boundary:true},
      {id:'result',label:'Verifier',value:ran?outcome:'Awaiting a key',icon:ShieldCheck,tone:ran&&state!=='unknown'&&(endpoint||state==='warm')?'trusted':'quiet'},
    ]}/>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,outcome])];setSeen(next);setRan(true);report(next.length===4)
    }}>Resolve verification key</button>
    {ran&&<Feedback title={outcome} tone={state==='warm'||state==='stale'&&endpoint?'trusted':'pending'}>
      {state==='warm'?'A fresh matching key avoids a source lookup under this policy.':'Verify or withhold acceptance using the configured trusted source exclusively.'}
    </Feedback>}
  </div>
}

export function RotationTimeline({report}:Activity) {
  const [publish,setPublish]=useState(5)
  const [retire,setRetire]=useState(18)
  const [checked,setChecked]=useState(false)
  const safe=publish<=3&&retire>=21
  return <div className="mx-canvas browser-boundary-lab token-lab jwk-lab" data-work="jwk-timeline">
    <LabHeading label="Rollover calendar" title="Build an overlap window around the signing change">
      Signing switches at minute 5. Consumers need up to two minutes to acquire the published key. Earlier credentials may be accepted through minute 20, including clock tolerance.
    </LabHeading>
    <div className="jwk-timeline"><span>Minute 0 · schedule starts</span><span>Minute 5 · new signer activates</span><span>Minute 20 · final old-key acceptance</span></div>
    <fieldset className="token-controls"><legend>Schedule the key events</legend>
      <label htmlFor="jwk-publish">Publish R2 at minute {publish}</label>
      <input id="jwk-publish" type="range" min="0" max="8" value={publish} onChange={e=>{setPublish(e.currentTarget.valueAsNumber);setChecked(false);report()}}/>
      <label htmlFor="jwk-retire">Retire R1 at minute {retire}</label>
      <input id="jwk-retire" type="range" min="15" max="25" value={retire} onChange={e=>{setRetire(e.currentTarget.valueAsNumber);setChecked(false);report()}}/>
    </fieldset>
    <button type="button" className="primary-button" onClick={()=>{setChecked(true);report(safe)}}>Evaluate rotation schedule</button>
    {checked&&<Feedback title={safe?'Both key generations covered':'Rotation creates a verification gap'} tone={safe?'trusted':'pending'}>
      New key ready by minute {publish+2}. Old key retained through minute {retire-1}. Routine overlap and emergency trust withdrawal use different policies.
    </Feedback>}
  </div>
}

export function KeyIncidentReview({report}:Activity) {
  const [inspected,setInspected]=useState<string[]>([])
  const [policy,setPolicy]=useState(false)
  const [checked,setChecked]=useState(false)
  const complete=policy&&inspected.length===2
  return <div className="mx-canvas browser-boundary-lab token-lab jwk-lab token-case" data-work="jwk-incident">
    <LabHeading label="Rotation incident" title="Explain why two consumers disagree during an outage">
      The approved endpoint is offline. Inspect both verification states, then verify the response policy for matching, missing and incorrectly scoped credentials.
    </LabHeading>
    <div className="token-actions">{['Reports','Archive'].map(name=><button type="button" key={name} aria-pressed={inspected.includes(name)} onClick={()=>{
      setInspected([...new Set([...inspected,name])]);setChecked(false);report()
    }}>Inspect {name} cache</button>)}</div>
    <dl className="token-ledger">
      <div><dt>Reports · R2 requested</dt><dd>{inspected.includes('Reports')?'Fresh R2 key · can verify approved evidence':'Cache details hidden'}</dd></div>
      <div><dt>Archive · R2 requested</dt><dd>{inspected.includes('Archive')?'R1 only · cannot verify R2 while source is offline':'Cache details hidden'}</dd></div>
    </dl>
    <label><input type="checkbox" checked={policy} onChange={e=>{setPolicy(e.currentTarget.checked);setChecked(false);report()}}/> Preserve signature, issuer and audience checks and withhold unverified access</label>
    <button type="button" className="primary-button" onClick={()=>{setChecked(true);report(complete)}}>Run incident verification matrix</button>
    {checked&&<dl className="token-ledger">
      <div><dt>Reports · approved grant</dt><dd>{inspected.includes('Reports')&&policy?'Matching key and claim checks passed':'Insufficient verified evidence'}</dd></div>
      <div><dt>Archive · missing R2</dt><dd>{inspected.includes('Archive')?'Withhold until eligible key available':'Consumer cache not yet inspected'}</dd></div>
      <div><dt>Reports · audience mismatch</dt><dd>{policy?'Rejected before resource policy':'Independent claim policy unconfirmed'}</dd></div>
    </dl>}
    {checked&&<Feedback title={complete?'Outage policy verified':'Incident evidence incomplete'} tone={complete?'trusted':'pending'}>
      {complete?'Reports verifies a matching valid grant. Archive withholds access without the required key. A correctly signed but wrong-audience grant remains rejected at Reports.':'Both cache records and the independent verifier policy are needed before making an availability claim.'}
    </Feedback>}
  </div>
}
