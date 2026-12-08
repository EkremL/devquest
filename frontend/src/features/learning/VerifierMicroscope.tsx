import { useState } from 'react'
import { ArrowDown, ArrowRight, Check, Fingerprint, ScanLine, X } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './account-recovery.css'
import './verifier-microscope.css'

type Props = { report: ReportActivity }
const specimens = [
  '$2a$05$BlzxGmPUKX/gE1Zrk.qjMuo0s/NMIcTGxZ85fkXn4hha/lwywHQFa',
  '$2a$05$GQktqadQGuvECkqrBpiS/O7bCyyTZP0pCUjTmG4hKD8aeX6xTNmUi',
] as const
const segments = [
  { label: 'Reader ID', explanation: 'Spring dispatches on this optional wrapper. The braces are outside the BCrypt payload.', value: () => '{bcrypt}' },
  { label: 'Revision', explanation: 'BCrypt interprets the $2a$ format inside the payload.', value: (sample:string) => sample.slice(0, 4) },
  { label: 'Work', explanation: '05 is a logarithmic cost parameter. Raising it by one roughly doubles the work.', value: (sample:string) => sample.slice(4, 7) },
  { label: 'Salt', explanation: 'Different salts feed two separate derivations. The reader uses the salt from each stored record.', value: (sample:string) => sample.slice(7, 29) },
  { label: 'Verifier', explanation: 'The check compares against the stored derived value. It does not recover the original candidate.', value: (sample:string) => sample.slice(29) },
] as const

export function VerifierCutaway({ report }: Props) {
  const [lens, setLens] = useState(3)
  const [candidate, setCandidate] = useState<0 | 1>(0)
  const [observed, setObserved] = useState<number[]>([])
  const checked = observed.includes(candidate)
  const result = checked ? candidate === 0 ? 'match' : 'reject' : 'pending'
  function compare() {
    const next = observed.includes(candidate) ? observed : [...observed, candidate]
    setObserved(next)
    report(next.length === 2)
  }
  return <section className="vm vm-cutaway" aria-label="Credential microscope">
    <div className="vm-cut-head"><Fingerprint aria-hidden="true"/><div><h3>One candidate. Two stored records.</h3><p>Choose a segment, then test the same candidate through both paths.</p></div></div>
    <div className="vm-lens" role="group" aria-label="Credential segments">
      {segments.map(({label}, index) => <button key={label} type="button" aria-pressed={lens === index}
        onClick={() => setLens(index)}>{label}</button>)}
    </div>
    <div className="vm-ribbons" aria-label="BCrypt specimens">
      {specimens.map((sample, index) => <div className="vm-ribbon" key={sample}>
        <span className="vm-specimen">0{index + 1}</span>
        {segments.map(({label, value}, part) => <code key={label} data-active={lens === part} data-part={part}>
          {value(sample)}</code>)}
      </div>)}
    </div>
    <div className="vm-magnify" aria-live="polite" key={lens}>
      <ScanLine aria-hidden="true"/><p><strong>{segments[lens].label}</strong> {segments[lens].explanation}</p>
    </div>
    <div className="vm-chamber" data-result={result}>
      <div className="vm-feed">
        <div className="vm-choice" role="group" aria-label="Candidate fixture">
          <button type="button" aria-pressed={candidate === 0} onClick={() => setCandidate(0)}>Candidate A</button>
          <button type="button" aria-pressed={candidate === 1} onClick={() => setCandidate(1)}>Candidate B</button>
        </div>
        <code>{candidate === 0 ? 'violet-glass-paper-fixture' : 'other-fixture'}</code>
        <button type="button" className="vm-action" onClick={compare}>Compare both <ArrowDown aria-hidden="true"/></button>
      </div>
      <svg className="vm-fork" viewBox="0 0 480 72" aria-hidden="true">
        <path d="M240 0V23Q240 36 218 36H137Q122 36 122 54V72M240 23Q240 36 262 36H345Q360 36 360 54V72" />
        <circle cx="240" cy="24" r="4" />
      </svg>
      <div className="vm-outlets" aria-live="polite">
        {specimens.map((sample,index) => <div key={sample}><code>matches(raw, record 0{index + 1})</code>
          <strong>{result === 'match' ? <><Check aria-hidden="true"/> Match</> : result === 'reject' ?
            <><X aria-hidden="true"/> Rejected</> : 'Awaiting evidence'}</strong>
        </div>)}
      </div>
    </div>
    <footer>Stored strings differ. Match marks show recorded Spring Security 7.1.0 results for two fictional inputs.</footer>
  </section>
}

const profiles = {
  argon: { title: 'Argon2id', memory: 32, duration: 90 },
  pbkdf: { title: 'PBKDF2', memory: 2, duration: 125 },
} as const
const workerOptions = [1, 2, 3, 4, 5, 6]

export function DerivationBudget({ report }: Props) {
  const [algorithm, setAlgorithm] = useState<keyof typeof profiles>('argon')
  const [workers, setWorkers] = useState(2)
  const [outcomes, setOutcomes] = useState<string[]>([])
  const profile = profiles[algorithm]
  const memory = workers * profile.memory
  const throughput = Math.floor(workers * 1000 / profile.duration)
  const viable = memory <= 128 && throughput >= 38
  function setLoad(nextAlgorithm: keyof typeof profiles, nextWorkers: number) {
    const trial = profiles[nextAlgorithm]
    const status = nextWorkers * trial.memory > 128 ? 'memory' :
      Math.floor(nextWorkers * 1000 / trial.duration) < 38 ? 'peak' : 'fits'
    const next = [...new Set([...outcomes, status])]
    setOutcomes(next)
    setAlgorithm(nextAlgorithm)
    setWorkers(nextWorkers)
    report(next.length === 3 && status === 'fits')
  }
  return <section className="vm vm-budget" aria-label="Verification capacity">
    <h3>Find headroom without overspending memory.</h3>
    <p>Move the worker limit. Find a peak failure, a memory failure and a setting that fits.</p>
    <div className="vm-choice" role="group" aria-label="Modeled algorithm">
      {Object.entries(profiles).map(([id, fixture]) => <button key={id} type="button"
        aria-pressed={algorithm === id} onClick={() => setLoad(id as keyof typeof profiles, workers)}>{fixture.title}</button>)}
    </div>
    <label className="vm-range">Concurrent workers <strong>{workers}</strong><input type="range" min="1" max="6" value={workers}
      onChange={event => setLoad(algorithm, Number(event.currentTarget.value))}/></label>
    <div className="vm-workers" aria-hidden="true">
      {workerOptions.map(worker => <span key={worker} data-on={worker <= workers}>{worker}</span>)}
    </div>
    <div className="vm-capacity" aria-live="polite">
      <div><span>Memory</span><meter aria-label="Memory in MiB" min={0} max={192} low={0} high={128} optimum={0} value={memory}/>
        <strong>{memory} / 128 MiB</strong></div>
      <div><span>Service capacity</span><meter aria-label="Modeled verifications per second" min={0} max={70} low={38} high={70} optimum={70} value={throughput}/>
        <strong>{throughput} / 38 per s</strong></div>
      <p role="status">{viable ? 'Both constraints satisfied.' : memory > 128 ? 'Memory limit crossed.' : 'Below peak arrival rate.'}</p>
    </div>
    <footer>Capacity model only. {profile.title} fixture: {profile.duration} ms and {profile.memory} MiB per worker. Real limits require load tests.</footer>
  </section>
}

export function EncoderSwitchboard({ report }: Props) {
  const [legacy, setLegacy] = useState(true)
  const [writer, setWriter] = useState<'old' | 'current'>('old')
  const [seenBlocked, setSeenBlocked] = useState(false)
  const [tested, setTested] = useState(false)
  const usable = legacy || writer === 'current'
  function route(nextLegacy: boolean, nextWriter: typeof writer) {
    setLegacy(nextLegacy)
    setWriter(nextWriter)
    setTested(false)
    report()
  }
  function testPaths() {
    const blocked = seenBlocked || (!legacy && usable)
    setSeenBlocked(blocked)
    setTested(true)
    report(blocked && legacy && writer === 'current')
  }
  return <section className="vm vm-switchboard" aria-label="Encoder switchboard">
    <h3>Keep reading old records while writing the new format.</h3>
    <p>Change one connection at a time, then trace both operations.</p>
    <div className="vm-circuit">
      <div className="vm-channel" data-broken={!legacy}><code>{'{bcrypt-old}…'}</code><ArrowRight aria-hidden="true"/>
        <button type="button" aria-pressed={legacy} onClick={() => route(!legacy, writer)}>Legacy reader {legacy ? 'connected' : 'disconnected'}</button>
        <ArrowRight aria-hidden="true"/><strong>{tested ? !usable ? 'Configuration refused' : legacy ? 'Legacy read available' : 'Unknown reader ID' : 'Read existing'}</strong></div>
      <div className="vm-channel" data-broken={!usable}><code>encode(raw)</code><ArrowRight aria-hidden="true"/>
        <button type="button" aria-pressed={writer === 'current'} onClick={() => route(legacy, writer === 'old' ? 'current' : 'old')}>Writer: {writer === 'old' ? 'legacy' : 'current'}</button>
        <ArrowRight aria-hidden="true"/><strong>{tested ? usable ? writer === 'old' ? '{bcrypt-old}…' : '{bcrypt-next}…' : 'Writer missing' : 'Write new'}</strong></div>
    </div>
    <button type="button" className="vm-action" onClick={testPaths}>Trace both operations</button>
    <p role="status">{tested && legacy && writer === 'current' ? 'New writes advance while existing readers remain usable.' :
      'Demonstrate the missing-ID boundary, then restore compatibility with the current writer.'}</p>
  </section>
}

const diagnosticFields = ['requestId', 'outcome', 'candidate', 'storedVerifier'] as const
type DiagnosticField = typeof diagnosticFields[number]

export function VerifierEvidence({ report }: Props) {
  const [method, setMethod] = useState<'equals' | 'matches'>('equals')
  const [fields, setFields] = useState<DiagnosticField[]>([...diagnosticFields])
  const [proof, setProof] = useState<'correct' | 'wrong'>()
  const [verified, setVerified] = useState<string[]>([])
  const safe = fields.length === 2 && fields.includes('outcome') && fields.includes('requestId')
  function replay(candidate: 'correct' | 'wrong') {
    setProof(candidate)
    const next = method === 'matches' && safe ? [...new Set([...verified,candidate])] : verified
    setVerified(next)
    report(next.length === 2 && method === 'matches' && safe)
  }
  return <section className="vm vm-evidence" aria-label="Verifier audit evidence">
    <h3>Repair the comparison. Keep the receipt useful.</h3>
    <button type="button" className="vm-code-switch" onClick={() => {
      setMethod(method === 'equals' ? 'matches' : 'equals')
      setProof(undefined)
      report()
    }}><code>{method === 'equals' ? 'encode(raw).equals(stored)' : 'matches(raw, stored)'}</code> <span>Switch method</span></button>
    <div className="vm-privacy" role="group" aria-label="Audit field projection">
      {diagnosticFields.map(field => <button key={field} type="button" aria-pressed={fields.includes(field)} onClick={() => {
        setFields(fields.includes(field) ? fields.filter(item => item !== field) : [...fields,field])
        setProof(undefined)
        report()
      }}><code>{field}</code></button>)}
    </div>
    <pre aria-label="Emitted synthetic audit projection">{JSON.stringify(Object.fromEntries(fields.map(field => [field,
      field === 'requestId' ? 'request-29' : field === 'outcome' ? proof === undefined ? 'unobserved' :
        method === 'matches' && proof === 'correct' ? 'accepted' : 'denied' : '[sensitive field]'])), null, 2)}</pre>
    <div className="vm-choice">
      <button type="button" onClick={() => replay('correct')}>Replay original fixture</button>
      <button type="button" onClick={() => replay('wrong')}>Replay negative control</button>
    </div>
    <p role="status">{proof !== undefined && method === 'equals' && proof === 'correct' ?
      'False rejection in this fixture. A separately encoded candidate used another salt.' :
      proof !== undefined && method === 'matches' ? proof === 'correct' ? 'Original fixture accepted.' : 'Negative control rejected.' :
      'Keep enough evidence to relate the result to its request.'} {safe ? 'Projection safe.' : 'Check the emitted fields.'}</p>
  </section>
}

type Transition = 'waiting' | 'staged' | 'reset' | 'retained' | 'advanced'
const utf8 = [36,37].map(count => ({ count, bytes: new TextEncoder().encode('é'.repeat(count)).length }))

export function VerifierRace({ report }: Props) {
  const [state, setState] = useState<Transition>('waiting')
  const [count, setCount] = useState<number>()
  const [measured, setMeasured] = useState<number[]>([])
  const [outcomes, setOutcomes] = useState<Transition[]>([])
  const bytes = utf8.find(fixture => fixture.count === count)?.bytes
  const resetWon = state === 'reset' || state === 'retained'
  function apply() {
    const result: Transition = state === 'reset' ? 'retained' : 'advanced'
    const next = [...new Set([...outcomes, result])]
    setState(result)
    setOutcomes(next)
    report(next.length === 2 && measured.length === 2)
  }
  return <section className="vm vm-race" aria-label="Versioned verifier writes">
    <h3>Can an upgrade overwrite the newer reset?</h3>
    <div className="vm-choice" role="group" aria-label="UTF-8 writer boundary">
      {utf8.map(fixture => <button key={fixture.count} type="button" aria-pressed={count === fixture.count} onClick={() => {
        const next = [...new Set([...measured, fixture.count])]
        setMeasured(next)
        setCount(fixture.count)
        report(next.length === 2 && outcomes.length === 2)
      }}>{fixture.count} × é</button>)}
    </div>
    <p>{bytes !== undefined ? <><strong>{bytes} UTF-8 bytes.</strong> {bytes === 72 ? 'At the fixture’s BCrypt encode boundary.' : 'Beyond the BCrypt encode boundary. Use a format that supports the full input.'}</> :
      'Measure both inputs before approving the writer policy.'}</p>
    <div className="vm-timeline">
      <div><span>Verified snapshot</span><code>v4</code></div><ArrowRight aria-hidden="true"/>
      <div><span>Concurrent reset</span><code>{resetWon ? 'committed v5' : 'no write'}</code></div><ArrowRight aria-hidden="true"/>
      <div data-live={resetWon || state === 'advanced'}><span>Stored verifier</span>
        <code>{resetWon ? 'v5 · reset' : state === 'advanced' ? 'v5 · upgrade' : 'v4 · legacy'}</code></div>
    </div>
    <div className="vm-choice">
      <button type="button" disabled={state !== 'waiting'} onClick={() => { setState('staged'); report() }}>Stage verified upgrade</button>
      <button type="button" disabled={state !== 'staged'} onClick={() => { setState('reset'); report() }}>Commit reset first</button>
      <button type="button" disabled={state !== 'staged' && state !== 'reset'} onClick={apply}>Apply version check</button>
      <button type="button" disabled={state !== 'retained' && state !== 'advanced'} onClick={() => setState('waiting')}>Replay write order</button>
    </div>
    <p role="status">{state === 'retained' ? 'Zero rows updated. The newer reset stays stored.' :
      state === 'advanced' ? 'One row updated. The row still held the verified version.' :
      'Compare both schedules against the same expected version.'}</p>
  </section>
}
