import { useState } from 'react'
import type { ReportActivity } from './missionIds'
import './security-operations.css'
import './protected-admission-desk.css'

type Props = { report: ReportActivity }
const budgetCases = [
  { name:'Calm window', values:[0,1,0] },
  { name:'Busy shared source', values:[4,1,0] },
  { name:'Protected account hold', values:[0,5,0] },
  { name:'Service guard active', values:[0,1,8] },
] as const
const gauges = [{key:'Source',limit:4},{key:'Account',limit:5},{key:'Shared capacity',limit:8}] as const
export function AdmissionGauges({ report }: Props) {
  const [selected,setSelected] = useState(0)
  const [diagnoses,setDiagnoses] = useState<number[]>([])
  const [feedback,setFeedback] = useState<string>()
  const fixture=budgetCases[selected]
  const limiting=gauges.find((rule,index)=>fixture.values[index]===rule.limit)?.key??'No exhausted budget'
  function mark(choice:string) {
    if(choice!==limiting){setFeedback('Compare the current counts against each limit. This budget did not make the decision.');report();return}
    const next=[...new Set([...diagnoses,selected])]
    setDiagnoses(next)
    setFeedback(limiting==='No exhausted budget'?'Ordinary admission continues to authentication.':limiting+' is at its modeled limit. The request did not reach authentication.')
    report(next.length===budgetCases.length)
  }
  return (
    <section className="so admission-gauges" aria-label="Independent admission budgets">
      <h3>Find the boundary that owns this refusal.</h3>
      <p>Use the fixed operator observations. Compare source, account and service budgets against their own limits.</p>
      <div className="so-controls">{budgetCases.map(({name},index)=><button key={name} type="button" aria-pressed={selected===index}
        onClick={()=>{setSelected(index);setFeedback(undefined);report()}}>{name}</button>)}</div>
      <div className="budget-instruments">{gauges.map(({key,limit},index)=><div key={key} data-limit={fixture.values[index]===limit}>
        <b>{key}</b><meter aria-label={key+' used quota'} value={fixture.values[index]} min={0} max={limit}/><small>{fixture.values[index]} / {limit} used</small>
      </div>)}</div>
      <div className="so-controls" role="group" aria-label="Identify first exhausted budget">
        {[...gauges.map(gauge=>gauge.key),'No exhausted budget'].map(choice=><button type="button" key={choice} onClick={()=>mark(choice)}>{choice}</button>)}
      </div>
      <p className="so-note" role="status">{feedback??'Record the deciding budget. The counts are fixed aggregate samples.'} {diagnoses.length}/4 verified.</p>
    </section>
  )
}

export function RecoveryWindow({ report }: Props) {
  const [tick,setTick]=useState(0)
  const [fallback,setFallback]=useState(false)
  const [checks,setChecks]=useState<string[]>([])
  const [result,setResult]=useState<string>()
  function probe(kind:'protected'|'unrelated'|'accessible') {
    const scope=kind==='protected'?tick<3?'hold':'reopen':kind==='unrelated'?'unrelated':fallback?'fallback':''
    const next=scope?[...new Set([...checks,scope])]:checks
    setChecks(next)
    setResult(kind==='protected'?tick<3?'429 · retry after '+(3-tick)+' simulated minutes. The existing hold is unchanged.':
      'The hold expired. The request proceeds to ordinary authentication.':kind==='unrelated'?'The unrelated account still reaches normal authentication.':
        fallback?'A supported alternate verification path remains available.':'The user is stuck because the optional challenge is unavailable.')
    report(['hold','reopen','unrelated','fallback'].every(key=>next.includes(key)))
  }
  return (
    <section className="so recovery-window" aria-label="Bounded recovery and supported fallback">
      <h3>Verify the hold ends where the policy promises.</h3>
      <p>Check the held account before and at expiry. Confirm another account and an accessible recovery path still work.</p>
      <div className="recovery-clock">
        <label htmlFor="recovery-minute">Simulated minute <strong>{tick}</strong></label>
        <input id="recovery-minute" type="range" min={0} max={4} step={1} value={tick}
          onChange={event=>{setTick(Number(event.target.value));setResult(undefined);report()}}/>
        <div><small>Hold starts · 0</small><small>Hold ends · 3</small></div>
      </div>
      <div className="so-controls">
        <button type="button" onClick={()=>probe('protected')}>Probe held account</button>
        <button type="button" onClick={()=>probe('unrelated')}>Probe unrelated account</button>
        <button type="button" aria-pressed={fallback} onClick={()=>{setFallback(!fallback);setResult(undefined);report()}}>Enable accessible fallback</button>
        <button type="button" onClick={()=>probe('accessible')}>Probe challenge unavailable</button>
      </div>
      <p className="so-note" role="status">{result??'Select the clock position or recovery policy and then observe a request path.'} {checks.length}/4 observations.</p>
    </section>
  )
}
