import { useState } from 'react'
import { Database, Fingerprint, ShieldCheck } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './identity-storage-lab.css'
import './module-three-lab.css'
import './jwt-module-lab.css'
import './resource-session-lab.css'

type Activity = { report: ReportActivity }

const persistence = [{id:'stateless',label:'STATELESS'}, {id:'session',label:'Session-backed comparison'}] as const
export function StatelessTrace({report}: Activity) {
  const [policy,setPolicy] = useState<'stateless'|'session'>('stateless')
  const [evidence,setEvidence] = useState(false)
  const [step,setStep] = useState(0)
  const [observed,setObserved] = useState<string[]>([])
  const accepted = evidence || policy === 'session'
  function restart() { setStep(0); report() }

  return <div className="mx-canvas m3-lab jwt-lab session-lab" data-work="stateless-trace">
    <LabHeading label="Request timeline" title="Where did the caller go between requests?">
      Send two protected requests for a fictional caller. Compare stateless requests with and without fresh evidence, then explicitly restore identity from a saved session.
    </LabHeading>
    <Switcher label="Context policy" options={persistence} value={policy} onChange={value=>{setPolicy(value);restart()}}/>
    <label className="m3-toggle"><input type="checkbox" checked={evidence} onChange={event=>{setEvidence(event.target.checked);restart()}}/> Provide valid evidence on request 2</label>
    <TechnicalPath label="Request context lifetime" nodes={[
      {id:'r1',label:'Request 1 · valid evidence',value:step?'Identity during the request':'Awaiting request',icon:Fingerprint,tone:step?'trusted':'pending'},
      {id:'boundary',label:'Between requests',value:step?(policy==='session'?'Session can restore identity':'Request context cleared'):'Awaiting cleanup',icon:Database,tone:'pending',boundary:true},
      {id:'r2',label:'Request 2 · protected',value:step===2?(accepted?'200 · identity established':'401 · evidence required'):'Awaiting request',icon:ShieldCheck,tone:step===2?(accepted?'trusted':'rejected'):'pending'},
    ]}/>
    <button className="primary-button" type="button" disabled={step===2} onClick={()=>{
      if (step===0) {setStep(1);report();return}
      setStep(2)
      const next=[...new Set([...observed,policy+':'+evidence])]
      setObserved(next)
      report(['stateless:false','stateless:true','session:false'].every(entry=>next.includes(entry)))
    }}>{step===0?'Send authenticated request 1':'Send protected request 2'}</button>
    {step===2&&<Feedback title={accepted?'Request 2 authenticated':'Request 2 has no identity'} tone={accepted?'trusted':'rejected'}>
      {evidence?'Fresh evidence establishes this request’s identity.':accepted?'This comparison assumes the chain saved the first identity and the client returned its session cookie.':'The first request’s context cannot supply identity for the second.'}
    </Feedback>}
    {step===2&&<button className="secondary-button" type="button" onClick={restart}>Run the pair again</button>}
  </div>
}

const stores=[{id:'account',label:'Current account status'},{id:'domain',label:'Stored ticket ownership'},{id:'context',label:'Request identity'}] as const
export function StatelessStorage({report}: Activity) {
  const [store,setStore] = useState<typeof stores[number]['id']>('context')
  const [enabled,setEnabled] = useState(true)
  const [checked,setChecked] = useState(false)
  const [seen,setSeen] = useState<string[]>([])
  const boundary = store==='account'?'Account repository':store==='domain'?'Ticket repository':'Current request SecurityContext'
  const reachable = store==='context'||enabled
  function changed(){setChecked(false);report()}

  return <div className="mx-canvas m3-lab jwt-lab session-lab">
    <LabHeading label="Storage inspection" title="Which information survives the request?">
      The request already has verified identity. Inspect each source, then take the database offline and observe which application check loses its answer.
    </LabHeading>
    <Switcher label="Information needed" options={stores} value={store} onChange={choice=>{setStore(choice);changed()}}/>
    <label className="m3-toggle"><input type="checkbox" checked={enabled} onChange={event=>{setEnabled(event.target.checked);changed()}}/> Application database reachable</label>
    <TechnicalPath label="Storage source" nodes={[
      {id:'verified',label:'Verified caller',value:'Request-local identity',icon:Fingerprint,tone:'trusted'},
      {id:'target',label:'Source to inspect',value:boundary,icon:Database,tone:'pending',boundary:true},
      {id:'data',label:'Observed result',value:checked?(reachable?'Record available':'Lookup unavailable'):'Awaiting inspection',icon:ShieldCheck,tone:checked?(reachable?'trusted':'rejected'):'pending'},
    ]}/>
    <button className="primary-button" type="button" onClick={()=>{
      setChecked(true)
      const next=[...new Set([...seen,store+':'+enabled])]
      setSeen(next)
      report(['account:true','domain:true','context:true'].every(entry=>next.includes(entry))&&next.some(entry=>entry!=='context:false'&&entry.endsWith(':false')))
    }}>Inspect the source</button>
    {checked&&<Feedback title={reachable?'Source available':'Required application lookup unavailable'} tone={reachable?'trusted':'rejected'}>
      {store==='context'?'A verified identity is available in this request without reading a saved session.':reachable?'This application record lives beyond the request. Reading it does not persist the security context.':'The caller remains authenticated for this request. The application cannot complete its current-state decision.'}
    </Feedback>}
  </div>
}

export function StatelessLogout({report}: Activity) {
  const [revoked,setRevoked] = useState(false)
  const [seconds,setSeconds] = useState(0)
  const [observed,setObserved] = useState(false)
  const active = seconds<60

  return <div className="mx-canvas m3-lab jwt-lab session-lab">
    <LabHeading label="Access and refresh timeline" title="What changes immediately after sign-out?">
      Revoke the issuer’s refresh grant. Inspect the already-issued access credential, then advance to its exact expiry under this model’s zero clock skew.
    </LabHeading>
    <div className="session-readouts" aria-live="polite">
      <div><strong>Issuer refresh grant</strong><span>{revoked?'Revoked · renewal denied':'Active · renewal possible'}</span></div>
      <div><strong>Resource-side access check</strong><span>{active?'Accepted · inside lifetime':'Rejected · expired'}</span></div>
      <div><strong>Simulated elapsed time</strong><span>{seconds} / 60 seconds</span></div>
    </div>
    <div className="session-actions">
      <button className="secondary-button" type="button" disabled={revoked} onClick={()=>{setRevoked(true);report()}}>Revoke the refresh grant</button>
      <button className="secondary-button" type="button" disabled={!revoked||!active||observed} onClick={()=>{setObserved(true);report()}}>Inspect access after logout</button>
      <button className="primary-button" type="button" disabled={!active} onClick={()=>{setSeconds(60);report(revoked&&observed)}}>Advance to access expiry</button>
      {!active&&!observed&&<button className="secondary-button" type="button" onClick={()=>{setRevoked(false);setSeconds(0);report()}}>Restart the timeline</button>}
    </div>
    {(observed||!active)&&<Feedback title={active?'Access still accepted after logout':'Access stops at expiry'} tone={active?'pending':'trusted'}>
      {active?'The resource performs an offline access check. It cannot see the changed issuer grant.':observed?'The already-issued access credential was usable until expiry even though renewal was blocked.':'Restart to inspect the overlap between revoked refresh and valid access.'}
    </Feedback>}
  </div>
}

const revocation = [{id:'offline',label:'Offline lifetime'}, {id:'remote',label:'Online revocation check'}] as const
export function StatelessRevocation({report}: Activity) {
  const [policy,setPolicy] = useState<'offline'|'remote'>('offline')
  const [reachable,setReachable] = useState(true)
  const [failClosed,setFailClosed] = useState(false)
  const [checked,setChecked] = useState(false)
  const [observed,setObserved] = useState<string[]>([])
  const denied = policy==='remote'&&(reachable||failClosed)
  function changed(){setChecked(false);report()}

  return <div className="mx-canvas m3-lab jwt-lab session-lab">
    <LabHeading label="Revocation policy" title="Can this endpoint enforce an immediate block during an outage?">
      The grant is revoked and the access credential remains inside its lifetime. Observe offline validation, a healthy revocation dependency, and both outage policies.
    </LabHeading>
    <Switcher label="Revocation strategy" options={revocation} value={policy} onChange={value=>{setPolicy(value);changed()}}/>
    <div className="ir-controls">
      <label><input type="checkbox" checked={reachable} onChange={event=>{setReachable(event.target.checked);changed()}}/> Revocation source reachable</label>
      <label><input type="checkbox" checked={failClosed} onChange={event=>{setFailClosed(event.target.checked);changed()}}/> Block if the source is unavailable</label>
    </div>
    <button className="primary-button" type="button" onClick={()=>{
      setChecked(true)
      const branch=policy==='offline'?'offline':reachable?'reachable':failClosed?'closed':'open'
      const next=[...new Set([...observed,branch])]
      setObserved(next)
      report(next.length===4)
    }}>Evaluate access policy</button>
    {checked&&<Feedback title={denied?'Access blocked':'Access accepted'} tone={denied?'trusted':'pending'}>
      {policy==='offline'?'Local validation cannot observe the revocation.':reachable?'The fresh lookup reports the credential revoked.':failClosed?'The policy blocks access when it cannot establish current revocation status.':'Fail-open preserves availability and weakens the immediate-block guarantee.'}
    </Feedback>}
  </div>
}

const freshness=[{id:'cached',label:'Cached account status'}, {id:'live',label:'Authoritative lookup'}] as const
export function StatelessFreshness({report}: Activity) {
  const [source,setSource] = useState<'cached'|'live'>('cached')
  const [invalidated,setInvalidated] = useState(false)
  const [reachable,setReachable] = useState(true)
  const [blocked,setBlocked] = useState(false)
  const [checked,setChecked] = useState(false)
  const [staleSeen,setStaleSeen] = useState(false)
  const [outageSeen,setOutageSeen] = useState(false)
  const needsSource=source==='live'||invalidated
  const outcome=!needsSource?'stale':reachable?'disabled':blocked?'offline':'unknown'
  function changed(){setChecked(false);report()}

  return <div className="mx-canvas m3-lab jwt-lab session-lab" data-work="stateless-freshness">
    <LabHeading label="Incident investigation" title="The caller is verified. Why is a disabled account still allowed?">
      The source of truth has disabled the account, but a cache still holds the active result. Reproduce the stale decision, verify that your repair blocks access during an outage, and then retest with the store reachable.
    </LabHeading>
    <Switcher label="Account state source" options={freshness} value={source} onChange={value=>{setSource(value);changed()}}/>
    <div className="ir-controls">
      <label><input type="checkbox" checked={invalidated} onChange={event=>{setInvalidated(event.target.checked);changed()}}/> Invalidate the cached decision</label>
      <label><input type="checkbox" checked={reachable} onChange={event=>{setReachable(event.target.checked);changed()}}/> Authoritative store reachable</label>
      <label><input type="checkbox" checked={blocked} onChange={event=>{setBlocked(event.target.checked);changed()}}/> Block if fresh status is unavailable</label>
    </div>
    <div className="session-readouts"><div><strong>Source of truth</strong><span>Account disabled</span></div><div><strong>Cache</strong><span>{invalidated?'Evicted · read through':'Old snapshot · account active'}</span></div></div>
    <button className="primary-button" type="button" onClick={()=>{
      setChecked(true)
      if(outcome==='stale') setStaleSeen(true)
      if(outcome==='offline') setOutageSeen(true)
      report(staleSeen&&outageSeen&&outcome==='disabled'&&blocked)
    }}>Run the disabled-account check</button>
    {checked&&<Feedback title={{stale:'Stale result allowed access',disabled:'Fresh reading caught disabled account',offline:'Access blocked during outage',unknown:'No fresh decision available'}[outcome]} tone={outcome==='disabled'||outcome==='offline'?'trusted':'rejected'}>
      {{stale:'The cache returned the older active state.',disabled:blocked?'The repair uses fresh data when reachable and blocks when that evidence is missing.':'The fresh check works. Define how this policy should behave during an outage.',offline:'Fail-closed requires current account status before allowing access.',unknown:'Without a fail-closed policy the protected operation has no reliable access boundary.'}[outcome]}
    </Feedback>}
  </div>
}
