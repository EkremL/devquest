import { useState } from 'react'
import { Fingerprint, Network, Server } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './browser-boundary-lab.css'
import './routing-trust-lab.css'
import './identity-platform-lab.css'

type Activity={report:ReportActivity}
const lifecycle=[
  {id:'created',label:'Create pending account',sign:'Activation required',session:'None established',token:'None issued'},
  {id:'active',label:'Activate and sign in',sign:'Allowed by provider',session:'Active',token:'Can verify within lifetime'},
  {id:'membership',label:'Remove report membership',sign:'Still eligible for login',session:'Active',token:'Unchanged bytes · Reports denies current permission'},
  {id:'disabled',label:'Disable account',sign:'Denied',session:'Ended by this fixture policy',token:'May still verify locally before expiry'},
  {id:'retired',label:'Retire after acceptance window',sign:'Denied',session:'None active',token:'Previously issued grant expired'},
] as const
export function AccountLifecycleBench({report}:Activity) {
  const [step,setStep]=useState(-1)
  const current=lifecycle[step]
  const next=lifecycle[step+1]
  return <div className="mx-canvas browser-boundary-lab routing-lab platform-lab" data-work="platform-lifecycle">
    <LabHeading label="Lifecycle console" title="Follow what changes after each account action">
      This fictional policy ends provider sessions on disable. Reports validates existing credentials locally and checks current membership for every operation.
    </LabHeading>
    <ol className="platform-timeline">{lifecycle.map((row,i)=><li key={row.id} data-reached={i<=step}>{row.label}</li>)}</ol>
    <dl className="routing-ledger">
      <div><dt>New authentication</dt><dd>{current?.sign??'Awaiting account creation'}</dd></div>
      <div><dt>Provider session</dt><dd>{current?.session??'None established'}</dd></div>
      <div><dt>Existing access token</dt><dd>{current?.token??'None issued'}</dd></div>
    </dl>
    <div className="platform-actions">
      <button type="button" className="primary-button" disabled={!next} onClick={()=>{const n=step+1;setStep(n);report(n===lifecycle.length-1)}}>{next?.label??'Lifecycle trace complete'}</button>
      {step>=0&&<button type="button" onClick={()=>{setStep(-1);report()}}>Restart account trace</button>}
    </div>
    {current&&<Feedback title={step===lifecycle.length-1?'Account retirement verified':current.label} tone={step>=3?'pending':'identity'}>
      Provider state, credential validity and current application membership answer different questions.
    </Feedback>}
  </div>
}

const sources=[
  {id:'local',label:'Realm-managed account',source:'Realm user store',link:'Resolve the local user',result:'Realm identity resolved'},
  {id:'directory',label:'Corporate directory',source:'Approved directory store',link:'Map the directory identity under storage policy',result:'Federated directory identity resolved'},
  {id:'social',label:'Established external link',source:'Trusted external issuer',link:'Find the verified issuer and subject link',result:'Brokered identity resolved'},
  {id:'collision',label:'Unlinked profile with same email',source:'Trusted external issuer',link:'Require verified account linking',result:'Account linking withheld'},
  {id:'unavailable',label:'Required directory unavailable',source:'Directory cannot respond',link:'No independent evidence for new login',result:'New login withheld'},
] as const
export function IdentityPlatformExplorer({report}:Activity) {
  const [source,setSource]=useState<(typeof sources)[number]['id']>('local')
  const [ran,setRan]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const row=sources.find(s=>s.id===source)!
  const denied=source==='collision'||source==='unavailable'
  return <div className="mx-canvas browser-boundary-lab routing-lab platform-lab" data-work="platform-trust">
    <LabHeading label="Identity source explorer" title="Trace which authority establishes an account">
      Console and Reports are registered clients in a fictional realm. Compare the realm store, directory federation and an upstream sign-in broker. Reports owns its resource policy.
    </LabHeading>
    <Switcher label="Identity source" options={sources} value={source} onChange={v=>{setSource(v);setRan(false);report()}}/>
    <TechnicalPath label="Central identity relationships" nodes={[
      {id:'src',label:'Upstream or local identity',icon:Fingerprint,value:row.source,tone:'identity'},
      {id:'provider',label:'Central provider',icon:Network,value:ran?row.link:'Verify mapping first',tone:ran&&denied?'rejected':'quiet',boundary:true},
      {id:'clients',label:'Console and Reports',icon:Server,value:ran?(denied?'No new session established':'Accept central provider according to client contract'):'Pending',tone:ran&&!denied?'trusted':'quiet'},
    ]}/>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,source])];setSeen(next);setRan(true);report(next.length===sources.length)
    }}>Resolve identity source</button>
    {ran&&<Feedback title={row.result} tone={denied?'pending':'trusted'}>
      A profile email does not prove continuity of an external account. The broker and directory integration rely on different contracts.
    </Feedback>}
  </div>
}

const populations=[{id:'staff',label:'Staff account'},{id:'admin',label:'Privileged administrator'}] as const
export function AuthenticationPolicyBench({report}:Activity) {
  const [population,setPopulation]=useState<(typeof populations)[number]['id']>('staff')
  const [password,setPassword]=useState(false)
  const [factor,setFactor]=useState(false)
  const [recovery,setRecovery]=useState(false)
  const [ran,setRan]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const verdict=!password?'Password policy unresolved':population==='admin'&&!factor?'Administrator factor missing':population==='admin'&&!recovery?'Recovery policy unresolved':population==='admin'?'Administrator policy verified':'Staff policy verified'
  return <div className="mx-canvas browser-boundary-lab routing-lab platform-lab" data-work="platform-policy">
    <LabHeading label="Authentication policy bench" title="Configure and verify protection by population">
      This organization requires the password baseline for both populations. Administrators also need a phishing-resistant factor and verified recovery. Compare both passing policies and diagnose a missing factor.
    </LabHeading>
    <Switcher label="User population" options={populations} value={population} onChange={v=>{setPopulation(v);setRan(false);report()}}/>
    <fieldset className="routing-controls"><legend>Configured evidence</legend>
      <label><input type="checkbox" checked={password} onChange={e=>{setPassword(e.currentTarget.checked);setRan(false);report()}}/> Screen new passwords against the blocklist and length policy</label>
      <label><input type="checkbox" checked={factor} onChange={e=>{setFactor(e.currentTarget.checked);setRan(false);report()}}/> Enroll an approved phishing-resistant factor</label>
      <label><input type="checkbox" checked={recovery} onChange={e=>{setRecovery(e.currentTarget.checked);setRan(false);report()}}/> Verify recovery and enrollment ownership</label>
    </fieldset>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,verdict])];setSeen(next);setRan(true)
      report(next.includes('Staff policy verified')&&next.includes('Administrator factor missing')&&next.includes('Administrator policy verified'))
    }}>Evaluate authentication policy</button>
    {ran&&<Feedback title={verdict} tone={verdict.endsWith('verified')?'trusted':'pending'}>
      Enrollment and recovery are part of operating a factor. MFA does not enforce resource permissions or protect every already-issued credential.
    </Feedback>}
  </div>
}

const strategies=[
  {id:'custom',label:'Custom identity implementation',build:'Design and implement lifecycle, MFA and federation',ops:'Operate issuer, patch dependencies, and maintain protocol specialists'},
  {id:'self',label:'Self-hosted established provider',build:'Configure features and integrate clients',ops:'Own platform patches, upgrades, availability, backups and incident response'},
  {id:'managed',label:'Managed provider',build:'Validate supported features, residency and contractual requirements',ops:'Provider operates platform under contract. Customer owns tenant settings and app policy.'},
] as const
export function IdentityStrategyBench({report}:Activity) {
  const [strategy,setStrategy]=useState<(typeof strategies)[number]['id']>('custom')
  const [operations,setOperations]=useState(false)
  const [vendor,setVendor]=useState(false)
  const [specialists,setSpecialists]=useState(false)
  const [ran,setRan]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const item=strategies.find(row=>row.id===strategy)!
  const suitable=strategy==='custom'?operations&&specialists:strategy==='self'?operations:vendor
  return <div className="mx-canvas browser-boundary-lab routing-lab platform-lab" data-work="platform-strategy">
    <LabHeading label="Responsibility comparison" title="Compare implementation and ongoing ownership">
      Evaluate each strategy against this organization’s requirements. A viable option still needs an availability plan and independent business authorization.
    </LabHeading>
    <Switcher label="Identity platform strategy" options={strategies} value={strategy} onChange={v=>{setStrategy(v);setRan(false);report()}}/>
    <dl className="routing-ledger"><div><dt>Before launch</dt><dd>{item.build}</dd></div><div><dt>After launch</dt><dd>{item.ops}</dd></div></dl>
    <fieldset className="routing-controls"><legend>Organizational capacity and evidence</legend>
      <label><input type="checkbox" checked={operations} onChange={e=>{setOperations(e.currentTarget.checked);setRan(false);report()}}/> Staff platform operations and patch response</label>
      <label><input type="checkbox" checked={vendor} onChange={e=>{setVendor(e.currentTarget.checked);setRan(false);report()}}/> Confirm managed feature, residency and recovery evidence</label>
      <label><input type="checkbox" checked={specialists} onChange={e=>{setSpecialists(e.currentTarget.checked);setRan(false);report()}}/> Staff long-term identity protocol engineering</label>
    </fieldset>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,strategy])];setSeen(next);setRan(true);report(next.length===strategies.length)
    }}>Compare operating evidence</button>
    {ran&&<Feedback title={suitable?'Candidate meets this capacity screen':'Required capability unverified'} tone={suitable?'trusted':'pending'}>
      {suitable?'Continue to availability, incident recovery and application policy review.':'Collect evidence or select an operating model whose requirements the organization can meet.'}
    </Feedback>}
  </div>
}

const controls=['Verify managed MFA, lifecycle and recovery requirements','Assign tenant administration and incident response','Keep current business authorization at each API'] as const
export function IdentityPlatformReview({report}:Activity) {
  const [strategy,setStrategy]=useState<(typeof strategies)[number]['id']>('custom')
  const [chosen,setChosen]=useState<string[]>([])
  const [ran,setRan]=useState(false)
  const complete=strategy==='managed'&&chosen.length===controls.length
  return <div className="mx-canvas browser-boundary-lab routing-lab platform-lab routing-case" data-work="platform-final">
    <LabHeading label="Architecture decision" title="Approve an identity platform with explicit owners">
      The team needs centralized lifecycle and MFA. It cannot staff identity-platform maintenance. The fictional managed option has documented residency and support for the required features.
    </LabHeading>
    <Switcher label="Architecture candidate" options={strategies} value={strategy} onChange={v=>{setStrategy(v);setRan(false);report()}}/>
    <fieldset className="routing-controls"><legend>Ownership and verification</legend>{controls.map(label=><label key={label}><input type="checkbox" checked={chosen.includes(label)} onChange={e=>{
      setChosen(e.currentTarget.checked?[...chosen,label]:chosen.filter(item=>item!==label));setRan(false);report()
    }}/>{label}</label>)}</fieldset>
    <button type="button" className="primary-button" onClick={()=>{setRan(true);report(complete)}}>Run platform decision review</button>
    {ran&&<dl className="routing-ledger">
      <div><dt>Platform maintenance</dt><dd>{strategy==='managed'?'Provider under its agreement':'Staffing gap for this organization'}</dd></div>
      <div><dt>Tenant and incident duties</dt><dd>{chosen.includes(controls[1])?'Assigned to application organization':'Accountability unresolved'}</dd></div>
      <div><dt>Authenticated non-owner</dt><dd>{chosen.includes(controls[2])?'Denied by the resource':'Resource enforcement unverified'}</dd></div>
    </dl>}
    {ran&&<Feedback title={complete?'Platform decision verified':'Platform decision incomplete'} tone={complete?'trusted':'pending'}>
      This decision follows the organization’s documented constraints. It can change when operational and compliance requirements change.
    </Feedback>}
  </div>
}
