import { useState } from 'react'
import { Filter, Layers3 } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './token-laboratory.css'
import './filter-dispatch-scope.css'

type Props={report:ReportActivity}
const dispatches=['Nested REQUEST','Later ASYNC','Separate ERROR','GET /health','POST /health'] as const
export function DispatchContactSheet({report}:Props) {
  const [map,setMap]=useState(true)
  const [asyncHook,setAsync]=useState(false)
  const [probed,setProbed]=useState(new Set<string>())
  const [note,setNote]=useState('')
  function probe(index:number){
    const outcome=index===0?'One body call. Nested re-entry found the marker.':
      index===1?!map?'The container mapping prevents entry.':asyncHook?'The mapped ASYNC dispatch runs the opted-in body.':
        'The container delivers ASYNC, but the default hook skips the body.':
      index===2?'The separate ERROR dispatch is skipped by the default hook.':
      index===3?'The exact method and path match the application skip rule.':'The near-miss method still enters the filter body.'
    const evidence=index===1?`async:${map}:${asyncHook}`:`row:${index}`
    const next=new Set([...probed,evidence])
    setProbed(next);setNote(outcome)
    report(['row:0','async:true:false','async:true:true','async:false:true','row:2','row:3','row:4'].every(key=>next.has(key)))
  }
  return <section className="ti fd-sheet" aria-label="Servlet dispatch probe matrix">
    <header><Layers3 aria-hidden="true"/><div><h3>Trace the marker across dispatches.</h3><p>Compare default and opted-in ASYNC, then remove the container route and test it again.</p></div></header>
    <div className="ti-controls">
      <button type="button" aria-pressed={map} onClick={()=>{setMap(!map);setNote('');report()}}>{map?'ASYNC mapped by container':'ASYNC absent from container mapping'}</button>
      <button type="button" aria-pressed={asyncHook} onClick={()=>{setAsync(!asyncHook);setNote('');report()}}>{asyncHook?'Filter opts in to ASYNC':'Default ASYNC hook'}</button>
    </div>
    <div className="fd-grid" aria-label="Dispatch routes">
      <span>Dispatch</span><span>Container</span><span>Filter body</span>
      {dispatches.map((kind,index)=>{
        const enters=index!==1||map
        const calls=index===0||index===4||index===1&&map&&asyncHook
        return <div className="fd-row" key={kind} data-call={calls}>
          <button type="button" onClick={()=>probe(index)}>{kind}</button>
          <span>{enters?'Mapped':'Bypassed'}</span><strong>{calls?'One body call':'Skipped'}</strong>
        </div>
      })}
    </div>
    <p role="status">{note||'Choose a row to capture exactly why the marker or hook applies.'}</p>
    <small>One filter instance and one request marker in the nested REQUEST case. Separate registrations are tested below.</small>
  </section>
}

const positions=['Before context setup','After context setup','After authorization'] as const
export function FilterOwnershipRail({report}:Props) {
  const [position,setPosition]=useState(2)
  const [duplicate,setDuplicate]=useState(true)
  const [stops,setStops]=useState(false)
  const [valid,setValid]=useState(true)
  const [last,setLast]=useState<string>()
  const [cases,setCases]=useState<string[]>([])
  function inspect(){
    const result=duplicate?'Double registration':position!==1?'Misordered authentication':
      valid?'Controller observed verified context':stops?'Failure handled before application':'Failure response written with invalid continuation'
    setLast(result)
    const next=[...new Set([...cases,result])]
    setCases(next)
    report(['Double registration','Misordered authentication','Controller observed verified context','Failure handled before application'].every(value=>next.includes(value)))
  }
  function configure(){setLast(undefined);report()}
  return <section className="ti fd-rail" aria-label="Filter registration and response ownership">
    <header><Filter aria-hidden="true"/><div><h3>Repair one intentional filter registration.</h3><p>Probe the defective deployment, isolate order, and check the valid and rejected controls.</p></div></header>
    <div className="fd-placements" role="group" aria-label="Filter position">
      {positions.map((place,index)=><button type="button" key={place} aria-pressed={position===index} onClick={()=>{setPosition(index);configure()}}>
        <small>{place}</small><strong>{index===position?'Custom verifier here':'Open slot'}</strong></button>)}
    </div>
    <div className="ti-controls">
      <button type="button" aria-pressed={duplicate} onClick={()=>{setDuplicate(!duplicate);configure()}}>{duplicate?'Two independent registrations':'Security chain registration only'}</button>
      <button type="button" aria-pressed={valid} onClick={()=>{setValid(!valid);configure()}}>{valid?'Verified evidence':'Rejected evidence'}</button>
      <button type="button" aria-pressed={stops} onClick={()=>{setStops(!stops);configure()}}>{stops?'Stop on failure':'Continue after response'}</button>
      <button type="button" onClick={inspect}>Probe chain execution</button>
    </div>
    <div className="fd-inspection"><span>Registration count</span><strong>{duplicate?'2 independent markers':'1 marked filter'}</strong>
      <span>Observed effect</span><strong>{last??'No execution captured'}</strong></div>
    <p role="status">{last??'The fixture places context setup before authorization and requires a terminal rejection.'}</p>
  </section>
}
