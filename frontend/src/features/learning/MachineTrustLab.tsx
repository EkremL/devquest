import { useState } from 'react'
import { Fingerprint, KeyRound, Server, ShieldCheck } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './browser-boundary-lab.css'
import './routing-trust-lab.css'
import './machine-trust-lab.css'

type Activity = {report: ReportActivity}
const flows=[
  {id:'batch',label:'Scheduled report refresh',caller:'Reporting worker',context:'Assigned reports.refresh service permission',result:'Service-owned operation verified',end:4},
  {id:'user',label:'API request on behalf of a user',caller:'Report API',context:'Authorized actor, user delegation and ownership',result:'Delegated operation verified',end:4},
  {id:'missing',label:'API request without user delegation',caller:'Report API',context:'User delegation unavailable',result:'User-scoped operation withheld',end:3},
] as const
export function WorkloadBoundaryBench({report}: Activity) {
  const [active,setActive]=useState<(typeof flows)[number]['id']>('batch')
  const [step,setStep]=useState(0)
  const [seen,setSeen]=useState<string[]>([])
  const flow=flows.find(f=>f.id===active)!
  const nodes=[
    {id:'actor',label:flow.caller,value:'Deployment assigned a machine account',icon:Server},
    {id:'auth',label:'Auth service',value:'Issues an API-bound service credential',icon:KeyRound},
    {id:'resource',label:'Reports resource policy',value:flow.context,icon:ShieldCheck},
    {id:'effect',label:'Protected resource',value:'Modeled operation recorded',icon:Fingerprint},
  ]
  return <div className="mx-canvas browser-boundary-lab routing-lab machine-lab" data-work="machine-boundaries">
    <LabHeading label="Workload execution trace" title="Follow the authority a workload actually carries">
      Compare the worker’s scheduled operation with two API delegation cases. The service principal is authenticated in every fixture. Only the context required by each operation can authorize it.
    </LabHeading>
    <Switcher label="Workload activity" options={flows} value={active} onChange={v=>{setActive(v);setStep(0);report()}}/>
    <TechnicalPath label="Machine identity and resource decisions" nodes={nodes.map((node,i)=>({
      ...node,value:i<step?node.value:step===flow.end?'Skipped':'Pending',tone:i>=step?'quiet':active==='missing'&&i===2?'rejected':'identity',boundary:i===2,
    }))}/>
    <button type="button" className="primary-button" disabled={step===flow.end} onClick={()=>{
      const nextStep=step+1
      const next=nextStep===flow.end?[...new Set([...seen,active])]:seen
      setStep(nextStep);setSeen(next);report(next.length===flows.length)
    }}>Advance workload trace</button>
    {step===flow.end&&<Feedback title={flow.result} tone={active==='missing'?'pending':'trusted'}>
      The workload is the calling principal. User delegation is independently verified and required only for the user-scoped operation.
    </Feedback>}
  </div>
}

const mechanisms=[
  {id:'key',label:'API key',source:'Provisioned secret with service inventory',proof:'Lookup approved key and map its owning service',life:'Store, rotate and revoke explicitly'},
  {id:'client',label:'OAuth client credentials',source:'Registered confidential client authenticates at token endpoint',proof:'Resource verifies the resulting access token',life:'Rotate client authentication material and limit issued grants'},
  {id:'signed',label:'Signed service token',source:'Approved issuer signs a short-lived credential',proof:'Verify signature, issuer, time, purpose and audience',life:'Rotate signing keys and maintain verifier material'},
  {id:'peer',label:'Mutual TLS',source:'Trust roots and peer certificates provisioned',proof:'Both endpoints authenticate peers during TLS',life:'Manage certificate renewal, key custody and trust policy'},
  {id:'workload',label:'Workload identity',source:'Attested workload receives managed identity evidence',proof:'Verify the evidence format and configured trust domain',life:'Control issuance, renewal and trust bundles'},
] as const
export function MachineCredentialBoard({report}: Activity) {
  const [active,setActive]=useState<(typeof mechanisms)[number]['id']>('key')
  const [checked,setChecked]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const item=mechanisms.find(m=>m.id===active)!
  return <div className="mx-canvas browser-boundary-lab routing-lab machine-lab" data-work="machine-mechanisms">
    <LabHeading label="Credential inventory" title="Compare acquisition, proof and renewal">
      Inspect all five mechanisms. Passing authentication identifies a workload under its own trust contract. Resource policy still controls access.
    </LabHeading>
    <Switcher label="Machine credential mechanism" options={mechanisms} value={active} onChange={v=>{setActive(v);setChecked(false);report()}}/>
    <dl className="routing-ledger"><div><dt>Acquire</dt><dd>{item.source}</dd></div><div><dt>Verify</dt><dd>{item.proof}</dd></div><div><dt>Maintain</dt><dd>{item.life}</dd></div></dl>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,active])];setSeen(next);setChecked(true);report(next.length===mechanisms.length)
    }}>Record credential boundary</button>
    {checked&&<Feedback title="Credential boundary recorded" tone="identity">
      {seen.length} of 5 mechanisms reviewed. {active==='client'?'Client authentication at the issuer is separate from presenting the issued grant.':'The configured verifier establishes identity under the chosen mechanism.'}
    </Feedback>}
  </div>
}

const peerCases=[
  {id:'good',label:'Expected trusted peer',result:'Peer and permission verified'},
  {id:'trust',label:'Issuer outside trust policy',result:'Peer authentication rejected'},
  {id:'name',label:'Unexpected peer identity',result:'Peer identity rejected'},
  {id:'time',label:'Certificate outside validity',result:'Certificate validity rejected'},
  {id:'scope',label:'Trusted peer without permission',result:'Authenticated service denied'},
] as const
export function MutualPeerInspector({report}: Activity) {
  const [active,setActive]=useState<(typeof peerCases)[number]['id']>('good')
  const [checked,setChecked]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const authenticated=active==='good'||active==='scope'
  const item=peerCases.find(row=>row.id===active)!
  return <div className="mx-canvas browser-boundary-lab routing-lab machine-lab" data-work="machine-peer">
    <LabHeading label="Mutual peer inspector" title="Separate certificate validity from operation permission">
      The client validates the server in all fixtures. The server then checks the client certificate chain, time and expected service identity. This conceptual trace performs no TLS handshakes.
    </LabHeading>
    <Switcher label="Certificate evidence" options={peerCases} value={active} onChange={v=>{setActive(v);setChecked(false);report()}}/>
    <dl className="routing-ledger">
      <div><dt>Server proof</dt><dd>Expected server validated</dd></div>
      <div><dt>Client proof</dt><dd>{!checked?'Awaiting policy':authenticated?'Authenticated worker':item.result}</dd></div>
      <div><dt>Application decision</dt><dd>{!checked?'Pending':!authenticated?'Skipped':active==='scope'?'Denied by service permissions':'Operation permitted'}</dd></div>
    </dl>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,active])];setSeen(next);setChecked(true);report(next.length===peerCases.length)
    }}>Evaluate peer evidence</button>
    {checked&&<Feedback title={item.result} tone={active==='good'?'trusted':'pending'}>Mutual peer authentication establishes the channel identities under the configured trust policy. Resource permissions remain separate.</Feedback>}
  </div>
}

const retirements=[{id:'early',label:'Retire before last client switches'},{id:'overlap',label:'Retire after verified cutover'}] as const
const lifetimes=[{id:'static',label:'Static managed secret'},{id:'short',label:'Short-lived workload assertion'}] as const
export function MachineRotationBench({report}: Activity) {
  const [retire,setRetire]=useState<(typeof retirements)[number]['id']>('early')
  const [style,setStyle]=useState<(typeof lifetimes)[number]['id']>('static')
  const [checked,setChecked]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const result=retire==='early'?'A stale client loses access':style==='short'?'Renewal policy and cutover verified':'Static secret cutover verified'
  return <div className="mx-canvas browser-boundary-lab routing-lab machine-lab" data-work="machine-rotation">
    <LabHeading label="Credential lifecycle" title="Keep verified callers working through planned rotation">
      The last worker switches at minute 5. Compare premature retirement with verified cutover under both credential lifecycles. Emergency trust withdrawal follows a separate incident decision.
    </LabHeading>
    <Switcher label="Credential lifecycle" options={lifetimes} value={style} onChange={v=>{setStyle(v);setChecked(false);report()}}/>
    <Switcher label="Previous binding retirement" options={retirements} value={retire} onChange={v=>{setRetire(v);setChecked(false);report()}}/>
    <ol className="machine-schedule">
      <li>Issue and stage replacement</li><li>Last worker switches at minute 5</li><li>{retire==='early'?'Retirement was scheduled at minute 3':'Confirm replacement, then retire at minute 6'}</li>
    </ol>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,result])];setSeen(next);setChecked(true);report(next.length===3)
    }}>Check lifecycle evidence</button>
    {checked&&<Feedback title={result} tone={retire==='early'?'pending':'trusted'}>
      {style==='static'?'Confirm callers are using the replacement and remove obsolete shared material.':'The fixture renews before expiry through its issuer. Monitor renewal and keep the identity platform’s trust and key lifecycle managed.'}
    </Feedback>}
  </div>
}

const policies=['Allow the worker to refresh reports','Require user delegation for API-owned user requests','Keep administrative writes outside both grants'] as const
export function WorkloadPermissionReview({report}: Activity) {
  const [chosen,setChosen]=useState<string[]>([])
  const [checked,setChecked]=useState(false)
  const complete=chosen.length===policies.length
  return <div className="mx-canvas browser-boundary-lab routing-lab machine-lab routing-case" data-work="machine-final">
    <LabHeading label="Service permissions matrix" title="Approve one background operation and one delegated operation">
      Both services authenticate correctly. Assign the smallest policy that preserves the intended operations and denies unrelated work.
    </LabHeading>
    <fieldset className="routing-controls"><legend>Grant boundaries</legend>{policies.map(label=><label key={label}><input type="checkbox" checked={chosen.includes(label)} onChange={e=>{
      setChosen(e.currentTarget.checked?[...chosen,label]:chosen.filter(item=>item!==label));setChecked(false);report()
    }}/>{label}</label>)}</fieldset>
    <button type="button" className="primary-button" onClick={()=>{setChecked(true);report(complete)}}>Run service policy review</button>
    {checked&&<dl className="routing-ledger">
      <div><dt>Scheduled refresh</dt><dd>{chosen.includes(policies[0])?'Permitted for assigned worker':'Required grant missing'}</dd></div>
      <div><dt>Request without user delegation</dt><dd>{chosen.includes(policies[1])?'Denied by user-context policy':'Delegation enforcement unverified'}</dd></div>
      <div><dt>Administrative write</dt><dd>{chosen.includes(policies[2])?'Outside machine grants':'Least privilege unverified'}</dd></div>
    </dl>}
    {checked&&<Feedback title={complete?'Service policy verified':'Service policy incomplete'} tone={complete?'trusted':'pending'}>Validate the service identity first. Then check the operation permission and apply any separate required user authority.</Feedback>}
  </div>
}
