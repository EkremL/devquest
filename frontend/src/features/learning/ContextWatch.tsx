import { useState } from 'react'
import { Activity, ArrowDown, Braces, GitBranch } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './context-watch.css'

type Props = { report: ReportActivity }
const fields = ['Principal', 'Credentials', 'Authorities', 'Trust flag'] as const
const snapshots = [
  { name:'Before verification', type:'No Authentication in holder', origin:'Submitted token goes to the manager. The holder snapshot has no caller.', values:['—','—','—','—'] },
  { name:'After verification', type:'UsernamePasswordAuthenticationToken', origin:'The configured provider accepted the proof. The mechanism associated its result with this thread.', values:['fixture-reviewer','null (erased)','[report:read]','true'] },
  { name:'After request exit', type:'No Authentication in holder', origin:'Request cleanup removed the thread association. Persistence is a separate repository operation.', values:['—','—','—','—'] },
] as const

export function AuthenticationWatch({ report }: Props) {
  const [selected, select] = useState(0)
  const [inspected, inspect] = useState<number[]>([])
  const [captured, capture] = useState<number[]>([])
  const snapshot = snapshots[selected]
  function record() {
    const next = [...new Set([...captured,selected])]
    capture(next)
    report(next.length === snapshots.length)
  }
  return <section className="context-watch" data-context-watch="snapshot">
    <header><p><Braces size={16} aria-hidden="true"/> SecurityContext · frozen snapshots</p><h3>Where did this caller come from?</h3>
      <p>Inspect fields on a trusted provider result, then capture the holder before and after the request. These are fictional observations.</p></header>
    <div className="cw-browser">
      <ol aria-label="Request boundary snapshots">{snapshots.map((state,index)=><li key={state.name}>
        <button type="button" aria-pressed={index===selected} aria-label={state.name + (captured.includes(index)?', captured':', pending')} onClick={()=>{select(index);inspect([])}}>
          <span>0{index+1}</span><strong>{state.name}</strong><small>{captured.includes(index)?'Captured':'Pending'}</small>
        </button></li>)}</ol>
      <div className="cw-object">
        <p><code>SecurityContextHolder → SecurityContext</code></p><ArrowDown size={15} aria-hidden="true"/>
        <h4>{snapshot.type}</h4>
        {selected===1&&<dl>{fields.map((field,index)=><div key={field}><dt><button type="button" aria-pressed={inspected.includes(index)} onClick={()=>{inspect([...new Set([...inspected,index])]);report(captured.length===snapshots.length)}}>{field}</button></dt>
          <dd><code>{inspected.includes(index)?snapshot.values[index]:'Inspect field'}</code></dd></div>)}</dl>}
        <p>{snapshot.origin}</p>
        <button type="button" disabled={selected===1&&inspected.length<fields.length} onClick={record}>Capture this snapshot</button>
      </div>
    </div>
    <p role="status" className="cw-receipt">{captured.length} of 3 snapshots captured. {selected===1&&inspected.length<4?'Inspect all four fields before capturing the provider result.':'Compare the holder across request boundaries.'}</p>
  </section>
}

const policies = [
  { name:'Plain worker task', during:'No caller', after:'No caller', failure:false, key:'plain', reason:'The request thread’s holder does not supply an identity to a regular pool worker.' },
  { name:'Scoped report task', during:'fixture-reviewer', after:'No caller', failure:false, key:'scoped', reason:'The wrapper supplied the trusted context for this task and restored the empty baseline.' },
  { name:'Scoped task throws', during:'fixture-reviewer', after:'No caller', failure:true, key:'failure', reason:'The exception propagated and the worker context was restored in finally.' },
  { name:'Unscoped assignment', during:'fixture-reviewer', after:'fixture-reviewer', failure:false, key:'leak', reason:'This deliberately faulty fixture assigned a context without establishing a cleanup boundary.' },
] as const

export function WorkerScopeRehearsal({report}:Props) {
  const [policy,choose] = useState(0)
  const [phase,move] = useState(0)
  const [seen,mark] = useState<string[]>([])
  const current=policies[policy]
  function advance() {
    if(phase===2) {move(0);return}
    if(phase===1) {
      const next=[...new Set([...seen,current.key])]
      mark(next)
      report(next.length===policies.length)
    } else report(seen.length===policies.length)
    move(phase+1)
  }
  return <section className="context-watch" data-context-watch="worker">
    <header><p><GitBranch size={16} aria-hidden="true"/> Single reused worker · fictional report service</p><h3>Who does the next task see?</h3>
      <p>Dispatch a report task and then probe the same worker. Compare plain, scoped, exceptional and faulty handoffs.</p></header>
    <div className="cw-policies" role="group" aria-label="Worker dispatch policy">
      {policies.map((entry,index)=><button type="button" key={entry.key} aria-pressed={index===policy} onClick={()=>{choose(index);move(0)}}>{entry.name}</button>)}
    </div>
    <div className="cw-lanes">
      <div><span>Servlet thread</span><strong>fixture-reviewer</strong><small>Verified report caller</small></div>
      <div><span>Worker · report task</span><strong>{phase>0?current.during:'Awaiting dispatch'}</strong><small>{phase>0&&current.failure?'Delegate threw':'Task boundary'}</small></div>
      <div data-leak={phase===2&&current.key==='leak'}><span>Same worker · follow-up</span><strong>{phase===2?current.after:'Awaiting probe'}</strong><small>Expected baseline: no caller</small></div>
    </div>
    <button type="button" onClick={advance}><Activity size={16} aria-hidden="true"/>{['Dispatch report task','Probe reused worker','Replay this dispatch'][phase]}</button>
    <p className="cw-receipt" role="status">{phase===2?current.reason:phase===1?'Inspect the task result, then check what survived its boundary.':'The worker starts empty for each independent fixture.'} {seen.length} of 4 policies verified.</p>
  </section>
}
