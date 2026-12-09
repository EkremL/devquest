import { useState } from 'react'
import { Boxes, Cookie, Database, ShieldCheck } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './session-lifecycle.css'
import './logout-disassembly.css'

type Props={report:ReportActivity}
const observations=['client-only','server-only','issuer-only','access-expired'] as const
type Observation=typeof observations[number]
export function LogoutDisassembly({report}:Props) {
  const [reference,setReference]=useState(true)
  const [session,setSession]=useState(true)
  const [renewal,setRenewal]=useState(true)
  const [time,setTime]=useState(0)
  const [result,setResult]=useState<string>()
  const [recorded,setRecorded]=useState<Observation[]>([])
  function change(action:()=>void) {action();setResult(undefined);report()}
  function inspect(){
    const actual:Observation[]=[]
    if(!reference&&session)actual.push('client-only')
    if(reference&&!session)actual.push('server-only')
    if(!renewal&&time<4)actual.push('issuer-only')
    if(time>=4)actual.push('access-expired')
    const next=[...new Set([...recorded,...actual])]
    setRecorded(next)
    setResult(`Servlet request ${reference&&session?'resolves a session':'has no usable session'}. Issuer renewal ${renewal?'is eligible':'is withdrawn'}. Local API access ${time<4?'is still within its lifetime':'is expired'}.`)
    report(observations.every(item=>next.includes(item)))
  }
  return <section className="sl lo-table" aria-label="Independent logout state disassembly">
    <header><Boxes aria-hidden="true"/><div><h3>Take apart the things “logout” can change.</h3><p>Inspect the state before and after actions. Use a fresh fixture to isolate the client-side and server-side cases.</p></div></header>
    <div className="lo-parts">
      <div data-present={reference}><Cookie aria-hidden="true"/><small>Browser reference</small><strong>{reference?'Cookie kept':'Cookie removed'}</strong>
        <button type="button" disabled={!reference} onClick={()=>change(()=>setReference(false))}>Clear browser reference</button></div>
      <div data-present={session}><Database aria-hidden="true"/><small>Servlet service</small><strong>{session?'Session valid':'Session invalidated'}</strong>
        <button type="button" disabled={!session} onClick={()=>change(()=>setSession(false))}>Invalidate server session</button></div>
      <div data-present={renewal}><Boxes aria-hidden="true"/><small>Dedicated issuer</small><strong>{renewal?'Refresh grant active':'Refresh grant revoked'}</strong>
        <button type="button" disabled={!renewal} onClick={()=>change(()=>setRenewal(false))}>Withdraw issuer renewal</button></div>
      <div data-present={time<4}><ShieldCheck aria-hidden="true"/><small>Resource server</small><strong>{time<4?'Local access in window':'Access expired'}</strong>
        <button type="button" disabled={time>=4} onClick={()=>change(()=>setTime(4))}>Reach exact access expiry</button></div>
    </div>
    <div className="sl-controls"><button type="button" onClick={inspect}>Compare the four effects</button>
      <button type="button" onClick={()=>change(()=>{setReference(true);setSession(true);setRenewal(true);setTime(0)})}>Restore fixture parts</button>
      <span>{recorded.length} / 4 boundary cases recorded</span></div>
    <p role="status">{result??'The parts model separate responsibilities. Test each independent result rather than inferring it from the others.'}</p>
    <small>The Servlet and token lanes are separate fictional architectures. No browser cookie or application session is modified.</small>
  </section>
}

const policies=['Use local validation','Consult current deny list'] as const
export function ResourceRevocationDecision({report}:Props) {
  const [current,setCurrent]=useState(false)
  const [healthy,setHealthy]=useState(true)
  const [withdrawn,setWithdrawn]=useState(false)
  const [outcome,setOutcome]=useState('')
  const [seen,setSeen]=useState<string[]>([])
  function probe(){
    const allowed=(!current||(!withdrawn&&healthy))
    const caseId=!current&&withdrawn?'local':current&&healthy&&withdrawn?'revoked':
      current&&!healthy?'outage':current&&healthy?'online':'baseline'
    const next=[...new Set([...seen,caseId])]
    setSeen(next)
    setOutcome(allowed?'The fixture remains accepted by this resource policy.':
      healthy?'The online deny list refused the withdrawn access reference.':'The list is unavailable. The declared sensitive operation is withheld.')
    report(['local','revoked','outage','online'].every(id=>next.includes(id)))
  }
  function change(action:()=>void){action();setOutcome('');report()}
  return <section className="sl lo-selector" aria-label="Resource-side revocation policy">
    <header><ShieldCheck aria-hidden="true"/><div><h3>Does this resource know the current refusal?</h3><p>Hold access within its lifetime and compare independent resource policies.</p></div></header>
    <div className="lo-comparison">
      {policies.map((label,index)=><button type="button" key={label} aria-pressed={current===Boolean(index)}
        onClick={()=>change(()=>setCurrent(Boolean(index)))}>{label}</button>)}
      <div><small>Authoritative access decision</small><button type="button" aria-pressed={withdrawn}
        onClick={()=>change(()=>setWithdrawn(!withdrawn))}>{withdrawn?'Access reference withdrawn':'Withdraw access reference'}</button></div>
      <div><small>Dependency health</small><button type="button" aria-pressed={!healthy}
        onClick={()=>change(()=>setHealthy(!healthy))}>{healthy?'List service available':'List service unavailable'}</button></div>
    </div>
    <div className="sl-controls"><button type="button" onClick={probe}>Probe the sensitive operation</button></div>
    <p role="status">{outcome||'Compare a positive online control, withdrawn local access, online denial and a dependency outage.'}</p>
    <small>The sensitive route withholds its operation if a required decision is unavailable. Other applications must define their availability and freshness policy.</small>
  </section>
}
