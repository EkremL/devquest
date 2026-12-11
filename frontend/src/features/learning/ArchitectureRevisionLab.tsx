import { useState } from 'react'
import { ArrowRight, Cable, FileSearch, Network, ShieldCheck, TimerReset } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import { Readout, Station } from './DistributedStation'
import './architecture-revision-lab.css'

type Props = { report: ReportActivity }
const traces = [
  { id: 'edge', label: 'Ingress observation', at: 'T+00', actor: 'Gateway', release: 'Birch', trace: 'L-28', evidence: 'The gateway selected Reports for the active request. This receipt carries no validation outcome.' },
  { id: 'service', label: 'Verifier receipt', at: 'T+01', actor: 'Reports', release: 'Birch', trace: 'L-28', evidence: 'Reports completed the configured credential checks. The receipt does not include key custody or platform secrets.' },
  { id: 'policy', label: 'Policy receipt', at: 'T+02', actor: 'Reports', release: 'Birch', trace: 'L-28', evidence: 'Reports compared the verified principal with its authoritative record and opened the intended view.' },
  { id: 'foreign', label: 'Neighboring trace', at: 'T+01', actor: 'Gateway', release: 'Birch', trace: 'L-27', evidence: 'A separate request reached an ingress boundary under the same deployment.' },
  { id: 'retired', label: 'Archived filter receipt', at: 'T+01', actor: 'Gateway', release: 'Ash', trace: 'L-28', evidence: 'The retired deployment checked a credential at the gateway. It used the same redacted request label.' },
] as const
type TraceId = typeof traces[number]['id']

export function ArchitectureTraceCorrelation({ report }: Props) {
  const [selected, setSelected] = useState<TraceId>('edge')
  const [pinned, setPinned] = useState<TraceId[]>([])
  const [discarded, setDiscarded] = useState<TraceId[]>([])
  const [uncertain, setUncertain] = useState(false)
  const [notice, setNotice] = useState('')
  const current = traces.find(row => row.id === selected)!
  const complete = pinned.length === 3 && discarded.length === 2 && uncertain

  function inspect() {
    if (current.release === 'Birch' && current.trace === 'L-28') {
      const next = pinned.includes(selected) ? pinned : [...pinned, selected]
      setPinned(next)
      setNotice(`${current.label} linked to Birch / L-28.`)
      report(next.length === 3 && discarded.length === 2 && uncertain)
    } else {
      const next = discarded.includes(selected) ? discarded : [...discarded, selected]
      setDiscarded(next)
      setNotice(current.release !== 'Birch' ? 'Archival evidence withheld. The deployment differs even though the request label matches.' : 'Neighboring evidence withheld. The deployment matches but the request label differs.')
      report(pinned.length === 3 && next.length === 2 && uncertain)
    }
  }

  return <Station title="Correlate the request without inheriting an old deployment." variant="mapping-revision-correlation">
    <p>Reconstruct the Birch deployment’s request L-28. Pin matching evidence, investigate both lookalikes and mark the signing material as unknown.</p>
    <div className="mapping-revision-desk">
      <div className="mapping-revision-track" role="group" aria-label="Sanitized trace evidence">
        {traces.map(row => <button key={row.id} type="button" aria-pressed={selected === row.id}
          onClick={() => { setSelected(row.id); setNotice(''); report() }}>
          <small>{row.at}</small><span><b>{row.label}</b><small>{row.actor}</small></span>
          <span className="mapping-pin-state">{pinned.includes(row.id) ? 'Pinned' : discarded.includes(row.id) ? 'Withheld' : 'Open'}</span>
        </button>)}
      </div>
      <div className="mapping-revision-receipt">
        <FileSearch size={22} aria-hidden="true"/><strong>{current.label}</strong>
        <code>{current.release} / {current.trace} · {current.at}</code><p>{current.evidence}</p>
        <button type="button" className="ds-advance" onClick={inspect}>Correlate this receipt</button>
      </div>
    </div>
    <div className="mapping-revision-chain" role="group" aria-label="Correlated actor decisions">{([
      { id: 'edge', label: 'Gateway route' }, { id: 'service', label: 'Reports validation' }, { id: 'policy', label: 'Reports policy' },
    ] as const).map(({ id, label }) => <div key={id} data-pinned={pinned.includes(id)}><span>{label}</span><strong>{pinned.includes(id) ? 'Supported' : 'Unresolved'}</strong></div>)}</div>
    <div className="ds-tools">
      <button type="button" aria-pressed={uncertain} onClick={() => {
        setUncertain(!uncertain)
        setNotice(uncertain ? 'Signing material has not been classified.' : 'Signing material stays unknown. The trace only supports the validation location.')
        report(!uncertain && pinned.length === 3 && discarded.length === 2)
      }}>Mark signing material unknown</button>
      <button type="button" onClick={() => { setSelected('edge'); setPinned([]); setDiscarded([]); setUncertain(false); setNotice(''); report() }}>Replay correlation</button>
    </div>
    <Readout tone={complete ? 'pass' : undefined}>{notice || 'A shared label is insufficient. Match request and deployment together.'} {pinned.length}/3 supported edges and {discarded.length}/2 lookalikes investigated.</Readout>
  </Station>
}

type Verifier = 'edge' | 'reports'
type RequestKind = 'read' | 'foreign' | 'offline'
type RequestEvent = { node: 'gateway' | 'link' | 'reports'; evidence: string; tone: 'passed' | 'held' | 'skipped' }
const protectedRequests = [
  { id: 'read', label: 'Own report' },
  { id: 'foreign', label: 'Report outside workspace' },
  { id: 'offline', label: 'Report during link outage' },
] as const

function execute(release: 'Ash' | 'Birch', verifier: Verifier, request: RequestKind): RequestEvent[] {
  const gateway = { node: 'gateway', evidence: 'Route selected from the same approved ingress', tone: 'passed' } as const
  if (request === 'offline') return [
    gateway,
    { node: 'link', evidence: 'Route blocked by link outage', tone: 'held' },
    { node: 'reports', evidence: 'No request. Validation and authorization are unevaluated.', tone: 'skipped' },
  ]
  const link = { node: 'link', evidence: 'Request reaches Reports', tone: 'passed' } as const
  if (verifier !== (release === 'Ash' ? 'edge' : 'reports')) return [
    gateway, link, { node: 'reports', evidence: 'Required verification evidence is unavailable under this deployment. Record policy is unevaluated.', tone: 'held' },
  ]
  return [gateway, link, request === 'foreign'
    ? { node: 'reports', evidence: 'Identity verified. Current workspace policy denies this record.', tone: 'held' }
    : { node: 'reports', evidence: 'Identity verified. Current workspace policy permits this record.', tone: 'passed' }]
}

export function ArchitectureBoundaryRepair({ report }: Props) {
  const [release, setRelease] = useState<'Ash' | 'Birch'>('Ash')
  const [verifier, setVerifier] = useState<Verifier>('edge')
  const [events, setEvents] = useState<RequestEvent[]>([])
  const [observedBase, setObservedBase] = useState(false)
  const [witnessedStale, setWitnessedStale] = useState(false)
  const [passed, setPassed] = useState<RequestKind[]>([])
  const complete = observedBase && witnessedStale && passed.length === protectedRequests.length

  function probe(kind: RequestKind) {
    const nextEvents = execute(release, verifier, kind)
    const outcome = nextEvents.find(event => event.node === 'reports')!
    const base = observedBase || (release === 'Ash' && kind === 'read' && outcome.tone === 'passed')
    const stale = witnessedStale || (release === 'Birch' && verifier === 'edge' && kind === 'read' && outcome.tone === 'held')
    const next = release === 'Birch' && verifier === 'reports' && !passed.includes(kind) ? [...passed, kind] : passed
    setEvents(nextEvents); setObservedBase(base); setWitnessedStale(stale); setPassed(next)
    report(base && stale && next.length === protectedRequests.length)
  }

  function move(next: Verifier) {
    setVerifier(next)
    setEvents([])
    setPassed([])
    report()
  }

  return <Station title="Revise the boundary and prove the request still behaves." variant="mapping-revision-boundary">
    <p>Start with Ash’s working request. Open the Birch change record and compare the old candidate again. Move the verification boundary only after inspecting the failure.</p>
    <div className="mapping-revision-release" data-deploy={release}>
      <FileSearch size={22} aria-hidden="true"/><div><b>{release} deployment receipt</b><small>{release === 'Ash' ? 'Gateway verifies and sends trusted evidence under the approved relay contract. Reports owns record policy.' : 'The relay now carries the resource credential. Reports must verify locally before applying its own record policy.'}</small></div>
      <button type="button" disabled={!observedBase || release === 'Birch'} onClick={() => { setRelease('Birch'); setEvents([]); report() }}>Open Birch change record</button>
    </div>
    <div className="mapping-revision-wire">
      <div><Network size={21} aria-hidden="true"/><b>Gateway</b><button type="button" aria-pressed={verifier === 'edge'} onClick={() => move('edge')}>Verify at Gateway</button><small>Route owner</small></div>
      <ArrowRight size={20} aria-hidden="true"/>
      <div><ShieldCheck size={21} aria-hidden="true"/><b>Reports</b><button type="button" aria-pressed={verifier === 'reports'} onClick={() => move('reports')}>Verify at Reports</button><small>Record policy owner</small></div>
    </div>
    <div className="mapping-revision-probes" role="group" aria-label="Protected request probes">{protectedRequests.map(row => <button key={row.id} type="button"
      onClick={() => probe(row.id)}>{row.label}</button>)}</div>
    <ol className="mapping-revision-route" aria-label="Observed request progression">{[
      { id: 'gateway', icon: Network, label: 'Route' }, { id: 'link', icon: Cable, label: 'Delivery' }, { id: 'reports', icon: ShieldCheck, label: 'Service outcome' },
    ].map(({ id, icon: Icon, label }) => {
      const event = events.find(row => row.node === id)
      return <li key={id} data-outcome={event?.tone || 'pending'}><span><Icon size={17} aria-hidden="true"/><b>{label}</b><small>{event?.tone ?? 'Not probed'}</small></span><strong>{event?.evidence ?? 'Awaiting a request'}</strong></li>
    })}</ol>
    <Readout tone={complete ? 'pass' : events.some(row => row.tone === 'held') ? 'hold' : undefined}>
      {events.at(-1)?.evidence ?? 'Keep ingress routing and authorization responsibilities visible while you move verification.'} {passed.length}/3 probes recorded on the revised Birch boundary.
    </Readout>
    <div className="ds-tools"><button type="button" onClick={() => {
      setRelease('Ash'); setVerifier('edge'); setEvents([]); setObservedBase(false); setWitnessedStale(false); setPassed([]); report()
    }}><TimerReset size={16} aria-hidden="true"/> Replay boundary change</button></div>
  </Station>
}
