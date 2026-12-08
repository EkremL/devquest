import { useState } from 'react'
import { ArrowDown, ArrowRight, Layers3, ScanLine, ShieldCheck } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './execution-boundary.css'

type Mission = { report: ReportActivity }
const stages = ['Servlet container', 'Security filters', 'DispatcherServlet', 'Export service'] as const
const requests = [
  { id:'anonymous', name:'Anonymous GET', stop:1, outcome:'Sign-in required', reason:'The request guard has no verified caller. MVC is skipped.' },
  { id:'viewer', name:'Verified viewer GET', stop:1, outcome:'Route denied', reason:'Identity is established. The viewer lacks export:read, so MVC is skipped.' },
  { id:'csrf', name:'Verified export POST without CSRF', stop:1, outcome:'CSRF refused', reason:'This browser fixture requires CSRF evidence for POST. A session does not replace it.' },
  { id:'allowed', name:'Verified export GET', stop:3, outcome:'Export available', reason:'Route access permits continuation. The application separately confirms the stored record belongs to the caller’s workspace.' },
] as const

export function RequestBoundary({report}:Mission) {
  const [choice, select] = useState(0)
  const [step, move] = useState(-1)
  const [observed, mark] = useState<string[]>([])
  const request = requests[choice]
  const stopped = step === request.stop
  function advance() {
    if (stopped) { move(-1); return }
    const next = step + 1
    move(next)
    const seen = next === request.stop ? [...new Set([...observed,request.id])] : observed
    mark(seen)
    report(seen.length === requests.length)
  }
  return <div className="execution-boundary" data-engine="boundary">
    <header><p>Execution boundary · browser export</p><h3>Did the controller run?</h3>
      <p>Step through four fixed requests. Track where the servlet chain can stop and when the application gets a chance to evaluate the record.</p></header>
    <div className="eb-probes" role="group" aria-label="Request fixtures">
      {requests.map((entry,index)=><button type="button" key={entry.id} aria-pressed={choice===index} onClick={()=>{select(index);move(-1)}}>{entry.name}</button>)}
    </div>
    <ol className="eb-execution" aria-label="Request execution">
      {stages.map((stage,index)=><li key={stage} data-frame={index===step?'active':index<step?'passed':stopped?'skipped':'waiting'}>
        <span>0{index+1}</span><strong>{stage}</strong>
        <small>{index<step?'Executed':index===step?stopped?'Decided here':'Reached':stopped?'Skipped':'Waiting'}</small>
      </li>)}
    </ol>
    <button type="button" className="eb-step" onClick={advance}><ArrowRight size={18} aria-hidden="true"/>{stopped?'Reset this request':'Advance request'}</button>
    <p className="eb-feedback" role="status">{stopped?<><strong>{request.outcome}. </strong>{request.reason}</>:step<0?'The request has not entered the container.':stages[step]+' received the request.'} <span>{observed.length} of 4 paths observed.</span></p>
  </div>
}

type Entry = 'http' | 'service'
type Workspace = 'north' | 'south'
type Receipt = { allowed:boolean; reason:string }
export function decideExport(entry:Entry,workspace:Workspace,domainGuard:boolean):Receipt {
  if (workspace==='north') return {allowed:true,reason:'The verified North caller has the read grant. The stored export is in scope.'}
  if (domainGuard) return {allowed:false,reason:'The export service refused the stored South record before providing data.'}
  return {allowed:true,reason:entry==='http'?'The route passed its authority check. No stored-workspace rule refused the record.':'The internal entry never crossed MVC. The absent service guard left the record outside the stated scope.'}
}

export function ExportBoundaryRehearsal({report}:Mission) {
  const [protectedRecord, protect] = useState(false)
  const [last, show] = useState<Receipt>()
  const [exposure, found] = useState(false)
  const [verified, mark] = useState<string[]>([])
  function probe(entry:Entry,workspace:Workspace) {
    const result=decideExport(entry,workspace,protectedRecord)
    const sawExposure=exposure||(!protectedRecord&&workspace==='south'&&result.allowed)
    const next=protectedRecord?[...new Set([...verified,entry+'/'+workspace])]:verified
    show(result)
    found(sawExposure)
    mark(next)
    report(sawExposure&&next.length===4)
  }
  return <div className="execution-boundary" data-engine="domain-review">
    <header><p>Release rehearsal · one service, two entry points</p><h3>Put the record check where both callers reach it.</h3>
      <p>A verified North reader reaches the export service through MVC and through a trusted internal entry. Both have the operation grant. Test a South record, enable the common guard, then test both records from both entries.</p></header>
    <div className="eb-rehearsal">
      {([{id:'http',title:'HTTP controller',icon:ScanLine},{id:'service',title:'Internal service entry',icon:Layers3}] as const).map(({id,title,icon:Icon})=>
        <section key={id} aria-label={title}><h4><Icon size={20} aria-hidden="true"/>{title}</h4>
          {(['north','south'] as const).map(workspace=><button type="button" key={workspace} onClick={()=>probe(id,workspace)}>
            {workspace==='north'?'North export':'South export'}{protectedRecord&&verified.includes(id+'/'+workspace)&&<small>Checked</small>}
          </button>)}
        </section>)}
      <div className="eb-shared"><ArrowDown size={18} aria-hidden="true"/><button type="button" aria-pressed={protectedRecord} onClick={()=>{
        protect(!protectedRecord);show(undefined);mark([]);report()
      }}><ShieldCheck size={20} aria-hidden="true"/> Enforce stored workspace in the service <small>{protectedRecord?'On':'Off'}</small></button></div>
    </div>
    <p className="eb-feedback" role="status">{last?<><strong>{last.allowed?'Data returned.':'Data withheld. '}</strong> {last.reason}</>:'Choose a record at either entry point.'} <span>{verified.length} of 4 corrected paths verified.</span></p>
  </div>
}
