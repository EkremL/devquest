import { useState } from 'react'
import { AppWindow, ArrowRight, Boxes, KeyRound, Network, Route, Server } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './mechanism-studio.css'

type Mission={report:ReportActivity}
const mechanisms=[
  {id:'session',label:'Shared session',evidence:'Browser sends a scoped cookie',verifier:'API loads the current session',impact:'Independently invalidate the server record. Browser mutations still need CSRF protection.'},
  {id:'opaque',label:'Opaque access',evidence:'Managed client presents a reference',verifier:'API asks the configured authority',impact:'Fresh lookup sees revocation. An unavailable required lookup blocks protected work.'},
  {id:'jwt',label:'JWT access',evidence:'Client presents a signed envelope',verifier:'API validates claims with trusted keys',impact:'No live status lookup in this profile. A valid token can outlast withdrawal until expiry.'},
  {id:'key',label:'API key',evidence:'Workload sends a managed secret',verifier:'API maps the verified integration key',impact:'Rotate and revoke the exact key. Keep it out of browser code, URLs and logs.'},
  {id:'tls',label:'Mutual TLS',evidence:'Workload proves possession of its private key',verifier:'TLS peer verifies client certificate',impact:'Map the peer to an operation grant. If TLS terminates upstream, protect the handoff.'},
  {id:'idp',label:'Identity provider',evidence:'Interactive user signs in at the provider',verifier:'Portal validates identity evidence',impact:'Centralizes login and issuance. The portal still needs serving evidence and APIs still enforce their own policy.'},
] as const
type Mechanism=typeof mechanisms[number]['id']
const contexts=[
  {id:'portal',label:'Staff portal',icon:AppWindow,need:'Same-origin browser, next-request logout, shared backend record.',choice:'session'},
  {id:'worker',label:'Internal worker',icon:Boxes,need:'Managed certificates, mutual peer authentication, independent workload identity.',choice:'tls'},
  {id:'partner',label:'Partner reports',icon:Network,need:'Existing issuer uses opaque references. API must check the current grant and can depend on issuer availability.',choice:'opaque'},
] as const
type Client=typeof contexts[number]['id']

export function MechanismDecisionStudio({report}:Mission) {
  const [client,setClient]=useState<Client>('portal')
  const [choices,place]=useState<Partial<Record<Client,Mechanism>>>({})
  const context=contexts.find(item=>item.id===client)!
  const mechanism=mechanisms.find(item=>item.id===choices[client])
  const fit=context.choice===mechanism?.id
  function attach(id:Mechanism) {
    const next={...choices,[client]:id}
    place(next)
    report(contexts.every(context=>next[context.id]===context.choice))
  }
  return <div className="mechanism-studio" data-mechanism-studio="blueprint">
    <header className="ms-head"><p>Three clients · three operating constraints</p><h3>Choose evidence the client can actually carry.</h3>
      <p>Switch between clients and attach a candidate. A mechanism can fit one architecture and miss a different requirement.</p></header>
    <div className="ms-desk">
      <div className="ms-clients" role="group" aria-label="Client designs">{contexts.map(row=>
        <button type="button" key={row.id} aria-pressed={client===row.id} onClick={()=>setClient(row.id)}><row.icon size={25} aria-hidden="true"/>
          <span><strong>{row.label}</strong><small>{choices[row.id]?mechanisms.find(item=>item.id===choices[row.id])?.label:'Unassigned'}</small></span></button>)}</div>
      <div className="ms-blueprint">
        <p>{context.need}</p>
        <div className="ms-path">
          <div><KeyRound size={21} aria-hidden="true"/><small>At the client</small><strong>{mechanism?.evidence??'Attach a candidate'}</strong></div>
          <ArrowRight size={19} aria-hidden="true"/>
          <div><Server size={21} aria-hidden="true"/><small>At the boundary</small><strong>{mechanism?.verifier??'Verifier appears here'}</strong></div>
        </div>
        <div className="ms-components" role="group" aria-label="Candidate mechanisms">
          {mechanisms.map(item=><button type="button" key={item.id} aria-pressed={mechanism?.id===item.id} onClick={()=>attach(item.id)}>{item.label}</button>)}
        </div>
      </div>
    </div>
    <p className="ms-note" role="status">{mechanism?<>{mechanism.impact} <strong>{fit?'Fits this requirement.':'This candidate leaves a stated requirement unmet.'}</strong></>:'Choose one mechanism and inspect where the deciding state lives.'}</p>
  </div>
}

type Phase='dual'|'cutover'|'rollback'
type Probe='legacy'|'managed'|'portal'
const phases=[
  {id:'dual',name:'01 · Coexistence',detail:'Keep the partner’s existing opaque path while onboarding the managed worker.'},
  {id:'cutover',name:'02 · Cutover',detail:'The old partner route closes. The new workload uses the mTLS route.'},
  {id:'rollback',name:'03 · Rollback',detail:'Restore both route definitions. Grant records retain their current state.'},
] as const
const probes=[
  {id:'legacy',label:'Partner with opaque credential'},
  {id:'managed',label:'Managed worker with client certificate'},
  {id:'portal',label:'Staff portal with active session'},
] as const
export function probeMigration(phase:Phase,client:Probe,withdrawn:boolean){
  if(client==='portal')return 'Shared session looked up · permitted'
  if(client==='managed')return 'Verified TLS peer mapped to workload · permitted'
  if(phase==='cutover')return 'Legacy route closed · no protected data'
  return withdrawn?'Current partner grant inactive · refused':'Fresh partner lookup active · permitted'
}
const required=['dual/legacy/false','dual/managed/false','dual/portal/false','cutover/legacy/false','cutover/managed/false','rollback/legacy/true','rollback/managed/true']

export function MechanismCutover({report}:Mission) {
  const [phase,setPhase]=useState<Phase>('dual')
  const [withdrawn,revoke]=useState(false)
  const [verified,record]=useState<string[]>([])
  const [receipt,show]=useState('')
  function exercise(client:Probe) {
    const next=[...new Set([...verified,`${phase}/${client}/${withdrawn}`])]
    record(next)
    show(probeMigration(phase,client,withdrawn))
    report(required.every(item=>next.includes(item)))
  }
  return <div className="mechanism-studio" data-mechanism-studio="cutover">
    <header className="ms-head"><p>Migration rehearsal</p><h3>Roll back a route without restoring a grant.</h3>
      <p>Check the partner, managed worker and staff portal during coexistence. Switch the route, compare the two machine clients, then revoke the partner grant and roll the routing change back.</p></header>
    <div className="ms-phases" role="group" aria-label="Deployment phase">
      {phases.map(item=><button type="button" key={item.id} aria-pressed={item.id===phase} onClick={()=>{setPhase(item.id);show('');report()}}>
        <Route size={18} aria-hidden="true"/><span><strong>{item.name}</strong><small>{item.detail}</small></span></button>)}
    </div>
    <div className="ms-components" role="group" aria-label="Smoke-test client">
      {probes.map(probe=><button type="button" key={probe.id} onClick={()=>exercise(probe.id)}>{probe.label}</button>)}
    </div>
    <button type="button" disabled={withdrawn} onClick={()=>{revoke(true);show('Partner withdrawn at the issuer. The routes have not changed.');report()}}>
      {withdrawn?'Partner grant withdrawn':'Withdraw legacy partner grant'}
    </button>
    {withdrawn&&<button type="button" onClick={()=>{setPhase('dual');revoke(false);record([]);show('A fresh fixture starts at coexistence.');report()}}>
      Restart rehearsal
    </button>}
    <p className="ms-note" role="status">{receipt||'Probe the current configuration to collect a receipt.'} <strong>{required.filter(item=>verified.includes(item)).length} of 7 release checks.</strong></p>
  </div>
}
