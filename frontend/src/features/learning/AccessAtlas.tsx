import { useState } from 'react'
import { CircleDot, Map, Workflow } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './access-command.css'
import './access-atlas.css'

type Props = {report: ReportActivity}
const records=[
  {name:'North brief',owner:'Mara',team:'North'},
  {name:'North queue',owner:'Ivo',team:'North'},
  {name:'South brief',owner:'Ivo',team:'South'},
] as const
const scopeModes=['Reader role','Own records','North team'] as const

export function ResourceAccessAtlas({report}: Props) {
  const [scope,setScope]=useState(0)
  const [inspected,setInspected]=useState<number>()
  const [seen,setSeen]=useState<string[]>([])
  const isAllowed=(index:number)=>scope===0 || (scope===1?records[index].owner==='Mara':records[index].team==='North')
  function examine(nextScope: number,index: number) {
    const next=[...new Set([...seen,`${nextScope}:${index}`])]
    setSeen(next)
    report(['0:2','1:0','1:1','2:1','2:2'].every(item=>next.includes(item)))
  }
  return <section className="ac az-atlas" aria-label="Resource access atlas">
    <header><Map aria-hidden="true"/><div><h3>Move the access boundary across the map.</h3><p>Choose a policy and inspect the records that move in or out. Mara keeps the same verified identity.</p></div></header>
    <div className="ac-controls" role="group" aria-label="Policy scope">{scopeModes.map((name,index)=><button type="button" key={name}
      aria-pressed={scope===index} onClick={()=>{setScope(index);if(inspected===undefined)report();else examine(index,inspected)}}>{name}</button>)}</div>
    <div className="az-map">
      <span className="az-station"><CircleDot aria-hidden="true"/><b>Mara</b><small>Reader · North</small></span>
      <svg viewBox="0 0 220 135" preserveAspectRatio="none" aria-hidden="true">
        {[21,67,116].map((y,i)=><path key={y} d={`M0 67 H34 C93 67 96 ${y} 154 ${y} H220`} data-permit={isAllowed(i)} data-selected={inspected===i}/>)}
      </svg>
      <div className="az-records">{records.map((row,i)=><button type="button" key={row.name} data-permit={isAllowed(i)}
        aria-pressed={inspected===i} onClick={()=>{setInspected(i);examine(scope,i)}}><strong>{row.name}</strong><small>{row.owner} · {row.team} · {isAllowed(i)?'Permit':'Deny'}</small></button>)}</div>
    </div>
    <p role="status">{inspected===undefined?'Try South under the broad role, then compare owner and team boundaries.':
      `${records[inspected].name}: ${isAllowed(inspected)?'permitted':'denied'} by ${scopeModes[scope]}. The work record’s stored owner is ${records[inspected].owner}.`}</p>
  </section>
}

const evidence=['Export grant','Same workspace','Approved window'] as const
export function AttributeCircuit({report}: Props) {
  const [inputs,setInputs]=useState([true,false,false])
  const [evidenceSeen,setEvidenceSeen]=useState<string[]>([])
  const permits=inputs.every(Boolean)
  function toggle(index:number){
    const next=inputs.map((enabled,i)=>i===index?!enabled:enabled)
    const pattern=next.map(bit=>bit?'1':'0').join('')
    const seen=[...new Set([...evidenceSeen,pattern])]
    setInputs(next);setEvidenceSeen(seen)
    report(['111','011','101','110'].every(item=>seen.includes(item)))
  }
  return <section className="ac az-circuit" aria-label="Export attribute decision circuit">
    <header><Workflow aria-hidden="true"/><div><h3>One output, three independent signals.</h3><p>Reach the permit state, then remove each signal independently to prove the conjunction.</p></div></header>
    <div className="az-gates">
      <div role="group" aria-label="Trusted facts">{evidence.map((item,index)=><button type="button" key={item} aria-pressed={inputs[index]}
        onClick={()=>toggle(index)}>{item}<small>{inputs[index]?'Present':'Missing'}</small></button>)}</div>
      <svg viewBox="0 0 100 120" preserveAspectRatio="none" aria-hidden="true">{[20,60,100].map((y,i)=><path
        key={y} d={`M0 ${y} H28 Q52 ${y} 60 60 H100`} data-permit={inputs[i]}/>)}</svg>
      <div className="az-gate" data-permit={permits}><b>AND</b><strong>{permits?'Permit':'Deny'}</strong></div>
    </div>
    <p role="status">{permits?'All required facts agree.':`First missing input: ${evidence[inputs.findIndex(value=>!value)]}.`}</p>
    <small>The simulated policy reads server-verified grants, the stored record’s workspace and the service clock.</small>
  </section>
}

const review=['Read North · reader','Export North · reviewer','Read South · reader','Export North · reader','Export South · reviewer'] as const
const expected=[true,true,false,false,false]
const placements=['Shared staff gate','Read capability','Export capability','North workspace'] as const
export function LeastPrivilegeReview({report}: Props) {
  const [active,setActive]=useState([true,false,false,false])
  const [caseIndex,setCaseIndex]=useState<number>()
  const [checked,setChecked]=useState<number[]>([])
  const [capturedBroad,setCapturedBroad]=useState(false)
  const decisions=review.map((_,i)=>active[0] || (i===0||i===2?active[1]:active[2]&&i!==3) && (!active[3]||(i!==2&&i!==4)))
  const exact=decisions.every((value,i)=>value===expected[i])
  return <section className="ac az-release" aria-label="Least privilege release witness">
    <header><CircleDot aria-hidden="true"/><div><h3>Keep two doors. Close three.</h3><p>Replace the broad gate. Prove the intended operations still work and rerun the neighboring refusals.</p></div></header>
    <div className="az-patches" role="group" aria-label="Fixture policy ingredients">{placements.map((name,index)=><button type="button" key={name}
      aria-pressed={active[index]} onClick={()=>{setActive(active.map((on,i)=>i===index?!on:on));setCaseIndex(undefined);setChecked([]);report()}}>{name}</button>)}</div>
    <ol className="az-cases">{review.map((name,index)=><li key={name} data-permit={decisions[index]}>
      <button type="button" aria-pressed={caseIndex===index} onClick={()=>{
        const next=exact?[...new Set([...checked,index])]:[]
        if(active[0]&&!expected[index])setCapturedBroad(true)
        setCaseIndex(index);setChecked(next);report(capturedBroad&&exact&&next.length===review.length)
      }}>{name}</button><span>{decisions[index]?'Permit':'Deny'}</span><small>{checked.includes(index)?'Verified':expected[index]?'Expect permit':'Expect deny'}</small>
    </li>)}</ol>
    <p role="status">{caseIndex===undefined?'Capture an unintended permit on the broad gate before validating the candidate.':
      `${review[caseIndex]}: ${decisions[caseIndex]?'permit':'deny'}, ${decisions[caseIndex]===expected[caseIndex]?'matches expectation':'unexpected access'}. ${checked.length} / ${review.length} candidate cases verified.`}</p>
  </section>
}
