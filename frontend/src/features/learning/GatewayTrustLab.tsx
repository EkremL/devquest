import { useState } from 'react'
import { Fingerprint, Network, Server, ShieldCheck } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './browser-boundary-lab.css'
import './routing-trust-lab.css'

type Activity = {report: ReportActivity}
const fixtures = [
  {id:'missing',label:'No verified credential',end:1,result:'Authentication stopped the request'},
  {id:'route',label:'Verified caller without route permission',end:2,result:'Gateway policy denied the route'},
  {id:'record',label:'Route allowed for a non-owner',end:3,result:'Resource policy denied the record'},
  {id:'owner',label:'Route allowed for the owner',end:4,result:'Protected operation permitted'},
] as const

export function EdgeDecisionTrace({report}: Activity) {
  const [active,setActive]=useState<(typeof fixtures)[number]['id']>('missing')
  const [step,setStep]=useState(0)
  const [seen,setSeen]=useState<string[]>([])
  const current=fixtures.find(fixture=>fixture.id===active)!
  const nodes=[
    {id:'identity',label:'Gateway identity',value:active==='missing'?'Verification failed':'Issuer and credential verified',icon:Fingerprint},
    {id:'route',label:'Gateway route policy',value:active==='route'?'Route permission absent':'Route permitted',icon:Network},
    {id:'record',label:'Reports policy',value:active==='record'?'Current ownership denied':'Current ownership confirmed',icon:ShieldCheck},
    {id:'effect',label:'Report operation',value:'Fictional read recorded',icon:Server},
  ]
  return <div className="mx-canvas browser-boundary-lab routing-lab" data-work="edge-trace">
    <LabHeading label="Ingress trace" title="Find the decision that ends each request">
      Auth already issued the fictional credential. Trace all four fixtures through the gateway and Reports. A read only occurs past both authorization gates.
    </LabHeading>
    <Switcher label="Request fixture" options={fixtures} value={active} onChange={v=>{setActive(v);setStep(0);report()}}/>
    <TechnicalPath label="Edge-to-resource execution" nodes={nodes.map((node,i)=>({
      ...node,value:i<step?node.value:step===current.end?'Skipped':'Pending',
      tone:i>=step?'quiet':i+1===current.end&&active!=='owner'?'rejected':'identity',boundary:i===2,
    }))}/>
    <button type="button" className="primary-button" disabled={step===current.end} onClick={()=>{
      const next=step+1
      const visited=next===current.end?[...new Set([...seen,active])]:seen
      setStep(next);setSeen(visited);report(visited.length===fixtures.length)
    }}>Advance gateway trace</button>
    {step===current.end&&<Feedback title={current.result} tone={active==='owner'?'trusted':'pending'}>
      The gateway checks the caller and route. Reports owns the business permission and only invokes the operation after both boundaries pass.
    </Feedback>}
  </div>
}

const records=[{id:'owned',label:'Current owner’s record'},{id:'other',label:'Another owner’s record'}] as const
export function RecordEnforcement({report}:Activity) {
  const [record,setRecord]=useState<(typeof records)[number]['id']>('owned')
  const [local,setLocal]=useState(false)
  const [checked,setChecked]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const result=!local?'Resource enforcement unverified':record==='owned'?'Owned operation verified':'Non-owner operation denied'
  return <div className="mx-canvas browser-boundary-lab routing-lab" data-work="edge-record">
    <LabHeading label="Authorization evidence" title="A route decision cannot determine record ownership">
      The gateway already allows this reader onto the report route. Add independent Reports enforcement and verify the owner and non-owner.
    </LabHeading>
    <Switcher label="Resource record" options={records} value={record} onChange={v=>{setRecord(v);setChecked(false);report()}}/>
    <label><input type="checkbox" checked={local} onChange={e=>{setLocal(e.currentTarget.checked);setChecked(false);report()}}/> Enforce current ownership at Reports</label>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,result])];setSeen(next);setChecked(true);report(next.length===3)
    }}>Compare authorization evidence</button>
    {checked&&<dl className="routing-ledger"><div><dt>Gateway</dt><dd>Route admitted</dd></div><div><dt>Resource</dt><dd>{!local?'No item-level decision demonstrated':record==='owned'?'Current owner confirmed':'Ownership condition failed'}</dd></div></dl>}
    {checked&&<Feedback title={result} tone={local?'trusted':'pending'}>The release needs independent record-level evidence for both outcomes.</Feedback>}
  </div>
}

const packets=[
  {id:'relay',label:'Relay to intended Reports',out:'Original credential unchanged',title:'Recipient contract satisfied'},
  {id:'audience',label:'Review Archive recipient',out:'Original Reports audience unchanged',title:'Audience mismatch withheld'},
  {id:'meta',label:'Review incoming identity metadata',out:'Discarded on ingress',title:'Caller metadata is not identity evidence'},
  {id:'trusted',label:'Review authenticated intermediary',out:'Verified subject only after origin and evidence validation',title:'Trusted context available'},
] as const
export function RelayProvenance({report}:Activity) {
  const [active,setActive]=useState<(typeof packets)[number]['id']>('relay')
  const [seen,setSeen]=useState<string[]>([])
  const [checked,setChecked]=useState(false)
  const item=packets.find(packet=>packet.id===active)!
  return <div className="mx-canvas browser-boundary-lab routing-lab" data-work="edge-provenance">
    <LabHeading label="Provenance inspector" title="Separate credential transport from trusted identity">
      This defensive fixture uses redacted categories only. Inspect every before-and-after record to see which evidence the consumer may use.
    </LabHeading>
    <Switcher label="Boundary record" options={packets} value={active} onChange={v=>{setActive(v);setChecked(false);report()}}/>
    <dl className="routing-ledger">
      <div><dt>Received evidence</dt><dd>{active==='meta'?'Untrusted identity metadata detected':active==='trusted'?'Approved peer and verified context required':'Verified Reports credential · value hidden'}</dd></div>
      <div><dt>Downstream treatment</dt><dd>{checked?item.out:'Awaiting provenance review'}</dd></div>
    </dl>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,active])];setSeen(next);setChecked(true);report(next.length===packets.length)
    }}>Inspect provenance</button>
    {checked&&<Feedback title={item.title} tone={active==='relay'||active==='trusted'?'trusted':'pending'}>
      Rebuild supported metadata at the boundary and validate required evidence at the destination. Relay leaves claims and permissions unchanged.
    </Feedback>}
  </div>
}

const outages=[{id:'ready',label:'Dependencies ready'},{id:'gateway',label:'No gateway replica ready'},{id:'resource',label:'Reports unavailable'}] as const
export function EdgeAvailability({report}: Activity) {
  const [active,setActive]=useState<(typeof outages)[number]['id']>('gateway')
  const [replica,setReplica]=useState(false)
  const [checked,setChecked]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const result=active==='resource'?'Reports still unavailable':active==='gateway'&&!replica?'Public route unavailable':'Public route can proceed'
  return <div className="mx-canvas browser-boundary-lab routing-lab" data-work="edge-availability">
    <LabHeading label="Dependency board" title="Restore ingress without weakening the trust boundary">
      This architecture exposes Reports only through the gateway. A ready redundant replica has the same controls. An existing client grant cannot make the route reachable.
    </LabHeading>
    <Switcher label="Availability fixture" options={outages} value={active} onChange={v=>{setActive(v);setChecked(false);report()}}/>
    <label><input type="checkbox" checked={replica} onChange={e=>{setReplica(e.currentTarget.checked);setChecked(false);report()}}/> Bring a redundant controlled gateway replica online</label>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,result])];setSeen(next);setChecked(true);report(next.length===3)
    }}>Evaluate public route</button>
    {checked&&<Feedback title={result} tone={result==='Public route can proceed'?'trusted':'pending'}>
      A separately approved internal workflow has its own authenticated and authorized contract. It is never a substitute for the public route.
    </Feedback>}
  </div>
}

const controls=[
  'Validate credentials and route permission at ingress',
  'Discard caller-supplied identity metadata',
  'Require verified recipient and resource authorization',
] as const
export function GatewayBoundaryReview({report}:Activity) {
  const [chosen,setChosen]=useState<string[]>([])
  const [checked,setChecked]=useState(false)
  const ready=chosen.length===controls.length
  return <div className="mx-canvas browser-boundary-lab routing-lab routing-case" data-work="edge-final">
    <LabHeading label="Gateway release review" title="Review the end-to-end boundary contract">
      Select the controls and run the outcome matrix. An owner should reach Reports only after both enforcement points have supplied their evidence.
    </LabHeading>
    <fieldset className="routing-controls"><legend>Required checks</legend>{controls.map(label=><label key={label}><input type="checkbox" checked={chosen.includes(label)} onChange={e=>{
      setChosen(e.currentTarget.checked?[...chosen,label]:chosen.filter(item=>item!==label));setChecked(false);report()
    }}/>{label}</label>)}</fieldset>
    <button type="button" className="primary-button" onClick={()=>{setChecked(true);report(ready)}}>Run gateway boundary review</button>
    {checked&&<dl className="routing-ledger">
      <div><dt>Verified owner</dt><dd>{ready?'Operation permitted':'Approval evidence incomplete'}</dd></div>
      <div><dt>Unverified metadata</dt><dd>{chosen.includes(controls[1])?'Removed before forwarding':'Boundary check missing'}</dd></div>
      <div><dt>Valid non-owner</dt><dd>{chosen.includes(controls[2])?'Denied at resource':'Resource enforcement unverified'}</dd></div>
    </dl>}
    {checked&&<Feedback title={ready?'Gateway contract verified':'Gateway review incomplete'} tone={ready?'trusted':'pending'}>A passing ingress result is one step in the full request contract.</Feedback>}
  </div>
}
