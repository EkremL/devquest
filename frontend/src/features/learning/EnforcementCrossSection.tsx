import { useState } from 'react'
import type { ReportActivity } from './missionIds'
import './security-operations.css'
import './enforcement-cross-section.css'

type Props = { report: ReportActivity }
const pathCases = [
  { name:'Current roster · new report', member:true, duplicate:false, edge:true },
  { name:'Stale roster · removed member', member:false, duplicate:false, edge:true },
  { name:'Current roster · duplicate report', member:true, duplicate:true, edge:true },
  { name:'Unexpected network path', member:true, duplicate:false, edge:false },
] as const
export function EnforcementCrossSection({ report }: Props) {
  const [selected,setSelected] = useState(0)
  const [authority,setAuthority] = useState(false)
  const [step,setStep] = useState(0)
  const [observed,setObserved] = useState<number[]>([])
  const fixture=pathCases[selected]
  const refusal=!fixture.edge?1:authority&&!fixture.member?2:fixture.duplicate?3:0
  const labels=['Network and gateway','Domain authorization','Database invariant']
  const accepted=['Trusted service path',authority?'Current membership confirmed':'Cached membership reused','Unique key accepted']
  const denied=['Unexpected service path refused','Current membership denies write','Duplicate key refused']
  function reset(action:()=>void) { action();setStep(0);report() }
  function advance() {
    const nextStep=step+1
    setStep(nextStep)
    const qualifies=refusal>0?nextStep===refusal:nextStep===3
    const next=qualifies&&authority?[...new Set([...observed,selected])]:observed
    setObserved(next)
    report(next.length===pathCases.length)
  }
  const finished=step===(refusal||3)
  return (
    <section className="so enforcement-section" aria-label="Enforcement path with independent evidence">
      <h3>Replace a repeated decision with an independent check.</h3>
      <p>Review the stale roster fixture and switch the service to authoritative membership. Recheck the new report, refusal and constraint cases.</p>
      <div className="so-controls">
        <button type="button" aria-pressed={authority} onClick={()=>reset(()=>{setAuthority(!authority);setObserved([])})}>Use current membership in the service</button>
        {pathCases.map(({name},index)=><button type="button" key={name} aria-pressed={selected===index} onClick={()=>reset(()=>setSelected(index))}>{name}</button>)}
      </div>
      <ol className="enforcement-spans">{labels.map((label,index)=>{
        const skipped=finished&&refusal>0&&index>=refusal
        const reached=index<step
        const blocked=refusal===index+1
        return <li key={label} data-outcome={skipped?'skipped':reached&&blocked?'denied':reached?'allowed':'waiting'}>
          <b>{label}</b><span>{skipped?'Skipped':!reached?'Awaiting trace':blocked?denied[index]:accepted[index]}</span></li>
      })}</ol>
      <button type="button" onClick={advance} disabled={finished}>Advance one layer</button>
      <p className="so-note" role="status">{finished?refusal?denied[refusal-1]+'. No write committed.':
        authority?'The current member created one report.':'The cached decision was reused. Treat this path as unverified.':'The reached stages update independently.'} {observed.length}/4 verified.</p>
    </section>
  )
}

const releaseRows=[
  { label:'Authorized new report', gate:'Current membership', output:'Commit observed' },
  { label:'Removed workspace member', gate:'Current membership', output:'Refused · no write' },
  { label:'Duplicate report identifier', gate:'Unique constraint', output:'Refused · no duplicate row' },
  { label:'Unclassified service path', gate:'Deny default', output:'Refused · later layers skipped' },
] as const
export function DefenseReleaseBench({ report }: Props) {
  const [gates,setGates]=useState<string[]>([])
  const [seen,setSeen]=useState<string[]>([])
  const [message,setMessage]=useState<string>()
  function probe(index:number) {
    const row=releaseRows[index]
    if(!gates.includes(row.gate)){setMessage('No verified '+row.gate.toLowerCase()+' decision. Hold the release.');report();return}
    const next=[...new Set([...seen,row.label])]
    setSeen(next)
    setMessage(row.output+'.')
    report(next.length===releaseRows.length)
  }
  return (
    <section className="so defense-release" aria-label="Layered release proof">
      <h3>Build a release decision from independent assertions.</h3>
      <p>Enable each required control. Exercise the normal operation and prove the three refusals.</p>
      <div className="so-controls">{['Current membership','Unique constraint','Deny default'].map(gate=><button
        key={gate} type="button" aria-pressed={gates.includes(gate)} onClick={()=>{
          setGates(gates.includes(gate)?gates.filter(value=>value!==gate):[...gates,gate]);setSeen([]);setMessage(undefined);report()
        }}>{gate}</button>)}</div>
      <div className="defense-release-cases">{releaseRows.map((row,index)=><div key={row.label}><button type="button" onClick={()=>probe(index)}>{row.label}</button>
        <small>{seen.includes(row.label)?row.output:'Awaiting evidence'}</small></div>)}</div>
      <p className="so-note" role="status">{message??'Release status follows checked observations for the current controls.'} {seen.length}/4 verified.</p>
    </section>
  )
}
