import { useState } from 'react'
import { Archive, Eye, FileLock2, Fingerprint, LockKeyhole, ShieldCheck } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './authentication-incident-desk.css'

type Mission={report:ReportActivity}
const events=[
  {id:'failures',time:'08:42',source:'Edge counters',title:'Unusual sign-in failures',details:'acct-17: 39 failures\nOther accounts: 28 failures\nAdditional required factor: 2 pending',fact:'Focused guessing and reused evidence are plausible. These aggregate counts do not establish where credentials came from.'},
  {id:'archive',time:'08:49',source:'Restricted support audit',title:'Credential field confirmed in export',details:'artifact: support-83\nfield included: session credential\naffected record: incident-session\nvalue: [omitted]',fact:'The audit establishes exposure of a live session credential. Restrict the artifact and invalidate the affected server state.'},
  {id:'read',time:'08:53',source:'Resource decision log',title:'One protected read after export',details:'request: req-408\nserver session: incident-session\ndecision: read allowed\noperator identity: unavailable',fact:'A request used the affected record. The log identifies the session and decision but cannot establish which person made the request.'},
] as const
type EventId=typeof events[number]['id']

export function IncidentTimeline({report}:Mission) {
  const [selected,open]=useState<EventId>('failures')
  const [pinned,pin]=useState<EventId[]>([])
  const row=events.find(row=>row.id===selected)!
  const isPinned=pinned.includes(selected)
  function collect(){
    const next=isPinned?pinned.filter(id=>id!==selected):[...pinned,selected]
    pin(next)
    report(next.length===events.length)
  }
  return <div className="auth-incident" data-incident-desk="timeline">
    <header className="ai-title"><p>Case file · Morning shift</p><h3>Separate the exposure from the attribution.</h3>
      <p>Inspect the three records and pin each observation to the incident note. Preserve the difference between what the system recorded and what the team can infer.</p></header>
    <div className="ai-timeline">
      <ol aria-label="Sanitized incident events">
        {events.map(entry=><li key={entry.id}>
          <button type="button" aria-pressed={selected===entry.id} onClick={()=>open(entry.id)}>
            <time>{entry.time}</time><span><strong>{entry.title}</strong><small>{entry.source}</small></span></button>
        </li>)}
      </ol>
      <div className="ai-log">
        <span>{row.source}</span><pre>{row.details}</pre><p>{row.fact}</p>
        <button type="button" aria-pressed={isPinned} onClick={collect}><Archive size={17} aria-hidden="true"/>{isPinned?'Unpin this observation':'Pin this observation'}</button>
      </div>
    </div>
    <ol className="ai-notes" aria-label="Case notes">
      {pinned.map(id=>events.find(event=>event.id===id)!).map(event=><li key={event.id}><time>{event.time}</time><span>{event.fact}</span></li>)}
    </ol>
    <p className="ai-note" role="status">{pinned.length===3?'Exposure confirmed. Attribution remains open.':`${pinned.length} of 3 observations pinned.`}</p>
  </div>
}

type Controls={uniformReply:boolean; secondFactor:boolean; cancelSession:boolean}
type Scenario='unknown'|'rejected'|'pending'|'withdrawn'|'complete'
const scenarios=[
  {id:'unknown',title:'Unknown account'},
  {id:'rejected',title:'Rejected primary evidence'},
  {id:'pending',title:'Required factor pending'},
  {id:'withdrawn',title:'Old exposed session'},
  {id:'complete',title:'Fresh verified session'},
] as const
const controls=[
  {id:'uniformReply',label:'Use one public failure contract',detail:'Keep diagnostic causes internally',icon:Eye},
  {id:'secondFactor',label:'Require the completed factor',detail:'Delay full identity until verified completion',icon:Fingerprint},
  {id:'cancelSession',label:'Invalidate the exposed record',detail:'Refuse the old handle in the serving store',icon:LockKeyhole},
] as const
type Verification={publicReply:string; audit:string; passes:boolean}

export function checkReopening(scenario:Scenario,config:Controls):Verification {
  switch(scenario){
    case 'unknown':
      return {publicReply:config.uniformReply?'Sign-in failed':'No such account',audit:'unknown-account',passes:config.uniformReply}
    case 'rejected':
      return {publicReply:config.uniformReply?'Sign-in failed':'Incorrect evidence',audit:'invalid-evidence',passes:config.uniformReply}
    case 'pending':
      return {publicReply:config.secondFactor?'Verification pending · protected read blocked':'Protected read permitted before completion',audit:config.secondFactor?'factor-pending':'identity-promoted-prematurely',passes:config.secondFactor}
    case 'withdrawn':
      return {publicReply:config.cancelSession?'Sign-in required · old session refused':'Protected read still permitted',audit:config.cancelSession?'session-revoked':'previous-record-active',passes:config.cancelSession}
    case 'complete':
      return {publicReply:'Protected read permitted',audit:'verified-session',passes:true}
  }
}

export function ReopeningReview({report}:Mission) {
  const [config,configure]=useState<Controls>({uniformReply:false,secondFactor:false,cancelSession:false})
  const [receipts,record]=useState<Partial<Record<Scenario,Verification>>>({})
  const [chosen,select]=useState<Scenario>()
  const [seenExposure,flag]=useState(false)
  const receipt=chosen&&receipts[chosen]
  const passed=scenarios.filter(scenario=>receipts[scenario.id]?.passes).length
  function rehearse(id:Scenario) {
    const outcome=checkReopening(id,config)
    const next={...receipts,[id]:outcome}
    const exposed=seenExposure||!outcome.passes
    flag(exposed)
    record(next)
    select(id)
    report(exposed&&scenarios.every(scenario=>next[scenario.id]?.passes))
  }
  return <div className="auth-incident" data-incident-desk="review">
    <header className="ai-title"><p>Case note · Reopening evidence</p><h3>Verify the login boundary before restoring access.</h3>
      <p>Read one unsafe result on the original fixture. Enable the needed controls, then compare the public reply and private audit reason for all five cases. These are offline result fixtures.</p></header>
    <div className="ai-controls" role="group" aria-label="Defensive control changes">
      {controls.map(control=><button type="button" key={control.id} aria-pressed={config[control.id]} onClick={()=>{
        configure({...config,[control.id]:!config[control.id]});record({});select(undefined);report()
      }}><control.icon size={19} aria-hidden="true"/><span><strong>{control.label}</strong><small>{control.detail}</small></span></button>)}
    </div>
    <div className="ai-cases" role="group" aria-label="Verification fixtures">
      {scenarios.map(scenario=><button type="button" key={scenario.id} aria-pressed={chosen===scenario.id} onClick={()=>rehearse(scenario.id)}>
        {scenario.title}<small>{receipts[scenario.id]?receipts[scenario.id]?.passes?'Confirmed':'Needs repair':'Unverified'}</small>
      </button>)}
    </div>
    <div className="ai-visibility">
      <div><Eye size={18} aria-hidden="true"/><span>What the client sees</span><p>{receipt?.publicReply??'No current receipt'}</p></div>
      <div><FileLock2 size={18} aria-hidden="true"/><span>Restricted internal record</span><p>{receipt?.audit??'No current receipt'}</p></div>
    </div>
    <p className="ai-note" role="status"><ShieldCheck size={17} aria-hidden="true"/> {passed} of 5 cases verified. {
      receipt ? receipt.passes ? 'This result matches the reopening contract.' : 'Keep the service closed until this failure is contained.'
        : 'Changes require fresh observations.'}
    </p>
  </div>
}
