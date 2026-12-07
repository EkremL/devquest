import { useState } from 'react'
import { ArrowRight, BadgeCheck, CircleUserRound, FileKey2, FileSearch, LockKeyhole, PackageOpen, ScanLine } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import './identity-dispatch.css'

type Mission = { report: ReportActivity }
type Evidence = 'missing' | 'rejected' | 'accepted'
type Gate = 'verification' | 'grant' | 'workspace' | 'released'

const credentials = [
  { id: 'missing', label: 'Send the name alone', detail: 'No session receipt' },
  { id: 'rejected', label: 'Present the retired session', detail: 'Receipt H-02' },
  { id: 'accepted', label: 'Present the current session', detail: 'Receipt H-08' },
] as const

const receipts = {
  missing: { proof: 'No proof', actor: 'No authenticated caller', explanation: 'The directory may recognize Maya’s name. The request still has no evidence to verify.' },
  rejected: { proof: 'Session rejected', actor: 'No authenticated caller', explanation: 'H-02 is retired in the fixture session store. The verifier stops here, before any grant or workspace check.' },
  accepted: { proof: 'Session accepted', actor: 'maya.north', explanation: 'The verifier found H-08 in its session store and established Maya’s North account. Access is a separate decision.' },
} satisfies Record<Evidence, { proof: string; actor: string; explanation: string }>

export function EvidenceDispatch({ report }: Mission) {
  const [evidence, select] = useState<Evidence>()
  const [tried, setTried] = useState<Evidence[]>([])
  const receipt = evidence && receipts[evidence]

  function present(next: Evidence) {
    const observed = tried.includes(next) ? tried : [...tried, next]
    select(next)
    setTried(observed)
    report(observed.length === credentials.length)
  }

  return <div className="identity-dispatch" data-identity-dispatch="evidence">
    <header className="id-heading">
      <p>Identity and evidence</p>
      <h3>One name. Three versions of the request.</h3>
      <p>Each envelope claims to come from Maya. Send each with different evidence and see who arrives at the Task API.</p>
    </header>
    <div className="id-scene">
      <div className="id-envelope">
        <CircleUserRound size={30} aria-hidden="true"/>
        <span>Account claimed</span><strong>Maya</strong>
      </div>
      <div className="id-wire" data-signal={evidence}><ArrowRight size={22} aria-hidden="true"/></div>
      <div className="id-verifier">
        <ScanLine size={30} aria-hidden="true"/>
        <span>Session verifier</span><strong>{receipt?.proof ?? 'Awaiting evidence'}</strong>
      </div>
      <div className="id-wire" data-signal={evidence === 'accepted' ? 'accepted' : undefined}><ArrowRight size={22} aria-hidden="true"/></div>
      <div className="id-principal" data-verified={evidence === 'accepted'}>
        <BadgeCheck size={30} aria-hidden="true"/>
        <span>Principal at the API</span><strong>{receipt?.actor ?? 'Awaiting verification'}</strong>
      </div>
    </div>
    <div className="id-credentials" role="group" aria-label="Evidence to present">
      {credentials.map(option => <button type="button" key={option.id} aria-pressed={evidence === option.id} onClick={() => present(option.id)}>
        <FileKey2 size={19} aria-hidden="true"/><span>{option.label}<small>{option.detail}</small></span>
      </button>)}
    </div>
    <p className="id-feedback" role="status">{receipt?.explanation ?? 'Choose evidence for the first envelope.'}
      {tried.length === credentials.length && <strong> All three outcomes observed.</strong>}
    </p>
  </div>
}

type Dispatch = { id: string; time: string; evidence: string; actor?: string; grant?: string; task: string; scope: 'North' | 'South' }
const dispatches: Dispatch[] = [
  { id: 'D17', time: '02:13', evidence: 'Trusted workload credential', actor: 'archive-worker', grant: 'task:read', task: 'Task 72', scope: 'South' },
  { id: 'D18', time: '02:14', evidence: 'No credential', task: 'Task 43', scope: 'North' },
  { id: 'D19', time: '02:16', evidence: 'Current browser session', actor: 'maya.north', grant: 'task:read', task: 'Task 43', scope: 'North' },
  { id: 'D20', time: '02:19', evidence: 'Trusted workload credential', actor: 'ingest-worker', grant: 'task:create', task: 'Task 43', scope: 'North' },
]
const gates = [
  { id: 'verification', title: 'Verify proof', icon: ScanLine },
  { id: 'grant', title: 'Require task:read', icon: FileKey2 },
  { id: 'workspace', title: 'Match workspace', icon: LockKeyhole },
  { id: 'released', title: 'Release task', icon: PackageOpen },
] as const

export function traceDispatch({ actor, grant, scope }: Dispatch): Gate {
  if (!actor) return 'verification'
  if (grant !== 'task:read') return 'grant'
  return scope === 'North' ? 'released' : 'workspace'
}

const decisionNotes: Record<Gate, string> = {
  verification: 'No caller was authenticated. Neither authorization check ran.',
  grant: 'The caller was verified. Its create grant does not authorize a read, so scope was never evaluated.',
  workspace: 'The read grant passed. The stored South record falls outside the verified caller’s North scope.',
  released: 'The verified caller has the read grant, and the stored task is in its North scope.',
}

export function NightDispatch({ report }: Mission) {
  const [current, select] = useState(0)
  const [opened, reveal] = useState<string[]>([])
  const [predictions, stamp] = useState<Partial<Record<string, Gate>>>({})
  const request = dispatches[current]
  const result = traceDispatch(request)
  const prediction = predictions[request.id]
  const inspected = opened.includes(request.id)
  const correct = dispatches.filter(item => predictions[item.id] === traceDispatch(item)).length
  const resultIndex = gates.findIndex(gate => gate.id === result)

  function record(gate: Gate) {
    const next = { ...predictions, [request.id]: gate }
    stamp(next)
    report(dispatches.every(item => next[item.id] === traceDispatch(item)))
  }

  return <div className="identity-dispatch" data-identity-dispatch="night">
    <header className="id-heading">
      <p>Night dispatch · 02:13–02:19</p>
      <h3>Four requests carry Maya’s name. Reconstruct the trace.</h3>
      <p>Open each receipt and mark where the API stopped or released the task. Every verified caller in this fixture belongs to North.</p>
    </header>
    <div className="id-ticket-line" role="group" aria-label="Dispatch receipts">
      {dispatches.map((item, index) => <button type="button" key={item.id} aria-pressed={current === index} onClick={() => select(index)}>
        <time>{item.time}</time><span>{item.id}</span>
        <small>{predictions[item.id] === undefined ? 'Unresolved' : predictions[item.id] === traceDispatch(item) ? 'Confirmed' : 'Revisit'}</small>
      </button>)}
    </div>
    <div className="id-folio">
      <div><span>Dispatch {request.id}</span><strong>Label on envelope: Maya</strong></div>
      <button type="button" aria-expanded={inspected} aria-controls={`dispatch-${request.id}`} onClick={() => {
        reveal(items => inspected ? items.filter(id => id !== request.id) : [...items, request.id])
        if (!inspected) report()
      }}><FileSearch size={18} aria-hidden="true"/>{inspected ? 'Close receipt' : 'Inspect receipt'}</button>
      <dl id={`dispatch-${request.id}`} hidden={!inspected}>
        <div><dt>Verifier input</dt><dd>{request.evidence}</dd></div>
        <div><dt>Principal from verification</dt><dd>{request.actor ?? 'None'}</dd></div>
        <div><dt>Directory grant</dt><dd>{request.grant ?? 'Unavailable'}</dd></div>
        <div><dt>Stored workspace</dt><dd>{request.task} · {request.scope}</dd></div>
      </dl>
    </div>
    <ol className="id-gates" aria-label="Select the last stage reached">
      {gates.map(({ id, title, icon: Icon }, index) => <li key={id}>
        <button type="button" disabled={!inspected} aria-pressed={prediction === id} onClick={() => record(id)}
          data-outcome={prediction === undefined ? undefined : index < resultIndex ? 'passed' : index > resultIndex ? 'skipped' : id === 'released' ? 'passed' : 'stopped'}>
          <Icon size={21} aria-hidden="true"/><span>{title}</span>
          {prediction !== undefined && <small>{index < resultIndex ? 'Passed' : index > resultIndex ? 'Skipped' : id === 'released' ? 'Released' : 'Stopped here'}</small>}
        </button>
      </li>)}
    </ol>
    <p className="id-feedback" role="status">
      {prediction === undefined
        ? inspected ? 'Use the receipt to mark the last stage the API reached.' : 'Open the receipt to see the evidence behind the label.'
        : `${prediction === result ? 'Trace confirmed.' : 'This trace reached a different stage.'} ${decisionNotes[result]}`}
      <strong> {correct} of {dispatches.length} traces confirmed.</strong>
    </p>
  </div>
}
