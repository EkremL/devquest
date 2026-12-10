import { useState } from 'react'
import type { ReportActivity } from './missionIds'
import './engineering-debugger.css'
import './trace-comparison-workbench.css'

type Props = { report: ReportActivity }
const stages = ['Chain selected', 'Request integrity', 'Authentication', 'Domain rule', 'Handler'] as const
const healthy = ['Reports API', 'Proof accepted', 'Verified principal', 'report:write present', 'Write accepted']
const cases = [
  { name: 'Receipt M17', trace: ['Reports API', 'Proof refused', 'Skipped', 'Skipped', 'Skipped'], response: '403 · integrity filter' },
  { name: 'Receipt M18', trace: ['Reports API', 'Proof accepted', 'Provider refused', 'Skipped', 'Skipped'], response: '401 · authentication entry point' },
  { name: 'Receipt M19', trace: ['Reports API', 'Proof accepted', 'Verified principal', 'report:write absent', 'Skipped'], response: '403 · access-denied handler' },
]
export function firstDifference(reference: readonly string[], observed: readonly string[]) {
  return reference.findIndex((value, index) => value !== observed[index])
}

export function TraceComparisonWorkbench({ report }: Props) {
  const [fixture, setFixture] = useState(0)
  const [frame, setFrame] = useState(0)
  const [observed, setObserved] = useState<number[]>([])
  const [feedback, setFeedback] = useState<string>()
  const current = cases[fixture]
  const difference = firstDifference(healthy, current.trace)
  function step(next: number) {
    setFrame(next)
    setFeedback(undefined)
    report()
  }
  function pin() {
    if (frame !== difference) {
      setFeedback(frame < difference ? 'Both receipts agree here. Continue to the next frame.' :
        'An earlier frame already diverged. Move back to find the deciding observation.')
      report()
      return
    }
    const next = [...new Set([...observed, fixture])]
    setObserved(next)
    setFeedback(stages[frame] + ' first diverged. ' + current.response + '.')
    report(next.length === cases.length)
  }
  return (
    <section className="engr trace-comparison" aria-label="Synchronized trace comparison">
      <h3>Pin the first frame that changes the outcome.</h3>
      <p>The same status appears in two receipts. Compare each trace with the known-good write.</p>
      <div className="engr-controls">
        {cases.map(({name}, index) => <button key={name} type="button" aria-pressed={index === fixture}
          onClick={() => { setFixture(index); step(0) }}>{name}</button>)}
      </div>
      <div className="trace-receipts">
        <div><small>Reference R04</small><strong>200 · Controller reached</strong></div>
        <div><small>{current.name}</small><strong>{current.response.split(' · ')[0]} · Controller skipped</strong></div>
      </div>
      <ol className="trace-rows" aria-label="Recorded frames in execution order">
        {stages.map((stage, index) => (
          <li key={stage} data-frame={index === frame ? 'current' : index < frame ? 'seen' : 'pending'}>
            <button type="button" aria-pressed={index===frame} onClick={() => step(index)}><small>{index + 1}</small> {stage}</button>
            <span>{index <= frame ? healthy[index] : 'Awaiting inspection'}</span>
            <span>{index <= frame ? current.trace[index] : 'Awaiting inspection'}</span>
          </li>
        ))}
      </ol>
      <div className="engr-controls">
        <button type="button" disabled={frame === 0} onClick={() => step(frame - 1)}>Previous frame</button>
        <button type="button" disabled={frame === stages.length - 1} onClick={() => step(frame + 1)}>Next frame</button>
        <button type="button" onClick={pin}>Pin this divergence</button>
      </div>
      <p className="engr-result" role="status">{feedback ?? 'Inspect the changed observation alongside the reference.'} {observed.length}/3 receipts explained.</p>
      <small>Recorded fictional cases for one configuration. Spring’s actual handlers and order depend on the selected chain.</small>
    </section>
  )
}

const checkpoints = ['Before authorization','After authorization'] as const
const paths = ['Matched authority','Missing authority','Missing request proof'] as const
export function ObserverPlacementBench({ report }: Props) {
  const [position, setPosition] = useState(0)
  const [tested, setTested] = useState<string[]>([])
  const [evidence, setEvidence] = useState<string>()
  function probe(path: typeof paths[number]) {
    const integrityFailed = path === 'Missing request proof'
    const refused = path === 'Missing authority'
    const reached = !integrityFailed && (!refused || position === 0)
    const key = integrityFailed ? 'earlier-refusal' : refused ? position === 0 ? 'seen-denial' : 'missed-denial' : 'allowed'
    const next = [...new Set([...tested,key])]
    setTested(next)
    setEvidence(integrityFailed ? 'The integrity filter stopped first. Neither observer position is reached.' :
      refused ? reached ? 'The observer saw the verified principal before authorization denied.' :
        'Authorization denied before control reached the observer.' :
        'The controller ran. The observer can record sanitized metadata.')
    report(next.length === 4)
  }
  return (
    <section className="engr observer-bench" aria-label="Read-only observer placement">
      <h3>Move the observer across the deciding boundary.</h3>
      <p>Compare two placements with a missing authority. Then test an earlier refusal and a successful operation.</p>
      <div className="observer-line">
        <span>Integrity and identity</span>
        <button type="button" aria-pressed={position===0} onClick={()=>{setPosition(0);setEvidence(undefined);report()}}>{checkpoints[0]}</button>
        <span>Authorization</span>
        <button type="button" aria-pressed={position===1} onClick={()=>{setPosition(1);setEvidence(undefined);report()}}>{checkpoints[1]}</button>
        <span>Controller</span>
      </div>
      <div className="engr-controls">{paths.map(path => <button type="button" key={path} onClick={()=>probe(path)}>{path}</button>)}</div>
      <p className="engr-result" role="status">{evidence ?? 'Select an observation slot and probe a request fixture.'} {tested.length}/4 evidence points.</p>
    </section>
  )
}

const evidence = [
  { name:'Response receipt', value:'403 · browser delivered the POST' },
  { name:'Filter observation', value:'Integrity check refused · authority observer absent' },
  { name:'Server rule', value:'Trusted report principal still has report:write' },
]
const repairs = ['Refresh the submitted intent proof','Review the origin allowlist','Remap the granted authority'] as const
export function IncidentReconstruction({ report }: Props) {
  const [pins, setPins] = useState<string[]>([])
  const [repair, setRepair] = useState<string>()
  const [tested, setTested] = useState<string[]>([])
  const [feedback, setFeedback] = useState<string>()
  const ready = pins.includes(evidence[0].name) && pins.includes(evidence[1].name)
  function adjust(action:()=>void) { action(); setTested([]); setFeedback(undefined); report() }
  function probe(label:string) {
    if (!ready || repair !== repairs[0]) {
      setFeedback(!ready ? 'Pin the public receipt and the relevant filter observation before deciding.' :
        'The first refusal is unchanged. Use the filter evidence to select the repair.')
      report()
      return
    }
    const next = [...new Set([...tested,label])]
    setTested(next)
    setFeedback(label === 'Repeat authorized write' ? 'Current proof accepted. The authorized write reaches the handler.' :
      'Proof-free control refused. Protected data stays unchanged.')
    report(next.length===2)
  }
  return (
    <section className="engr incident-reconstruction" aria-label="Redacted incident reconstruction">
      <h3>Reconstruct the browser incident from two sources.</h3>
      <p>Pin observations, choose the smallest repair and prove the normal and refused paths.</p>
      <div className="incident-receipts">
        {evidence.map(item => <button type="button" key={item.name} aria-pressed={pins.includes(item.name)}
          onClick={()=>adjust(()=>setPins(pins.includes(item.name)?pins.filter(name=>name!==item.name):[...pins,item.name]))}>
          <strong>{item.name}</strong><small>{item.value}</small>
        </button>)}
      </div>
      <div className="engr-controls" role="group" aria-label="Apply a candidate repair">
        {repairs.map(change => <button type="button" aria-pressed={repair===change} key={change}
          onClick={()=>adjust(()=>setRepair(change))}>{change}</button>)}
      </div>
      <div className="engr-controls">
        <button type="button" onClick={()=>probe('Repeat authorized write')}>Repeat authorized write</button>
        <button type="button" onClick={()=>probe('Check missing-proof control')}>Check missing-proof control</button>
      </div>
      <p className="engr-result" role="status">{feedback ?? 'The request ID and event summaries are sufficient. Raw credentials are outside the evidence set.'} {tested.length}/2 checks.</p>
    </section>
  )
}
