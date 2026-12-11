import { useState } from 'react'
import { ArrowRight, Fingerprint, IdCard, KeyRound, ReceiptText, Server, UserRound } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import { Readout, Station } from './DistributedStation'
import './oidc-revision-lab.css'

type Props = { report: ReportActivity }
type Recipient = 'console' | 'reports' | 'userinfo'
type ArtifactId = 'identity' | 'report' | 'profileGrant' | 'profile'

const artifacts = {
  identity: { label: 'ID token', icon: IdCard, source: 'Provider → Console', fields: 'aud console-client · sub demo-314' },
  report: { label: 'Opaque Reports grant', icon: KeyRound, source: 'Provider → Reports', fields: 'Binding at issuer · reports.read' },
  profileGrant: { label: 'UserInfo grant', icon: Fingerprint, source: 'Provider → UserInfo', fields: 'Binding at issuer · profile' },
  profile: { label: 'UserInfo response', icon: ReceiptText, source: 'UserInfo → Console', fields: 'sub demo-314 · name Demo User' },
} as const

const recipients = [
  { id: 'console', label: 'Console', role: 'Relying party', icon: UserRound },
  { id: 'reports', label: 'Reports', role: 'Resource server', icon: Server },
  { id: 'userinfo', label: 'UserInfo', role: 'Provider endpoint', icon: Fingerprint },
] as const

type Routing = {
  signedIn: boolean
  profileAvailable: boolean
  profileAttached: boolean
  reportReads: number
}
type Verdict = { accepted: boolean; message: string; receipt: string; state: Routing }

const blankRouting: Routing = { signedIn: false, profileAvailable: false, profileAttached: false, reportReads: 0 }

function deliver(state: Routing, artifact: ArtifactId, recipient: Recipient): Verdict {
  if (recipient === 'console' && artifact === 'identity') {
    return { accepted: true, message: 'Console verifies the ID token for this client and binds subject demo-314.', receipt: 'login', state: { ...state, signedIn: true } }
  }
  if (recipient === 'reports' && artifact === 'report') {
    return { accepted: true, message: 'Reports validates its opaque grant and permits this read under reports.read.', receipt: 'read', state: { ...state, reportReads: state.reportReads + 1 } }
  }
  if (recipient === 'userinfo' && artifact === 'profileGrant') {
    return { accepted: true, message: 'UserInfo validates its own access grant and returns a separate profile response.', receipt: 'fetch', state: { ...state, profileAvailable: true } }
  }
  if (recipient === 'console' && artifact === 'profile') {
    return state.signedIn
      ? { accepted: true, message: 'Console compares the profile subject with its authenticated subject before attaching attributes.', receipt: 'profile', state: { ...state, profileAttached: true } }
      : { accepted: false, message: 'Console has no authenticated subject to compare. The profile alone cannot establish login.', receipt: 'profile withheld', state }
  }
  return { accepted: false, message: `${recipients.find(row => row.id === recipient)?.label} refuses this evidence for its purpose. Local identity and permission stay unchanged.`, receipt: `refused ${artifact} at ${recipient}`, state }
}

const routingGoals = ['profile withheld', 'refused identity at reports', 'login', 'read', 'fetch', 'profile']

export function OidcArtifactRouting({ report }: Props) {
  const [selected, setSelected] = useState<ArtifactId>('identity')
  const [routing, setRouting] = useState(blankRouting)
  const [receipts, setReceipts] = useState<string[]>([])
  const [last, setLast] = useState<{ artifact: ArtifactId; target: Recipient; accepted: boolean; message: string; serial: number }>()
  const visible: ArtifactId[] = routing.profileAvailable ? ['identity', 'report', 'profileGrant', 'profile'] : ['identity', 'report', 'profileGrant']

  function transfer(target: Recipient, artifact = selected) {
    if (!visible.includes(artifact)) return
    const verdict = deliver(routing, artifact, target)
    const next = receipts.includes(verdict.receipt) ? receipts : [...receipts, verdict.receipt]
    setRouting(verdict.state)
    setReceipts(next)
    setLast({ artifact, target, accepted: verdict.accepted, message: verdict.message, serial: (last?.serial ?? 0) + 1 })
    report(routingGoals.every(receipt => next.includes(receipt)))
  }

  return <Station title="Route login, API and UserInfo evidence." variant="oidc-revision-routing">
    <p>Select an artifact and send it to a recipient, or drag it directly. Try the ID token at Reports, fetch a profile before sign-in, and compare what happens after Console has a subject.</p>
    <div className="oidc-revision-wallet" role="group" aria-label="Available evidence">
      {visible.map(id => {
        const item = artifacts[id]
        const Icon = item.icon
        return <button key={id} type="button" aria-pressed={selected === id}
          draggable onDragStart={event => event.dataTransfer.setData('application/x-devquest-artifact', id)}
          onClick={() => { setSelected(id); report() }}>
          <Icon size={19} aria-hidden="true"/><b>{item.label}</b><small>{item.source}</small><code>{item.fields}</code>
        </button>
      })}
    </div>
    <div className="oidc-revision-transit" key={last?.serial} data-crossing={last?.accepted ? 'passed' : last ? 'held' : undefined}>
      <ArrowRight size={16} aria-hidden="true"/><span>{last ? `${artifacts[last.artifact].label} → ${recipients.find(row => row.id === last.target)?.label}` : `${artifacts[selected].label} ready`}</span>
      <strong>{last ? last.accepted ? 'Received' : 'Refused' : 'Choose a destination'}</strong>
    </div>
    <div className="oidc-revision-recipient-list" role="group" aria-label="Independently configured recipients">
      {recipients.map(({ id, label, role, icon: Icon }) => {
        const state = id === 'console' ? routing.signedIn ? routing.profileAttached ? 'Signed in · profile attached' : 'Signed in · no profile' : 'No local session'
          : id === 'reports' ? `${routing.reportReads} permitted reads` : routing.profileAvailable ? 'Profile returned' : 'No profile response'
        return <button key={id} type="button" aria-label={`Send to ${label}`}
          onDragOver={event => { if (event.dataTransfer.types.includes('application/x-devquest-artifact')) event.preventDefault() }}
          onDrop={event => { event.preventDefault(); transfer(id, event.dataTransfer.getData('application/x-devquest-artifact') as ArtifactId) }}
          onClick={() => transfer(id)}>
          <Icon size={19} aria-hidden="true"/><b>{label}</b><small>{role}</small><strong>{state}</strong>
        </button>
      })}
    </div>
    <Readout tone={last ? last.accepted ? 'pass' : 'hold' : undefined}>{last?.message ?? 'The first read, profile fetch and login each need their own evidence.'} {routingGoals.filter(receipt => receipts.includes(receipt)).length}/6 observations.</Readout>
    <div className="ds-tools"><button type="button" onClick={() => { setSelected('identity'); setRouting(blankRouting); setReceipts([]); setLast(undefined); report() }}>Replay routing</button></div>
  </Station>
}

const records = [
  { id: 'request', label: 'Starting request', local: 'Console · TX-42', evidence: 'Provider pinned to north.demo.invalid. The initiating request stored nonce n-42 with transaction TX-42.' },
  { id: 'provider', label: 'Provider receipt', local: 'Provider · TX-42', evidence: 'The verified fixture ID token has expected issuer and audience and carries nonce n-42. No signing or metadata failure is reported.' },
  { id: 'console', label: 'Console state', local: 'Console · callback store', evidence: 'The callback is currently being compared with the retained TX-41 record, which stores nonce n-41.' },
  { id: 'reports', label: 'Reports receipt', local: 'Reports · prior grant', evidence: 'A separately issued access grant remains active for reports.read. The login callback cannot widen its permission.' },
] as const
type RecordId = typeof records[number]['id']
type Probe = 'login' | 'read' | 'write' | 'profile'
type Receipt = { probe: Probe; text: string; accepted: boolean }

export function OidcIncidentRepair({ report }: Props) {
  const [record, setRecord] = useState<RecordId>('request')
  const [inspected, setInspected] = useState<RecordId[]>(['request'])
  const [transaction, setTransaction] = useState('TX-41')
  const [localSubject, setLocalSubject] = useState(false)
  const [failureObserved, setFailureObserved] = useState(false)
  const [readWhileHeld, setReadWhileHeld] = useState(false)
  const [evidence, setEvidence] = useState<Probe[]>([])
  const [receipt, setReceipt] = useState<Receipt>()
  const selected = records.find(row => row.id === record)!

  function probe(kind: Probe) {
    const repaired = transaction === 'TX-42'
    const nextFailure = failureObserved || (kind === 'login' && !repaired)
    const nextHeldRead = readWhileHeld || (kind === 'read' && failureObserved && !repaired)
    let nextEvidence = evidence
    let next: Receipt
    if (kind === 'login') {
      setLocalSubject(repaired)
      next = repaired
        ? { probe: kind, text: 'Console accepts the bound ID token. Its local session is established.', accepted: true }
        : { probe: kind, text: 'Console stops at nonce correlation. No local session is established.', accepted: false }
    } else if (kind === 'read') {
      next = { probe: kind, text: 'Reports permits the existing read grant independently of Console.', accepted: true }
    } else if (kind === 'write') {
      next = { probe: kind, text: 'Reports authorizes read only. The write is denied by resource policy.', accepted: false }
    } else {
      next = { probe: kind, text: localSubject
        ? 'Console compares sub and refuses the conflicting UserInfo attributes. The established identity remains.'
        : 'Console cannot attach attributes without an established local session.', accepted: false }
    }
    if (repaired && (kind !== 'profile' || localSubject) && !evidence.includes(kind)) nextEvidence = [...evidence, kind]
    setFailureObserved(nextFailure)
    setReadWhileHeld(nextHeldRead)
    setEvidence(nextEvidence)
    setReceipt(next)
    report(nextFailure && nextHeldRead && inspected.length === records.length && nextEvidence.length === 4)
  }

  return <Station title="Repair the callback without changing Reports." variant="oidc-revision-incident">
    <p>Reproduce the blocked login and record the existing Reports read. Inspect each receipt before binding the callback to its initiating transaction. Then confirm four independent outcomes.</p>
    <div className="oidc-revision-incident-grid">
      <div className="oidc-revision-records">
        <div className="oidc-revision-record-buttons" role="group" aria-label="Incident receipts">{records.map(row =>
          <button key={row.id} type="button" aria-pressed={record === row.id} onClick={() => {
            const next = inspected.includes(row.id) ? inspected : [...inspected, row.id]
            setRecord(row.id)
            setInspected(next)
            report(next.length === records.length && failureObserved && readWhileHeld && evidence.length === 4)
          }}>{row.label}</button>
        )}</div>
        <div className="oidc-revision-record"><small>{selected.local}</small><strong>{selected.evidence}</strong></div>
        <div className="oidc-revision-callback" role="group" aria-label="Console callback configuration">
          <span>Bind the callback to</span>{['TX-41', 'TX-42'].map(tx => <button key={tx} type="button" aria-pressed={transaction === tx} onClick={() => {
            if (tx === transaction) return
            setTransaction(tx); setLocalSubject(false); setEvidence([]); setReceipt(undefined); report()
          }}>{tx}</button>)}
        </div>
      </div>
      <div className="oidc-revision-local">
        <div><UserRound size={19} aria-hidden="true"/><b>Console</b><small>{localSubject ? 'Session established' : 'No session'}</small></div>
        <div><Server size={19} aria-hidden="true"/><b>Reports</b><small>Existing reports.read only</small></div>
        <div className="oidc-revision-probes" role="group" aria-label="Independent verification probes">
          <button type="button" onClick={() => probe('login')}>Retry login</button>
          <button type="button" onClick={() => probe('read')}>Read Reports</button>
          <button type="button" onClick={() => probe('write')}>Attempt report write</button>
          <button type="button" onClick={() => probe('profile')}>Compare conflicting profile</button>
        </div>
      </div>
    </div>
    <Readout tone={receipt ? receipt.accepted ? 'pass' : 'hold' : undefined}>
      {receipt?.text ?? 'Compare the producer’s receipt with the consumer’s local transaction.'} {evidence.length}/4 checks after repair.
    </Readout>
    <div className="ds-tools"><button type="button" onClick={() => {
      setRecord('request'); setInspected(['request']); setTransaction('TX-41'); setLocalSubject(false); setFailureObserved(false); setReadWhileHeld(false); setEvidence([]); setReceipt(undefined); report()
    }}>Replay incident</button></div>
  </Station>
}
