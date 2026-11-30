import { useState } from 'react'
import { Boxes, Fingerprint, ShieldCheck } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './identity-storage-lab.css'
import './module-three-lab.css'
import './jwt-module-lab.css'
import './resource-session-lab.css'

type Activity = { report: ReportActivity }

export function ResourceWiring({report}:Activity) {
  const [starter,setStarter]=useState(false), [decoder,setDecoder]=useState(false), [chain,setChain]=useState(false)
  const [checked,setChecked]=useState(false)
  const ready=starter&&decoder&&chain
  function changed(){setChecked(false);report()}
  return <div className="mx-canvas m3-lab jwt-lab resource-lab" data-work="resource-wiring">
    <LabHeading label="Chain assembly" title="What must be connected before the decoder sees a request?">
      Enable the JWT resource-server dependencies, configure the decoder, and select the bearer chain for the support endpoint.
    </LabHeading>
    <div className="ir-controls">
      <label><input type="checkbox" checked={starter} onChange={e=>{setStarter(e.target.checked);changed()}}/> Include the Resource Server starter</label>
      <label><input type="checkbox" checked={decoder} onChange={e=>{setDecoder(e.target.checked);changed()}}/> Configure trusted issuer keys and decoder</label>
      <label><input type="checkbox" checked={chain} onChange={e=>{setChain(e.target.checked);changed()}}/> Select the bearer-enabled security chain</label>
    </div>
    <TechnicalPath label="Resource Server dependency and request handoff" nodes={[
      {id:'module',label:'Dependencies',value:starter?'Resource Server + JOSE':'JWT support missing',icon:Boxes,tone:starter?'trusted':'pending'},
      {id:'chain',label:'Selected chain',value:chain?'Bearer processing active':'Bearer processing unavailable',icon:ShieldCheck,tone:chain?'trusted':'pending'},
      {id:'decoder',label:'Decoder',value:decoder?'Configured trust':'Trust configuration missing',icon:Fingerprint,tone:decoder?'trusted':'pending',boundary:true},
    ]}/>
    <button className="primary-button" type="button" onClick={()=>{setChecked(true);report(ready)}}>Probe the selected chain</button>
    {checked&&<Feedback title={ready?'Resource chain connected':'Resource chain incomplete'} tone={ready?'trusted':'rejected'}>
      {ready?'The selected bearer filter can submit the candidate to trusted verification.':'The path requires the dependencies, a selected bearer filter, and decoder trust.'}
    </Feedback>}
  </div>
}

const mappings=[{id:'default',label:'Default scopes'},{id:'custom',label:'Configured permissions'}] as const
export function ResourceConverter({report}:Activity) {
  const [profile,setProfile]=useState<'default'|'custom'>('default'), [align,setAlign]=useState(true)
  const [checked,setChecked]=useState(false), [seen,setSeen]=useState<string[]>([])
  const grant=profile==='default'?'SCOPE_ticket:read':'PERM_ticket:read'
  const requirement=align?'SCOPE_ticket:read':'PERM_ticket:read'
  function changed(){setChecked(false);report()}
  return <div className="mx-canvas m3-lab jwt-lab resource-lab" data-work="resource-converter">
    <LabHeading label="Mapping workbench" title="Does the route express the converter’s output?">
      Compare the framework scope mapping, a custom vocabulary with the old route, and the corrected route.
    </LabHeading>
    <Switcher label="Converter configuration" options={mappings} value={profile} onChange={id=>{setProfile(id);changed()}}/>
    <label className="m3-toggle"><input type="checkbox" checked={align} onChange={e=>{setAlign(e.target.checked);changed()}}/> Route requires the SCOPE_ vocabulary</label>
    <div className="m3-lanes"><div><strong>Verified grant output</strong><code>{grant}</code></div><div><strong>Exact route requirement</strong><code>{requirement}</code></div></div>
    <button className="primary-button" type="button" onClick={()=>{
      const next=[...new Set([...seen,profile+':'+align])]
      setSeen(next);setChecked(true);report(['default:true','custom:true','custom:false'].every(x=>next.includes(x)))
    }}>Compare authority contract</button>
    {checked&&<Feedback title={grant===requirement?'Authority contract matched':'Authority name rejected'} tone={grant===requirement?'trusted':'rejected'}>
      {grant===requirement?'The verified result supplies the exact route authority.':'The request has a verified identity, but the authority vocabulary does not match.'}
    </Feedback>}
  </div>
}

const requestCases=[
  {id:'missing',label:'Missing credential',wire:'401 · Bearer challenge'},
  {id:'invalid',label:'Invalid credential',wire:'401 · invalid_token'},
  {id:'denied',label:'Verified without grant',wire:'403 · verified denial'},
  {id:'expired',label:'Expired with matching audience',wire:'401 · invalid_token'},
] as const
type TestCase=typeof requestCases[number]
export function ResourceWire({report}:Activity) {
  const [fixture,setFixture]=useState<TestCase>(requestCases[0]), [compose,setCompose]=useState(false)
  const [checked,setChecked]=useState(false), [seen,setSeen]=useState<string[]>([])
  const gap=fixture.id==='expired'&&!compose
  const wire=gap?'Policy gap · expiry unchecked':fixture.wire
  function changed(){setChecked(false);report()}
  return <div className="mx-canvas m3-lab jwt-lab resource-lab" data-work="resource-wire">
    <LabHeading label="Wire contract" title="Which failure boundary responds?">
      Compare the three request failures. Run the expired fixture with audience alone and after preserving the time and issuer validators.
    </LabHeading>
    <Switcher label="Resource request fixture" options={requestCases} value={fixture.id} onChange={id=>{setFixture(requestCases.find(item=>item.id===id)!);changed()}}/>
    <label className="m3-toggle"><input type="checkbox" checked={compose} onChange={e=>{setCompose(e.target.checked);changed()}}/> Compose required validators</label>
    <pre className="ir-code" aria-label="Modeled resource response">{checked?wire:'Awaiting request'}</pre>
    <button className="primary-button" type="button" onClick={()=>{
      const next=[...new Set([...seen,fixture.id+(fixture.id==='expired'?':'+compose:'')])]
      setSeen(next);setChecked(true);report(next.length===5)
    }}>Send fixture through policy</button>
    {checked&&<Feedback title={gap?'Validation policy incomplete':'Resource failure mapped'} tone={gap?'rejected':'trusted'}>
      {gap?'The custom audience check did not retain timestamp validation.':
        fixture.id==='denied'?'Authentication succeeded. The route policy denied access.':'The Bearer mechanism owns the authentication rejection.'}
    </Feedback>}
  </div>
}

const owners=[{id:'built',label:'Built-in only'},{id:'custom',label:'Custom only'},{id:'both',label:'Both mechanisms'}] as const
export function ResourceOwnership({report}:Activity) {
  const [owner,setOwner]=useState<'built'|'custom'|'both'>('both')
  const [observed,setObserved]=useState<typeof owner[]>([])
  const [checked,setChecked]=useState(false)
  return <div className="mx-canvas m3-lab jwt-lab resource-lab" data-work="resource-ownership">
    <LabHeading label="Ownership review" title="Compare maintenance duties for the same protected route">
      Open each ownership plan. This fixture has no protocol gap that requires custom authentication.
    </LabHeading>
    <Switcher label="Authentication owner" options={owners} value={owner} onChange={id=>{setOwner(id);setChecked(false);report()}}/>
    <div className="resource-board">{['Resolve evidence','Manage context','Map mechanism failure'].map(item=><div key={item}><strong>{item}</strong><span>{owner==='built'?'Framework':owner==='custom'?'Application code':'Competing owners'}</span></div>)}</div>
    <button className="primary-button" type="button" onClick={()=>{
      const next=[...new Set([...observed,owner])]
      setObserved(next);setChecked(true);report(next.length===owners.length)
    }}>Inspect ownership plan</button>
    {checked&&<Feedback title={owner==='built'?'One supported owner':owner==='custom'?'Custom lifecycle burden':'Duplicate authentication risk'} tone={owner==='built'?'trusted':'pending'}>
      {owner==='built'?'Use supported extension points for application policy.':owner==='custom'?'The application now owns ordering, dispatch and failure semantics.':'The same route can pass through two mechanisms.'}
    </Feedback>}
  </div>
}

export function ResourceRelease({report}:Activity) {
  const [pin,setPin]=useState(false), [owner,setOwner]=useState(false), [tests,setTests]=useState(false)
  const [checked,setChecked]=useState(false)
  const ready=pin&&owner&&tests
  function changed(){setChecked(false);report()}
  return <div className="mx-canvas m3-lab jwt-lab resource-lab" data-work="resource-release">
    <LabHeading label="Release review" title="Remove redundant security code before rollout">
      Pin the verification boundary, remove the duplicate filter, and require wire and rollover tests.
    </LabHeading>
    <div className="ir-controls">
      <label><input type="checkbox" checked={pin} onChange={e=>{setPin(e.target.checked);changed()}}/> Pin issuer, audience and approved algorithms</label>
      <label><input type="checkbox" checked={owner} onChange={e=>{setOwner(e.target.checked);changed()}}/> Use one framework authentication owner</label>
      <label><input type="checkbox" checked={tests} onChange={e=>{setTests(e.target.checked);changed()}}/> Verify rejection, authorization and rollover</label>
    </div>
    <button className="primary-button" type="button" onClick={()=>{setChecked(true);report(ready)}}>Check resource server release</button>
    {checked&&<Feedback title={ready?'Resource server release verified':'Resource server release blocked'} tone={ready?'trusted':'rejected'}>
      {ready?'Trusted decoding, one filter mechanism and operational evidence agree.':
        [pin?'':'Verification policy is incomplete.',owner?'':'The second filter duplicates ownership.',tests?'':'Negative and rollover evidence is missing.'].filter(Boolean).join(' ')}
    </Feedback>}
  </div>
}
