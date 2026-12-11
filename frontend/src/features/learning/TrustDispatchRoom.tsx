import { useState } from 'react'
import { Database, Fingerprint, KeyRound, Laptop2, Network, Server } from 'lucide-react'
import { Readout, Station } from './DistributedStation'
import type { ReportActivity } from './missionIds'
import './trust-dispatch-room.css'

type Props = { report: ReportActivity }
const actors = [
  { id: 'console', name: 'Console', x: 12, y: 54, icon: Laptop2 },
  { id: 'issuer', name: 'Issuer', x: 48, y: 20, icon: KeyRound },
  { id: 'idp', name: 'Employee IdP', x: 84, y: 20, icon: Fingerprint },
  { id: 'edge', name: 'Gateway', x: 48, y: 54, icon: Network },
  { id: 'reports', name: 'Reports', x: 84, y: 54, icon: Server },
  { id: 'archive', name: 'Archive', x: 84, y: 86, icon: Database },
] as const
type Actor = typeof actors[number]['id']
type Request = 'sign' | 'reports' | 'archive'
type Stage = 'issuer' | 'idp' | 'sign' | 'edge' | 'resource' | 'review' | 'introspect' | 'record'
type Proof = 'issuer-held' | 'local-read' | 'inspection-held' | 'recipient-held'
type Event = { from: Actor; at: Actor; line: string; status: 'passed' | 'held'; proof?: Proof }
type Pending = { request: Request; stage: Stage; events: Event[] }
type World = { issuer: boolean; edge: boolean; reports: 'local' | 'remote'; key: boolean; owner: boolean; time: number; expiry: number }
const startWorld: World = { issuer: true, edge: true, reports: 'local', key: true, owner: true, time: 0, expiry: 4 }
const starts: Record<Request, Stage> = { sign: 'issuer', reports: 'edge', archive: 'edge' }

export function resolveDispatch(world: World, flight: Pending): { event: Event; next?: Stage; expiry?: number } {
  const resource = flight.request === 'archive' ? 'archive' : 'reports'
  const event = (from: Actor, at: Actor, line: string, status: Event['status'] = 'passed', proof?: Proof): Event =>
    ({ from, at, line, status, proof })
  switch (flight.stage) {
    case 'issuer':
      return world.issuer ? { event: event('console', 'issuer', 'Issuer receives a new sign-in request.'), next: 'idp' }
        : { event: event('console', 'issuer', 'Issuer link unavailable. Sign-in never reached the service.', 'held', 'issuer-held') }
    case 'idp':
      return world.issuer ? { event: event('issuer', 'idp', 'Employee IdP confirms the fictional account.'), next: 'sign' }
        : { event: event('issuer', 'issuer', 'Issuer went offline before contacting the IdP.', 'held', 'issuer-held') }
    case 'sign':
      return world.issuer ? {
        event: event('idp', 'issuer', 'Issuer issues a Reports grant. Console stores it for four simulated minutes.'),
        expiry: world.time + 4,
      } : { event: event('idp', 'issuer', 'Issuer went offline before issuance. The existing grant is unchanged.', 'held', 'issuer-held') }
    case 'edge':
      return world.edge ? { event: event('console', 'edge', 'Gateway matches the intended route.'), next: 'resource' }
        : { event: event('console', 'edge', 'Gateway link unavailable. The resource received nothing.', 'held') }
    case 'resource':
      return { event: event('edge', resource, resource === 'reports' ? 'Reports received the credential.' : 'Archive received the credential.'), next: 'review' }
    case 'review':
      if (world.time >= world.expiry) return { event: event(resource, resource, 'The grant has expired under the simulated clock.', 'held') }
      if (resource === 'archive') return { event: event('archive', 'archive', 'Archive refuses this Reports-only recipient.', 'held', 'recipient-held') }
      if (world.reports === 'remote') return { event: event('reports', 'reports', 'Verification requires a fresh introspection result.'), next: 'introspect' }
      return world.key ? { event: event('reports', 'reports', 'Approved local material verifies the Reports grant.'), next: 'record' }
        : { event: event('reports', 'reports', 'Reports has no approved verification key loaded.', 'held') }
    case 'introspect':
      if (world.time >= world.expiry) return { event: event('reports', 'reports', 'Grant expired before an active introspection verdict.', 'held') }
      return world.issuer ? { event: event('reports', 'issuer', 'Trusted introspection confirms the active grant.'), next: 'record' }
        : { event: event('reports', 'issuer', 'Introspection is unavailable. No active verdict was obtained.', 'held', 'inspection-held') }
    case 'record':
      if (world.time >= world.expiry) return { event: event('reports', 'reports', 'Grant reached its time boundary before access completed.', 'held') }
      return world.owner ? {
        event: event('reports', 'reports', 'Reports allows the owner under current record policy.', 'passed',
          !world.issuer && flight.events.some(item => item.line.startsWith('Approved local material')) ? 'local-read' : undefined),
      } : { event: event('reports', 'reports', 'The verified caller has no current ownership of this record.', 'held') }
  }
}

const operations = [
  ['sign', 'Request sign-in'], ['reports', 'Read Reports'], ['archive', 'Request Archive'],
] as const
const proofLabels: Record<Proof, string> = {
  'issuer-held': 'New issuance held',
  'local-read': 'Existing local read',
  'inspection-held': 'Remote dependency held',
  'recipient-held': 'Separate audience refused',
}
const actorAt = (id: Actor) => actors.find(actor => actor.id === id)!

export function TrustDispatchRoom({ report }: Props) {
  const [world, setWorld] = useState(startWorld)
  const [selected, setSelected] = useState<Actor>('issuer')
  const [pending, setPending] = useState<Pending>()
  const [history, setHistory] = useState<Event[]>([])
  const [focused, setFocused] = useState<number>()
  const [pinned, setPinned] = useState<Proof[]>([])
  const last = history.at(-1)
  const current = focused === undefined ? last : history[focused]
  const status = { console: world.time < world.expiry ? 'Reports grant held' : 'Grant expired', issuer: world.issuer ? 'Available' : 'Offline',
    idp: 'Available', edge: world.edge ? 'Route available' : 'Offline', reports: world.reports === 'local' ? 'Local verification' : 'Live introspection', archive: 'Own audience' }
  function edit(editing: Partial<World>) { setWorld({ ...world, ...editing }); report() }
  function dispatch(request: Request) {
    setPending({ request, stage: starts[request], events: [] }); setHistory([]); setFocused(undefined); report()
  }
  function step() {
    if (!pending) return
    const result = resolveDispatch(world, pending)
    const events = [...pending.events, result.event]
    setHistory(events); setFocused(undefined)
    if (result.expiry !== undefined) setWorld({ ...world, expiry: result.expiry })
    setPending(result.next ? { ...pending, stage: result.next, events } : undefined)
    report()
  }
  function pin() {
    if (!current?.proof) return
    const next = [...new Set([...pinned, current.proof])]
    setPinned(next); report(next.length === Object.keys(proofLabels).length)
  }
  return <Station title="Keep Reports available while the issuer goes dark." variant="trust-dispatch">
    <p>Dispatch an operation, then change a service while a handoff is pending. Pin the receipts that distinguish issuance, local access, remote dependency and audience.</p>
    <div className="dispatch-toolbar">
      {operations.map(([id, label]) => <button type="button" key={id} disabled={Boolean(pending)} onClick={() => dispatch(id)}>{label}</button>)}
      <button type="button" className="ds-advance" disabled={!pending} onClick={step}>Step handoff</button>
    </div>
    <div className="dispatch-map" aria-label="Inspectable actor topology">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path className="dispatch-dependencies" d="M12 54 Q26 54 38 30 L48 20 H84 M12 54 H84 M48 54 Q64 55 69 75 Q74 86 84 86 M84 54 Q64 45 48 20" />
        {current && current.from !== current.at && (() => {
          const from = actorAt(current.from), to = actorAt(current.at)
          return <path className="dispatch-route" data-status={current.status} d={`M${from.x} ${from.y} Q${(from.x + to.x) / 2} ${(from.y + to.y) / 2 - 7} ${to.x} ${to.y}`} />
        })()}
      </svg>
      {actors.map(({ id, name, icon: Icon, x, y }) => <button key={id} type="button" aria-label={'Inspect ' + name} aria-pressed={selected === id}
        data-link={current?.at === id ? current.status : undefined} data-unavailable={status[id] === 'Offline' || undefined}
        style={{ left: x + '%', top: y + '%' }} onClick={() => { setSelected(id); report() }}>
        <Icon size={17} aria-hidden="true" /><b>{name}</b><small>{status[id]}</small></button>)}
    </div>
    <div className="dispatch-inspector">
      <div><strong>{actorAt(selected).name}</strong><small>{status[selected]} · T+{world.time}</small></div>
      <div className="dispatch-adjustments">
        {selected === 'issuer' && <button type="button" onClick={() => edit({ issuer: !world.issuer })}>{world.issuer ? 'Disconnect issuer' : 'Reconnect issuer'}</button>}
        {selected === 'edge' && <button type="button" onClick={() => edit({ edge: !world.edge })}>{world.edge ? 'Stop gateway' : 'Restore gateway'}</button>}
        {selected === 'console' && <button type="button" onClick={() => edit({ time: world.time + 1 })}>Advance one minute</button>}
        {selected === 'reports' && <>
          <button type="button" onClick={() => edit({ reports: world.reports === 'local' ? 'remote' : 'local' })}>{world.reports === 'local' ? 'Use live introspection' : 'Use local verification'}</button>
          <button type="button" onClick={() => edit({ key: !world.key })}>{world.key ? 'Withhold local key' : 'Provision approved key'}</button>
          <button type="button" onClick={() => edit({ owner: !world.owner })}>{world.owner ? 'Change record owner' : 'Restore current ownership'}</button>
        </>}
        {selected === 'idp' && <small>Owns the employee identity. No protected resource decision.</small>}
        {selected === 'archive' && <small>Owns the Archive audience boundary and record policy.</small>}
      </div>
    </div>
    <ol className="dispatch-receipts" aria-label="Dispatch receipts">{history.map((event, index) => <li key={index}>
      <button type="button" aria-label={`Inspect receipt ${index + 1}: ${actorAt(event.at).name}`}
        aria-pressed={(focused ?? history.length - 1) === index} onClick={() => { setFocused(index); report() }}>
        {index + 1} · {actorAt(event.at).name} · {event.status === 'held' ? 'Held' : 'Observed'}
      </button></li>)}</ol>
    <Readout tone={current?.status === 'held' ? 'hold' : current ? 'pass' : undefined}>
      {current?.line ?? (pending ? 'Request queued. A service can change before the next handoff.' : 'Dispatch an operation to create evidence.')}
    </Readout>
    <div className="dispatch-proof">
      <button type="button" disabled={!current?.proof || pinned.includes(current.proof)} onClick={pin}>Pin selected receipt</button>
      <button type="button" onClick={() => { setWorld(startWorld); setPending(undefined); setHistory([]); setFocused(undefined); setPinned([]); report() }}>Restart experiment</button>
      <span>Evidence pinned {pinned.length}/4</span>
    </div>
    <ul className="dispatch-pins" aria-label="Pinned evidence">{pinned.map(key => <li key={key}>{proofLabels[key]}</li>)}</ul>
  </Station>
}

const claims = [
  { question: 'Which service received the connection?', label: 'Peer identity', proof: 'Peer attestation', why: 'The approved transport peer says nothing by itself about the user.' },
  { question: 'Which grant belongs at Reports?', label: 'Caller and audience', proof: 'Verified Reports grant', why: 'A verified, time-valid grant binds this caller and intended recipient.' },
  { question: 'May this owner open this record?', label: 'Record permission', proof: 'Current Reports relation', why: 'Reports owns the live record relation used in its policy.' },
] as const
const evidence = ['Peer attestation', 'Verified Reports grant', 'Current Reports relation'] as const
export function TrustEvidenceWiring({ report }: Props) {
  const [selected, setSelected] = useState<number>()
  const [fitted, setFitted] = useState<number[]>([])
  const [notice, setNotice] = useState('')
  function connect(index: number) {
    if (selected === undefined) return
    const claim = claims[index]
    if (claim.proof !== evidence[selected]) {
      setNotice(`${evidence[selected]} cannot answer this question. ${claim.why}`); report(); return
    }
    const next = [...new Set([...fitted, index])]
    setFitted(next); setSelected(undefined); setNotice(claim.why); report(next.length === claims.length)
  }
  return <Station title="Wire each decision to its own evidence." variant="trust-wiring">
    <p>Pick a source and bind it to the decision it can support. A dependency can be reachable without supplying the right evidence.</p>
    <div className="trust-source-strip">{evidence.map((label, index) => <button key={label} type="button" aria-pressed={selected === index}
      onClick={() => { setSelected(index); setNotice(''); report() }}>{label}</button>)}</div>
    <ol className="trust-decision-strip">{claims.map(({ question, label, proof }, index) => <li key={label} data-wired={fitted.includes(index)}>
      <button type="button" aria-label={'Bind ' + label} disabled={selected === undefined} onClick={() => connect(index)}>{question}</button>
      <span>{fitted.includes(index) ? proof : 'Evidence slot open'}</span></li>)}</ol>
    <Readout>{notice || 'The three proof sources are independently owned.'} {fitted.length}/3 decisions wired.</Readout>
  </Station>
}
