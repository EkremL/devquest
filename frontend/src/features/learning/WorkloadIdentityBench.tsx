import { useState } from 'react'
import { BadgeCheck, Cable, CircuitBoard, KeyRound, UserRound } from 'lucide-react'
import { Readout, Station } from './DistributedStation'
import type { ReportActivity } from './missionIds'
import './workload-identity-bench.css'

type Props = { report: ReportActivity }
type Peer = 'Scheduler' | 'Observer' | 'Unverified peer'
type Purpose = 'Scheduled index' | 'Delegated account read'
type Proof = 'Verified delegation' | 'No delegation'
type Outcome = 'peer' | 'capability' | 'delegation' | 'scheduled' | 'account'
const peers: Peer[] = ['Scheduler', 'Observer', 'Unverified peer']
const purposes: Purpose[] = ['Scheduled index', 'Delegated account read']
const proofs: Proof[] = ['No delegation', 'Verified delegation']
const outcomes: Record<Outcome, string> = {
  peer:'Connection held. No authenticated workload reaches the application.',
  capability:'Observer authenticated. The workload lacks the operation’s permission.',
  delegation:'Scheduler authenticated. The account read requires separate verified delegation.',
  scheduled:'Scheduler owns this background operation. No human identity was established.',
  account:'The receiver verified both Scheduler and the scoped delegation for person U-34.',
}

export function WorkloadIdentityBench({ report }: Props) {
  const [peer, setPeer] = useState<Peer>('Scheduler')
  const [purpose, setPurpose] = useState<Purpose>('Scheduled index')
  const [proof, setProof] = useState<Proof>('No delegation')
  const [outcome, setOutcome] = useState<Outcome>()
  const [witnesses, setWitnesses] = useState<Outcome[]>([])
  function edit(onEdit: () => void) { onEdit(); setOutcome(undefined); report() }
  function connect() {
    const result: Outcome = peer === 'Unverified peer' ? 'peer' : peer === 'Observer' ? 'capability' :
      purpose === 'Scheduled index' ? 'scheduled' : proof === 'No delegation' ? 'delegation' : 'account'
    setOutcome(result)
    const updated = [...new Set([...witnesses, result])]
    setWitnesses(updated)
    report(updated.length === Object.keys(outcomes).length)
  }
  return <Station title="Build a workload identity and connect it to one operation." variant="workload-identity">
    <p>Compare a workload-owned job with an account read on behalf of a user. Change one evidence source at a time and trace which boundary accepts or withholds the operation.</p>
    <div className="workload-sockets">
      <div role="group" aria-label="Peer credential">
        <strong><CircuitBoard size={17} aria-hidden="true" /> Machine identity</strong>
        {peers.map(name => <button key={name} type="button" aria-pressed={peer === name} onClick={() => edit(() => setPeer(name))}>{name}</button>)}
      </div>
      <div role="group" aria-label="User delegation">
        <strong><UserRound size={17} aria-hidden="true" /> Represented user</strong>
        {proofs.map(name => <button key={name} type="button" aria-pressed={proof === name} onClick={() => edit(() => setProof(name))}>{name}</button>)}
        <small>{proof === 'Verified delegation' ? 'Person U-34 · account:read only' : 'No user identity supplied'}</small>
      </div>
    </div>
    <div className="workload-operation" role="group" aria-label="Resource operation">
      <Cable size={21} aria-hidden="true" />
      {purposes.map(name => <button key={name} type="button" aria-pressed={purpose === name} onClick={() => edit(() => setPurpose(name))}>{name}</button>)}
      <button type="button" className="ds-advance" onClick={connect}>Connect to the resource</button>
    </div>
    <ol className="workload-boundaries" aria-label="Execution path">
      <li data-state={outcome && (outcome === 'peer' ? 'held' : 'pass')}><b>Peer identity</b><small>{outcome ? outcome === 'peer' ? 'Peer evidence rejected' : peer : 'Awaiting connection'}</small></li>
      <li data-state={outcome && (outcome === 'peer' ? 'skipped' : outcome === 'capability' ? 'held' : 'pass')}><b>Service permission</b><small>{!outcome ? 'Awaiting caller' : outcome === 'peer' ? 'Skipped' : outcome === 'capability' ? 'Requested capability absent' : 'Capability verified'}</small></li>
      <li data-state={outcome && (outcome === 'peer' || outcome === 'capability' ? 'skipped' : outcome === 'delegation' ? 'held' : 'pass')}><b>Operation policy</b><small>{!outcome ? 'Awaiting policy' : outcome === 'peer' || outcome === 'capability' ? 'Skipped' : outcome === 'delegation' ? 'User delegation absent' : outcome === 'scheduled' ? 'Service-owned operation' : 'Delegated account read permitted'}</small></li>
    </ol>
    <Readout tone={outcome && (outcome === 'scheduled' || outcome === 'account' ? 'pass' : 'hold')}>
      {outcome ? outcomes[outcome] : 'Connection and user delegation are independent inputs.'} {witnesses.length}/5 outcomes verified.
    </Readout>
    <small>These are normalized fixture claims. The workbench performs no certificate exchange or cryptographic verification.</small>
  </Station>
}

const contracts = [
  { name:'Managed API key', source:'Service secret inventory', verifier:'Resource matches a registered key', lifecycle:'Scheduled secret rotation', support:['legacy'] },
  { name:'Client Credentials', source:'Confidential client at the issuer', verifier:'Resource validates the issued access grant', lifecycle:'Reacquire using the client grant', support:['issuer'] },
  { name:'Mutual TLS', source:'Trusted workload certificate', verifier:'Both endpoints validate the connection peer', lifecycle:'Rotate certificates and trust material', support:['peer'] },
  { name:'Signed service token', source:'Configured service issuer', verifier:'Verify signature, lifetime and audience', lifecycle:'Reissue short-lived grant', support:['issuer'] },
  { name:'Attested workload identity', source:'Workload attestation and bootstrap', verifier:'Configured trust domain verifies workload evidence', lifecycle:'Automated renewal under policy', support:['renewal'] },
] as const
const requirements = [
  { id:'legacy', label:'Legacy key-only resource', detail:'The fixed resource supports a scoped registered key only. Require an inventory and planned rotation.' },
  { id:'issuer', label:'Scoped issuer grant', detail:'The receiver requires an audience-scoped access grant from its configured issuer. Either approved grant source can satisfy this fixture.' },
  { id:'peer', label:'Authenticate both connection peers', detail:'Both peers must verify connection identity using fixture certificates.' },
  { id:'renewal', label:'Automated identity from attestation', detail:'The platform must issue and renew short-lived workload evidence from its attested runtime.' },
] as const

export function WorkloadCredentialShelf({ report }: Props) {
  const [selected, setSelected] = useState(0)
  const [requirement, setRequirement] = useState(0)
  const [results, setResults] = useState<string[]>([])
  const [matched, setMatched] = useState<boolean>()
  const contract = contracts[selected]
  const target = requirements[requirement]
  function edit(update: () => void) { update(); setMatched(undefined); report() }
  function bind() {
    const allowed = (contract.support as readonly string[]).includes(target.id)
    setMatched(allowed)
    const next = allowed ? [...new Set([...results, target.id])] : results
    setResults(next)
    report(next.length === requirements.length)
  }
  return <Station title="Assemble a credential contract for the receiving service." variant="workload-credential-shelf">
    <p>Place an acquisition, verifier and lifecycle contract against each receiving requirement. Some grant mechanisms meet the same resource policy.</p>
    <div className="workload-contract" role="group" aria-label="Receiving requirement">
      <div className="ds-tools">{requirements.map(({ label }, index) => <button key={label} type="button" aria-pressed={requirement === index} onClick={() => edit(() => setRequirement(index))}>{label}</button>)}</div>
      <p>{target.detail}</p>
    </div>
    <div className="workload-shelf" role="group" aria-label="Credential contract options">
      {contracts.map(({ name }, index) => <button key={name} type="button" aria-pressed={selected === index} onClick={() => edit(() => setSelected(index))}><KeyRound size={15} aria-hidden="true" /> {name}</button>)}
    </div>
    <dl className="workload-contract-slip" aria-label="Candidate acquisition, proof and lifecycle">
      <div><dt>Acquire</dt><dd>{contract.source}</dd></div>
      <div><dt>Verify</dt><dd>{contract.verifier}</dd></div>
      <div><dt>Maintain</dt><dd>{contract.lifecycle}</dd></div>
    </dl>
    <button type="button" className="ds-advance" onClick={bind}><BadgeCheck size={17} aria-hidden="true" /> Bind the contract</button>
    <Readout tone={matched === undefined ? undefined : matched ? 'pass' : 'hold'}>
      {matched === undefined ? 'Inspect the candidate proof before binding it.' : matched ? 'This contract meets the stated authentication requirement. Resource authorization still applies.' : 'The receiver cannot verify the required proof under this contract. Compare its verification and renewal evidence.'} {results.length}/4 requirements met.
    </Readout>
  </Station>
}
