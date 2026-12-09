import { useState } from 'react'
import { ArrowRight, Network, Timer } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './token-laboratory.css'
import './stateless-continuity-board.css'

type Props = {report: ReportActivity}

export function RequestScopeTimeline({report}: Props) {
  const [session,setSession]=useState(false)
  const [secondBearer,setSecondBearer]=useState(false)
  const [stage,setStage]=useState(0)
  const [evidence,setEvidence]=useState<string[]>([])
  const firstRan=stage>=1
  const firstCleared=stage>=2
  const secondRan=stage===3
  const secondSource=secondBearer?'Bearer verified':session?'Session context loaded':'No identity · 401'

  function advance() {
    const nextStage=stage+1
    setStage(nextStage)
    const observed=session&&!secondBearer?'session':!session?(secondBearer?'verified':'missing'):undefined
    if (nextStage!==3||!observed) {
      report()
      return
    }
    const next=[...new Set([...evidence,observed])]
    setEvidence(next)
    report(next.length===3)
  }

  return <section className="ti ss-timeline" aria-label="Request scope timeline">
    <header><Network aria-hidden="true"/><div><h3>End the request. Follow the identity.</h3><p>Inspect the cleared holder before the next request begins.</p></div></header>
    <div className="ti-controls">
      <button type="button" aria-pressed={session} onClick={()=>{setSession(!session);setStage(0);report()}}>{session?'Session-backed fixture':'STATELESS fixture'}</button>
      <button type="button" aria-pressed={secondBearer} onClick={()=>{setSecondBearer(!secondBearer);setStage(0);report()}}>{secondBearer?'Bearer attached to request 2':'Request 2 has no bearer'}</button>
    </div>
    <ol className="ss-trace">
      <li data-live={firstRan}><span>01 / first request</span><strong>{firstRan?'Bearer verified':'Bearer present'}</strong><small>{firstRan?'Holder contains a request identity':'Awaiting verification'}</small></li>
      <li data-live={firstCleared}><ArrowRight aria-hidden="true"/><span>02 / boundary</span><strong>{firstCleared?'Holder cleared':'Request still pending'}</strong><small>{firstCleared&&session?'Separate session context saved':'No shared holder'}</small></li>
      <li data-live={secondRan}><ArrowRight aria-hidden="true"/><span>03 / second request</span><strong>{secondRan?secondSource:'Awaiting request 2'}</strong><small>{secondRan?'Holder cleared at this request’s exit, too':'New request boundary'}</small></li>
    </ol>
    <div className="ti-controls">
      {secondRan?<button type="button" onClick={()=>{setStage(0);report()}}>Rewind request trace</button>:
        <button type="button" onClick={advance}>{['Run first request','Exit first request','Run second request'][stage]}</button>}
      <span>{evidence.length} / 3 paths recorded</span>
    </div>
    <p role="status">{secondRan?secondSource+'. Compare no bearer, new verification, and explicit session context loading.':
      firstCleared?'The holder is empty at the boundary in both configurations.':'Both fixtures start with one verified bearer. The session-backed model explicitly persists a separate context.'}</p>
  </section>
}

type StateSource = 'local' | 'cache' | 'fresh'
const sources: {id: StateSource; label: string}[]=[
  {id:'local',label:'Local token check'},
  {id:'cache',label:'Cached eligibility'},
  {id:'fresh',label:'Live eligibility'},
]

export function ContinuityClockBench({report}: Props) {
  const [time,setTime]=useState(0)
  const [loggedOut,setLoggedOut]=useState(false)
  const [source,setSource]=useState<StateSource>('local')
  const [available,setAvailable]=useState(true)
  const [outcome,setOutcome]=useState<string>()
  const [evidence,setEvidence]=useState<string[]>([])
  const cacheFresh=time<4
  const accessValid=time<8
  function change(action:()=>void) {
    action();setOutcome(undefined);report()
  }
  function probe() {
    const offline=source!=='local'&&!(source==='cache'&&cacheFresh)&&!available
    const denies=loggedOut&&source!=='local'&&!(source==='cache'&&cacheFresh)
    const observation=!accessValid?'expired':offline?'unavailable':denies?'revoked':
      loggedOut?(source==='cache'?'cached':'local'):undefined
    const next=[...new Set([...evidence,...(observation?[observation]:[])])]
    setOutcome(!accessValid?'401 · access lifetime ended':offline?'503 · eligibility unavailable. Operation withheld.':
      denies?'Denial · issuer logout marker reached this service.':loggedOut?
        '200 · retained access copy still passes this decision path.':'200 · access and eligibility checks permit the operation.')
    setEvidence(next)
    report(next.length===5)
  }
  return <section className="ti ss-clock" aria-label="Credential and eligibility clocks">
    <header><Timer aria-hidden="true"/><div><h3>Three clocks, one logout.</h3><p>Log out at t=0, then investigate a synthetic access copy at a second client.</p></div></header>
    <div className="ss-controls ti-controls">
      <button type="button" aria-pressed={loggedOut} onClick={()=>change(()=>{setLoggedOut(!loggedOut);setTime(0)})}>{loggedOut?'Restore signed-in fixture':'Log out and cancel renewal'}</button>
      <button type="button" aria-pressed={!available} onClick={()=>change(()=>setAvailable(!available))}>{available?'Eligibility service online':'Eligibility service offline'}</button>
    </div>
    <div className="ss-chart">
      <ol aria-label="Independent state lifetimes">
        <li><span>Access credential</span><div className="ss-track" aria-hidden="true"><b style={{width:'80%'}}/><i style={{left:`${time*10}%`}}/></div><small>{accessValid?'Valid until t=8':'Expired'}</small></li>
        <li><span>Issuer renewal</span><div className="ss-track" aria-hidden="true"><b style={{width:loggedOut?'0%':'100%'}}/><i style={{left:`${time*10}%`}}/></div><small>{loggedOut?'Cancelled at t=0':'Eligible throughout timeline'}</small></li>
        <li><span>Cached eligibility</span><div className="ss-track" aria-hidden="true"><b style={{width:'40%'}}/><i style={{left:`${time*10}%`}}/></div><small>{cacheFresh?'Entry valid until t=4':'Fresh eligibility required'}</small></li>
      </ol>
      <label>Inspection time <span aria-hidden="true">t={time}</span><input type="range" min="0" max="10" value={time}
        onChange={event=>change(()=>setTime(Number(event.target.value)))}/></label>
    </div>
    <div className="ti-controls" role="group" aria-label="Eligibility source">
      {sources.map(mode=><button type="button" key={mode.id} aria-pressed={source===mode.id} onClick={()=>change(()=>setSource(mode.id))}>{mode.label}</button>)}
    </div>
    <div className="ti-controls"><button type="button" onClick={probe}>Probe retained access</button><span>{evidence.length} / 5 outcomes observed</span></div>
    <p role="status">{outcome??'Compare local acceptance, cached acceptance, fresh denial, a dependency outage and the exact expiration boundary.'}</p>
    <small>Fixture policy: logout cancels renewal and records an issuer marker. Live eligibility denies after that marker. Cache misses use live state and an outage withholds the operation. Spring does not supply this application policy automatically.</small>
  </section>
}
