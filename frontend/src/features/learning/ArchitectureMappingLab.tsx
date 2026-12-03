import { useState } from 'react'
import { Fingerprint, KeyRound, Network, Server, ShieldCheck } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './browser-boundary-lab.css'
import './routing-trust-lab.css'
import './architecture-synthesis-lab.css'

type Activity = {report:ReportActivity}
const evidence=[
  {id:'login',label:'Registration record',excerpt:'Console registration delegates interactive sign-in to an external provider.',verdict:'External authentication confirmed'},
  {id:'issuance',label:'Issuance record',excerpt:'Auth service recorded an application grant for Reports after verified external sign-in.',verdict:'Application issuer confirmed'},
  {id:'hint',label:'Header summary',excerpt:'A redacted token header names RS256. Verifier configuration has not yet been reviewed.',verdict:'Verification implementation unconfirmed'},
] as const
export function ArchitectureEvidenceDesk({report}:Activity) {
  const [selected,setSelected]=useState<(typeof evidence)[number]['id']>('login')
  const [inspected,setInspected]=useState<string[]>([])
  const [grade,setGrade]=useState('')
  const [reviewed,setReviewed]=useState(false)
  const item=evidence.find(row=>row.id===selected)!
  return <div className="mx-canvas browser-boundary-lab routing-lab synthesis-lab" data-work="map-evidence">
    <LabHeading label="Evidence desk" title="Separate what the records prove from what they suggest">
      Inspect each sanitized record and classify its conclusion. The evidence describes a fictional company and accepts no uploaded material.
    </LabHeading>
    <Switcher label="Investigation record" options={evidence} value={selected} onChange={v=>{setSelected(v);setGrade('');setReviewed(false);report()}}/>
    <p className="routing-note">{item.excerpt}</p>
    <label>Evidence classification<select value={grade} onChange={e=>{setGrade(e.currentTarget.value);setReviewed(false);report()}}>
      <option value="">Choose a classification</option><option value="confirmed">Confirmed responsibility</option><option value="unknown">Implementation remains unknown</option>
    </select></label>
    <button type="button" className="primary-button" disabled={!grade} onClick={()=>{
      const correct=grade===(selected==='hint'?'unknown':'confirmed')
      const next=correct?[...new Set([...inspected,selected])]:inspected
      setInspected(next);setReviewed(true);report(next.length===evidence.length)
    }}>Record evidence conclusion</button>
    {reviewed&&<Feedback title={grade===(selected==='hint'?'unknown':'confirmed')?item.verdict:'Classification needs revision'} tone={grade===(selected==='hint'?'unknown':'confirmed')?'trusted':'pending'}>
      {selected==='hint'?'A claimed algorithm supplies a lead. Trusted verifier configuration is separate evidence.':'This record ties a specific responsibility to a named component role.'}
    </Feedback>}
  </div>
}

const cases=[
  {id:'deny-edge',label:'Missing route permission',end:2,result:'Gateway denied the route'},
  {id:'deny-record',label:'Verified caller, other owner',end:4,result:'Reports denied the record'},
  {id:'allow',label:'Verified caller owns record',end:5,result:'Owned read reached the data store'},
] as const
export function WorkplaceDecisionTrace({report}:Activity) {
  const [fixture,setFixture]=useState<(typeof cases)[number]['id']>('deny-edge')
  const [position,setPosition]=useState(0)
  const [seen,setSeen]=useState<string[]>([])
  const row=cases.find(x=>x.id===fixture)!
  const nodes=[
    {id:'verify',label:'Gateway verification',icon:KeyRound,value:'Accepts expected issuer and audience'},
    {id:'route',label:'Route policy',icon:Network,value:fixture==='deny-edge'?'Route permission absent':'Route granted'},
    {id:'principal',label:'Resource authentication',icon:Fingerprint,value:'Verified token mapped to trusted subject'},
    {id:'policy',label:'Reports authorization',icon:ShieldCheck,value:fixture==='deny-record'?'Current owner differs':'Current owner confirmed'},
    {id:'data',label:'Data store',icon:Server,value:'Authorized read recorded'},
  ]
  return <div className="mx-canvas browser-boundary-lab routing-lab synthesis-lab" data-work="map-trace">
    <LabHeading label="Request reconstruction" title="Rebuild the path from verification to protected effect">
      Auth has already issued the credential. Follow every case and compare where execution stops.
    </LabHeading>
    <Switcher label="Request evidence" options={cases} value={fixture} onChange={v=>{setFixture(v);setPosition(0);report()}}/>
    <TechnicalPath label="Workplace request boundaries" nodes={nodes.map((node,i)=>({...node,boundary:i===2,value:i<position?node.value:position===row.end?'Skipped':'Pending',
      tone:i>=position?'quiet':i===row.end-1&&fixture!=='allow'?'rejected':'trusted'}))}/>
    <button type="button" className="primary-button" disabled={position===row.end} onClick={()=>{
      const next=position+1, evidence=next===row.end?[...new Set([...seen,fixture])]:seen
      setPosition(next);setSeen(evidence);report(evidence.length===cases.length)
    }}>Advance observed request</button>
    {position===row.end&&<Feedback title={row.result} tone={fixture==='allow'?'trusted':'pending'}>A permitted route leaves operation and ownership checks to Reports.</Feedback>}
  </div>
}

const artifacts=[
  {id:'claim',label:'Token label only',detail:'Header says algorithm RS256. No receiver configuration is available.',result:'Record unknown verification'},
  {id:'public',label:'Approved verifier configuration',detail:'Reports permits RS256 and loads approved RSA public material for the configured issuer.',result:'Asymmetric verification evidenced'},
  {id:'shared',label:'Separate legacy connector record',detail:'Two registered peers reference the same protected HMAC verification binding.',result:'Shared-secret verification evidenced'},
  {id:'header',label:'Request metadata record',detail:'Operational correlation field is retained. Caller-supplied identity is discarded; Reports verifies its credential.',result:'Identity comes from verified evidence'},
] as const
export function CredentialProvenanceDesk({report}:Activity) {
  const [fixture,setFixture]=useState<(typeof artifacts)[number]['id']>('claim')
  const [seen,setSeen]=useState<string[]>([])
  const [shown,setShown]=useState(false)
  const artifact=artifacts.find(x=>x.id===fixture)!
  return <div className="mx-canvas browser-boundary-lab routing-lab synthesis-lab" data-work="map-provenance">
    <LabHeading label="Verifier evidence" title="Match each conclusion to an authenticated source">
      Inspect all four evidence records. The legacy connector is a separate fixture with its own policy.
    </LabHeading>
    <Switcher label="Credential or metadata record" options={artifacts} value={fixture} onChange={v=>{setFixture(v);setShown(false);report()}}/>
    <p className="routing-note">{artifact.detail}</p>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,fixture])];setSeen(next);setShown(true);report(next.length===artifacts.length)
    }}>Inspect provenance record</button>
    {shown&&<Feedback title={artifact.result} tone={fixture==='claim'?'pending':'trusted'}>Accept only evidence supported by deployed policy. Trace metadata supplies no identity or authorization.</Feedback>}
  </div>
}

const outages=[{id:'provider',label:'External provider offline'},{id:'auth',label:'Auth issuance offline'},{id:'edge',label:'Gateway unavailable'},{id:'service',label:'Reports unavailable'}] as const
export function WorkplaceOutageBench({report}:Activity) {
  const [outage,setOutage]=useState<(typeof outages)[number]['id']>('provider')
  const [ready,setReady]=useState(true)
  const [shown,setShown]=useState(false)
  const [seen,setSeen]=useState<string[]>([])
  const outcome=outage==='edge'?'Public API route unavailable':outage==='service'?'Reports operation unavailable':!ready?'Existing grant cannot be verified':'Existing grant can reach resource policy'
  return <div className="mx-canvas browser-boundary-lab routing-lab synthesis-lab" data-work="map-outage">
    <LabHeading label="Failure hypotheses" title="Compare acquisition, verification and availability">
      These are modeled outcomes under stated assumptions. Sign-in uses the external provider. Application issuance calls Auth. Existing API grants can verify locally while time and trusted keys are usable.
    </LabHeading>
    <Switcher label="Unavailable component" options={outages} value={outage} onChange={v=>{setOutage(v);setShown(false);report()}}/>
    <label><input type="checkbox" checked={ready} onChange={e=>{setReady(e.currentTarget.checked);setShown(false);report()}}/> Valid credential and trusted local material are available</label>
    <button type="button" className="primary-button" onClick={()=>{
      const next=[...new Set([...seen,outcome])];setSeen(next);setShown(true);report(next.length===4)
    }}>Evaluate failure hypothesis</button>
    {shown&&<dl className="routing-ledger"><div><dt>New sign-in</dt><dd>{outage==='provider'?'External sign-in blocked':'Provider reachable in the model'}</dd></div>
      <div><dt>New application token</dt><dd>{outage==='auth'?'Issuance blocked':outage==='provider'?'New sign-in cannot supply evidence':'Auth reachable in the model'}</dd></div></dl>}
    {shown&&<Feedback title={outcome} tone={outcome.includes('reach')?'trusted':'pending'}>Current authorization still needs the protected resource and its authoritative data.</Feedback>}
  </div>
}

const roles=['Client','External provider','Auth issuer','Gateway','Reports','Data store']
const slots=['Sign-in proof','Application grant','Route enforcement','Record policy','Authoritative record']
const expected=['External provider','Auth issuer','Gateway','Reports','Data store']
export function SafeArchitectureMap({report}:Activity) {
  const [nodes,setNodes]=useState<string[]>([])
  const [safe,setSafe]=useState(false)
  const [unknown,setUnknown]=useState(false)
  const [ran,setRan]=useState(false)
  const correct=expected.every((role,i)=>nodes[i]===role)
  return <div className="mx-canvas browser-boundary-lab routing-lab synthesis-lab routing-case" data-work="map-final">
    <LabHeading label="Safe architecture map" title="Publish a conceptual model with evidence and unknowns">
      Assign roles to each boundary. The first two decisions occur before the protected API request. The last three explain its independent access checks.
    </LabHeading>
    <ol className="synthesis-map">{slots.map((slot,i)=><li key={slot}><label>{slot}<select value={nodes[i]??''} onChange={e=>{
      const next=[...nodes];next[i]=e.currentTarget.value;setNodes(next);setRan(false);report()
    }}><option value="">Select component</option>{roles.map(role=><option key={role}>{role}</option>)}</select></label>
      {ran&&<small>{nodes[i]===expected[i]?'Matches source evidence':'Review responsibility'}</small>}</li>)}</ol>
    <label><input type="checkbox" checked={safe} onChange={e=>{setSafe(e.currentTarget.checked);setRan(false);report()}}/> Use only fictional roles and omit private topology and credentials</label>
    <label><input type="checkbox" checked={unknown} onChange={e=>{setUnknown(e.currentTarget.checked);setRan(false);report()}}/> Mark production cache lifetime as unverified</label>
    <button type="button" className="primary-button" onClick={()=>{setRan(true);report(correct&&safe&&unknown)}}>Review architecture map</button>
    {ran&&<Feedback title={correct&&safe&&unknown?'Evidence-backed map verified':'Architecture map needs review'} tone={correct&&safe&&unknown?'trusted':'pending'}>
      Map login, issuance, verification and business authorization separately. Label uncertainty and publish only the detail needed for the audience.
    </Feedback>}
  </div>
}
