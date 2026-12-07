import { useState } from 'react'
import { ArrowRight, Cable, Clock3, KeyRound, ScanLine } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './credential-journeys.css'

type Mission={report:ReportActivity}
type Format='opaque'|'local'
type Destination='api'|'issuer'
type Credential='access'|'refresh'
const journeys=[
  {id:'opaque',title:'Opaque access',destination:'Resource API → issuer',method:'Fresh active-state lookup'},
  {id:'local',title:'Self-contained access',destination:'Resource API → trusted keys',method:'Local validation'},
] as const
const destinationName={api:'Report API',issuer:'Token issuer'}

export function CredentialRoutes({report}:Mission) {
  const [token,select]=useState<Credential>('access')
  const [format,setFormat]=useState<Format>('opaque')
  const [result,show]=useState<{destination:Destination; note:string}>()
  const [visited,setVisited]=useState<string[]>([])
  function send(destination:Destination) {
    const correct=token==='access'?destination==='api':destination==='issuer'
    const id=token==='access'?format:'refresh'
    const next=correct&&!visited.includes(id)?[...visited,id]:visited
    const note=token==='refresh'
      ? correct?'The issuer checks the refresh grant. The replacement access credential is for the resource API.':'The API refuses the refresh credential. Renewal belongs to the issuer.'
      : correct?format==='opaque'?'The resource API asks its configured issuer whether the opaque access token is active.':'The resource API verifies this protected envelope with configured keys. Its policy still decides the read.'
      :'This issuer endpoint expects refresh evidence. It does not serve the report.'
    show({destination,note})
    setVisited(next)
    report(next.length===3)
  }
  return <div className="credential-journeys" data-journeys="routes">
    <header className="cj-head"><p>Independent request authentication</p><h3>Follow an access credential. Then follow renewal.</h3>
      <p>Keep the API and issuer separate. Route a fictional access credential in both formats and send the refresh credential to its intended endpoint.</p></header>
    <div className="cj-origin" role="group" aria-label="Credential held by the client">
      {(['access','refresh'] as const).map(kind=><button type="button" aria-pressed={token===kind} key={kind}
        onClick={()=>{select(kind);show(undefined);report()}}><KeyRound size={19} aria-hidden="true"/>{kind==='access'?'Access credential':'Refresh credential'}</button>)}
    </div>
    <div className="cj-tracks" role="group" aria-label="Access credential formats">
      {journeys.map(lane=><button type="button" key={lane.id} disabled={token==='refresh'} aria-pressed={format===lane.id&&token==='access'}
        onClick={()=>{setFormat(lane.id); show(undefined); report()}}>
        <span><strong>{lane.title}</strong><small>{lane.destination}</small></span>
        <ArrowRight size={19} aria-hidden="true"/><small>{lane.method}</small>
      </button>)}
    </div>
    <div className="cj-origin" role="group" aria-label="Route credential">
      {(['api','issuer'] as const).map(destination=><button type="button" key={destination} onClick={()=>send(destination)}>
        <Cable size={17} aria-hidden="true"/>Send to {destinationName[destination]}</button>)}
    </div>
    <p className="cj-note" role="status">{result?<>{destinationName[result.destination]} · {result.note}</>:'A credential earns meaning at the expected receiver.'} <strong>{visited.length} of 3 journeys observed.</strong></p>
  </div>
}

type Policy='live'|'offline'|'cached'
type Event='issued'|'withdrawn'|'timeout'|'expired'
type Result={decision:'Allowed'|'Denied'|'Unavailable'; observation:string}
const moments=[
  {id:'issued',time:'00:00', event:'Active'},
  {id:'withdrawn',time:'02:00', event:'Withdrawn'},
  {id:'timeout',time:'02:30', event:'Lookup unavailable'},
  {id:'expired',time:'05:00', event:'Access expiry'},
] as const

export function evaluateWithdrawal(policy:Policy,event:Event):Result {
  if(event==='expired')return {decision:'Denied',observation:'Access lifetime ended at 05:00.'}
  if(event==='issued')return {decision:'Allowed',observation:'The credential is active and grants the read.'}
  if(policy==='offline')return {decision:'Allowed',observation:'Local checks still pass. This verifier received no grant update.'}
  if(policy==='cached')return {decision:'Allowed',observation:'The verifier reused a cached active decision. The cancellation has not reached this lookup.'}
  if(event==='timeout')return {decision:'Unavailable',observation:'Current status is unavailable. The API keeps protected data closed.'}
  return {decision:'Denied',observation:'The authority reports inactive. The API refuses the read.'}
}

export function WithdrawalContract({report}:Mission) {
  const [event,setEvent]=useState<Event>('issued')
  const [policy,choose]=useState<Policy>('offline')
  const [seen,setSeen]=useState<string[]>([])
  const comparisons=['offline/withdrawn','live/issued','live/withdrawn','live/timeout','live/expired']
  const labels={offline:'Local rule replay',cached:'Cached active decision',live:'Fresh authority check'}
  const baseline=evaluateWithdrawal('offline',event)
  const result=evaluateWithdrawal(policy,event)
  function observe(moment:Event) {
    const next=[...new Set([...seen,policy+'/'+moment])]
    setSeen(next)
    setEvent(moment)
    report(comparisons.every(point=>next.includes(point)))
  }
  return <div className="credential-journeys" data-journeys="withdrawal">
    <header className="cj-head"><p>Credential lifecycle · release guarantee</p><h3>Cancellation must take effect before the token expires.</h3>
      <p>The API must withhold protected reports when current authorization is unknown. Compare local verification with current checks at each checkpoint. Every probe starts with the shown fixture state.</p></header>
    <div className="cj-origin" role="group" aria-label="Resource verifier">
      {([{id:'offline',label:'Local only'},{id:'cached',label:'Cached active decision'},{id:'live',label:'Fresh authority check'}] as const).map(option=>
        <button type="button" key={option.id} aria-pressed={policy===option.id} onClick={()=>{choose(option.id);report()}}><ScanLine size={18} aria-hidden="true"/>{option.label}</button>)}
    </div>
    <div className="cj-timeline" role="group" aria-label="Credential lifecycle checkpoint">
      {moments.map(moment=><button type="button" key={moment.id} aria-pressed={event===moment.id}
        onClick={()=>observe(moment.id)}>
        <Clock3 size={17} aria-hidden="true"/><strong>{moment.time}</strong><small>{moment.event}</small>
      </button>)}
    </div>
    <div className="cj-results">
      {[{label:'Original local verifier',...baseline},{label:labels[policy],...result}].map(row=><div key={row.label} data-decision={row.decision}>
        <span>{row.label}</span><strong>{row.decision}</strong><p>{row.observation}</p>
      </div>)}
    </div>
    <p className="cj-note" role="status"><strong>{result.decision}.</strong> {result.observation}
      <strong> {comparisons.filter(point=>seen.includes(point)).length} of 5 comparisons observed.</strong></p>
  </div>
}
