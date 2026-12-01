import { useState } from 'react'
import { Database, Fingerprint, GitBranch, KeyRound, ShieldCheck } from 'lucide-react'
import { CodeSample } from './CodeSample'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './authorization-lab.css'
import './architecture-lifecycle-lab.css'
import './refresh-issuer-lab.css'

type Activity = { report: ReportActivity }

const generators = [{ id: 'visible', label: 'Public timestamp-derived value' }, { id: 'secure', label: 'SecureRandom bytes' }] as const
export function RefreshEnvelope({ report }: Activity) {
  const [source, setSource] = useState<'visible' | 'secure'>('visible')
  const [bytes, setBytes] = useState(16)
  const [checked, setChecked] = useState(false)
  const [observed, setObserved] = useState<string[]>([])
  const approved = source === 'secure' && bytes === 32
  function changed() { setChecked(false); report() }
  return <div className="mx-canvas auth-workbench refresh-model" data-work="model-envelope">
    <LabHeading label="Credential envelope" title="Does a long opaque value prove it was generated securely?">
      Compare the same 32-byte envelope from both sources. For this issuer the requirement is 256 uniform random bits before transport encoding.
    </LabHeading>
    <Switcher label="Byte source" options={generators} value={source} onChange={(next) => { setSource(next); changed() }}/>
    <label className="issuer-select">Input bytes <select value={bytes} onChange={(event) => { setBytes(Number(event.target.value)); changed() }}>
      <option value={16}>16 bytes</option><option value={32}>32 bytes</option>
    </select></label>
    <TechnicalPath label="Opaque handle construction" nodes={[
      { id: 'source', label: 'Input material', value: source === 'secure' ? bytes * 8 + ' uniform random bits' : 'Predictable public input', icon: KeyRound, tone: source === 'secure' ? 'trusted' : 'pending' },
      { id: 'encoding', label: 'Transport representation', value: 'Base64url · ' + Math.ceil(bytes * 8 / 6) + ' characters without padding', icon: GitBranch, tone: 'identity' },
      { id: 'handle', label: 'Client-held handle', value: 'Opaque value withheld', icon: ShieldCheck, tone: 'quiet', boundary: true },
    ]}/>
    <button className="primary-button" type="button" onClick={() => {
      const next = [...new Set([...observed, source + ':' + bytes])]
      setObserved(next); setChecked(true)
      report(next.includes('visible:32') && next.includes('secure:32'))
    }}>Evaluate the envelope</button>
    {checked && <Feedback title={approved ? 'Envelope meets the issuer policy' : 'Envelope fails the issuer policy'} tone={approved ? 'trusted' : 'rejected'}>
      {source === 'visible' ? 'A longer encoding preserves the predictability of its source.'
        : approved ? 'The secure source supplies the required input space. The encoding adds no entropy.' : 'The source is suitable, but this configuration supplies 128 bits instead of the required 256.'}
    </Feedback>}
  </div>
}

const storage = [
  { id: 'raw', label: 'Raw handle', stored: 'Recoverable bearer value' },
  { id: 'encoded', label: 'Base64url representation', stored: 'Reversible representation' },
  { id: 'digest', label: 'One-way digest', stored: '32-byte verifier' },
] as const
export function RefreshStorage({ report }: Activity) {
  const [mode, setMode] = useState<(typeof storage)[number]>(storage[0])
  const [same, setSame] = useState(true)
  const [checked, setChecked] = useState(false)
  const [seen, setSeen] = useState<string[]>([])
  function changed() { setChecked(false); report() }
  return <div className="mx-canvas auth-workbench refresh-model" data-work="model-storage">
    <LabHeading label="Storage comparison" title="Verify a candidate without persisting the bearer value">
      Inspect the raw and encoded alternatives, then compare matching and different public test labels under the digest model.
    </LabHeading>
    <Switcher label="Persisted representation" options={storage} value={mode.id} onChange={(id) => {
      setMode(storage.find((item) => item.id === id) ?? storage[0]); changed()
    }}/>
    {mode.id === 'digest' && <label className="auth-toggle"><input type="checkbox" checked={same} onChange={(event) => { setSame(event.target.checked); changed() }}/> Compare the matching public test label</label>}
    <div className="lab-inspect"><strong>Stored form</strong><span>{mode.stored}</span></div>
    <CodeSample language="java" wrap text={mode.id === 'digest' ? 'MessageDigest.isEqual(storedDigest, candidateDigest);' : '// Fictional representation only. No credential is displayed.'}/>
    <button className="primary-button" type="button" onClick={() => {
      const key = mode.id === 'digest' ? mode.id + ':' + same : mode.id
      const next = [...new Set([...seen, key])]
      setSeen(next); setChecked(true)
      report(['raw', 'encoded', 'digest:true', 'digest:false'].every((item) => next.includes(item)))
    }}>Inspect the storage result</button>
    {checked && <Feedback title={mode.id === 'digest' ? (same ? 'Verifier matched' : 'Verifier did not match') : 'Stored material is recoverable'} tone={mode.id === 'digest' && same ? 'trusted' : 'rejected'}>
      {mode.id !== 'digest' ? 'Someone with the stored representation can recover the original value. Encoding is reversible.' : same ? 'The candidate derives the same digest. Eligibility still depends on the session and account.' : 'A different test label derives a different digest.'}
    </Feedback>}
  </div>
}

const relations = [
  { id: 'session', label: 'Session row', value: 'refresh-session · sample 17', icon: Database, evidence: 'An internal row ID owns the verifier, timestamps and references.' },
  { id: 'account', label: 'Issuer account', value: 'account · sample Ada', icon: Fingerprint, evidence: 'The issuer links the authorized account at issuance and rechecks current account eligibility.' },
  { id: 'device', label: 'Registered installation', value: 'installation · desktop A', icon: GitBranch, evidence: 'The stable registration is a relationship. A display name alone proves no possession.' },
] as const
export function RefreshEntity({ report }: Activity) {
  const [selected, setSelected] = useState<(typeof relations)[number]>(relations[0])
  const [seen, setSeen] = useState<string[]>([])
  return <div className="mx-canvas auth-workbench refresh-model" data-work="model-entity">
    <LabHeading label="Session record inspector" title="Follow the stored associations without opening credential material">
      Inspect the row, account and registration. Each connection supplies a different policy input.
    </LabHeading>
    <div className="issuer-entity" aria-label="Refresh-session foreign-key associations">
      {relations.map(({ id, label, value, icon: Icon }) => <button type="button" key={id} data-relation={id} aria-pressed={selected.id === id} onClick={() => {
        const record = relations.find((row) => row.id === id) ?? relations[0]
        const next = [...new Set([...seen, id])]
        setSelected(record); setSeen(next)
        report(next.length === relations.length)
      }}><Icon size={20} aria-hidden="true"/><strong>{label}</strong><span>{value}</span></button>)}
    </div>
    <div className="lab-inspect" aria-live="polite"><strong>{selected.label} evidence</strong><span>{selected.evidence}</span></div>
  </div>
}

const timelines = [
  { id: 'expiry', label: 'Natural expiry' }, { id: 'revoked', label: 'Withdrawn at minute 30' }, { id: 'replacement', label: 'Replaced at minute 30' },
] as const
const moments = [{ id: '29', label: 'Minute 29' }, { id: '30', label: 'Minute 30' }, { id: '60', label: 'Minute 60' }] as const
export function RefreshRecordTimeline({ report }: Activity) {
  const [timeline, setTimeline] = useState<(typeof timelines)[number]['id']>('expiry')
  const [minute, setMinute] = useState<(typeof moments)[number]['id']>('29')
  const [checked, setChecked] = useState(false)
  const [seen, setSeen] = useState<string[]>([])
  const ended = timeline !== 'expiry' && Number(minute) >= 30
  const state = ended ? (timeline === 'replacement' ? 'Predecessor withdrawn' : 'Renewal revoked') : Number(minute) >= 60 ? 'Expiry reached' : 'Eligible by lifecycle'
  function changed() { setChecked(false); report() }
  return <div className="mx-canvas auth-workbench refresh-model" data-work="model-timeline">
    <LabHeading label="Lifecycle timeline" title="Which persisted fact ended the original record’s eligibility?">
      Compare the active record, exact expiry, revocation and historical successor evidence. The view reconstructs each selected time.
    </LabHeading>
    <Switcher label="Lifecycle fixture" options={timelines} value={timeline} onChange={(id) => { setTimeline(id); changed() }}/>
    <ol className="issuer-timeline" aria-label="Issuer record lifecycle">
      <li><strong>0 min</strong><span>Created</span></li>
      <li data-event={timeline !== 'expiry'}><strong>30 min</strong><span>{timeline === 'expiry' ? 'No change' : 'Revocation recorded'}</span></li>
      <li><strong>60 min</strong><span>Exclusive expiry</span></li>
    </ol>
    <Switcher label="Inspection time" options={moments} value={minute} onChange={(id) => { setMinute(id); changed() }}/>
    <div className="lab-inspect"><strong>Successor reference</strong><span>{timeline === 'replacement' && ended ? 'Linked to sample row 18' : 'None at selected time'}</span></div>
    <button className="primary-button" type="button" onClick={() => {
      const next = [...new Set([...seen, timeline + ':' + minute])]
      setSeen(next); setChecked(true)
      report(['expiry:29', 'expiry:60', 'revoked:30', 'replacement:30'].every((item) => next.includes(item)))
    }}>Evaluate the original record</button>
    {checked && <Feedback title={state} tone={state === 'Eligible by lifecycle' ? 'trusted' : 'rejected'}>
      {ended && timeline === 'replacement' ? 'The explicit withdrawal ends eligibility. The successor link records what replaced the prior row.' : 'Creation, expiry and revocation are separate records. Cleanup does not change the eligibility cutoff.'}
    </Feedback>}
  </div>
}

export function RefreshModelRelease({ report }: Activity) {
  const [index, setIndex] = useState(false)
  const [retention, setRetention] = useState(false)
  const [preserve, setPreserve] = useState(false)
  const [checked, setChecked] = useState(false)
  const [sawGap, setSawGap] = useState(false)
  const ready = index && retention && preserve
  function changed() { setChecked(false); report() }
  return <div className="mx-canvas auth-workbench refresh-model" data-work="model-release">
    <LabHeading label="Issuer storage review" title="Keep deterministic lookup and safely remove eligible history">
      Review the baseline, then satisfy all three storage checks. The cleanup model compares an expired retained row, a protected predecessor, and an unreferenced row past retention.
    </LabHeading>
    <div className="auth-controls">
      <label><input type="checkbox" checked={index} onChange={(event) => { setIndex(event.target.checked); changed() }}/> Require unique verifier lookup</label>
      <label><input type="checkbox" checked={retention} onChange={(event) => { setRetention(event.target.checked); changed() }}/> Apply a retention cutoff in bounded batches</label>
      <label><input type="checkbox" checked={preserve} onChange={(event) => { setPreserve(event.target.checked); changed() }}/> Preserve referenced predecessor history</label>
    </div>
    {checked && <ul className="auth-tests" aria-label="Issuer storage review results">
      <li><span>Verify one lookup result</span><span>Expected unique</span><strong data-allowed={index}>{index ? 'Unique lookup enforced' : 'Uniqueness unproven'}</strong></li>
      <li><span>Expired but within retention</span><span>Expected keep</span><strong data-allowed={retention}>{retention ? 'Record retained' : 'Retention guard missing'}</strong></li>
      <li><span>Past retention, referenced</span><span>Expected keep</span><strong data-allowed={preserve}>{preserve ? 'Reference preserved' : 'Reference guard missing'}</strong></li>
      <li><span>Past retention, unreferenced</span><span>Expected remove</span><strong data-allowed={ready}>{ready ? 'Eligible for batch cleanup' : 'Batch withheld'}</strong></li>
    </ul>}
    <button className="primary-button" type="button" onClick={() => {
      if (!ready) setSawGap(true)
      setChecked(true)
      report(sawGap && ready)
    }}>Run storage contract</button>
    {checked && <Feedback title={ready ? 'Session storage contract verified' : 'Session storage contract incomplete'} tone={ready ? 'trusted' : 'rejected'}>
      {ready ? 'Lookup is deterministic. Expiry stops renewal independently and cleanup preserves required evidence.' : 'Resolve the lookup, retention, and reference checks before approving cleanup.'}
    </Feedback>}
  </div>
}
