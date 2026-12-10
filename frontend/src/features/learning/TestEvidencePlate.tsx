import { useState } from 'react'
import type { ReportActivity } from './missionIds'
import './engineering-debugger.css'
import './test-evidence-plate.css'

type Props={report:ReportActivity}
const observations=['HTTP status','Reached policy stage','Protected row count'] as const
const defects=[
  {name:'Wrong response',different:[0],status:'Expected 403 · observed 200'},
  {name:'Wrong refusal stage',different:[1],status:'Expected authorization · observed another gate'},
  {name:'Unexpected effect',different:[2],status:'Expected zero new rows · observed one'},
] as const

export function evidenceSurvivors(enabled:readonly number[]) {
  return defects.filter(item=>!item.different.some(index=>enabled.includes(index))).map(item=>item.name)
}

export function TestEvidencePlate({report}:Props) {
  const [selected,setSelected]=useState<number[]>([0])
  const [result,setResult]=useState<number[]>()
  const [gap,setGap]=useState(false)
  function toggle(index:number) {
    setSelected(selected.includes(index)?selected.filter(item=>item!==index):[...selected,index])
    setResult(undefined)
    report()
  }
  function evaluate() {
    const survivors=evidenceSurvivors(selected)
    setResult(selected)
    const seenGap=gap||survivors.length>0
    setGap(seenGap)
    report(seenGap&&survivors.length===0)
  }
  return <section className="engr test-evidence-plate" aria-label="Observable evidence coverage plate">
    <h3>See what a green status assertion misses.</h3>
    <p>Run the selected assertions against three fixed counterexamples. Add evidence until each regression is caught.</p>
    <div className="engr-controls" role="group" aria-label="Assertions in the suite">
      {observations.map((label,index)=><button type="button" key={label} aria-pressed={selected.includes(index)} onClick={()=>toggle(index)}>{label}</button>)}
    </div>
    <ul className="test-evidence-defects">{defects.map(item=>{
      const caught=result?.some(index=>item.different.some(value=>value===index))
      return <li key={item.name} data-caught={caught}><strong>{item.name}</strong><small>{item.status}</small><b>{result===undefined?'Pending':caught?'Caught':'Survived'}</b></li>
    })}</ul>
    <button type="button" onClick={evaluate}>Run evidence comparison</button>
    <p className="engr-result" role="status">{result===undefined?'The comparison awaits your current assertions.':
      evidenceSurvivors(result).length>0?'Some regressions survived the selected assertions.':'All three regressions are distinguished by the current evidence.'}</p>
  </section>
}

const targets=['Pure permission decision','Actual servlet filter path','Committed stored effect'] as const
const seams=['Unit','MockMvc with security','Database integration'] as const
export function EvidencePlanBoard({report}:Props) {
  const [active,setActive]=useState(0)
  const [assignments,setAssignments]=useState<Record<number,string>>({})
  const [sanitized,setSanitized]=useState(false)
  const [notice,setNotice]=useState<string>()
  function assign(label:string){setAssignments({...assignments,[active]:label});setNotice(undefined);report()}
  function review(){
    const missing=targets.find((_,index)=>assignments[index]!==seams[index])
    setNotice(missing?'Evidence missing for '+missing.toLowerCase()+'.':!sanitized?
      'The suite still needs disposable, sanitized data.':
      'The plan covers the policy, servlet filter path and the stored effect with isolated data.')
    report(!missing&&sanitized)
  }
  return <section className="engr evidence-plan" aria-label="Test evidence placement">
    <h3>Put each verification at its own boundary.</h3>
    <p>Attach a test seam to each observation. A test of policy alone cannot establish its use in a request.</p>
    <div className="evidence-targets">{targets.map((label,index)=><button type="button" key={label} aria-pressed={active===index} onClick={()=>{setActive(index);report()}}>
      <b>{label}</b><small>{assignments[index]??'Unassigned'}</small></button>)}</div>
    <div className="engr-controls" role="group" aria-label="Place a test boundary">
      {seams.map(label=><button type="button" key={label} onClick={()=>assign(label)}>{label}</button>)}
    </div>
    <div className="engr-controls">
      <button type="button" aria-pressed={sanitized} onClick={()=>{setSanitized(!sanitized);setNotice(undefined);report()}}>Use isolated synthetic fixtures</button>
      <button type="button" onClick={review}>Review evidence plan</button>
    </div>
    <p className="engr-result" role="status">{notice??'Select a boundary and attach the evidence it can produce.'}</p>
  </section>
}
