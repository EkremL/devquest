import { useState } from 'react'
import { Archive, FileBadge, Fingerprint, Stamp, UserRound } from 'lucide-react'
import { Readout, Station } from './DistributedStation'
import type { ReportActivity } from './missionIds'
import './delegation-workshop.css'

type Props = { report: ReportActivity }
type Mode = 'Original credential' | 'Authorized exchange' | 'Signed context'
type Scope = 'index:write' | 'index:admin'
type Destination = 'Archive index' | 'Billing ledger'
type Result = 'issuer' | 'recipient' | 'allowed'
const modes: Mode[] = ['Original credential', 'Authorized exchange', 'Signed context']
const scopes: Scope[] = ['index:write', 'index:admin']
const destinations: Destination[] = ['Archive index', 'Billing ledger']
const captions: Record<Result, string> = {
  issuer:'Issuance withheld. The grant policy permits index:write only.',
  recipient:'The destination refused the intended-use boundary.',
  allowed:'Archive verified the envelope and authorized this record.',
}

export function DelegationWorkshop({ report }: Props) {
  const [mode, setMode] = useState<Mode>('Original credential')
  const [scope, setScope] = useState<Scope>('index:write')
  const [destination, setDestination] = useState<Destination>('Archive index')
  const [result, setResult] = useState<Result>()
  const [proofs, setProofs] = useState<string[]>([])
  const original = mode === 'Original credential'
  const audience = original ? 'Reports API' : 'Archive index'
  const granted = original ? 'reports:read' : scope === 'index:write' ? scope : undefined
  const origin = original ? 'Application issuer' : mode === 'Authorized exchange' ? 'Approved exchange service' : 'Internal signer'
  const required = ['original-refused', 'new-wrong-destination', 'overbroad-held', 'new-allowed']
  function revise(change: () => void) {
    change()
    setResult(undefined)
    report()
  }
  function deliver() {
    const nextResult = !granted ? 'issuer' : audience !== destination ? 'recipient' : 'allowed'
    setResult(nextResult)
    const evidence = nextResult === 'issuer' ? 'overbroad-held' : nextResult === 'allowed' ? 'new-allowed' : original ? 'original-refused' : 'new-wrong-destination'
    const next = [...new Set([...proofs, evidence])]
    setProofs(next)
    report(required.every(proof => next.includes(proof)))
  }
  return <Station title="Compose an envelope for one delegated operation." variant="delegation-workshop">
    <p>Index one permitted record for person U-34. Compare the original Reports credential with a newly issued Archive envelope. The authorized exchange and signed internal context are both approved in this fictional deployment.</p>
    <div className="delegation-compose">
      <div className="delegation-counter" role="group" aria-label="Credential source">
        <strong><Stamp size={18} aria-hidden="true" /> Issuance counter</strong>
        {modes.map(name => <button key={name} type="button" aria-pressed={mode === name} onClick={() => revise(() => setMode(name))}>{name}</button>)}
      </div>
      <div className="delegation-card" data-result={result}>
        <div><FileBadge size={20} aria-hidden="true" /><strong>{granted ? 'Delegation envelope' : 'No envelope available'}</strong></div>
        <dl aria-label="Inspectable authorization evidence">
          <dt>Issuer</dt><dd>{granted ? origin : 'Withheld by issuance policy'}</dd>
          <dt>Subject</dt><dd>{granted ? 'Person U-34' : 'Unavailable'}</dd>
          <dt>Actor</dt><dd>{granted ? original ? 'Console client' : 'Reports service' : 'Unavailable'}</dd>
          <dt>Audience</dt><dd>{granted ? audience : 'Unavailable'}</dd>
          <dt>Scope</dt><dd>{granted ? <code>{granted}</code> : 'No grant'}</dd>
        </dl>
      </div>
      <div className="delegation-dock" role="group" aria-label="Target receiving service">
        <strong><Archive size={18} aria-hidden="true" /> Delivery dock</strong>
        {destinations.map(name => <button key={name} type="button" aria-pressed={destination === name} onClick={() => revise(() => setDestination(name))}>{name}</button>)}
        <small>Each receiver checks its own audience before record authorization.</small>
      </div>
    </div>
    <div className="ds-tools" role="group" aria-label="Requested grant scope">
      {scopes.map(name => <button key={name} type="button" aria-pressed={scope === name} disabled={original} onClick={() => revise(() => setScope(name))}>Request {name}</button>)}
      <button type="button" className="ds-advance" onClick={deliver}>Send for verification</button>
    </div>
    <Readout tone={result ? result === 'allowed' ? 'pass' : 'hold' : undefined}>
      {result ? captions[result] : 'The original credential keeps its original audience and scope.'} {required.filter(check => proofs.includes(check)).length}/4 boundaries witnessed.
    </Readout>
    <small>Demonstrate a permitted Archive delivery, the original credential's audience boundary, a mismatched destination and an unavailable overbroad grant. All evidence is modeled from fixed fixtures.</small>
  </Station>
}

const peers = ['Reports peer', 'Index worker peer'] as const
const profiles = [
  { name:'Reports delegation', actor:'Reports peer', signature:true, time:true, subject:'Person U-34' },
  { name:'Worker delegation', actor:'Index worker peer', signature:true, time:true, subject:'Person U-34' },
  { name:'Retired delegation', actor:'Reports peer', signature:true, time:false, subject:'Person U-34' },
  { name:'Unverified context', actor:'Reports peer', signature:false, time:true, subject:'Unverified' },
] as const
type Check = 'Trusted actor' | 'Refuse actor mismatch' | 'Refuse at lifetime' | 'Refuse at signature'
const checks: Check[] = ['Trusted actor', 'Refuse actor mismatch', 'Refuse at lifetime', 'Refuse at signature']

export function DelegatedActorReconciliation({ report }: Props) {
  const [peer, setPeer] = useState<typeof peers[number]>('Reports peer')
  const [row, setRow] = useState(0)
  const [prediction, setPrediction] = useState<Check>()
  const [observed, setObserved] = useState<Check>()
  const [verified, setVerified] = useState<Check[]>([])
  const envelope = profiles[row]
  function change(update: () => void) {
    update()
    setObserved(undefined)
    setPrediction(undefined)
    report()
  }
  function compare() {
    const actual: Check = !envelope.signature ? 'Refuse at signature' : !envelope.time ? 'Refuse at lifetime' : peer !== envelope.actor ? 'Refuse actor mismatch' : 'Trusted actor'
    setObserved(actual)
    const next = prediction === actual ? [...new Set([...verified, actual])] : verified
    setVerified(next)
    report(next.length === checks.length)
  }
  return <Station title="Compare the acting peer with the signed actor." variant="delegation-reconcile">
    <p>The represented account stays the same. Independently select the sender and the received context, then predict the first validation decision.</p>
    <div className="delegation-proof-pair">
      <div role="group" aria-label="Authenticated connection">
        <strong><Fingerprint size={17} aria-hidden="true" /> Authenticated connection</strong>
        {peers.map(name => <button key={name} type="button" aria-pressed={peer === name} onClick={() => change(() => setPeer(name))}>{name}</button>)}
      </div>
      <div role="group" aria-label="Signed context">
        <strong><UserRound size={17} aria-hidden="true" /> Received context</strong>
        <div className="ds-tools">{profiles.map(({ name }, index) => <button key={name} type="button" aria-pressed={row === index} onClick={() => change(() => setRow(index))}>{name}</button>)}</div>
        <small>Claimed actor: {envelope.actor} · Subject: {envelope.subject}</small>
        <small>Fixture evidence: {envelope.signature ? 'signature verified' : 'signature unverified'} · {envelope.time ? 'within lifetime' : 'outside lifetime'}</small>
      </div>
    </div>
    <div className="ds-tools" role="group" aria-label="Predict the first validation decision">
      {checks.map(check => <button key={check} type="button" aria-pressed={prediction === check} onClick={() => { setPrediction(check); setObserved(undefined); report() }}>{check}</button>)}
      <button type="button" className="ds-advance" disabled={!prediction} onClick={compare}>Compare actor evidence</button>
    </div>
    <Readout tone={observed ? observed === prediction ? 'pass' : 'hold' : undefined}>
      {observed ? (observed === prediction ? 'Prediction confirmed. ' : 'Revisit the first validation boundary. ') + observed + '.' :
        'Archive evaluates signature, lifetime and then the authenticated peer binding in this fixture.'} {verified.length}/4 decisions explained.
    </Readout>
  </Station>
}
