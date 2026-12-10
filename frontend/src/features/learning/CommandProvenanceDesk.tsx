import { useState } from 'react'
import type { ReportActivity } from './missionIds'
import './security-operations.css'
import './command-provenance-desk.css'

type Props = { report: ReportActivity }
const commands = [
  { name:'Padded title', raw:'  Draft report  ', extra:false },
  { name:'Whitespace-only title', raw:'   ', extra:false },
  { name:'Mixed edit fields', raw:'Ready for review', extra:true },
] as const
export function CommandProvenanceDesk({ report }: Props) {
  const [selected,setSelected]=useState(0)
  const [stage,setStage]=useState(0)
  const [observed,setObserved]=useState<number[]>([])
  const command=commands[selected]
  const normalized=command.raw.trim()
  const valid=normalized.length>0
  function advance() {
    const nextStage=stage+1
    setStage(nextStage)
    const next=nextStage===3?[...new Set([...observed,selected])]:observed
    setObserved(next)
    report(next.length===commands.length)
  }
  return (
    <section className="so command-provenance" aria-label="Normalize validate and project command">
      <h3>Move the command while protected fields stay put.</h3>
      <p>Compare a usable normalized title, whitespace, and a request with an extra protected field.</p>
      <div className="so-controls">{commands.map(({name},index)=><button key={name} type="button" aria-pressed={selected===index}
        onClick={()=>{setSelected(index);setStage(0);report()}}>{name}</button>)}</div>
      <div className="command-lane">
        <div><small>Raw request</small><code>{JSON.stringify(command.raw)}</code>{command.extra&&<em>Extra field · owner</em>}</div>
        <div><small>Normalized title</small><code>{stage>0?JSON.stringify(normalized):'Waiting for normalization'}</code></div>
        <div><small>Validate and project</small><b>{stage<2?'Waiting':valid?'Title eligible':'Title is blank'}</b></div>
        <div><small>Stored command</small><b>{stage<3?'No write attempted':valid?normalized:'Original title kept'}</b><small>Owner · server-owned</small></div>
      </div>
      <div className="so-controls"><button type="button" disabled={stage===3} onClick={advance}>{['Normalize title','Validate normalized title','Apply authorized projection','Evidence recorded'][stage]}</button></div>
      <p className="so-note" role="status">{stage===3?valid?'Only the normalized title reaches the update. The fixture projects a narrow command.':'Validation stopped the command. No stored field changed.':
        'The sample caller already has edit permission. Authorization is a separate gate.'} {observed.length}/3 observed.</p>
    </section>
  )
}

const errorCases=['Unknown account','Incorrect password','Authorized edit','Dependency unavailable'] as const
const resultLabels=['401 · SIGN_IN_FAILED','401 · SIGN_IN_FAILED','200 · Title updated','503 · RETRY_LATER']
const privateLabels=['ACCOUNT_ABSENT','CREDENTIAL_REFUSED','EDIT_COMMITTED','DEPENDENCY_UNVERIFIED']
export function ErrorEvidenceFold({ report }: Props) {
  const [mask,setMask]=useState(false)
  const [caseIndex,setCaseIndex]=useState<number>()
  const [checks,setChecks]=useState<number[]>([])
  const [privateView,setPrivateView]=useState(false)
  const [diagnosed,setDiagnosed]=useState<number[]>([])
  function evaluate(index:number) {
    setCaseIndex(index);setPrivateView(false)
    const next=mask?[...new Set([...checks,index])]:checks
    setChecks(next)
    report(next.length===4 && diagnosed.includes(0) && diagnosed.includes(1))
  }
  return (
    <section className="so error-evidence" aria-label="Public error and restricted diagnostic evidence">
      <h3>Keep the public response stable and the evidence useful.</h3>
      <p>Enable the uniform contract. Compare two sign-in failures, a normal edit and an unverified dependency.</p>
      <div className="so-controls"><button type="button" aria-pressed={mask}
        onClick={()=>{setMask(!mask);setCaseIndex(undefined);setChecks([]);setDiagnosed([]);setPrivateView(false);report()}}>Apply uniform public contract</button>
        {errorCases.map((name,index)=><button key={name} type="button" aria-pressed={caseIndex===index} onClick={()=>evaluate(index)}>{name}</button>)}</div>
      <div className="error-fold">
        <div><small>Public response</small><code>{caseIndex===undefined?'Awaiting observation':mask||caseIndex>1?resultLabels[caseIndex]:
          caseIndex===0?'401 · ACCOUNT_ABSENT':'401 · CREDENTIAL_REFUSED'}</code>
          <small>{caseIndex===undefined?'':caseIndex===2?'Title updated':'Ref · report-'+(20+caseIndex)}</small></div>
        <div><small>Restricted event</small><button type="button" disabled={caseIndex===undefined} aria-pressed={privateView}
          onClick={()=>{
            setPrivateView(!privateView)
            if (caseIndex===undefined || privateView || !mask) { report(); return }
            const next=[...new Set([...diagnosed,caseIndex])]
            setDiagnosed(next)
            report(checks.length===4 && next.includes(0) && next.includes(1))
          }}>Inspect correlated event</button>
          {privateView&&caseIndex!==undefined&&<code>{privateLabels[caseIndex]}</code>}</div>
      </div>
      <p className="so-note" role="status">{checks.length}/4 checked under the uniform contract. {diagnosed.filter(value=>value<2).length}/2 distinct sign-in events inspected. {caseIndex===3?'The service could not verify a prerequisite. The original title is unchanged.':''}</p>
    </section>
  )
}
