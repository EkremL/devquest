import { useState } from 'react'
import { Database, Fingerprint, Laptop, ShieldCheck, Smartphone } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './device-session-lab.css'

type Activity = { report: ReportActivity }
const devices = [
  { id: 'grant-41', context: 'Laptop browser', current: true, owner: 'Ada', expires: 30 },
  { id: 'grant-58', context: 'Phone app', current: false, owner: 'Ada', expires: 25 },
  { id: 'grant-68', context: 'Tablet app', current: false, owner: 'Ada', expires: 10 },
  { id: 'grant-72', context: 'Independent client', current: false, owner: 'Ben', expires: 25 },
]
const now = 10
const grants = devices.filter(device => device.owner === 'Ada' && device.expires > now)

export function DeviceDirectory({ report }: Activity) {
  const [selected, setSelected] = useState('')
  const [seen, setSeen] = useState<string[]>([])
  const [renamed, setRenamed] = useState(false)
  const device = grants.find(grant => grant.id === selected)
  return <div className="mx-canvas device-session-lab" data-work="device-directory">
    <LabHeading label="Grant directory" title="Two devices share a name. Which grant is which?">
      Inspect both active records, then rename the phone. Compare the display label with the issuer reference before and after the change.
    </LabHeading>
    <div className="device-directory" role="group" aria-label="Active device records">
      {grants.map(grant => {
        const Icon = grant.current ? Laptop : Smartphone
        return <button type="button" className="secondary-button" aria-pressed={selected === grant.id} key={grant.id}
          onClick={() => {
            const next = [...new Set([...seen, grant.id])]
            setSeen(next); setSelected(grant.id); report(renamed && next.length === grants.length)
          }}><Icon aria-hidden="true" size={18}/>{grant.context} · {renamed && !grant.current ? 'Travel phone' : 'My device'}</button>
      })}
    </div>
    {device && <TechnicalPath label="Ownership and device label" nodes={[
      { id: 'owner', label: 'Verified account', value: device.owner, icon: ShieldCheck, tone: 'trusted' },
      { id: 'grant', label: 'Issuer reference', value: device.id, icon: Database, tone: 'identity', boundary: true },
      { id: 'label', label: 'Display label', value: device.current ? 'My device · current' : renamed ? 'Travel phone' : 'My device', icon: Laptop, tone: 'quiet' },
    ]}/>}
    {device && !device.current && <button type="button" className="primary-button" disabled={renamed} onClick={() => {
      setRenamed(true); report(seen.length === grants.length)
    }}>Rename to Travel phone</button>}
    {renamed && <Feedback title="The grant keeps its reference" tone="trusted">
      The name changed. Ownership, renewal lineage and the current browser marker still come from server-side context.
    </Feedback>}
  </div>
}

export function DeviceRevocation({ report }: Activity) {
  const [history, setHistory] = useState(false)
  const [pending, setPending] = useState('')
  const [revoked, setRevoked] = useState(false)
  const phone = 'grant-58'
  return <div className="mx-canvas device-session-lab" data-work="device-revocation">
    <LabHeading label="Session controls" title="Withdraw the phone’s renewal without signing out the laptop">
      Inspect the timeline, choose the phone by its issuer reference and confirm. The directory uses Ada’s authenticated account for both operations.
    </LabHeading>
    <button type="button" className="secondary-button" aria-pressed={history} onClick={() => {
      setHistory(!history); setPending(''); report()
    }}>Include inactive records</button>
    <ul className="auth-tests device-records" aria-label="Ada’s session list">{devices.filter(device =>
      device.owner === 'Ada' && (history || (device.expires > now && !(revoked && device.id === phone)))).map(device => <li key={device.id}>
      <strong>{device.context}{device.current ? ' · current' : ''}</strong><code>{device.id}</code>
      <span>{device.expires <= now ? 'Expired at cutoff' : revoked && device.id === phone ? 'Renewal withdrawn' : 'Active'}</span>
      {device.id === phone && !revoked && <button type="button" className="secondary-button" onClick={() => { setPending(phone); report() }}>Review phone revocation</button>}
    </li>)}</ul>
    {pending && <div className="lifetime-actions">
      <button type="button" className="secondary-button" onClick={() => { setPending(''); report() }}>Keep phone active</button>
      <button type="button" className="primary-button" onClick={() => {
        setRevoked(true); setPending(''); report(true)
      }}>Confirm withdrawal of grant-58</button>
    </div>}
    {revoked && <Feedback title="Phone renewal withdrawn" tone="trusted">
      The current laptop still renews. A previously issued phone access credential follows its own verifier’s expiry and revocation policy.
    </Feedback>}
  </div>
}

const writers = [{ id: 'tablet', label: 'Tablet enrollment first' }, { id: 'desktop', label: 'Desktop enrollment first' }] as const
export function DeviceQuota({ report }: Activity) {
  const [first, setFirst] = useState<'tablet' | 'desktop'>('tablet')
  const [serialized, setSerialized] = useState(false)
  const [step, setStep] = useState(0)
  const [seen, setSeen] = useState<string[]>([])
  const second = first === 'tablet' ? 'desktop' : 'tablet'
  function advance() {
    const nextStep = step + 1
    setStep(nextStep)
    const next = nextStep === 2 ? [...new Set([...seen, `${serialized}:${first}`])] : seen
    setSeen(next); report(['false:tablet', 'true:tablet', 'true:desktop'].every(item => next.includes(item)))
  }
  return <div className="mx-canvas device-session-lab" data-work="device-quota">
    <LabHeading label="Quota scheduler" title="One remaining slot, two enrollment requests">
      Each writer initially sees one active grant under a cap of two. Step through the separate observations, then serialize admission and compare both commit orders.
    </LabHeading>
    <Switcher label="Commit order" options={writers} value={first} onChange={next => { setFirst(next); setStep(0); report() }}/>
    <button type="button" className="secondary-button" aria-pressed={serialized} onClick={() => { setSerialized(!serialized); setStep(0); report() }}>Serialize count and insert</button>
    <ol className="issuer-timeline device-schedule" aria-label="Admission timeline">
      <li><strong>Initial read</strong><span>1 of 2 slots occupied</span></li>
      <li data-event={step > 0}><strong>{first}</strong><span>{step > 0 ? 'Committed · 2 active' : 'Commit pending'}</span></li>
      <li data-event={step > 1}><strong>{second}</strong><span>{step < 2 ? 'Commit pending' : serialized ? 'Declined · 2 active' : 'Committed from stale count · 3 active'}</span></li>
    </ol>
    <button type="button" className="primary-button" onClick={advance} disabled={step === 2}>Advance enrollment</button>
    {step === 2 && <Feedback title={serialized ? 'Capacity held at two' : 'Capacity exceeded'} tone={serialized ? 'trusted' : 'rejected'}>
      {serialized ? 'The second writer checks the authoritative count after acquiring the account lock. No grant is created when the account is full.' : 'Both writers reused the same initial observation. A database transaction without a shared capacity invariant can still admit too many grants.'}
    </Feedback>}
  </div>
}

const signals = [
  { id: 'handoff', label: 'Network change', signal: 'Known grant · coarse region changed after a network handoff', expected: 'watch' },
  { id: 'new', label: 'Unexpected enrollment', signal: 'New grant · owner reports no recent enrollment', expected: 'review' },
  { id: 'unknown', label: 'Missing context', signal: 'No region collected · only a recent timestamp is available', expected: 'unknown' },
] as const
const classifications = [{ id: 'watch', label: 'Record weak signal' }, { id: 'review', label: 'Review with the owner' }, { id: 'unknown', label: 'Mark evidence incomplete' }] as const
export function DeviceEvidence({ report }: Activity) {
  const [active, setActive] = useState<(typeof signals)[number]['id']>('handoff')
  const [seen, setSeen] = useState<string[]>([])
  const [outcome, setOutcome] = useState<boolean | null>(null)
  const evidence = signals.find(signal => signal.id === active)!
  return <div className="mx-canvas device-session-lab" data-work="device-evidence">
    <LabHeading label="Triage inbox" title="Decide what the evidence supports">
      Apply this product policy to each case. Treat a network change as weak evidence, investigate an owner-disputed grant and mark missing context as incomplete.
    </LabHeading>
    <Switcher label="Incident evidence" options={signals} value={active} onChange={next => { setActive(next); setOutcome(null); report() }}/>
    <blockquote className="device-evidence">{evidence.signal}</blockquote>
    <div className="lifetime-actions">{classifications.map(({ id, label }) => <button className="secondary-button" type="button" key={id} onClick={() => {
      const correct = id === evidence.expected
      const next = correct ? [...new Set([...seen, active])] : seen
      setSeen(next); setOutcome(correct); report(next.length === signals.length)
    }}>{label}</button>)}</div>
    {outcome !== null && <Feedback title={outcome ? 'Triage recorded' : 'Reassess the available evidence'} tone={outcome ? 'trusted' : 'pending'}>
      {active === 'handoff' ? 'Networks and VPN exit points change. The observation alone cannot identify the actor.' : active === 'new'
        ? 'Investigate the grant and obtain fresh account confirmation before applying your containment policy.' : 'A missing signal leaves the location unknown. Preserve that uncertainty instead of inventing a country or assigning blame.'}
    </Feedback>}
  </div>
}

export function DeviceReleaseReview({ report }: Activity) {
  const [checks, setChecks] = useState({ scope: false, quota: false, audit: false })
  const [verified, setVerified] = useState<boolean | null>(null)
  const controls = [
    { id: 'scope', label: 'Bind withdrawal to owner and grant reference' },
    { id: 'quota', label: 'Serialize admission per account' },
    { id: 'audit', label: 'Record a minimal outcome event' },
  ] as const
  return <div className="mx-canvas device-session-lab" data-work="device-final">
    <LabHeading label="Release review" title="Replace a disputed phone grant without losing the laptop">
      Review a withdrawal and two competing enrollments. Keep the operation owner-scoped, enforce the active-session cap and keep audit data independent of secrets.
    </LabHeading>
    <div className="device-review">{controls.map(({ id, label }) => <label key={id}>
      <input type="checkbox" checked={checks[id]} onChange={event => {
        setChecks({ ...checks, [id]: event.target.checked }); setVerified(null); report()
      }}/>{label}
    </label>)}</div>
    <TechnicalPath label="Reviewed device-management flow" nodes={[
      { id: 'withdraw', label: 'Withdrawal', value: checks.scope ? 'Ada + grant-58' : 'Owner scope missing', icon: Fingerprint, tone: checks.scope ? 'trusted' : 'pending' },
      { id: 'admit', label: 'Enrollment', value: checks.quota ? 'One eligible replacement' : 'Cap can race', icon: Database, tone: checks.quota ? 'trusted' : 'pending', boundary: true },
      { id: 'audit', label: 'Audit', value: checks.audit ? 'Actor, time, reason, outcome' : 'Missing outcome record', icon: ShieldCheck, tone: checks.audit ? 'trusted' : 'pending' },
    ]}/>
    <button type="button" className="primary-button" onClick={() => {
      const passed = Object.values(checks).every(Boolean)
      setVerified(passed); report(passed)
    }}>Run release review</button>
    {verified !== null && <Feedback title={verified ? 'Device policy verified' : 'Release gates remain open'} tone={verified ? 'trusted' : 'rejected'}>
      {verified ? 'The laptop keeps its grant. One replacement fits the cap and the withdrawal event contains no credential or raw device fingerprint.' : 'Follow the highlighted stages. The deployment requires ownership, serialized admission and a minimal outcome record.'}
    </Feedback>}
  </div>
}
