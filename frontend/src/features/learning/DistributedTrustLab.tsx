import { useState } from 'react'
import { ArrowRight, Fingerprint, KeyRound, Laptop2, Network, Server, ShieldCheck } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './browser-boundary-lab.css'
import './distributed-trust-lab.css'

type Activity = { report: ReportActivity }

const network = [
  {id:'client',label:'Console',role:'Client application',icon:Laptop2,detail:'Receives the issued access token and sends it only to its intended API. It neither issues credentials nor sets resource permissions.'},
  {id:'gateway',label:'Edge gateway',role:'Ingress and routing',icon:Network,detail:'Accepts protected traffic at the configured public entry point and routes it by destination. Resource policy is still enforced at the destination.'},
  {id:'auth',label:'Auth service',role:'Application token issuer',icon:KeyRound,detail:'Accepts confirmed upstream identity through an established integration, resolves application policy, and issues an audience-restricted credential.'},
  {id:'idp',label:'Employee IdP',role:'Identity provider',icon:Fingerprint,detail:'Authenticates the fictional employee and returns identity evidence to the auth service. In other deployments the IdP and token issuer can share a service.'},
  {id:'reports',label:'Reports service',role:'Consumer A',icon:Server,detail:'Verifies report credentials for its configured audience, applies report-specific access, and reads current ownership from its own records.'},
  {id:'archive',label:'Archive service',role:'Consumer B',icon:Server,detail:'Enforces its own audience and policy. A grant issued for Reports does not confer access to Archive.'},
] as const

export function DistributedRoles({report}:Activity) {
  const [active,setActive]=useState<(typeof network)[number]['id']>('client')
  const [seen,setSeen]=useState<string[]>([])
  const component=network.find(item=>item.id===active)!
  return <div className="mx-canvas browser-boundary-lab trust-lab" data-work="trust-roles">
    <LabHeading label="Architecture explorer" title="Who owns each security decision?">
      Inspect all six components. Credential issuance and protected API requests follow different paths in this fictional deployment.
    </LabHeading>
    <div className="trust-network">
      {[
        ['Sign-in dependency path', ['client','auth','idp']],
        ['Protected Reports request', ['client','gateway','reports']],
        ['Protected Archive request', ['client','gateway','archive']],
      ].map(([label,route],i)=>
        <section key={String(label)}><h4>{label}</h4>
          <div className="trust-lane">{network.filter(item=>route.includes(item.id)).map(({id,label,icon:Icon},j)=><div key={id}>
            {j>0&&<ArrowRight aria-hidden="true" size={16}/>}
            <button type="button" aria-label={label+(i>0&&id==='client'?(i===1?' on Reports path':' on Archive path'):i===2&&id==='gateway'?' on Archive path':'')} aria-pressed={active===id} onClick={()=>{
              const next=[...new Set([...seen,id])];setActive(id);setSeen(next);report(next.length===network.length)
            }}><Icon aria-hidden="true" size={18}/>{label}</button>
          </div>)}</div>
        </section>)}
    </div>
    <Feedback title={component.role} tone="identity">{component.detail} {seen.length} of 6 components inspected.</Feedback>
  </div>
}

const journeys=[
  {id:'sign',label:'Sign in',hops:['Console starts sign-in','Auth initiates identity check','IdP verifies account','Auth confirms result and returns grant'],outcome:'New credential issued'},
  {id:'reports',label:'Open Reports',hops:['Console presents Reports credential','Gateway routes to Reports','Reports verifies locally','Current report ownership checked'],outcome:'Reports policy permits fixture'},
  {id:'archive',label:'Review Archive contract',hops:['Console requires Archive audience','Gateway routes to Archive','Archive validates intended audience'],outcome:'Reports audience is outside Archive contract'},
] as const
export function CredentialRoute({report}:Activity) {
  const [active,setActive]=useState<(typeof journeys)[number]['id']>('sign')
  const [step,setStep]=useState(0)
  const [seen,setSeen]=useState<string[]>([])
  const selected=journeys.find(row=>row.id===active)!
  return <div className="mx-canvas browser-boundary-lab trust-lab" data-work="trust-route">
    <LabHeading label="Credential route tracer" title="Follow three independent execution paths">
      Advance each path to its terminal evidence. The two resource paths use local verification and assume the verifier is ready.
    </LabHeading>
    <Switcher label="Fictional journey" options={journeys} value={active} onChange={v=>{setActive(v);setStep(0);report()}}/>
    <ol className="trust-steps">{selected.hops.map((hop,i)=><li key={hop} data-active={i<step}>
      <span>{i+1}</span><strong>{hop}</strong><small>{i<step?'Observed':'Pending'}</small>
    </li>)}</ol>
    <button type="button" className="primary-button" disabled={step===selected.hops.length} onClick={()=>{
      const nextStep=step+1
      const next=nextStep===selected.hops.length?[...new Set([...seen,active])]:seen
      setStep(nextStep);setSeen(next);report(next.length===journeys.length)
    }}>Advance request route</button>
    {step===selected.hops.length&&<Feedback title={selected.outcome} tone={active==='archive'?'pending':'trusted'}>
      {active==='sign'?'The returned application grant depends on confirmed identity and issuer policy.':active==='reports'?'The auth service and IdP do not participate in this protected request.':'The accepting service requires an audience that names it under the deployed policy.'}
    </Feedback>}
  </div>
}

const policies=[{id:'local',label:'Local resource decision'},{id:'central',label:'Central policy decision'}] as const
export function PolicyPlacement({report}:Activity) {
  const [mode,setMode]=useState<(typeof policies)[number]['id']>('local')
  const [owner,setOwner]=useState(true)
  const [reachable,setReachable]=useState(true)
  const [ran,setRan]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const result=mode==='central'&&!reachable?'Policy dependency unavailable':owner?'Owner allowed':'Non-owner denied'
  return <div className="mx-canvas browser-boundary-lab trust-lab" data-work="trust-policy">
    <LabHeading label="Authorization placement" title="Choose who decides and who enforces">
      Both models use current ownership. The resource service enforces the result. Compare an owner, a non-owner and a missing central policy response.
    </LabHeading>
    <Switcher label="Ownership policy location" options={policies} value={mode} onChange={v=>{setMode(v);setRan(false);report()}}/>
    <div className="trust-switches">
      <label><input type="checkbox" checked={owner} onChange={e=>{setOwner(e.currentTarget.checked);setRan(false);report()}}/> Caller is current owner</label>
      <label><input type="checkbox" checked={reachable} onChange={e=>{setReachable(e.currentTarget.checked);setRan(false);report()}}/> Central policy service responds</label>
    </div>
    <button type="button" className="primary-button" onClick={()=>{
      const marker=mode+':'+result
      const next=[...new Set([...seen,marker])]
      setSeen(next);setRan(true);report(next.includes('local:Owner allowed')&&next.includes('local:Non-owner denied')&&next.includes('central:Owner allowed')&&next.includes('central:Policy dependency unavailable'))
    }}>Evaluate ownership policy</button>
    {ran&&<Feedback title={result} tone={result==='Owner allowed'?'trusted':'pending'}>
      {mode==='local'?'Reports reads its current ownership and makes the decision directly.':'Reports asks the central policy service using authoritative ownership and cannot proceed without its verdict.'}
    </Feedback>}
  </div>
}

const outages=[{id:'auth',label:'Auth service offline'},{id:'idp',label:'IdP offline'},{id:'gateway',label:'Gateway offline'},{id:'resource',label:'Reports offline'},{id:'ready',label:'All services available'}] as const
const modes=[{id:'local',label:'Local verification'},{id:'remote',label:'Remote introspection'}] as const
export function FailureDomain({report}:Activity) {
  const [failure,setFailure]=useState<(typeof outages)[number]['id']>('auth')
  const [mode,setMode]=useState<(typeof modes)[number]['id']>('local')
  const [usable,setUsable]=useState(true)
  const [ran,setRan]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const sign=failure==='idp'||failure==='auth'?'Issuance unavailable':'Issuance available'
  const flow=failure==='gateway'?'Gateway route unavailable':failure==='resource'?'Reports unavailable':
    mode==='remote'&&failure==='auth'?'Introspection unavailable':!usable?'Credential evidence rejected':'Existing request verified'
  return <div className="mx-canvas browser-boundary-lab trust-lab" data-work="trust-failure">
    <LabHeading label="Failure-domain simulator" title="Test what remains available when a dependency fails">
      Sign-in goes directly to Auth. Reports is reached only through the gateway. Local verification has approved material already loaded. The remote fixture introspects every request without a cached verdict.
    </LabHeading>
    <Switcher label="Unavailable dependency" options={outages} value={failure} onChange={v=>{setFailure(v);setRan(false);report()}}/>
    <Switcher label="Credential verification" options={modes} value={mode} onChange={v=>{setMode(v);setRan(false);report()}}/>
    <label><input type="checkbox" checked={usable} onChange={e=>{setUsable(e.currentTarget.checked);setRan(false);report()}}/> Credential and required verification material usable</label>
    <TechnicalPath label="Protected resource path" nodes={[
      {id:'gateway',label:'Gateway',value:ran?(failure==='gateway'?'Offline':'Routed'):'Ready',icon:Network,tone:ran&&failure==='gateway'?'rejected':'quiet'},
      {id:'resource',label:'Reports',value:ran?(failure==='gateway'?'Skipped':failure==='resource'?'Offline':'Reached'):'Ready',icon:Server,tone:ran&&failure==='resource'?'rejected':'quiet',boundary:true},
      {id:'verify',label:mode==='local'?'Local verifier':'Auth introspection',value:ran?flow:'Ready',icon:ShieldCheck,tone:ran&&flow==='Existing request verified'?'trusted':'quiet'},
    ]}/>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,flow])]
      setSeen(next);setRan(true);report(next.includes('Existing request verified')&&next.includes('Introspection unavailable')&&next.includes('Credential evidence rejected')&&next.some(item=>item==='Gateway route unavailable'||item==='Reports unavailable'))
    }}>Compare issuance and existing access</button>
    {ran&&<Feedback title={flow} tone={flow==='Existing request verified'?'trusted':'pending'}>{sign}. Protected access also requires the resource’s final authorization decision.</Feedback>}
  </div>
}

const boundaries=[
  {id:'entry',label:'Console to gateway',evidence:'Transport must protect credentials in transit and authenticate the intended destination.'},
  {id:'verify',label:'Reports verification boundary',evidence:'Reports checks intended issuer, audience, time and signature using its configured trust material.'},
  {id:'scope',label:'Reports to ownership records',evidence:'The resource enforces current record-level permission from authoritative data.'},
] as const
export function TrustBoundaryReview({report}:Activity) {
  const [active,setActive]=useState<(typeof boundaries)[number]['id']>('entry')
  const [seen,setSeen]=useState<string[]>([])
  const [verified,setVerified]=useState(false)
  const [authorized,setAuthorized]=useState(false)
  const [ran,setRan]=useState(false)
  const passed=seen.length===boundaries.length&&verified&&authorized
  return <div className="mx-canvas browser-boundary-lab trust-lab trust-final" data-work="trust-final">
    <LabHeading label="Architecture review" title="Preserve Reports access during the issuer outage">
      A valid, unexpired credential and approved local verification material are both available. Review every protected boundary before committing a design.
    </LabHeading>
    <Switcher label="Boundary evidence" options={boundaries} value={active} onChange={v=>{
      setActive(v);setSeen([...new Set([...seen,v])]);setRan(false);report()
    }}/>
    <div className="trust-evidence">{boundaries.find(row=>row.id===active)!.evidence} <strong>{seen.length} of 3 inspected</strong></div>
    <div className="trust-switches">
      <label><input type="checkbox" checked={verified} onChange={e=>{setVerified(e.currentTarget.checked);setRan(false);report()}}/> Verify locally using approved material</label>
      <label><input type="checkbox" checked={authorized} onChange={e=>{setAuthorized(e.currentTarget.checked);setRan(false);report()}}/> Enforce current ownership at Reports</label>
    </div>
    <button type="button" className="primary-button" onClick={()=>{setRan(true);report(passed)}}>Validate trust design</button>
    {ran&&<Feedback title={passed?'Trust contract verified':'Trust design incomplete'} tone={passed?'trusted':'pending'}>
      {passed?'The verified owner can proceed during this outage. Wrong-audience evidence and non-owners still fail. New issuance is unavailable.':'Review all trust boundaries. Transport protection and an available gateway cannot replace credential verification and resource policy.'}
    </Feedback>}
  </div>
}
