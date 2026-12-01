import { useState } from 'react'
import { Clock3, Database, GitBranch, KeyRound, Server, ShieldCheck } from 'lucide-react'
import { CodeSample } from './CodeSample'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './authorization-lab.css'
import './architecture-lifecycle-lab.css'
import './refresh-issuer-lab.css'

type Activity = { report: ReportActivity }
const receivers = [{ id: 'resource', label: 'Resource API' }, { id: 'issuer', label: 'Issuer boundary' }] as const

export function RenewalRequest({ report }: Activity) {
  const [receiver, setReceiver] = useState<'resource' | 'issuer'>('resource')
  const [context, setContext] = useState(false)
  const [checked, setChecked] = useState(false)
  const [seen, setSeen] = useState<string[]>([])
  const ready = receiver === 'issuer' && context
  function changed() { setChecked(false); report() }
  return <div className="mx-canvas auth-workbench refresh-flow" data-work="flow-request">
    <LabHeading label="Issuer ingress" title="Can this renewal enter the issuer’s verification path?">
      Compare the unsupported recipient, the missing client context at the issuer, and the correctly routed request metadata. The console never sends a request.
    </LabHeading>
    <Switcher label="Intended recipient" options={receivers} value={receiver} onChange={(next) => { setReceiver(next); changed() }}/>
    {receiver === 'issuer' && <label className="auth-toggle"><input type="checkbox" checked={context} onChange={(event) => { setContext(event.target.checked); changed() }}/> Supply verified client context for the issuer fixture</label>}
    <TechnicalPath label="Renewal request boundary" nodes={[
      { id: 'request', label: 'Client intent', value: 'Renew access', icon: KeyRound, tone: 'identity' },
      { id: 'receiver', label: 'Recipient', value: receiver === 'issuer' ? 'Issuer' : 'Resource API', icon: Server, tone: 'pending', boundary: true },
      { id: 'result', label: 'Next stage', value: !checked ? 'Awaiting inspection' : ready ? 'Issuer verification' : 'Stopped before lookup', icon: ShieldCheck, tone: checked ? (ready ? 'trusted' : 'rejected') : 'quiet' },
    ]}/>
    <button className="primary-button" type="button" onClick={() => {
      const key = receiver === 'resource' ? receiver : receiver + ':' + context
      const next = [...new Set([...seen, key])]
      setSeen(next); setChecked(true)
      report(['resource', 'issuer:false', 'issuer:true'].every((item) => next.includes(item)))
    }}>Inspect renewal ingress</button>
    {checked && <Feedback title={ready ? 'Issuer accepted the request for verification' : receiver === 'resource' ? 'Renewal stopped at the resource boundary' : 'Verified client context missing'} tone={ready ? 'trusted' : 'rejected'}>
      {ready ? 'This step admits the fictional request to lookup. Issuance still requires proof and current policy.'
        : receiver === 'resource' ? 'This resource endpoint accepts access evidence only.' : 'The fictional confidential client must establish its configured issuer context.'}
    </Feedback>}
  </div>
}

const proofs = [
  { id: 'missing', label: 'Unknown selector' }, { id: 'different', label: 'Known row · different test verifier' }, { id: 'matching', label: 'Known row · matching test verifier' },
] as const
export function RenewalProof({ report }: Activity) {
  const [fixture, setFixture] = useState<(typeof proofs)[number]['id']>('missing')
  const [step, setStep] = useState(0)
  const [seen, setSeen] = useState<string[]>([])
  const found = fixture !== 'missing'
  const passed = fixture === 'matching'
  const done = step === (found ? 2 : 1)
  return <div className="mx-canvas auth-workbench refresh-flow" data-work="flow-proof">
    <LabHeading label="Proof inspection" title="Find the row before deciding whether proof matches">
      Walk all three lookup and proof fixtures. Only a matching record progresses to renewal eligibility.
    </LabHeading>
    <Switcher label="Lookup and proof fixture" options={proofs} value={fixture} onChange={(next) => { setFixture(next); setStep(0); report() }}/>
    <TechnicalPath label="Lookup followed by proof" nodes={[
      { id: 'selector', label: 'Public selector', value: 'Fictional record reference', icon: GitBranch, tone: 'identity' },
      { id: 'row', label: 'Indexed lookup', value: step ? (found ? 'Record found' : 'No record') : 'Pending', icon: Database, tone: step ? (found ? 'trusted' : 'rejected') : 'quiet', boundary: true },
      { id: 'proof', label: 'Verifier comparison', value: done ? (passed ? 'Match' : found ? 'Different verifier' : 'Skipped') : 'Pending', icon: KeyRound, tone: done ? (passed ? 'trusted' : found ? 'rejected' : 'quiet') : 'quiet' },
    ]}/>
    <button className="primary-button" type="button" disabled={done} onClick={() => {
      const nextStep = step + 1
      const ends = nextStep === (found ? 2 : 1)
      const next = ends ? [...new Set([...seen, fixture])] : seen
      setStep(nextStep); setSeen(next)
      report(next.length === proofs.length)
    }}>{step ? 'Compare verifier' : 'Resolve issuer row'}</button>
    {done && <Feedback title={passed ? 'Proof matched' : found ? 'Candidate proof did not match' : 'No row to verify'} tone={passed ? 'trusted' : 'rejected'}>
      {passed ? 'The issuer now evaluates the record and account policy.' : 'The internal result explains the first stop. An external invalid grant can use the same controlled error.'}
    </Feedback>}
  </div>
}

const eligibility = [
  { id: 'expired', label: 'Exactly at expiry', stop: 1, reason: 'Expiry check denied' },
  { id: 'withdrawn', label: 'Revoked before expiry', stop: 2, reason: 'Revocation check denied' },
  { id: 'disabled', label: 'Current account disabled', stop: 3, reason: 'Account check denied' },
  { id: 'ready', label: 'Active grant and account', stop: 3, reason: 'Eligible for staging' },
] as const
export function RenewalEligibility({ report }: Activity) {
  const [fixture, setFixture] = useState<(typeof eligibility)[number]>(eligibility[0])
  const [step, setStep] = useState(0)
  const [seen, setSeen] = useState<string[]>([])
  const passed = fixture.id === 'ready'
  const done = step === fixture.stop
  const stages = [
    { id: 'expiry', label: 'Exclusive expiry', icon: Clock3, evidence: fixture.id === 'expired' ? 'Clock 60 · cutoff 60' : 'Clock 45 · cutoff 60' },
    { id: 'revocation', label: 'Revocation state', icon: ShieldCheck, evidence: fixture.id === 'withdrawn' ? 'Withdrawn at minute 30' : 'No recorded revocation' },
    { id: 'account', label: 'Current account', icon: Database, evidence: fixture.id === 'disabled' ? 'Account disabled' : 'Account and grant active' },
  ]
  return <div className="mx-canvas auth-workbench refresh-flow" data-work="flow-eligibility">
    <LabHeading label="First-denial tracer" title="Where does a matching refresh credential become ineligible?">
      Advance each case one check at a time. A failed check skips the remaining work, and no credentials are staged.
    </LabHeading>
    <Switcher label="Eligibility fixture" options={eligibility} value={fixture.id} onChange={(next) => {
      setFixture(eligibility.find((item) => item.id === next) ?? eligibility[0]); setStep(0); report()
    }}/>
    <TechnicalPath label="Ordered renewal policy" nodes={stages.map(({ evidence, ...stage }, i) => ({
      ...stage, value: i < step ? evidence : done ? 'Skipped' : 'Pending',
      tone: i < step ? (done && !passed && i === step - 1 ? 'rejected' : 'trusted') : 'quiet',
    }))}/>
    <button className="primary-button" type="button" disabled={done} onClick={() => {
      const nextStep = step + 1
      const next = nextStep === fixture.stop ? [...new Set([...seen, fixture.id])] : seen
      setStep(nextStep); setSeen(next)
      report(next.length === eligibility.length)
    }}>Advance eligibility check</button>
    {done && <Feedback title={fixture.reason} tone={passed ? 'trusted' : 'rejected'}>
      {passed ? 'Proof, lifecycle and account policy now allow staging.' : 'Internal checks preserve the decisive reason. This ineligible grant cannot issue either credential.'}
    </Feedback>}
  </div>
}

const drafts = [
  { id: 'access', label: 'Stage access metadata', title: 'Resource audience', details: 'Narrow read scope · 5-minute expiry' },
  { id: 'refresh', label: 'Stage successor metadata', title: 'Issuer renewal', details: 'New verifier and lifecycle · linked account' },
] as const
export function RenewalStaging({ report }: Activity) {
  const [staged, setStaged] = useState<string[]>([])
  const [checked, setChecked] = useState(false)
  const [incomplete, setIncomplete] = useState(false)
  const allStaged = staged.length === drafts.length
  return <div className="mx-canvas auth-workbench refresh-flow" data-work="flow-staging">
    <LabHeading label="Issuance preview" title="Stage two results with different purposes">
      Stage the access and issuer records independently. Review the incomplete case before confirming the pair. The preview is private until a later commit.
    </LabHeading>
    <div className="issuer-drafts">
      {drafts.map(({ id, label, title, details }) => <div className="lab-inspect" key={id}>
        <strong>{title}</strong><span>{staged.includes(id) ? details : 'No result staged'}</span>
        <button className="secondary-button" type="button" disabled={staged.includes(id)} onClick={() => { setStaged([...staged, id]); setChecked(false); report() }}>{label}</button>
      </div>)}
    </div>
    <button className="primary-button" type="button" onClick={() => {
      setChecked(true)
      if (!allStaged) setIncomplete(true)
      report(allStaged && incomplete)
    }}>Review staged pair</button>
    {checked && <Feedback title={allStaged ? 'Pair ready for transaction' : 'Issuance preview incomplete'} tone={allStaged ? 'trusted' : 'pending'}>
      {allStaged ? 'The access result represents resource eligibility. The successor record represents future renewal. Neither has been published.'
        : 'This replacement policy expects both results before it attempts to commit.'}
    </Feedback>}
  </div>
}

const outcomes = [
  { id: 'rollback', label: 'Storage failure before commit' }, { id: 'lost', label: 'Connection lost after commit' }, { id: 'success', label: 'Commit and deliver successfully' },
] as const
export function RenewalCommit({ report }: Activity) {
  const [fixture, setFixture] = useState<(typeof outcomes)[number]['id']>('rollback')
  const [staged, setStaged] = useState(false)
  const [result, setResult] = useState(false)
  const [seen, setSeen] = useState<string[]>([])
  const committed = result && fixture !== 'rollback'
  const delivered = committed && fixture === 'success'
  return <div className="mx-canvas auth-workbench refresh-flow" data-work="flow-commit">
    <LabHeading label="Transaction investigation" title="Which changes are durable when the client gets no success?">
      Compare rollback, lost delivery after commit, and successful delivery. Each scenario starts from the same fixture and stages a replacement before any result can be observed.
    </LabHeading>
    <Switcher label="Failure point" options={outcomes} value={fixture} onChange={(next) => { setFixture(next); setStaged(false); setResult(false); report() }}/>
    <ol className="issuer-timeline" aria-label="Transaction and public response">
      <li><strong>Stage both writes</strong><span>{staged ? 'Successor prepared' : 'Awaiting staging'}</span></li>
      <li data-event={result && !committed}><strong>Persistence boundary</strong><span>{!result ? 'Still pending' : committed ? 'Atomic commit' : 'Rolled back'}</span></li>
      <li data-event={result && !delivered}><strong>Client outcome</strong><span>{!result ? 'No success published' : delivered ? 'Safe success delivered' : fixture === 'lost' ? 'No delivery observed' : 'Temporary failure'}</span></li>
    </ol>
    <div className="lab-inspect"><strong>Durable issuer rows</strong><span>{committed ? 'Predecessor retired · successor recorded' : 'Predecessor active · no successor recorded'}</span></div>
    <CodeSample language="java" wrap text={'var issued = renewalService.commitReplacement(verifiedInput);\nreturn responseWithNoStore(issued);'}/>
    <button className="primary-button" type="button" disabled={result} onClick={() => {
      if (!staged) { setStaged(true); report(); return }
      const next = [...new Set([...seen, fixture])]
      setSeen(next); setResult(true)
      report(next.length === outcomes.length)
    }}>{staged ? 'Resolve transaction and response' : 'Stage transaction writes'}</button>
    {result && <Feedback title={delivered ? 'Committed pair delivered' : committed ? 'Commit survived delivery loss' : 'Rollback preserved the original state'} tone={delivered ? 'trusted' : 'rejected'}>
      {delivered ? 'The response was produced only after the issuer stored the complete replacement.'
        : committed ? 'Network delivery is outside the database transaction. The successor is still durable.'
          : 'Neither write became durable, so the issuer exposed no staged credentials.'}
    </Feedback>}
  </div>
}
