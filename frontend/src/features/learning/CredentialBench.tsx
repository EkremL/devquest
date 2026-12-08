import { useState } from 'react'
import { FlaskConical, Scale } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './credential-bench.css'

type Props = {report:ReportActivity}
const verifiers = [
  '$2a$05$BlzxGmPUKX/gE1Zrk.qjMuo0s/NMIcTGxZ85fkXn4hha/lwywHQFa',
  '$2a$05$GQktqadQGuvECkqrBpiS/O7bCyyTZP0pCUjTmG4hKD8aeX6xTNmUi',
] as const
const candidates = ['violet-glass-paper-fixture','other-fixture'] as const
type Candidate = typeof candidates[number]

export function StoredVerifierBench({report}:Props) {
  const [candidate,setCandidate]=useState<Candidate>(candidates[0])
  const [results,show]=useState<Partial<Record<number,boolean>>>({})
  const [verified,remember]=useState<string[]>([])
  function compare(index:number) {
    const matched=candidate===candidates[0]
    show({...results,[index]:matched})
    const next=[...new Set([...verified,index+':'+matched])]
    remember(next)
    report(next.length===4)
  }
  return <section className="credential-bench" data-credential-bench="verifiers">
    <header><FlaskConical aria-hidden="true" size={26}/><div><p>Verification bench / fixed BCrypt fixtures</p>
      <h3>Two different records can both verify.</h3>
      <p>Spring Security 7.1.0 produced and checked these fictional records. Switch the candidate and compare each stored verifier. The browser displays the recorded checks.</p></div></header>
    <div className="cb-candidates" role="group" aria-label="Fictional candidates">
      {candidates.map((value,index)=><button key={value} type="button" aria-pressed={candidate===value} onClick={()=>{setCandidate(value);show({})}}>{index===0?'Original fixture':'Different fixture'}</button>)}
      <code>{candidate}</code>
    </div>
    <div className="cb-samples">
      {verifiers.map((value,index)=><section key={value} aria-label={'Stored verifier '+(index+1)}>
        <h4>Stored record {index+1}</h4>
        <dl><div><dt>Algorithm / cost</dt><dd><code>{value.slice(0,7)}</code></dd></div>
          <div><dt>Salt</dt><dd><code>{value.slice(7,29)}</code></dd></div>
          <div><dt>Derived result</dt><dd><code>{value.slice(29)}</code></dd></div></dl>
        <button type="button" onClick={()=>compare(index)}>Check record {index+1}</button>
        <span className="cb-result" data-matched={results[index]}>{results[index]===undefined?'Awaiting comparison':results[index]?'Match confirmed':'Mismatch'}</span>
      </section>)}
    </div>
    <p className="cb-note" role="status">{Object.keys(results).length===0?'Compare the candidate independently with both records.':candidate===candidates[0]
      ?'The stored salt takes part in each matches call. A fresh encode can produce a different string.':'A different candidate does not match either stored record.'} {verified.length} of 4 comparisons recorded.</p>
  </section>
}

const fixtureDurationMs=90
const fixtureWorkerMemory=32
const fixtureMemoryLimit=128
const fixturePeak=38
const legacyBoundary=[{label:'36 × é',bytes:72},{label:'37 × é',bytes:74}] as const
type MigrationState = 'idle'|'staged'|'reset'|'preserved'|'upgraded'

export function VerifierRolloutBench({report}:Props) {
  const [workers,setWorkers]=useState(3)
  const [reviewed,setReviewed]=useState<number[]>([])
  const [bytes,checkBytes]=useState<number>()
  const [state,move]=useState<MigrationState>('idle')
  const [safeRace,sawRace]=useState(false)
  const [safeUpgrade,sawUpgrade]=useState(false)
  const memory=workers*fixtureWorkerMemory
  const throughput=Math.floor(workers*1000/fixtureDurationMs)
  const viable=memory<=fixtureMemoryLimit&&throughput>=fixturePeak
  function record(next:{length:number},race=safeRace,upgrade=safeUpgrade,hasCapacity=viable) {
    report(hasCapacity&&next.length===legacyBoundary.length&&race&&upgrade)
  }
  function probe(value:number) {
    const next=[...new Set([...reviewed,value])]
    setReviewed(next);checkBytes(value);record(next)
  }
  function completeWrite() {
    const resetWon=state==='reset'
    move(resetWon?'preserved':'upgraded')
    sawRace(safeRace||resetWon)
    sawUpgrade(safeUpgrade||!resetWon)
    record(reviewed,safeRace||resetWon,safeUpgrade||!resetWon)
  }
  return <section className="credential-bench cb-rollout" data-credential-bench="rollout">
    <header><Scale aria-hidden="true" size={26}/><div><p>Rollout workbench / model inputs</p><h3>Fit the new writer into the budget.</h3>
      <p>Trial both UTF‑8 lengths. Size the current writer for the modeled peak, then verify the store with and without a racing password reset.</p></div></header>
    <div className="cb-gauges">
      <div><h4>Legacy BCrypt writer</h4>
        <div className="cb-choices" role="group" aria-label="UTF-8 boundary fixtures">{legacyBoundary.map(value=>
          <button type="button" key={value.bytes} aria-pressed={bytes===value.bytes} onClick={()=>probe(value.bytes)}>{value.label}</button>)}</div>
        <p aria-live="polite">{bytes===undefined?'Select a fixture to measure its byte length.':bytes+' bytes · '+(bytes===72?'At the legacy encode boundary.':'Above the legacy encode boundary. Route new storage through the current format.')}</p>
      </div>
      <div><h4>Argon2id planning fixture</h4><label>Concurrent verifications <span aria-hidden="true">{workers}</span>
        <input type="range" min={1} max={6} value={workers} onChange={e=>{
          const count=Number(e.currentTarget.value)
          setWorkers(count)
          record(reviewed,safeRace,safeUpgrade,count*fixtureWorkerMemory<=fixtureMemoryLimit&&Math.floor(count*1000/fixtureDurationMs)>=fixturePeak)
        }}/></label>
        <dl><div><dt>Dedicated memory</dt><dd>{memory} / {fixtureMemoryLimit} MiB</dd></div>
          <div><dt>Estimated service capacity</dt><dd>{throughput}/s for {fixturePeak}/s peak</dd></div></dl>
        <p>{viable?'Within both model limits.':memory>fixtureMemoryLimit?'Memory limit exceeded.':'Peak arrival exceeds modeled capacity.'}</p>
      </div>
    </div>
    <ol className="cb-journal" aria-label="Verifier version evidence"><li><span>Read</span><strong>v4 legacy verifier</strong></li>
      <li><span>Stage</span><strong>{state==='idle'?'Waiting':'New format · expects v4'}</strong></li>
      <li><span>Stored</span><strong>{state==='preserved'||state==='reset'?'v5 from reset':state==='upgraded'?'v5 from upgrade':'v4 remains'}</strong></li></ol>
    <div className="cb-choices" role="group" aria-label="Conditional migration actions">
      <button type="button" disabled={state!=='idle'} onClick={()=>{move('staged');report()}}>Stage verified upgrade</button>
      <button type="button" disabled={state!=='staged'} onClick={()=>{move('reset');report()}}>Commit concurrent reset</button>
      <button type="button" disabled={state!=='staged'&&state!=='reset'} onClick={completeWrite}>Apply conditional update</button>
      <button type="button" disabled={state!=='preserved'&&state!=='upgraded'} onClick={()=>move('idle')}>Replay write race</button>
    </div>
    <p className="cb-note" role="status">{state==='preserved'?'Zero rows updated. The reset’s version survives.':state==='upgraded'?
      'One row updated. The record still matched v4.':'The upgrade requires the stored version to match the verified snapshot.'} {reviewed.length} of 2 boundaries measured, {Number(safeRace)+Number(safeUpgrade)} of 2 write outcomes verified. {viable?'Budget fits.':'Budget requires adjustment.'}</p>
  </section>
}
