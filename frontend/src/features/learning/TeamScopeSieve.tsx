import { useState } from 'react'
import { ArrowRight, Filter, History } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './access-command.css'
import './team-scope-sieve.css'

type Props = {report: ReportActivity}
type Caller = 'Owner' | 'Manager' | 'Administrator'
const roles: readonly Caller[]=['Owner','Manager','Administrator']
const tasks=[
  {id:'N-42',owner:'Lea',team:'North',title:'Index review'},
  {id:'N-51',owner:'Ivo',team:'North',title:'Export check'},
  {id:'S-17',owner:'Tess',team:'South',title:'Rebuild receipt'},
] as const
function projection(caller: Caller,index:number,moved=false) {
  const task=tasks[index]
  const team=moved&&index===0?'South':task.team
  return {team, allowed:caller==='Administrator'||(caller==='Owner'?task.owner==='Lea':team==='North')}
}

export function TeamScopeSieve({report}: Props) {
  const [caller,setCaller]=useState<Caller>('Owner')
  const [selected,setSelected]=useState<number>()
  const [seen,setSeen]=useState<string[]>([])
  const permitted=tasks.map((_,index)=>projection(caller,index).allowed)
  function inspect(index:number){
    const next=[...new Set([...seen,`${caller}:${index}`])]
    setSelected(index);setSeen(next)
    report(['Owner:0','Owner:1','Manager:1','Manager:2','Administrator:2'].every(item=>next.includes(item)))
  }
  return <section className="ac ts-sieve" aria-label="Readable collection sieve">
    <header><Filter aria-hidden="true"/><div><h3>Keep the records the caller can actually read.</h3><p>Pass the same collection through each identity’s scope. Inspect the same record under two identities.</p></div></header>
    <div className="ac-controls" role="group" aria-label="Verified caller">{roles.map(role=><button type="button" aria-pressed={caller===role}
      key={role} onClick={()=>{setCaller(role);setSelected(undefined);report()}}>{role}</button>)}</div>
    <div className="ts-cascade">
      <span><Filter aria-hidden="true"/> <b>{caller==='Owner'?'Owner = Lea':caller==='Manager'?'Current managed team = North':'Explicit read-all grant'}</b></span>
      <ol aria-label="Stored fixture collection">{tasks.map((task,index)=><li key={task.id} data-allowed={permitted[index]}>
        <button type="button" aria-pressed={selected===index} onClick={()=>inspect(index)}><code>{task.id}</code><strong>{task.title}</strong>
          <small>{task.owner} · {task.team}</small></button><ArrowRight aria-hidden="true"/><span>{permitted[index]?'Retained':'Filtered'}</span></li>)}</ol>
    </div>
    <p role="status">{selected===undefined?`${permitted.filter(Boolean).length} / ${tasks.length} records retained.`:
      `${tasks[selected].id} · ${permitted[selected]?'retained':'filtered'} for the ${caller.toLowerCase()}. ${permitted.filter(Boolean).length} / ${tasks.length} visible.`}</p>
    <small>The sieve models a projected result. An in-memory filter does not add a predicate to a database query.</small>
  </section>
}

export function TeamRosterReplay({report}: Props) {
  const [moved,setMoved]=useState(false)
  const [current,setCurrent]=useState(false)
  const [caller,setCaller]=useState<Caller>('Manager')
  const [outcome,setOutcome]=useState<string>()
  const [results,setResults]=useState<string[]>([])
  const effective=moved&&current
  const north=projection(caller,0,effective)
  function change(action:()=>void){action();setOutcome(undefined);report()}
  function probe(){
    const next=[...new Set([...results,`${moved}:${current}:${caller}`])]
    setResults(next)
    setOutcome(`N-42 · ${north.allowed?'retained':'filtered'} · effective workspace ${north.team}.`)
    report(['false:false:Manager','true:false:Manager','true:true:Manager','true:true:Owner','true:true:Administrator'].every(x=>next.includes(x)))
  }
  return <section className="ac ts-roster" aria-label="Team membership revision replay">
    <header><History aria-hidden="true"/><div><h3>Move the member. Inspect both versions.</h3><p>Record the manager’s old access. Replay the old snapshot after Lea moves, then verify the current manager, owner and administrator decisions.</p></div></header>
    <div className="ts-versions">
      <div><small>Roster v1 · cached</small><strong>Lea → North</strong><code>N-42 · North scope</code></div>
      <ArrowRight aria-hidden="true"/>
      <div data-new={moved}><small>Authoritative roster · {moved?'v2':'v1'}</small><strong>Lea → {moved?'South':'North'}</strong>
        <button type="button" aria-pressed={moved} onClick={()=>change(()=>setMoved(!moved))}>
          {moved?'Return Lea to North':'Move Lea to South'}</button></div>
    </div>
    <div className="ac-controls">
      <button type="button" aria-pressed={current} onClick={()=>change(()=>setCurrent(!current))}>{current?'Use cached roster':'Use authoritative roster'}</button>
      <span>Decision source: {current?'authoritative roster':'cached v1'}</span>
    </div>
    <div className="ac-controls" role="group" aria-label="Scope policy identity">{roles.map(role=><button type="button" key={role}
      aria-pressed={caller===role} onClick={()=>change(()=>setCaller(role))}>{role}</button>)}</div>
    <div className="ac-controls"><button type="button" onClick={probe}>Evaluate N-42</button></div>
    <p role="status">{outcome??'Choose a source and inspect N-42. This fixture derives task scope from the owner’s current team, while ownership itself stays the same.'}</p>
  </section>
}
