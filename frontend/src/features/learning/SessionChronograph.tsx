import { useState } from 'react'
import { AppWindow, Clock3, Database, Fingerprint, HardDrive, Radio, Server } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './session-chronograph.css'

type Mission={report:ReportActivity}
type Event='visit'|'signin'|'read'
type RecordState='empty'|'anonymous'|'authenticated'
const events=[
  {id:'visit', label:'Open roster'},
  {id:'signin', label:'Submit verified sign-in'},
  {id:'read', label:'Fetch protected roster'},
] as const

export function SessionLedger({report}:Mission) {
  const [record,setRecord]=useState<RecordState>('empty')
  const [log,write]=useState<readonly {event:Event; observation:string}[]>([])
  const [denied,setDenied]=useState(false)
  const [accepted,setAccepted]=useState(false)
  const [rotated,setRotated]=useState(false)
  const cookie=record==='empty'?'Empty jar':record==='anonymous'?'S-00':'S-17'
  function exercise(event:Event) {
    let observation:string
    if(event==='visit'){
      if(record==='empty')setRecord('anonymous')
      observation=record==='empty'?'Created anonymous S-00. The response asks the browser to store this handle.':'The request reused the browser’s existing handle.'
    }else if(event==='signin'){
      setRecord('authenticated')
      if(record==='anonymous')setRotated(true)
      observation=record==='anonymous'?'Rotated S-00 to S-17 and saved the operator’s context. The browser receives the replacement cookie.':'Verified the operator and saved the context associated with S-17.'
    }else{
      const allowed=record==='authenticated'
      setDenied(denied||!allowed)
      setAccepted(accepted||allowed)
      observation=allowed?'200 · S-17 restored an authenticated context. The configured roster read policy permitted access.':
        record==='empty'?'Read blocked · the browser sent no cookie. This protected request creates no session.':'Read blocked · S-00 resolved to a record without authenticated context.'
    }
    write([...log.slice(-3),{event,observation}])
    report((denied||event==='read'&&record!=='authenticated')&&(accepted||event==='read'&&record==='authenticated')&&
      (rotated||event==='signin'&&record==='anonymous'))
  }
  return <div className="session-chronograph" data-chronograph="ledger">
    <header className="ch-title"><p>Roster on one server</p><h3>A cookie can point to a session before anyone signs in.</h3>
      <p>Open the roster, try the protected read, sign in and try it again. Watch the browser handle and the stored authentication move independently.</p></header>
    <div className="ch-twins">
      <div className="ch-browser"><AppWindow size={23} aria-hidden="true"/><span>Browser cookie jar</span><strong>{cookie}</strong>
        <small>{record==='empty'?'No session handle stored':'Opaque value carried with eligible requests'}</small></div>
      <div className="ch-bridge" aria-hidden="true"><Radio size={22}/></div>
      <div className="ch-store"><Database size={23} aria-hidden="true"/><span>Server record</span><strong>{record==='empty'?'No record':record==='anonymous'?'Anonymous form state':'Authenticated roster operator'}</strong>
        <small>{record==='authenticated'?'S-17 · S-00 is retired if it existed':record==='anonymous'?'S-00 · no saved identity':'Wait for the first visit'}</small></div>
    </div>
    <div className="ch-actions" role="group" aria-label="Roster request controls">
      {events.map(event=><button type="button" key={event.id} onClick={()=>exercise(event.id)}>{event.label}</button>)}
      {record!=='empty'&&<button type="button" onClick={()=>{setRecord('empty');write([]);setDenied(false);setAccepted(false);setRotated(false);report()}}>Restart this fixture</button>}
    </div>
    <ol className="ch-log" aria-label="Session receipts">
      {log.map((row,i)=><li key={i}><Fingerprint size={17} aria-hidden="true"/>{row.observation}</li>)}
    </ol>
    <p className="ch-note" role="status">{log.at(-1)?.observation??'Start by opening the public roster page.'}</p>
  </div>
}

type Node='A'|'B'
type Store='local'|'shared'
type Reading={node:Node; store:Store; minute:number; verdict:string; reason:string}
export function readRoster(node:Node,store:Store,minute:number,available:boolean):Reading {
  if(store==='shared'&&!available)return {node,store,minute,verdict:'Unavailable',reason:'The shared lookup timed out. No context was restored and no roster data was released.'}
  if(store==='local'&&node==='B')return {node,store,minute,verdict:'Record absent',reason:'The cookie arrived. This node cannot look up the record that exists only on A.'}
  if(minute>=480)return {node,store,minute,verdict:'Absolute expiry',reason:'The authenticated session reached eight hours. A recent accepted request does not extend that limit.'}
  return {node,store,minute,verdict:'Read permitted',reason:'The cookie resolved to usable authenticated state. The existing roster read grant permits this request.'}
}
const minutes=[478,479,480,481]
const displayTime=(minute:number)=>`${Math.floor((480+minute)/60).toString().padStart(2,'0')}:${String(minute%60).padStart(2,'0')}`

export function SessionFailover({report}:Mission) {
  const [minute,setMinute]=useState(479)
  const [store,setStore]=useState<Store>('local')
  const [available,setAvailable]=useState(true)
  const [latest,setLatest]=useState<Reading>()
  const [proof,setProof]=useState<string[]>([])
  const required=['Record absent/B','Read permitted/A','Read permitted/B','Absolute expiry/B','Unavailable/B']
  function observe(node:Node) {
    const result=readRoster(node,store,minute,available)
    const key=result.verdict+'/'+node
    const next=proof.includes(key)||result.verdict==='Read permitted'&&store!=='shared'?proof:[...proof,key]
    setLatest(result)
    setProof(next)
    report(required.every(item=>next.includes(item)))
  }
  function change(value:Store) {
    setStore(value)
    setLatest(undefined)
    setAvailable(true)
    report()
  }
  return <div className="session-chronograph" data-chronograph="failover">
    <header className="ch-title"><p>Failover rehearsal · Session created at 08:00</p><h3>The same cookie reaches both nodes. Only one sees a session.</h3>
      <p>Compare A and B with local storage. Rehearse a fresh sign-in with shared storage, then examine the expiry boundary and a repository timeout. Every probe reads a copy of the same fixture.</p></header>
    <div className="ch-clock">
      <label htmlFor="roster-clock"><Clock3 size={19} aria-hidden="true"/> Request time <span aria-hidden="true">{displayTime(minute)}</span></label>
      <input id="roster-clock" type="range" min={478} max={481} step={1} value={minute} aria-valuetext={displayTime(minute)}
        onChange={event=>{setMinute(Number(event.currentTarget.value)); setLatest(undefined); report()}}/>
      <ol>{minutes.map(time=><li key={time} data-deadline={time===480}>{displayTime(time)}{time===480&&<small>Absolute limit</small>}</li>)}</ol>
    </div>
    <div className="ch-actions" role="group" aria-label="Session repositories">
      <button type="button" aria-pressed={store==='local'} onClick={()=>change('local')}><HardDrive size={17} aria-hidden="true"/> Local sign-in fixture</button>
      <button type="button" aria-pressed={store==='shared'} onClick={()=>change('shared')}><Database size={17} aria-hidden="true"/> Fresh shared-store fixture</button>
      <button type="button" disabled={store!=='shared'} aria-pressed={!available} onClick={()=>{setAvailable(!available);setLatest(undefined);report()}}>Simulate repository timeout</button>
    </div>
    <div className="ch-route">
      <div><AppWindow size={22} aria-hidden="true"/><span>Browser sends <code>ROSTER_SESSION=[redacted]</code></span></div>
      <div role="group" aria-label="Choose a serving node">{(['A','B'] as const).map(node=><button type="button" key={node}
        aria-pressed={latest?.node===node} onClick={()=>observe(node)}><Server size={20} aria-hidden="true"/> Send to node {node}</button>)}</div>
    </div>
    <p className="ch-note" role="status">{latest ? <><strong>{latest.verdict} on {latest.node} at {displayTime(latest.minute)}.</strong> {latest.reason}</> :
      'Send a request to inspect cookie delivery and server-side lookup.'} <strong>{required.filter(id=>proof.includes(id)).length} of 5 observations.</strong></p>
  </div>
}
