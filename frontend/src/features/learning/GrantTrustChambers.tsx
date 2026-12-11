import { useState } from 'react'
import { BadgeCheck, Fingerprint, KeyRound, ShieldCheck } from 'lucide-react'
import { Readout, Station } from './DistributedStation'
import type { ReportActivity } from './missionIds'
import './grant-trust-chambers.css'

type Props = { report: ReportActivity }
const grants = [
  { id: 'team', label: 'Team Reports', issuer: 'Team', audience: 'Reports', scope: 'read' },
  { id: 'partner', label: 'Partner Reports', issuer: 'Partner', audience: 'Reports', scope: 'read' },
  { id: 'archive', label: 'Team Archive', issuer: 'Team', audience: 'Archive', scope: 'read' },
  { id: 'limited', label: 'Partner status', issuer: 'Partner', audience: 'Reports', scope: 'status' },
] as const
const audiences = ['Reports', 'Archive'] as const
type Audience = typeof audiences[number]
type Grant = typeof grants[number]
const proofCases = ['partner:Reports:issuer', 'partner:Reports:allowed', 'partner:Archive:issuer', 'archive:Reports:audience', 'limited:Reports:scope']
const outcomes = {
  issuer: ['Issuer held', 'The service has no approved issuer binding for this artifact.'],
  audience: ['Recipient held', 'The approved signer is known. This credential names a different service.'],
  scope: ['Permission held', 'Authentication passed. The read requires the service’s read scope.'],
  allowed: ['Read permitted', 'Issuer, signed recipient and required scope were all accepted.'],
} as const

function verify(grant: Grant, consumer: Audience, partnerEnabled: boolean) {
  if (grant.issuer === 'Partner' && !(consumer === 'Reports' && partnerEnabled)) return 'issuer'
  if (grant.audience !== consumer) return 'audience'
  return grant.scope === 'read' ? 'allowed' : 'scope'
}

export function GrantTrustChambers({ report }: Props) {
  const [grant, setGrant] = useState<Grant>(grants[1])
  const [approved, setApproved] = useState(false)
  const [results, setResults] = useState<Partial<Record<Audience, keyof typeof outcomes>>>({})
  const [selected, setSelected] = useState<Audience>()
  const [seen, setSeen] = useState<string[]>([])
  const result = selected ? results[selected] : undefined
  function deliver(consumer: Audience) {
    const decision = verify(grant, consumer, approved)
    const receipt = grant.id + ':' + consumer + ':' + decision
    const next = [...new Set([...seen, receipt])]
    setResults({ ...results, [consumer]: decision }); setSelected(consumer); setSeen(next)
    report(proofCases.every(value => next.includes(value)))
  }
  return <Station title="One new issuer. Which consumer should trust it?" variant="issuer-chambers">
    <p>The approved Partner issuer is ready. Configure the Reports consumer without expanding Archive’s trust. Keep recipient and read permission checks independent.</p>
    <div className="issuer-artifacts" aria-label="Synthetic grants">{grants.map(item => <button key={item.id} type="button" aria-pressed={grant.id === item.id}
      onClick={() => { setGrant(item); setResults({}); setSelected(undefined); report() }}><Fingerprint size={15} aria-hidden="true" /> {item.label}</button>)}</div>
    <div className="issuer-passport"><small>Selected signed artifact</small><b>{grant.issuer} → {grant.audience}</b><code>{grant.scope}</code>
      <small>Both synthetic issuers use the K1 label. Each service binds an approved issuer to its own verification material.</small></div>
    <div className="issuer-chamber-grid">{audiences.map(consumer => {
      const latest = results[consumer]
      return <section key={consumer} aria-label={consumer + ' trust chamber'} data-verdict={latest ?? 'pending'}>
        <div><ShieldCheck size={19} aria-hidden="true" /><strong>{consumer}</strong></div>
        <small>Trusted issuers <b>{consumer === 'Reports' && approved ? 'Team and Partner' : 'Team'}</b></small>
        {consumer === 'Reports' && <button type="button" aria-pressed={approved} onClick={() => {
          setApproved(!approved); setResults({ ...results, Reports: undefined }); setSelected(undefined); report()
        }}>{approved ? 'Remove Partner binding' : 'Bind approved Partner'}</button>}
        <button type="button" aria-label={'Deliver to ' + consumer} onClick={() => deliver(consumer)}>Deliver to {consumer}</button>
        <span>{latest ? outcomes[latest][0] : 'Awaiting evidence'}</span>
      </section>
    })}</div>
    <Readout tone={result ? result === 'allowed' ? 'pass' : 'hold' : undefined}>
      {result ? outcomes[result][1] : 'First check Partner at Reports, then update only that consumer. Compare Archive, wrong recipient and missing read scope.'}
      {' '}{proofCases.filter(item => seen.includes(item)).length}/5 evidence points.
    </Readout>
  </Station>
}

const pieces = [
  { name: 'Protected signing capability', method: 'asymmetric', signs: true, verifies: false },
  { name: 'Public verification material', method: 'asymmetric', signs: false, verifies: true },
  { name: 'Shared MAC material', method: 'shared', signs: true, verifies: true },
] as const
export function SigningCustodyWorkbench({ report }: Props) {
  const [active, setActive] = useState<number>()
  const [slots, setSlots] = useState<[number?, number?]>([])
  const [result, setResult] = useState('')
  const [seen, setSeen] = useState<string[]>([])
  function place(slot: 0 | 1) {
    if (active === undefined) return
    const next: [number?, number?] = [...slots]
    next[slot] = active
    setSlots(next); setActive(undefined); setResult(''); report()
  }
  function evaluate() {
    const signer = slots[0] === undefined ? undefined : pieces[slots[0]]
    const consumer = slots[1] === undefined ? undefined : pieces[slots[1]]
    if (!signer?.signs || !consumer?.verifies || signer.method !== consumer.method) {
      setResult('The receiver cannot verify this arrangement. Compare the capabilities in both slots.'); report(); return
    }
    const next = [...new Set([...seen, signer.method])]
    setSeen(next); setResult(consumer.signs ? 'The consumer verifies and also holds MAC creation capability.' :
      'The consumer verifies. Signing remains confined to the issuer.'); report(next.length === 2)
  }
  return <Station title="Place the signing and verification capabilities." variant="signing-custody">
    <p>Assemble two functioning arrangements. The same held capability determines what each custodian can do.</p>
    <div className="issuer-artifacts">{pieces.map(({ name }, index) => <button key={name} type="button" aria-pressed={active === index}
      onClick={() => { setActive(index); setResult(''); report() }}><KeyRound size={15} aria-hidden="true" />{name}</button>)}</div>
    <div className="issuer-custody-slots">{(['Issuer', 'Consumer'] as const).map((name, index) => <div key={name}>
      <button type="button" disabled={active === undefined} onClick={() => place(index as 0 | 1)}>Place at {name}</button>
      <span>{slots[index] !== undefined ? pieces[slots[index]!].name : 'Empty custody slot'}</span>
    </div>)}</div>
    <button type="button" className="ds-advance" onClick={evaluate}><BadgeCheck size={16} aria-hidden="true" /> Verify custody arrangement</button>
    <Readout>{result || 'Choose a material label and place it in one slot.'} {seen.length}/2 arrangements verified.</Readout>
  </Station>
}
