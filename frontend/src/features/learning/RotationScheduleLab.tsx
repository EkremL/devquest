import { useState } from 'react'
import { GitBranch, GitMerge, Timer } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './session-lifecycle.css'
import './rotation-schedule-lab.css'

type Props={report:ReportActivity}
type Worker='North'|'South'
type Frame={worker:Worker; action:'observe'|'commit'; outcome:string}
type WorkerView={seen:number|null; result:'pending'|'committed'|'declined'}
const workers:Worker[]=['North','South']
const empty:Record<Worker,WorkerView>={North:{seen:null,result:'pending'},South:{seen:null,result:'pending'}}
export function RotationScheduleLab({report}:Props) {
  const [views,setViews]=useState(empty)
  const [winner,setWinner]=useState<Worker>()
  const [frames,setFrames]=useState<Frame[]>([])
  const [observed,setObserved]=useState<Worker[]>([])
  function observe(worker:Worker) {
    const seen=winner?2:1
    setViews({...views,[worker]:{seen,result:'pending'}})
    setFrames([...frames,{worker,action:'observe',outcome:`Observed v${seen}`}])
    report()
  }
  function resolve(worker:Worker) {
    const accepted=views[worker].seen===1&&!winner
    const nextWinner=winner??(accepted?worker:undefined)
    const next:Record<Worker,WorkerView>={...views,[worker]:{...views[worker],result:accepted?'committed':'declined'}}
    setViews(next);setWinner(nextWinner)
    setFrames([...frames,{worker,action:'commit',outcome:accepted?'Commit v2':'No eligible write'}])
    const finished=nextWinner&&workers.every(name=>next[name].result!=='pending'&&next[name].seen===1)
    const witnesses=finished?[...new Set([...observed,nextWinner])]:observed
    setObserved(witnesses);report(witnesses.length===2)
  }
  function rewind(){setViews(empty);setWinner(undefined);setFrames([]);report()}
  return <section className="sl rs-schedule" aria-label="Competing issuer worker schedule">
    <header><Timer aria-hidden="true"/><div><h3>Give both workers the same starting view.</h3><p>Let both observe v1. Choose who reaches the conditional write first, then reverse the schedule.</p></div></header>
    <div className="rs-worker-bays">
      {workers.map(worker=><div key={worker}>
        <strong>{worker} worker</strong>
        <button type="button" disabled={views[worker].seen!==null} onClick={()=>observe(worker)}>Observe as {worker}</button>
        <button type="button" disabled={views[worker].seen===null||views[worker].result!=='pending'} onClick={()=>resolve(worker)}>Resolve {worker} write</button>
        <small>{views[worker].seen===null?'No snapshot':`Observed v${views[worker].seen} · ${views[worker].result}`}</small>
      </div>)}
    </div>
    <div className="rs-trace" aria-label="Observed and committed events">
      {workers.map(worker=><div key={worker}><span>{worker}</span>
        {[0,1,2,3].map(index=><span key={index} data-live={frames[index]?.worker===worker} data-action={frames[index]?.action}>
          {frames[index]?.worker===worker?frames[index].outcome:'·'}</span>)}</div>)}
    </div>
    <div className="rs-revision"><GitBranch aria-hidden="true"/><strong>Durable family version v{winner?2:1}</strong><span>{winner?`One successor recorded by ${winner}`:'Original remains eligible'}</span></div>
    <div className="sl-controls"><button type="button" onClick={rewind}>Rewind both workers</button><span>{observed.length} / 2 overlapping schedules verified</span></div>
    <p role="status">{!frames.length?'Observations alone do not retire the original grant.':winner?`One committed successor. ${frames.at(-1)?.outcome}.`:'No committed change yet. Both workers can still see the same version.'}</p>
    <small>Fixed conditional-write model. v1 is the only eligible predecessor. Workers hold observations, and the store owns the version.</small>
  </section>
}

const incidents=[
  {name:'Delivery incomplete',delivery:'No success receipt confirmed',proven:true},
  {name:'Delivery confirmed',delivery:'Success receipt confirmed',proven:true},
  {name:'Unknown evidence',delivery:'No matching retirement evidence',proven:false},
] as const
export function RotationLineageReview({report}:Props) {
  const [incident,setIncident]=useState(0)
  const [lineage,setLineage]=useState(false)
  const [outcome,setOutcome]=useState<string>()
  const [contained,setContained]=useState(false)
  const [recorded,setRecorded]=useState<number[]>([])
  const fixture=incidents[incident]
  function assess(){
    setContained(lineage&&fixture.proven)
    const next=lineage?[...new Set([...recorded,incident])]:recorded
    setRecorded(next);report(next.length===3)
    setOutcome(!lineage?'Inspect issuer lineage before applying a containment decision.':fixture.proven?
      'Withdraw the affected family under the stated policy. Delivery evidence does not establish who presented the retired grant.':
      'Do not withdraw a family based on unresolved evidence. Leave both active.')
  }
  return <section className="sl rs-lineage" aria-label="Scoped grant-family incident review">
    <header><GitMerge aria-hidden="true"/><div><h3>Contain the proven boundary. Preserve the other family.</h3><p>Compare total delivery evidence with what the issuer can establish about retirement.</p></div></header>
    <div className="sl-controls" role="group" aria-label="Fixed issuer incident">{incidents.map((item,index)=><button type="button"
      key={item.name} aria-pressed={incident===index} onClick={()=>{setIncident(index);setLineage(false);setContained(false);setOutcome(undefined);report()}}>{item.name}</button>)}</div>
    <div className="rs-family">
      <div><small>Affected family</small><b>{contained?'Successor withdrawn':'Successor active'}</b>
        <button type="button" onClick={()=>{setLineage(true);setOutcome(undefined);report()}}>Inspect issuer lineage</button>
        {lineage&&<span>{fixture.proven?'Retired predecessor linked to the active successor':'No verified retired-grant match'}</span>}</div>
      <div><small>Separate family</small><b>Active and unaffected</b><span>Its grant association is independent.</span></div>
    </div>
    <p>Client evidence · {fixture.delivery}</p>
    <div className="sl-controls"><button type="button" onClick={assess}>Apply the stated containment policy</button></div>
    <p role="status">{outcome??'The controlled issuer policy is scoped to a verified retired grant within one family.'} {recorded.length} / 3 evidence cases verified.</p>
  </section>
}
