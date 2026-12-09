import { useState } from 'react'
import { Boxes, FileSearch, GitCommitHorizontal, MoveRight } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './session-lifecycle.css'
import './renewal-transaction-theater.css'

type Props = {report: ReportActivity}
type Stage = 'ready' | 'checked' | 'staged' | 'committed' | 'delivered' | 'aborted' | 'undelivered'
type Event = 'check' | 'stage' | 'commit' | 'deliver' | 'interrupt'
const transitions: Partial<Record<Stage,Partial<Record<Event,Stage>>>> = {
  ready: {check:'checked'},
  checked: {stage:'staged'},
  staged: {commit:'committed',interrupt:'aborted'},
  committed: {deliver:'delivered',interrupt:'undelivered'},
}
export function stepRenewal(stage: Stage, event: Event): Stage {
  return transitions[stage]?.[event]??stage
}
export function renewalEvidence(stage:Stage) {
  const committed=stage==='committed'||stage==='delivered'||stage==='undelivered'
  return {committed,predecessorEligible:!committed,clientReceived:stage==='delivered'}
}
const stepButtons: Partial<Record<Stage,{event:Event; label:string}>>={
  ready:{event:'check',label:'Check issuer eligibility'},
  checked:{event:'stage',label:'Stage replacement pair'},
  staged:{event:'commit',label:'Commit both row changes'},
  committed:{event:'deliver',label:'Deliver success receipt'},
}
const transactions: Record<Stage,string>={
  ready:'Awaiting eligibility checks. The browser has no new response.',
  checked:'The named fixture passed all issuer checks. The durable rows have not changed.',
  staged:'The successor verifier and predecessor retirement are provisional. Return no credential material yet.',
  committed:'Both durable rows changed together. A response is still outstanding.',
  delivered:'The issuer committed the new state and the client received the result.',
  aborted:'No success receipt. The interruption preceded commit, so the predecessor remains eligible in this fixture.',
  undelivered:'No success receipt. The interruption followed commit, so the predecessor stays retired.',
}

export function RenewalTransactionTheater({report}:Props) {
  const [stage,setStage]=useState<Stage>('ready')
  const [receipts,setReceipts]=useState<Stage[]>([])
  const step=stepButtons[stage]
  const state=renewalEvidence(stage)
  function advance(event:Event) {
    const next=stepRenewal(stage,event)
    if(next===stage)return
    setStage(next)
    const captures=stepButtons[next]?receipts:[...new Set([...receipts,next])]
    setReceipts(captures)
    report((['aborted','undelivered','delivered'] as const).every(outcome=>captures.includes(outcome)))
  }
  function rehearse() { setStage('ready'); report() }
  return <section className="sl rt-theater" aria-label="Sealed renewal transaction">
    <header><Boxes aria-hidden="true"/><div><h3>Close the connection on either side of commit.</h3><p>Watch the issuer’s records and the client’s receipt change independently.</p></div></header>
    <div className="sl-controls">
      <button type="button" onClick={()=>step?advance(step.event):rehearse()}>{step?.label??'Rehearse a new attempt'}</button>
      {(stage==='staged'||stage==='committed')&&<button type="button" onClick={()=>advance('interrupt')}>Interrupt delivery</button>}
      <span>{receipts.length} / 3 outcomes observed</span>
    </div>
    <div className="rt-casework">
      <div data-state={stage==='staged'?'staged':undefined}><small>Write set · private</small>
        <strong>{stage==='staged'?'Grant A retirement + Grant B insertion':'No staged changes'}</strong>
        <span>{stage==='staged'?'Visible only inside the unit of work':'Provisional work never reaches the client'}</span></div>
      <div className="rt-seal" data-committed={state.committed}><GitCommitHorizontal aria-hidden="true"/><span>Commit</span></div>
      <div data-state={state.committed?'durable':undefined}><small>Issuer · durable record</small>
        <strong>Grant A · {state.predecessorEligible?'eligible':'retired'}</strong><span>Grant B · {state.committed?'recorded':'absent'}</span></div>
    </div>
    <div className="rt-delivery" data-delivered={state.clientReceived} data-lost={stage==='undelivered'||stage==='aborted'}>
      <MoveRight aria-hidden="true"/><div><small>Client · transport evidence</small><strong>{state.clientReceived?'Success receipt received':stage==='undelivered'||stage==='aborted'?'No success receipt':'Awaiting receipt'}</strong></div>
    </div>
    <p role="status">{transactions[stage]}</p>
    <small>Fictional issuer with one eligible predecessor. Grant A and B are labels only. The lab never sends an HTTP request or produces a credential.</small>
  </section>
}

const gates=['Lookup','Proof','Expiry','Revocation','Account'] as const
const deflections=[
  'No matching record was located.',
  'The supplied proof did not verify.',
  'The clock is exactly at the exclusive deadline.',
  'The grant is already withdrawn.',
  'The current account is ineligible.',
] as const

export function RenewalEligibilityConveyor({report}:Props) {
  const [faults,setFaults]=useState<number[]>([])
  const [failure,setFailure]=useState(-1)
  const [seen,setSeen]=useState<number[]>([])
  const [masked,setMasked]=useState(false)
  const [tested,setTested]=useState(false)
  function inspect(){
    const boundary=faults.length?Math.min(...faults):-1
    const results=[...new Set([...seen,boundary])]
    const observedMask=masked||faults.length>1
    setFailure(boundary);setTested(true);setSeen(results);setMasked(observedMask)
    report(results.length===6&&observedMask)
  }
  return <section className="sl rt-conveyor" aria-label="Issuer eligibility gates">
    <header><MoveRight aria-hidden="true"/><div><h3>Put a refusal on the issuer’s path.</h3><p>Check independent denials and a passing control, then combine two defects to see which one is reached.</p></div></header>
    <ol className="rt-gates">{gates.map((name,index)=><li key={name}
      data-reach={!tested?'waiting':failure===index?'refused':failure===-1||index<failure?'passed':'skipped'}>
      <button type="button" aria-pressed={faults.includes(index)} onClick={()=>{
        setFaults(faults.includes(index)?faults.filter(item=>item!==index):[...faults,index]);setTested(false);report()
      }}><b>{name}</b>
        <small>{!tested?faults.includes(index)?'Fixture defect set':'Expected to pass':failure===index?'Rejected here':failure===-1||index<failure?'Passed':'Not reached'}</small></button></li>)}</ol>
    <div className="sl-controls"><button type="button" onClick={inspect}>Evaluate issuer eligibility</button>
      <span>{seen.length} / 6 boundaries observed · {masked?'precedence verified':'compare combined defects'}</span></div>
    <p role="status">{!tested?'Set the fixture evidence and trace the first decisive gate.':failure===-1?'The eligible control reaches issuance staging.':deflections[failure]+' The application returns the same bounded unsuccessful result for ineligible grants.'}</p>
    <small>The order is declared for this issuer. Matching proof alone establishes neither current eligibility nor durable issuance.</small>
  </section>
}

const incidents=['Trace A','Trace B','Trace C'] as const
const reconstructions=['Retirement did not commit','Retirement committed'] as const
export function DeliveryReconstruction({report}:Props) {
  const [incident,setIncident]=useState(0)
  const [store,setStore]=useState(false)
  const [choice,setChoice]=useState<number>()
  const [seen,setSeen]=useState<number[]>([])
  const committed=incident>0
  function conclude(answer:number) {
    setChoice(answer)
    const found=store&&answer===Number(committed)?[...new Set([...seen,incident])]:seen
    setSeen(found);report(found.length===3)
  }
  return <section className="sl rt-reconstruct" aria-label="Renewal delivery evidence desk">
    <header><FileSearch aria-hidden="true"/><div><h3>Same absent receipt. Different recorded state.</h3><p>Check what the client knows. Then reveal the authoritative row change before drawing a conclusion.</p></div></header>
    <div className="sl-controls" role="group" aria-label="Delivery scenarios">{incidents.map((name,index)=><button type="button" key={name}
      aria-pressed={incident===index} onClick={()=>{setIncident(index);setStore(false);setChoice(undefined);report()}}>{name}</button>)}</div>
    <div className="rt-observations">
      <div><small>Client trace</small><strong>{incident===2?'Success receipt received':'No success receipt'}</strong></div>
      <div><small>Authoritative store</small><button type="button" onClick={()=>{setStore(true);setChoice(undefined);report()}}>Inspect issuer rows</button>
        {store&&<strong>{committed?'Grant A retired · Grant B present':'Grant A eligible · Grant B absent'}</strong>}</div>
    </div>
    <div className="sl-controls" role="group" aria-label="Commit conclusion">{reconstructions.map((name,index)=><button key={name}
      type="button" aria-pressed={choice===index} onClick={()=>conclude(index)}>{name}</button>)}</div>
    <p role="status">{choice===undefined?'Verify one conclusion per incident.':!store?'Inspect the issuer rows before deciding.':choice===Number(committed)?'The conclusion agrees with durable evidence.':'Compare the predecessor and successor rows again.'} {seen.length} / 3 incidents verified.</p>
  </section>
}
