import { useState } from 'react'
import { Fingerprint, KeyRound, Laptop, Server, ShieldCheck } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './browser-boundary-lab.css'
import './token-trust-lab.css'

type Activity = {report: ReportActivity}
const destinations = [{id:'reports',label:'Reports'},{id:'archive',label:'Archive'}] as const
type Destination = (typeof destinations)[number]['id']
const name = (id: Destination) => destinations.find(row=>row.id===id)!.label

export function IssuedGrantFlow({report}: Activity) {
  const [route,setRoute] = useState<Destination>('reports')
  const [step,setStep] = useState(0)
  const [seen,setSeen] = useState<string[]>([])
  const path = [
    {id:'issuer',label:'Auth service',value:'Issues Reports grant',icon:KeyRound},
    {id:'client',label:'Console client',value:'Presents the grant',icon:Laptop},
    {id:'service',label:name(route),value:route==='reports'?'Local verification passed':'Audience rejected',icon:ShieldCheck},
    {id:'resource',label:'Report policy',value:'Owner permitted',icon:Server},
  ]
  const end = route==='reports'?4:3
  return <div className="mx-canvas browser-boundary-lab token-lab" data-work="issued-flow">
    <LabHeading label="Credential journey" title="Follow a Reports grant to two different services">
      The console already has a short-lived Reports grant and both services have their trusted verifier material. Trace each destination and find the last responsible component.
    </LabHeading>
    <Switcher label="Request destination" options={destinations} value={route} onChange={id=>{setRoute(id);setStep(0);report()}}/>
    <TechnicalPath label="Issuance and request decisions" nodes={path.map((row,i)=>({
      ...row,value:i<step?row.value:step===end?'Skipped':'Pending',tone:i>=step?'quiet':route==='archive'&&i===2?'rejected':'identity',boundary:i===2,
    }))}/>
    <button type="button" className="primary-button" disabled={step===end} onClick={()=>{
      const nextStep=step+1
      const next=nextStep===end?[...new Set([...seen,route])]:seen
      setStep(nextStep);setSeen(next);report(next.length===2)
    }}>Advance credential journey</button>
    {step===end&&<Feedback title={route==='reports'?'Report access permitted':'Archive rejected the audience'} tone={route==='reports'?'trusted':'pending'}>
      Neither consumer makes an issuance request. Reports admits only the fictional owner after its own verification.
    </Feedback>}
  </div>
}

const modes=[{id:'shared',label:'Shared HMAC secret'},{id:'asymmetric',label:'Asymmetric signature'}] as const
export function SigningCapability({report}:Activity) {
  const [mode,setMode]=useState<(typeof modes)[number]['id']>('shared')
  const [seen,setSeen]=useState<string[]>([])
  const [checked,setChecked]=useState(false)
  const shared=mode==='shared'
  return <div className="mx-canvas browser-boundary-lab token-lab" data-work="issued-capability">
    <LabHeading label="Key custody ledger" title="Find which component can create accepted signatures">
      Compare both designs and review the exposure impact for material held by a resource service.
    </LabHeading>
    <Switcher label="Signing architecture" options={modes} value={mode} onChange={v=>{setMode(v);setChecked(false);report()}}/>
    <dl className="token-ledger">
      <div><dt>Auth service</dt><dd>{shared?'Shared secret · MAC creation and verification':'Private key · signing'}</dd></div>
      <div><dt>Resource services</dt><dd>{shared?'Same secret · verification and MAC creation':'Public key · verification only'}</dd></div>
    </dl>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,mode])];setSeen(next);setChecked(true);report(next.length===2)
    }}>Review resource key exposure</button>
    {checked&&<Feedback title={shared?'Signing capability is exposed':'Public material carries no signing capability'} tone={shared?'pending':'trusted'}>
      {shared?'Treat disclosure as loss of trust for that shared key and coordinate replacement.':'The public key still requires integrity-protected distribution and an issuer binding. The signature protects integrity and authenticity, while confidentiality is separate.'}
    </Feedback>}
  </div>
}

export function VerificationKeyHandoff({report}:Activity) {
  const [published,setPublished]=useState(false)
  const [activated,setActivated]=useState(false)
  const [checked,setChecked]=useState(false)
  return <div className="mx-canvas browser-boundary-lab token-lab" data-work="issued-handoff">
    <LabHeading label="Rollout sequence" title="Make the next verification key available before signing">
      This fixture switches one issuer to the next key. Publish via the trusted channel first, keep the old verification key for outstanding grants, then validate the new one.
    </LabHeading>
    <TechnicalPath label="Key distribution lifecycle" nodes={[
      {id:'publish',label:'Trusted provision',value:published?'Next public key ready':'Consumers have old key only',icon:KeyRound,tone:published?'trusted':'quiet'},
      {id:'sign',label:'Issuer signing',value:activated?'Next private key':'Current private key',icon:Fingerprint,tone:activated?'identity':'quiet',boundary:true},
      {id:'verify',label:'Resource verification',value:activated&&!published?'Verification unavailable':activated?'Old and new keys available':'Current grants verified',icon:ShieldCheck,tone:activated&&!published?'rejected':'quiet'},
    ]}/>
    <div className="token-actions">
      <button type="button" aria-pressed={published} onClick={()=>{setPublished(!published);setChecked(false);report()}}>Provision next public key</button>
      <button type="button" aria-pressed={activated} onClick={()=>{setActivated(!activated);setChecked(false);report()}}>Activate next signing key</button>
    </div>
    <button type="button" className="primary-button" onClick={()=>{setChecked(true);report(published&&activated)}}>Verify key handoff</button>
    {checked&&<Feedback title={published&&activated?'Key handoff verified':'Key handoff incomplete'} tone={published&&activated?'trusted':'pending'}>
      {activated&&!published?'The issuer switched before consumers had the matching trusted material. Consumers withhold acceptance.':'Retain verification material for valid earlier grants through their acceptance window.'}
    </Feedback>}
  </div>
}

const verdicts=[
  {id:'trusted',label:'Issuer and signature valid'},
  {id:'issuer',label:'Unexpected issuer'},
  {id:'signature',label:'Signature verification failed'},
] as const
export function ServiceTokenPolicy({report}:Activity) {
  const [destination,setDestination]=useState<Destination>('reports')
  const [evidence,setEvidence]=useState<(typeof verdicts)[number]['id']>('trusted')
  const [checked,setChecked]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const outcome=evidence==='signature'?'Signature rejected':evidence==='issuer'?'Issuer rejected':destination==='archive'?'Audience rejected':'Credential accepted'
  return <div className="mx-canvas browser-boundary-lab token-lab" data-work="issued-policy">
    <LabHeading label="Consumer policy" title="Separate the signature from the accepting service’s contract">
      The grants are in their time window and carry the same Reports audience. Inspect what the configured consumer accepts and rejects.
    </LabHeading>
    <Switcher label="Consumer" options={destinations} value={destination} onChange={v=>{setDestination(v);setChecked(false);report()}}/>
    <Switcher label="Credential evidence" options={verdicts} value={evidence} onChange={v=>{setEvidence(v);setChecked(false);report()}}/>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,outcome])];setSeen(next);setChecked(true);report(next.length===4)
    }}>Evaluate consumer policy</button>
    {checked&&<Feedback title={outcome} tone={outcome==='Credential accepted'?'trusted':'pending'}>
      {name(destination)} accepts credentials only from the configured issuer, with verified signatures and its expected audience. Resource permissions are checked after these conditions.
    </Feedback>}
  </div>
}

const safeguards=['Keep signing private to Auth','Use trusted public verification material','Require expected issuer and audience','Check current resource ownership'] as const
export function DistributedGrantReview({report}:Activity) {
  const [enabled,setEnabled]=useState<string[]>([])
  const [checked,setChecked]=useState(false)
  const ready=enabled.length===safeguards.length
  return <div className="mx-canvas browser-boundary-lab token-lab token-case" data-work="issued-final">
    <LabHeading label="Rollout review" title="Prove both authentication and resource authorization">
      Complete the rollout review. Signing and verification have separate owners, and credential validity alone does not grant access to the record.
    </LabHeading>
    <fieldset className="token-controls"><legend>Review gates</legend>
      {safeguards.map(label=><label key={label}><input type="checkbox" checked={enabled.includes(label)} onChange={e=>{
        setEnabled(e.currentTarget.checked?[...enabled,label]:enabled.filter(item=>item!==label));setChecked(false);report()
      }}/>{label}</label>)}
    </fieldset>
    <button type="button" className="primary-button" onClick={()=>{setChecked(true);report(ready)}}>Run distributed validation review</button>
    {checked&&<dl className="token-ledger">
      <div><dt>Owner at Reports</dt><dd>{ready?'Admitted after verification and ownership check':'Rollout evidence incomplete'}</dd></div>
      <div><dt>Unexpected issuer or audience</dt><dd>{enabled.includes(safeguards[2])?'Rejected before record policy':'Credential policy unconfirmed'}</dd></div>
      <div><dt>Verified non-owner</dt><dd>{enabled.includes(safeguards[3])?'Denied by record policy':'Ownership enforcement unconfirmed'}</dd></div>
    </dl>}
    {checked&&<Feedback title={ready?'Distributed validation verified':'Rollout evidence incomplete'} tone={ready?'trusted':'pending'}>
      {ready?'The owner proceeds, the valid non-owner is denied, and credentials for the wrong issuer or service fail verification policy.':'The rollout fails review without explicit signing custody, trusted verification, claim checks and an independent ownership decision.'}
    </Feedback>}
  </div>
}
